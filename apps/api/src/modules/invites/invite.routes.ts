import { createHash, randomBytes } from "node:crypto";
import { z } from "zod/v4";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { and, eq } from "drizzle-orm";

import { db } from "@/db/connection";
import { diaryShare, users } from "@/db/schema";
import { redis } from "@/lib/redis";
import { env } from "@/config/env";

const INVITE_TTL_SECONDS = 60 * 10;
const INVITE_KEY_PREFIX = "invite:";

const invitePayloadSchema = z.object({
  id: z.uuidv7(),
  ownerId: z.uuidv7(),
  ownerSlug: z.string(),
  ownerName: z.string(),
  guestId: z.uuidv7(),
  guestEmail: z.email(),
  createdAt: z.iso.datetime(),
});

type InvitePayload = z.infer<typeof invitePayloadSchema>;

const generateInviteToken = () => randomBytes(32).toString("base64url");

const hashInviteToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

const getInviteKey = (tokenHash: string) => `${INVITE_KEY_PREFIX}${tokenHash}`;

export const inviteRoutes: FastifyPluginAsyncZod = async (app) => {
  app.post(
    "/",
    {
      schema: {
        tags: ["Invites"],
        description: "Create a single-use diary invite",
        headers: z.object({
          "x-auth": z.uuidv7(),
        }),
        body: z.object({
          email: z.email(),
        }),
        response: {
          201: z.object({
            to: z.email(),
            inviteUrl: z.url(),
            expiresAt: z.date(),
          }),
          403: z.object({
            message: z.string(),
          }),
          404: z.object({
            message: z.string(),
          }),
          409: z.object({
            message: z.string(),
          }),
          422: z.object({
            message: z.string(),
          }),
        },
      },
    },
    async (req, res) => {
      const { "x-auth": xAuth } = req.headers;
      const { email } = req.body;

      const [owner] = await db
        .select({
          id: users.id,
          slug: users.slug,
          name: users.name,
        })
        .from(users)
        .where(eq(users.id, xAuth))
        .limit(1);

      if (!owner) {
        return res.status(403).send({
          message: "You don't have permission to do this action",
        });
      }

      const [guest] = await db
        .select({
          id: users.id,
          email: users.email,
        })
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

      if (!guest) {
        return res.status(404).send({
          message: "Guest not found",
        });
      }

      if (owner.id === guest.id) {
        return res.status(422).send({
          message: "You cannot invite yourself",
        });
      }

      const [existingShare] = await db
        .select({ ownerId: diaryShare.ownerId })
        .from(diaryShare)
        .where(
          and(
            eq(diaryShare.ownerId, owner.id),
            eq(diaryShare.readerId, guest.id),
          ),
        )
        .limit(1);

      if (existingShare) {
        return res.status(409).send({
          message: "User already has access to this diary",
        });
      }

      const token = generateInviteToken();
      const tokenHash = hashInviteToken(token);
      const key = getInviteKey(tokenHash);

      const createdAt = new Date();
      const expiresAt = new Date(
        createdAt.getTime() + INVITE_TTL_SECONDS * 1000,
      );

      const invitePayload: InvitePayload = {
        id: Bun.randomUUIDv7(),
        ownerId: owner.id,
        ownerSlug: owner.slug,
        ownerName: owner.name,
        guestId: guest.id,
        guestEmail: guest.email,
        createdAt: createdAt.toISOString(),
      };

      await redis.set(key, JSON.stringify(invitePayload), "EX", INVITE_TTL_SECONDS);

      const baseUrl = env.WEB_BASE_URL.replace(/\/$/, "");
      const inviteUrl = `${baseUrl}/invites/${token}`;

      app.log.debug(
        {
          inviteId: invitePayload.id,
          ownerId: owner.id,
          guestId: guest.id,
          expiresAt,
        },
        "Invite created",
      );

      return res.status(201).send({
        to: guest.email,
        inviteUrl,
        expiresAt,
      });
    },
  );
};

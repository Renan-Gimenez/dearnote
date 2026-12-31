import { createHash, randomBytes } from "node:crypto";
import { z } from "zod/v4";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { and, eq } from "drizzle-orm";

import { db } from "@/db/connection";
import { diaryShare, users } from "@/db/schema";
import { requireAuth } from "@/http/hooks/require-auth";
import { redis } from "@/lib/redis";
import { env } from "@/config/env";
import { sendEmail } from "@/lib/mail";
import { buildInviteEmailHtml } from "./invite-email.template";

const errorResponseSchema = z.object({
  message: z.string(),
});

const INVITE_TTL_MINUTES = 10;
const INVITE_TTL_SECONDS = 60 * INVITE_TTL_MINUTES;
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
  app.addHook("preHandler", requireAuth);

  app.post(
    "/",
    {
      schema: {
        tags: ["Invites"],
        description: "Create a single-use diary invite",
        body: z.object({
          email: z.email(),
        }),
        response: {
          201: z.object({
            to: z.email(),
            inviteUrl: z.url(),
            expiresAt: z.date(),
          }),
          401: errorResponseSchema,
          403: errorResponseSchema,
          404: errorResponseSchema,
          409: errorResponseSchema,
          422: errorResponseSchema,
          502: errorResponseSchema,
        },
      },
    },
    async (req, res) => {
      const { email } = req.body;

      const [owner] = await db
        .select({
          id: users.id,
          slug: users.slug,
          name: users.name,
        })
        .from(users)
        .where(eq(users.id, req.authUser.id))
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

      await redis.set(
        key,
        JSON.stringify(invitePayload),
        "EX",
        INVITE_TTL_SECONDS,
      );

      const baseUrl = env.WEB_BASE_URL.replace(/\/$/, "");
      const inviteUrl = `${baseUrl}/invites/${token}`;

      let emailId: string | undefined;
      try {
        const result = await sendEmail({
          to: guest.email,
          subject: `Você foi convidado para ler o diário de ${owner.name}`,
          html: buildInviteEmailHtml({
            ownerName: owner.name,
            inviteUrl,
            expiresInMinutes: INVITE_TTL_MINUTES,
          }),
        });
        emailId = result.id;
      } catch (error) {
        await redis.del(key);
        app.log.error(
          {
            error,
            inviteId: invitePayload.id,
            guestEmail: guest.email,
          },
          "Failed to send invite email",
        );

        return res.status(502).send({
          message: "Failed to send invite email",
        });
      }

      app.log.debug(
        {
          inviteId: invitePayload.id,
          ownerId: owner.id,
          guestId: guest.id,
          emailId,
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

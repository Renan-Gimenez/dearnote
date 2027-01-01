import { z } from "zod/v4";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { eq } from "drizzle-orm";

import { db } from "@/db/connection";
import { users } from "@/db/schema/users";
import { requireAuth } from "@/http/hooks/require-auth";
import { normalizeSlug, validateSlug } from "@/lib/slug";

const userResponseSchema = z.object({
  id: z.uuidv7(),
  email: z.string(),
  emailVerified: z.boolean(),
  image: z.string().nullable(),
  slug: z.string(),
  name: z.string(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

const errorResponseSchema = z.object({
  message: z.string(),
});

const isSlugUniqueViolation = (error: unknown): boolean => {
  if (typeof error !== "object" || error === null) {
    return false;
  }

  const cause =
    "cause" in error && typeof error.cause === "object" && error.cause !== null
      ? error.cause
      : error;

  const code = "code" in cause ? cause.code : undefined;
  if (code !== "23505") {
    return false;
  }

  const constraint =
    "constraint" in cause && typeof cause.constraint === "string"
      ? cause.constraint
      : "";

  return constraint.includes("slug");
};

export const userRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addHook("preHandler", requireAuth);

  app.get(
    "/me",
    {
      schema: {
        tags: ["Users"],
        description: "Get the authenticated user profile",
        response: {
          200: userResponseSchema,
          401: errorResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (req, res) => {
      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.id, req.authUser.id))
        .limit(1);

      if (!user) {
        return res.status(404).send({
          message: "User not found",
        });
      }

      res.send(user);
    },
  );

  app.patch(
    "/me",
    {
      schema: {
        tags: ["Users"],
        description: "Update the authenticated user profile",
        body: z.object({
          name: z.string().trim().min(1, "Name cannot be empty").optional(),
          slug: z.string().trim().min(1, "Slug cannot be empty").optional(),
        }),
        response: {
          200: userResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          404: errorResponseSchema,
          409: errorResponseSchema,
        },
      },
    },
    async (req, res) => {
      const { name, slug } = req.body;

      if (name === undefined && slug === undefined) {
        return res.status(400).send({
          message: "At least one field must be provided",
        });
      }

      let normalizedSlug: string | undefined;
      if (slug !== undefined) {
        normalizedSlug = normalizeSlug(slug);
        const validation = validateSlug(normalizedSlug);

        if (!validation.ok) {
          return res.status(400).send({
            message: validation.message,
          });
        }
      }

      try {
        const [updatedUser] = await db
          .update(users)
          .set({
            ...(name !== undefined ? { name } : {}),
            ...(normalizedSlug !== undefined ? { slug: normalizedSlug } : {}),
          })
          .where(eq(users.id, req.authUser.id))
          .returning();

        if (!updatedUser) {
          return res.status(404).send({
            message: "User not found",
          });
        }

        res.send(updatedUser);
      } catch (error) {
        if (isSlugUniqueViolation(error)) {
          return res.status(409).send({
            message: "Slug already in use",
          });
        }

        throw error;
      }
    },
  );
};

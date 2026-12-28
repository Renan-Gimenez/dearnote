import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { openAPI } from "better-auth/plugins";
import { eq } from "drizzle-orm";

import { env } from "@/config/env";
import { db } from "@/db/connection";
import * as schema from "@/db/schema";
import { generateUniqueSlug, normalizeSlug, validateSlug } from "@/lib/slug";

const trustedOrigins = Array.from(
  new Set([
    env.WEB_BASE_URL,
    env.BETTER_AUTH_URL,
    ...(env.NODE_ENV !== "production"
      ? [
          `http://localhost:${env.PORT}`,
          `http://127.0.0.1:${env.PORT}`,
          `http://0.0.0.0:${env.PORT}`,
        ]
      : []),
  ]),
);

export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  basePath: "/api/auth",
  trustedOrigins,
  database: drizzleAdapter(db, {
    provider: "pg",
    usePlural: true,
    schema,
  }),
  advanced: {
    database: {
      generateId: () => Bun.randomUUIDv7(),
    },
  },
  emailAndPassword: {
    enabled: true,
  },
  user: {
    additionalFields: {
      slug: {
        type: "string",
        required: false,
        input: true,
        unique: true,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const rawSlug = typeof user.slug === "string" ? user.slug.trim() : "";

          if (rawSlug.length > 0) {
            const normalized = normalizeSlug(rawSlug);
            const validation = validateSlug(normalized);

            if (!validation.ok) {
              throw new APIError("BAD_REQUEST", {
                message: validation.message,
              });
            }

            const [existing] = await db
              .select({ id: schema.users.id })
              .from(schema.users)
              .where(eq(schema.users.slug, normalized))
              .limit(1);

            if (existing) {
              throw new APIError("CONFLICT", {
                message: "Slug already in use",
              });
            }

            return {
              data: {
                ...user,
                slug: normalized,
              },
            };
          }

          const seed = user.name || user.email.split("@")[0] || "user";
          const generatedSlug = await generateUniqueSlug(seed);

          return {
            data: {
              ...user,
              slug: generatedSlug,
            },
          };
        },
      },
    },
  },
  plugins: [openAPI()],
});

export type AuthSession = typeof auth.$Infer.Session;
export type AuthUser = typeof auth.$Infer.Session.user;

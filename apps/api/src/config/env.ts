import { z } from "zod/v4";

const envSchema = z.object({
  PORT: z.coerce.number().default(3333),
  HOST: z.string(),
  DATABASE_URL: z.url(),
  REDIS_URL: z.url().default("redis://localhost:6379"),
  WEB_BASE_URL: z.url(),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.url(),
  RESEND_API_KEY: z.string(),
  EMAIL_FROM: z.email().default("onboarding@resend.dev"),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
});

export const env = envSchema.parse(process.env);

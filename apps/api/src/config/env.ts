import { z } from "zod/v4";

const envSchema = z.object({
  PORT: z.coerce.number().default(3333),
  HOST: z.string(),
  DATABASE_URL: z.url(),
  NODE_ENV: z.enum(["development", "production", "test"]),
});

export const env = envSchema.parse(process.env);

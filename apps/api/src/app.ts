import { fastify } from "fastify";
import { env } from "./config/env";

const isDevelopment = env.NODE_ENV === "development";

export const app = fastify({
  logger: {
    level: isDevelopment ? "debug" : "info",
    transport: isDevelopment
      ? {
          target: "pino-pretty",
          options: {
            colorize: true,
          },
        }
      : undefined,
  },
});

app.get("/api", async () => {
  return { message: "Hello world!" };
});

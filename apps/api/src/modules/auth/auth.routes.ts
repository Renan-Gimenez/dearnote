import type { FastifyPluginAsync } from "fastify";
import { fromNodeHeaders } from "better-auth/node";

import { env } from "@/config/env";
import { auth } from "@/lib/auth";

export const authRoutes: FastifyPluginAsync = async (app) => {
  app.route({
    method: ["GET", "POST"],
    url: "/*",
    schema: {
      hide: true,
    },
    async handler(request, reply) {
      try {
        const url = new URL(request.url, env.BETTER_AUTH_URL);
        const headers = fromNodeHeaders(request.headers);

        const req = new Request(url.toString(), {
          method: request.method,
          headers,
          ...(request.method !== "GET" &&
          request.method !== "HEAD" &&
          request.body !== undefined
            ? { body: JSON.stringify(request.body) }
            : {}),
        });

        const response = await auth.handler(req);

        reply.status(response.status);

        response.headers.forEach((value, key) => {
          if (key.toLowerCase() !== "set-cookie") {
            reply.header(key, value);
          }
        });

        const cookies = response.headers.getSetCookie();
        if (cookies.length > 0) {
          reply.header("set-cookie", cookies);
        }

        const body = response.body ? await response.text() : null;
        return reply.send(body);
      } catch (error) {
        request.log.error({ error }, "Authentication Error");
        return reply.status(500).send({
          message: "Internal authentication error",
        });
      }
    },
  });
};

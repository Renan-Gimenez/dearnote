import { z } from "zod/v4";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";

export const userRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get(
    "/",
    {
      schema: {
        tags: ["Users"],
        description: "List all users",
        response: {
          200: z.array(
            z.object({
              name: z.string(),
              email: z.string(),
              age: z.number().optional(),
            }),
          ),
        },
      },
    },
    async (req, res) => {
      const users = [
        {
          name: "Renan Gimenez",
          email: "renangiimenez@gmail.com",
        },
      ];

      return users;
    },
  );
};

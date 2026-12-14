import { z } from "zod/v4";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";

import { db } from "@/db/connection";
import { users } from "@/db/schema/users";

export const userRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get(
    "/",
    {
      schema: {
        tags: ["Users"],
        description: "List all users",
        response: {
          200: z.object({
            data: z.array(
              z.object({
                id: z.uuidv7(),
                email: z.string(),
                slug: z.string(),
                name: z.string(),
              }),
            ),
          }),
        },
      },
    },
    async (req, res) => {
      const results = await db.select().from(users);

      res.send({
        data: results,
      });
    },
  );

  app.post(
    "/",
    {
      schema: {
        tags: ["Users"],
        description: "Create a user",
        body: z.object({
          email: z.email().min(1, "Email is required"),
          slug: z.string().min(1, "Slug is required"),
          name: z.string().min(1, "Name is required"),
        }),
        response: {
          200: z.object({
            id: z.uuidv7(),
            email: z.string(),
            slug: z.string(),
            name: z.string(),
          }),
        },
      },
    },
    async (req, res) => {
      const { email, slug, name } = req.body;

      const newUser: typeof users.$inferInsert = {
        email,
        slug,
        name,
      };

      const result = await db.insert(users).values(newUser).returning();
      const insertedUser = result[0];

      if (!insertedUser) {
        throw new Error("Failed to insert user");
      }

      res.send(insertedUser);
    },
  );
};

import { z } from "zod/v4";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { desc, eq } from "drizzle-orm";

import { db } from "@/db/connection";
import { users } from "@/db/schema/users";

const userResponseSchema = z.object({
  id: z.uuidv7(),
  email: z.string(),
  slug: z.string(),
  name: z.string(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

const errorResponseSchema = z.object({
  message: z.string(),
});

const getUniqueViolationMessage = (error: unknown): string | null => {
  if (typeof error !== "object" || error === null) {
    return null;
  }

  const cause =
    "cause" in error && typeof error.cause === "object" && error.cause !== null
      ? error.cause
      : error;

  const code = "code" in cause ? cause.code : undefined;
  if (code !== "23505") {
    return null;
  }

  const constraint =
    "constraint" in cause && typeof cause.constraint === "string"
      ? cause.constraint
      : "";

  if (constraint.includes("email")) {
    return "Email already in use";
  }

  if (constraint.includes("slug")) {
    return "Slug already in use";
  }

  return "Email or slug already in use";
};

export const userRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get(
    "/",
    {
      schema: {
        tags: ["Users"],
        description: "List all users",
        response: {
          200: z.object({
            data: z.array(userResponseSchema),
          }),
        },
      },
    },
    async (req, res) => {
      const results = await db
        .select()
        .from(users)
        .orderBy(desc(users.createdAt));

      res.send({
        data: results,
      });
    },
  );

  app.get(
    "/:id",
    {
      schema: {
        tags: ["Users"],
        description: "Get a user by ID",
        params: z.object({
          id: z.uuidv7(),
        }),
        response: {
          200: userResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (req, res) => {
      const { id } = req.params;

      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.id, id))
        .limit(1);

      if (!user) {
        return res.status(404).send({
          message: "User not found",
        });
      }

      res.send(user);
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
          200: userResponseSchema,
          409: errorResponseSchema,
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

      try {
        const result = await db.insert(users).values(newUser).returning();
        const insertedUser = result[0];

        if (!insertedUser) {
          throw new Error("Failed to insert user");
        }

        res.send(insertedUser);
      } catch (error) {
        const message = getUniqueViolationMessage(error);
        if (message) {
          return res.status(409).send({ message });
        }

        throw error;
      }
    },
  );

  app.put(
    "/:id",
    {
      schema: {
        tags: ["Users"],
        description: "Update a user",
        params: z.object({
          id: z.uuidv7(),
        }),
        body: z.object({
          email: z.email().min(1, "Email cannot be empty").optional(),
          slug: z.string().min(1, "Slug cannot be empty").optional(),
          name: z.string().min(1, "Name cannot be empty").optional(),
        }),
        response: {
          200: userResponseSchema,
          400: errorResponseSchema,
          404: errorResponseSchema,
          409: errorResponseSchema,
        },
      },
    },
    async (req, res) => {
      const { id } = req.params;
      const { email, slug, name } = req.body;

      if (email === undefined && slug === undefined && name === undefined) {
        return res.status(400).send({
          message: "At least one field must be provided",
        });
      }

      try {
        const [updatedUser] = await db
          .update(users)
          .set({ email, slug, name })
          .where(eq(users.id, id))
          .returning();

        if (!updatedUser) {
          return res.status(404).send({
            message: "User not found",
          });
        }

        res.send(updatedUser);
      } catch (error) {
        const message = getUniqueViolationMessage(error);
        if (message) {
          return res.status(409).send({ message });
        }

        throw error;
      }
    },
  );

  app.delete(
    "/:id",
    {
      schema: {
        tags: ["Users"],
        description: "Delete a user",
        params: z.object({
          id: z.uuidv7(),
        }),
        response: {
          204: z.null(),
          404: errorResponseSchema,
        },
      },
    },
    async (req, res) => {
      const { id } = req.params;

      const [deletedUser] = await db
        .delete(users)
        .where(eq(users.id, id))
        .returning({ id: users.id });

      if (!deletedUser) {
        return res.status(404).send({
          message: "User not found",
        });
      }

      res.status(204).send(null);
    },
  );
};

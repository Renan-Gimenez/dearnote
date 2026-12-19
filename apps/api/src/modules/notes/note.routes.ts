import { z } from "zod/v4";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { and, desc, eq } from "drizzle-orm";

import { db } from "@/db/connection";
import { diaryShare, notes, users } from "@/db/schema";

const noteResponseSchema = z.object({
  id: z.uuidv7(),
  title: z.string().nullable(),
  content: z.string(),
  isPrivate: z.boolean(),
  energyLevel: z.int().min(1).max(4).nullable(),
  authorId: z.uuidv7(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const noteRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get(
    "/",
    {
      schema: {
        tags: ["Notes"],
        description: "List all notes",
        headers: z.object({
          "x-auth": z.uuidv7(),
        }),
        response: {
          200: z.object({
            data: z.array(noteResponseSchema),
          }),
        },
      },
    },
    async (req, res) => {
      const { "x-auth": xAuth } = req.headers;

      const myNotes = await db
        .select()
        .from(notes)
        .where(eq(notes.authorId, xAuth))
        .orderBy(desc(notes.createdAt));

      res.send({
        data: myNotes,
      });
    },
  );

  app.get(
    "/:slug",
    {
      schema: {
        tags: ["Notes"],
        description: "Get user's public notes",
        headers: z.object({
          "x-auth": z.uuidv7(),
        }),
        params: z.object({
          slug: z.string().min(1, "Slug is required"),
        }),
        response: {
          200: z.object({
            data: z.array(noteResponseSchema),
          }),
          404: z.object({
            message: z.string(),
          }),
          403: z.object({
            message: z.string(),
          }),
        },
      },
    },
    async (req, res) => {
      const { "x-auth": xAuth } = req.headers;
      const { slug } = req.params;

      const [result] = await db
        .select({
          user: users,
          permission: diaryShare.ownerId,
        })
        .from(users)
        .leftJoin(
          diaryShare,
          and(eq(diaryShare.ownerId, users.id), eq(diaryShare.readerId, xAuth)),
        )
        .where(eq(users.slug, slug))
        .limit(1);

      app.log.debug({ result });

      // 1. Verifica se o usuário existe
      if (!result) {
        return res.status(404).send({
          message: "User not found",
        });
      }

      // 2. Verifica se tem permissão
      if (!result.permission) {
        return res.status(403).send({
          message: "You don't have permission to access this page",
        });
      }

      // 3. Busca apenas as notas não privadas do usuário (INV-3)
      const publicNotes = await db
        .select()
        .from(notes)
        .where(
          and(eq(notes.authorId, result.user.id), eq(notes.isPrivate, false)),
        )
        .orderBy(desc(notes.createdAt));

      res.send({
        data: publicNotes,
      });
    },
  );

  app.post(
    "/",
    {
      schema: {
        tags: ["Notes"],
        description: "Create a note",
        headers: z.object({
          "x-auth": z.uuidv7(),
        }),
        body: z.object({
          title: z
            .string()
            .min(1, "Title cannot be empty")
            .nullable()
            .optional(),
          content: z.string().min(1, "Content is required"),
          isPrivate: z.boolean().optional(),
          energyLevel: z.int().min(1).max(4).nullable().optional(),
        }),
        response: {
          200: noteResponseSchema,
        },
      },
    },
    async (req, res) => {
      const { "x-auth": xAuth } = req.headers;
      const { title, content, isPrivate, energyLevel } = req.body;

      const newNote: typeof notes.$inferInsert = {
        authorId: xAuth,
        title,
        content,
        isPrivate,
        energyLevel,
      };

      const result = await db.insert(notes).values(newNote).returning();
      const insertedNote = result[0];

      if (!insertedNote) {
        throw new Error("Failed to insert note");
      }

      res.send(insertedNote);
    },
  );

  app.put(
    "/:id",
    {
      schema: {
        tags: ["Notes"],
        description: "Update a note",
        headers: z.object({
          "x-auth": z.uuidv7(),
        }),
        params: z.object({
          id: z.uuidv7(),
        }),
        body: z.object({
          title: z
            .string()
            .min(1, "Title cannot be empty")
            .nullable()
            .optional(),
          content: z.string().min(1, "Content cannot be empty").optional(),
          isPrivate: z.boolean().optional(),
          energyLevel: z.int().min(1).max(4).nullable().optional(),
        }),
        response: {
          200: noteResponseSchema,
          404: z.object({
            message: z.string(),
          }),
        },
      },
    },
    async (req, res) => {
      const { "x-auth": xAuth } = req.headers;
      const { id } = req.params;
      const { title, content, isPrivate, energyLevel } = req.body;

      const [updatedNote] = await db
        .update(notes)
        .set({ title, content, isPrivate, energyLevel })
        .where(and(eq(notes.id, id), eq(notes.authorId, xAuth)))
        .returning();

      if (!updatedNote) {
        return res.status(404).send({
          message: "Note not found",
        });
      }

      res.send(updatedNote);
    },
  );

  app.delete(
    "/:id",
    {
      schema: {
        tags: ["Notes"],
        description: "Delete a note",
        headers: z.object({
          "x-auth": z.uuidv7(),
        }),
        params: z.object({
          id: z.uuidv7(),
        }),
        response: {
          204: z.null(),
          404: z.object({
            message: z.string(),
          }),
        },
      },
    },
    async (req, res) => {
      const { "x-auth": xAuth } = req.headers;
      const { id } = req.params;

      const [deletedNote] = await db
        .delete(notes)
        .where(and(eq(notes.id, id), eq(notes.authorId, xAuth)))
        .returning({ id: notes.id });

      if (!deletedNote) {
        return res.status(404).send({
          message: "Note not found",
        });
      }

      res.status(204).send(null);
    },
  );
};

import type { FastifyInstance } from "fastify";

import { userRoutes } from "@/modules/users/user.routes";
import { noteRoutes } from "@/modules/notes/note.routes";

export const appRoutes = (app: FastifyInstance) => {
  app.register(userRoutes, { prefix: "/users" });
  app.register(noteRoutes, { prefix: "/notes" });
};

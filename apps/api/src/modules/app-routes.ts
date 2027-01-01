import type { FastifyInstance } from "fastify";

import { authRoutes } from "@/modules/auth/auth.routes";
import { userRoutes } from "@/modules/users/user.routes";
import { noteRoutes } from "@/modules/notes/note.routes";
import { inviteRoutes } from "@/modules/invites/invite.routes";

export const appRoutes = (app: FastifyInstance) => {
  app.register(authRoutes, { prefix: "/auth" });
  app.register(userRoutes, { prefix: "/users" });
  app.register(noteRoutes, { prefix: "/notes" });
  app.register(inviteRoutes, { prefix: "/invites" });
};

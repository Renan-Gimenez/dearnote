import type { FastifyInstance } from "fastify";

import { userRoutes } from "@/modules/users/user.routes";

export const appRoutes = (app: FastifyInstance) => {
  app.register(userRoutes, { prefix: "/users" });
};

import type { FastifyReply, FastifyRequest } from "fastify";
import { fromNodeHeaders } from "better-auth/node";

import { auth, type AuthSession, type AuthUser } from "@/lib/auth";

declare module "fastify" {
  interface FastifyRequest {
    authUser: AuthUser;
    authSession: AuthSession["session"];
  }
}

export async function requireAuth(req: FastifyRequest, res: FastifyReply) {
  const session = await auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });

  if (!session) {
    return res.status(401).send({
      message: "Unauthorized",
    });
  }

  req.authUser = session.user;
  req.authSession = session.session;
}

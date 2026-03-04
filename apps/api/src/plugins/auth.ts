import fp from "fastify-plugin";
import type { FastifyReply, FastifyRequest } from "fastify";

type JwtPayload = {
  sub: string;
  email: string;
  nickname: string;
};

async function authPlugin(app: import("fastify").FastifyInstance) {
  app.decorate("authenticate", async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      await request.jwtVerify<JwtPayload>();
      const payload = request.user as JwtPayload;
      const userId = Number(payload.sub);

      if (!Number.isFinite(userId) || userId <= 0) {
        reply.code(401).send({ message: "Brak autoryzacji" });
        return;
      }

      request.authUser = {
        userId,
        email: payload.email,
        nickname: payload.nickname
      };
    } catch {
      reply.code(401).send({ message: "Brak autoryzacji" });
    }
  });
}

export const registerAuthPlugin = fp(authPlugin);

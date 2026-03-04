import "fastify";

declare module "fastify" {
  interface FastifyRequest {
    authUser: {
      userId: number;
      email: string;
      nickname: string;
    };
  }

  interface FastifyInstance {
    authenticate: (request: import("fastify").FastifyRequest, reply: import("fastify").FastifyReply) => Promise<void>;
  }
}

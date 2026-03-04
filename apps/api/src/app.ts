import cors from "@fastify/cors";
import cookie from "@fastify/cookie";
import jwt from "@fastify/jwt";
import Fastify from "fastify";
import { ZodError } from "zod";
import { env } from "./lib/env";
import { registerAuthPlugin } from "./plugins/auth";
import { registerProtectedRoutes } from "./routes/protected";
import { registerPublicRoutes } from "./routes/public";

export async function buildApp() {
  const app = Fastify({ logger: true });

  await app.register(cors, {
    origin: true,
    credentials: true
  });

  await app.register(cookie);

  await app.register(jwt, {
    secret: env.jwtSecret
  });

  await app.register(registerAuthPlugin);
  await app.register(registerPublicRoutes);
  await app.register(registerProtectedRoutes);

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof ZodError) {
      reply.code(400).send({ message: "Błąd walidacji danych", issues: error.issues });
      return;
    }

    app.log.error(error);
    reply.code(500).send({ message: "Wewnętrzny błąd serwera" });
  });

  return app;
}

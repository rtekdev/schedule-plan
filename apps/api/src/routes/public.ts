import {
  googleCompleteSchema,
  loginSchema,
  refreshSchema,
  registerSchema
} from "@schedule/shared";
import type { AuthMethod } from "@prisma/client";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { ZodError } from "zod";
import {
  buildGoogleOAuthState,
  generateRefreshToken,
  hashPassword,
  hashRefreshToken,
  normalizeEmail,
  normalizeNickname,
  parseGoogleOAuthState,
  sanitizePanelNextPath,
  verifyPassword
} from "../lib/auth";
import { env } from "../lib/env";
import { prisma } from "../lib/prisma";

const refreshCookieName = "saldia_refresh";
const refreshMaxAgeSeconds = env.refreshTokenDays * 24 * 60 * 60;

const defaultExpenseCategories = [
  "Mieszkanie",
  "Jedzenie",
  "Transport",
  "Zdrowie",
  "Rozrywka",
  "Subskrypcje"
] as const;
const defaultIncomeCategories = ["Pensja", "Premia", "Dodatkowe zlecenia"] as const;

function parseBody<T>(schema: { parse: (value: unknown) => T }, body: unknown): T {
  return schema.parse(body);
}

function refreshCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/auth",
    maxAge: refreshMaxAgeSeconds
  };
}

function authUserPayload(user: { id: number; email: string; nickname: string; authMethod: AuthMethod; createdAt: Date }) {
  return {
    id: user.id,
    email: user.email,
    nickname: user.nickname,
    authMethod: user.authMethod,
    createdAt: user.createdAt.toISOString()
  };
}

async function ensureDefaultUserData(userId: number) {
  const settings = await prisma.userSettings.findUnique({ where: { userId } });
  if (!settings) {
    await prisma.userSettings.create({
      data: {
        userId,
        locale: "pl-PL",
        currency: "PLN",
        onboardingStep: "ACCOUNT_SETUP"
      }
    });
  }

  const categoryCount = await prisma.category.count({ where: { userId } });
  if (categoryCount > 0) {
    return;
  }

  const rows = [
    ...defaultExpenseCategories.map((name) => ({ userId, name, type: "EXPENSE" as const })),
    ...defaultIncomeCategories.map((name) => ({ userId, name, type: "INCOME" as const }))
  ];

  await prisma.category.createMany({ data: rows });
}

async function createSessionAndAccessToken(args: {
  app: FastifyInstance;
  request: FastifyRequest;
  reply: FastifyReply;
  user: { id: number; email: string; nickname: string; authMethod: AuthMethod; createdAt: Date };
}) {
  const refreshToken = generateRefreshToken();
  const refreshTokenHash = hashRefreshToken(refreshToken);
  const expiresAt = new Date(Date.now() + env.refreshTokenDays * 24 * 60 * 60 * 1000);

  await prisma.userSession.create({
    data: {
      userId: args.user.id,
      refreshTokenHash,
      userAgent: args.request.headers["user-agent"]?.slice(0, 300),
      ipAddress: args.request.ip,
      expiresAt
    }
  });

  args.reply.setCookie(refreshCookieName, refreshToken, refreshCookieOptions());

  const accessToken = await args.reply.jwtSign(
    {
      sub: String(args.user.id),
      email: args.user.email,
      nickname: args.user.nickname
    },
    { expiresIn: env.accessTokenTtl }
  );

  return {
    user: authUserPayload(args.user),
    accessToken
  };
}

function getRefreshTokenFromRequest(request: FastifyRequest) {
  const fromCookie = request.cookies[refreshCookieName];
  if (typeof fromCookie === "string" && fromCookie.length > 0) {
    return fromCookie;
  }

  const fromHeader = request.headers["x-refresh-token"];
  if (typeof fromHeader === "string" && fromHeader.length > 0) {
    return fromHeader;
  }

  const parsed = refreshSchema.safeParse(request.body ?? {});
  if (parsed.success && parsed.data.refreshToken) {
    return parsed.data.refreshToken;
  }

  return null;
}

async function revokeSessionByToken(refreshToken: string) {
  const refreshTokenHash = hashRefreshToken(refreshToken);
  await prisma.userSession.updateMany({
    where: {
      refreshTokenHash,
      revokedAt: null
    },
    data: {
      revokedAt: new Date()
    }
  });
}

function requireGoogleEnv() {
  return Boolean(env.googleClientId && env.googleClientSecret && env.googleRedirectUri);
}

function authMethodWithGoogle(method: AuthMethod): AuthMethod {
  if (method === "PASSWORD") return "BOTH";
  return method;
}

export async function registerPublicRoutes(app: FastifyInstance) {
  app.get("/health", async () => {
    return { status: "ok", timestamp: new Date().toISOString() };
  });

  app.get("/ready", async (_, reply) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return { status: "ready" };
    } catch {
      reply.code(503);
      return { status: "not-ready" };
    }
  });

  app.get("/auth/status", async () => {
    const count = await prisma.user.count();
    return { hasAnyUser: count > 0 };
  });

  app.post("/auth/register", async (request, reply) => {
    try {
      const input = parseBody(registerSchema, request.body);
      const emailNormalized = normalizeEmail(input.email);
      const nicknameNormalized = normalizeNickname(input.nickname);
      const passwordHash = await hashPassword(input.password);

      const user = await prisma.user.create({
        data: {
          email: emailNormalized,
          emailNormalized,
          passwordHash,
          nickname: nicknameNormalized,
          nicknameNormalized,
          authMethod: "PASSWORD"
        }
      });

      await ensureDefaultUserData(user.id);
      const session = await createSessionAndAccessToken({ app, request, reply, user });
      reply.code(201);
      return session;
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawne dane rejestracji", issues: error.issues };
      }

      if ((error as { code?: string })?.code === "P2002") {
        reply.code(409);
        return { message: "Email lub nick jest już zajęty" };
      }

      throw error;
    }
  });

  app.post("/auth/login", async (request, reply) => {
    try {
      const input = parseBody(loginSchema, request.body);
      const emailNormalized = normalizeEmail(input.email);

      const user = await prisma.user.findUnique({ where: { emailNormalized } });
      if (!user || !user.passwordHash) {
        reply.code(401);
        return { message: "Niepoprawny email lub hasło" };
      }

      const valid = await verifyPassword(input.password, user.passwordHash);
      if (!valid) {
        reply.code(401);
        return { message: "Niepoprawny email lub hasło" };
      }

      await ensureDefaultUserData(user.id);
      return createSessionAndAccessToken({ app, request, reply, user });
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawne dane logowania", issues: error.issues };
      }
      throw error;
    }
  });

  app.post("/auth/refresh", async (request, reply) => {
    const refreshToken = getRefreshTokenFromRequest(request);
    if (!refreshToken) {
      reply.code(401);
      return { message: "Brak tokenu odświeżania sesji" };
    }

    const refreshTokenHash = hashRefreshToken(refreshToken);
    const now = new Date();

    const session = await prisma.userSession.findFirst({
      where: {
        refreshTokenHash,
        revokedAt: null,
        expiresAt: { gt: now }
      },
      include: { user: true }
    });

    if (!session) {
      reply.code(401);
      return { message: "Token odświeżania sesji jest nieprawidłowy lub wygasł" };
    }

    await prisma.userSession.update({
      where: { id: session.id },
      data: { revokedAt: now }
    });

    await ensureDefaultUserData(session.user.id);
    return createSessionAndAccessToken({ app, request, reply, user: session.user });
  });

  app.post("/auth/logout", async (request, reply) => {
    const refreshToken = getRefreshTokenFromRequest(request);
    if (refreshToken) {
      await revokeSessionByToken(refreshToken);
    }

    reply.clearCookie(refreshCookieName, { path: "/auth" });
    reply.code(204);
    return null;
  });

  app.get("/auth/google/start", async (request, reply) => {
    if (!requireGoogleEnv()) {
      reply.code(503);
      return { message: "Logowanie Google nie jest jeszcze skonfigurowane" };
    }

    const query = request.query as { next?: string };
    const nextPath = sanitizePanelNextPath(query.next);
    const state = buildGoogleOAuthState(nextPath);

    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.searchParams.set("client_id", env.googleClientId as string);
    url.searchParams.set("redirect_uri", env.googleRedirectUri as string);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("scope", "openid email profile");
    url.searchParams.set("state", state);
    url.searchParams.set("prompt", "select_account");

    return reply.redirect(url.toString());
  });

  app.get("/auth/google/callback", async (request, reply) => {
    if (!requireGoogleEnv()) {
      reply.code(503);
      return { message: "Logowanie Google nie jest jeszcze skonfigurowane" };
    }

    const query = request.query as { code?: string; state?: string };
    if (!query.code || !query.state) {
      reply.code(400);
      return { message: "Brakuje wymaganych parametrów odpowiedzi z Google OAuth" };
    }

    const state = parseGoogleOAuthState(query.state);
    if (!state) {
      reply.code(400);
      return { message: "Nieprawidłowy stan sesji OAuth" };
    }

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code: query.code,
        client_id: env.googleClientId as string,
        client_secret: env.googleClientSecret as string,
        redirect_uri: env.googleRedirectUri as string,
        grant_type: "authorization_code"
      })
    });

    if (!tokenRes.ok) {
      reply.code(401);
      return { message: "Nie udało się wymienić kodu OAuth na token Google" };
    }

    const tokenPayload = (await tokenRes.json()) as { access_token?: string };
    if (!tokenPayload.access_token) {
      reply.code(401);
      return { message: "Google nie zwrócił tokenu dostępowego" };
    }

    const userInfoRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: {
        Authorization: `Bearer ${tokenPayload.access_token}`
      }
    });

    if (!userInfoRes.ok) {
      reply.code(401);
      return { message: "Nie udało się pobrać danych konta Google" };
    }

    const googleProfile = (await userInfoRes.json()) as {
      sub?: string;
      email?: string;
      email_verified?: boolean;
    };

    if (!googleProfile.sub || !googleProfile.email || !googleProfile.email_verified) {
      reply.code(400);
      return { message: "Konto Google nie udostępnia zweryfikowanego adresu e-mail" };
    }

    const emailNormalized = normalizeEmail(googleProfile.email);

    const linkedIdentity = await prisma.userIdentity.findUnique({
      where: {
        provider_providerUserId: {
          provider: "GOOGLE",
          providerUserId: googleProfile.sub
        }
      },
      include: { user: true }
    });

    if (linkedIdentity) {
      await ensureDefaultUserData(linkedIdentity.user.id);
      await createSessionAndAccessToken({ app, request, reply, user: linkedIdentity.user });
      return reply.redirect(`${env.webAppUrl}${state.next}`);
    }

    const pending = await prisma.pendingOAuthSignup.create({
      data: {
        provider: "GOOGLE",
        providerUserId: googleProfile.sub,
        email: emailNormalized,
        nonce: state.nonce,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000)
      }
    });

    const pendingToken = await reply.jwtSign(
      {
        kind: "google-pending",
        pendingId: pending.id,
        nonce: pending.nonce,
        next: state.next
      },
      { expiresIn: "15m" }
    );

    const redirectUrl = new URL(env.webAppUrl);
    redirectUrl.searchParams.set("oauth", "google");
    redirectUrl.searchParams.set("pending", pendingToken);
    redirectUrl.searchParams.set("next", state.next);

    return reply.redirect(redirectUrl.toString());
  });

  app.post("/auth/google/complete", async (request, reply) => {
    try {
      const input = parseBody(googleCompleteSchema, request.body);
      const decoded = await app.jwt.verify<{
        kind?: string;
        pendingId?: number;
        nonce?: string;
        next?: string;
      }>(input.pendingToken);

      if (decoded.kind !== "google-pending" || !decoded.pendingId || !decoded.nonce) {
        reply.code(400);
        return { message: "Token dokończenia logowania Google jest nieprawidłowy" };
      }

      const pending = await prisma.pendingOAuthSignup.findUnique({ where: { id: decoded.pendingId } });
      if (!pending || pending.nonce !== decoded.nonce || pending.expiresAt <= new Date()) {
        reply.code(400);
        return { message: "Sesja dokończenia rejestracji Google wygasła" };
      }

      const nickname = normalizeNickname(input.nickname);
      const nicknameNormalized = nickname;
      const emailNormalized = normalizeEmail(pending.email);

      let user = await prisma.user.findUnique({ where: { emailNormalized } });

      if (!user) {
        user = await prisma.user.create({
          data: {
            email: emailNormalized,
            emailNormalized,
            nickname,
            nicknameNormalized,
            passwordHash: null,
            authMethod: "GOOGLE"
          }
        });
      } else {
        user = await prisma.user.update({
          where: { id: user.id },
          data: {
            authMethod: authMethodWithGoogle(user.authMethod)
          }
        });
      }

      await prisma.userIdentity.upsert({
        where: {
          provider_providerUserId: {
            provider: "GOOGLE",
            providerUserId: pending.providerUserId
          }
        },
        create: {
          userId: user.id,
          provider: "GOOGLE",
          providerUserId: pending.providerUserId,
          email: pending.email
        },
        update: {
          userId: user.id,
          email: pending.email
        }
      });

      await prisma.pendingOAuthSignup.delete({ where: { id: pending.id } });
      await ensureDefaultUserData(user.id);

      return createSessionAndAccessToken({ app, request, reply, user });
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawne dane dokończenia logowania Google", issues: error.issues };
      }

      if ((error as { code?: string })?.code === "P2002") {
        reply.code(409);
        return { message: "Nick jest już zajęty" };
      }

      reply.code(400);
      return { message: "Nie udało się dokończyć zakładania konta przez Google" };
    }
  });
}

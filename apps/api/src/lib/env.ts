import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { config as loadEnv } from "dotenv";

const envCandidates = [
  resolve(process.cwd(), ".env"),
  resolve(process.cwd(), "../../.env")
];

for (const envPath of envCandidates) {
  if (existsSync(envPath)) {
    loadEnv({ path: envPath, override: false });
  }
}

const required = ["DATABASE_URL", "JWT_SECRET", "WEB_APP_URL"] as const;

for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Brakuje wymaganej zmiennej środowiskowej: ${key}`);
  }
}

export const env = {
  port: Number(process.env.API_PORT ?? 4000),
  databaseUrl: process.env.DATABASE_URL as string,
  jwtSecret: process.env.JWT_SECRET as string,
  webAppUrl: process.env.WEB_APP_URL as string,
  googleClientId: process.env.GOOGLE_CLIENT_ID,
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET,
  googleRedirectUri: process.env.GOOGLE_REDIRECT_URI,
  accessTokenTtl: process.env.AUTH_ACCESS_TTL ?? "15m",
  refreshTokenDays: Number(process.env.AUTH_REFRESH_DAYS ?? 30)
};

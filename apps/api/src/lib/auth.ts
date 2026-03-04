import { createHash, randomBytes } from "node:crypto";
import { hash, verify } from "@node-rs/argon2";
import { env } from "./env";

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function normalizeNickname(nickname: string): string {
  return nickname.trim().toLowerCase();
}

export async function hashPassword(password: string): Promise<string> {
  return hash(password, {
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
    outputLen: 32
  });
}

export async function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  return verify(passwordHash, password);
}

export function generateRefreshToken(): string {
  return randomBytes(48).toString("base64url");
}

export function hashRefreshToken(refreshToken: string): string {
  return createHash("sha256").update(`${env.jwtSecret}:${refreshToken}`).digest("hex");
}

export function sanitizePanelNextPath(input: string | undefined | null): string {
  if (!input) {
    return "/panel";
  }

  return input.startsWith("/panel") ? input : "/panel";
}

export function buildGoogleOAuthState(next: string): string {
  const nonce = randomBytes(12).toString("base64url");
  return Buffer.from(JSON.stringify({ next, nonce }), "utf8").toString("base64url");
}

export function parseGoogleOAuthState(state: string): { next: string; nonce: string } | null {
  try {
    const payload = JSON.parse(Buffer.from(state, "base64url").toString("utf8")) as {
      next?: unknown;
      nonce?: unknown;
    };

    if (typeof payload.next !== "string" || typeof payload.nonce !== "string") {
      return null;
    }

    return {
      next: sanitizePanelNextPath(payload.next),
      nonce: payload.nonce
    };
  } catch {
    return null;
  }
}

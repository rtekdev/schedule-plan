const apiBase = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const accessTokenKey = "saldia-access-token";

let refreshInFlight: Promise<string | null> | null = null;

export class ApiError extends Error {
  status: number;
  payload: unknown;

  constructor(status: number, message: string, payload: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
  }
}

function readAccessToken() {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(accessTokenKey);
}

export function getAccessToken() {
  return readAccessToken();
}

export function setAccessToken(token: string) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(accessTokenKey, token);
}

export function clearAccessToken() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(accessTokenKey);
}

export function hasAccessToken() {
  return Boolean(readAccessToken());
}

type ParsedApiError = {
  message: string;
  payload: unknown;
};

async function extractApiError(response: Response): Promise<ParsedApiError> {
  const text = await response.text();
  if (!text) return { message: `Żądanie zakończyło się błędem (${response.status})`, payload: null };
  try {
    const parsed = JSON.parse(text) as { message?: string };
    return {
      message:
        typeof parsed.message === "string" && parsed.message.length > 0
          ? parsed.message
          : `Żądanie zakończyło się błędem (${response.status})`,
      payload: parsed
    };
  } catch {
    return { message: text, payload: text };
  }
}

async function doFetch(path: string, init: RequestInit | undefined, token: string | null) {
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  return fetch(`${apiBase}${path}`, {
    ...init,
    headers,
    cache: "no-store",
    credentials: "include"
  });
}

export async function refreshAccessToken() {
  if (refreshInFlight) {
    return refreshInFlight;
  }

  refreshInFlight = (async () => {
    const response = await fetch(`${apiBase}/auth/refresh`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: "{}",
      cache: "no-store",
      credentials: "include"
    });

    if (!response.ok) {
      clearAccessToken();
      return null;
    }

    const payload = (await response.json()) as { accessToken?: string };
    if (!payload.accessToken) {
      clearAccessToken();
      return null;
    }

    setAccessToken(payload.accessToken);
    return payload.accessToken;
  })().finally(() => {
    refreshInFlight = null;
  });

  return refreshInFlight;
}

export async function logoutSession() {
  try {
    await fetch(`${apiBase}/auth/logout`, {
      method: "POST",
      cache: "no-store",
      credentials: "include"
    });
  } finally {
    clearAccessToken();
  }
}

type ApiRequestOptions = {
  retryAuth?: boolean;
};

export async function apiRequest<T>(
  path: string,
  init?: RequestInit,
  options?: ApiRequestOptions
): Promise<T> {
  const retryAuth = options?.retryAuth ?? true;
  let response = await doFetch(path, init, readAccessToken());

  if (
    response.status === 401 &&
    retryAuth &&
    !path.startsWith("/auth/refresh") &&
    !path.startsWith("/auth/login") &&
    !path.startsWith("/auth/register")
  ) {
    const refreshedToken = await refreshAccessToken();
    if (refreshedToken) {
      response = await doFetch(path, init, refreshedToken);
    }
  }

  if (!response.ok) {
    const parsedError = await extractApiError(response);
    throw new ApiError(response.status, parsedError.message, parsedError.payload);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const payload = (await response.json()) as T;
  if (
    typeof payload === "object" &&
    payload !== null &&
    "accessToken" in payload &&
    typeof (payload as { accessToken?: unknown }).accessToken === "string"
  ) {
    setAccessToken((payload as { accessToken: string }).accessToken);
  }

  return payload;
}

export const money = (amountCents: number) =>
  new Intl.NumberFormat("pl-PL", {
    style: "currency",
    currency: "PLN"
  }).format(amountCents / 100);

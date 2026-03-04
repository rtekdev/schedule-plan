import Constants from "expo-constants";
import { Platform } from "react-native";

const processEnv = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;

const defaultBaseUrl = Platform.OS === "android" ? "http://10.0.2.2:4000" : "http://localhost:4000";

const baseUrlRaw =
  processEnv?.EXPO_PUBLIC_API_URL ??
  (Constants.expoConfig?.extra?.apiUrl as string | undefined) ??
  defaultBaseUrl;
const baseUrl = baseUrlRaw.includes("${") ? defaultBaseUrl : baseUrlRaw;

export async function apiRequest<T>(
  path: string,
  token?: string,
  init?: RequestInit
): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      ...init,
      signal: controller.signal,
      headers
    });
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `HTTP ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export function money(amountCents: number): string {
  return new Intl.NumberFormat("pl-PL", {
    style: "currency",
    currency: "PLN"
  }).format(amountCents / 100);
}

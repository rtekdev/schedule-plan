export type ThemePreference = "LIGHT" | "DARK" | "SYSTEM";

export const themeStorageKey = "schedule-theme";

function getSystemMode(): "LIGHT" | "DARK" {
  if (typeof window === "undefined") {
    return "LIGHT";
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "DARK" : "LIGHT";
}

export function resolveTheme(preference: ThemePreference): "LIGHT" | "DARK" {
  return preference === "SYSTEM" ? getSystemMode() : preference;
}

export function applyThemePreference(preference: ThemePreference, persist = true) {
  if (typeof window === "undefined") {
    return;
  }

  const resolved = resolveTheme(preference);
  const root = window.document.documentElement;
  root.classList.toggle("dark", resolved === "DARK");
  root.dataset.theme = preference.toLowerCase();

  if (persist) {
    window.localStorage.setItem(themeStorageKey, preference);
  }
}

export function getStoredThemePreference(): ThemePreference | null {
  if (typeof window === "undefined") {
    return null;
  }

  const value = window.localStorage.getItem(themeStorageKey);
  if (value === "LIGHT" || value === "DARK" || value === "SYSTEM") {
    return value;
  }
  return null;
}

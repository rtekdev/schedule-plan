"use client";

import { useEffect } from "react";
import { apiRequest, hasAccessToken } from "@/components/api";
import { applyThemePreference, getStoredThemePreference, type ThemePreference } from "@/lib/theme";

type ThemeSettingsResponse = {
  themePreference: ThemePreference | null;
};

export function ThemeBootstrap() {
  useEffect(() => {
    const stored = getStoredThemePreference();
    applyThemePreference(stored ?? "SYSTEM", false);

    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystemChange = () => {
      const current = getStoredThemePreference() ?? "SYSTEM";
      if (current === "SYSTEM") {
        applyThemePreference("SYSTEM", false);
      }
    };

    mq.addEventListener("change", onSystemChange);

    if (hasAccessToken()) {
      void apiRequest<ThemeSettingsResponse>("/user-settings")
        .then((settings) => {
          const preference = settings.themePreference ?? stored ?? "SYSTEM";
          applyThemePreference(preference);
        })
        .catch(() => {
          if (!stored) {
            applyThemePreference("SYSTEM", false);
          }
        });
    }

    return () => {
      mq.removeEventListener("change", onSystemChange);
    };
  }, []);

  return null;
}

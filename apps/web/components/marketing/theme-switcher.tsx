"use client";

import { useEffect, useState, type ComponentType } from "react";
import { Laptop, Moon, Sun } from "lucide-react";
import { apiRequest, hasAccessToken } from "@/components/api";
import { applyThemePreference, getStoredThemePreference, type ThemePreference } from "@/lib/theme";

type ThemeOption = {
  value: ThemePreference;
  label: string;
  icon: ComponentType<{ className?: string }>;
};

const options: ThemeOption[] = [
  { value: "LIGHT", label: "Jasny motyw", icon: Sun },
  { value: "DARK", label: "Ciemny motyw", icon: Moon },
  { value: "SYSTEM", label: "Motyw systemowy", icon: Laptop }
];

export function ThemeSwitcher() {
  const [value, setValue] = useState<ThemePreference>("SYSTEM");

  useEffect(() => {
    const stored = getStoredThemePreference() ?? "SYSTEM";
    setValue(stored);
  }, []);

  async function updateTheme(preference: ThemePreference) {
    setValue(preference);
    applyThemePreference(preference);

    if (!hasAccessToken()) {
      return;
    }

    try {
      await apiRequest("/user-settings", {
        method: "PATCH",
        body: JSON.stringify({ themePreference: preference })
      });
    } catch {
      // Local preference is already applied; keep silent on landing.
    }
  }

  return (
    <div className="flex items-center gap-1 rounded-xl border border-border/70 bg-card/75 p-1">
      {options.map((option) => {
        const Icon = option.icon;
        const active = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => updateTheme(option.value)}
            aria-label={option.label}
            title={option.label}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition ${
              active
                ? "bg-foreground text-background"
                : "text-foreground/70 hover:bg-muted/70 hover:text-foreground"
            }`}
          >
            <Icon className="h-4 w-4" />
          </button>
        );
      })}
    </div>
  );
}

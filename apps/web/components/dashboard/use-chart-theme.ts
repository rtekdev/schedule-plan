"use client";

import { useEffect, useMemo, useState } from "react";

type ChartTheme = {
  isDark: boolean;
  axis: string;
  grid: string;
  tooltipBg: string;
  tooltipBorder: string;
  tooltipText: string;
  legend: string;
};

function readDarkMode() {
  if (typeof document === "undefined") {
    return false;
  }
  return document.documentElement.classList.contains("dark");
}

export function useChartTheme(): ChartTheme {
  const [isDark, setIsDark] = useState<boolean>(() => readDarkMode());

  useEffect(() => {
    setIsDark(readDarkMode());
    const root = document.documentElement;
    const observer = new MutationObserver(() => setIsDark(readDarkMode()));
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  return useMemo(
    () =>
      isDark
        ? {
            isDark,
            axis: "#cbd5e1",
            grid: "#334155",
            tooltipBg: "#0f172a",
            tooltipBorder: "#334155",
            tooltipText: "#e2e8f0",
            legend: "#cbd5e1"
          }
        : {
            isDark,
            axis: "#475569",
            grid: "#cbd5e1",
            tooltipBg: "#ffffff",
            tooltipBorder: "#cbd5e1",
            tooltipText: "#0f172a",
            legend: "#334155"
          },
    [isDark]
  );
}

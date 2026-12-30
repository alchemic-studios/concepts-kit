"use client";

import { useEffect, useState } from "react";

export type ResolvedTheme = "light" | "dark";

export interface SiteThemePalette {
  theme: ResolvedTheme;
  isDark: boolean;
  accent: string;
  accentSoft: string;
  pageBg: string;
  cardBg: string;
  subtleBg: string;
  inkPrimary: string;
  inkSecondary: string;
  inkMuted: string;
  borderSubtle: string;
  gridColor: string;
  seriesColors: string[];
}

export function resolveDocumentTheme(): ResolvedTheme {
  if (typeof document === "undefined") return "dark";
  const attr = document.documentElement.dataset.theme;
  if (attr === "light" || attr === "dark") return attr;
  const meta = document
    .querySelector('meta[name="color-scheme"]')
    ?.getAttribute("content");
  if (meta === "light" || meta === "dark") return meta;
  if (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  ) {
    return "dark";
  }
  return "light";
}

export function useResolvedTheme(): ResolvedTheme {
  const [theme, setTheme] = useState<ResolvedTheme>("dark");

  useEffect(() => {
    const sync = () => setTheme(resolveDocumentTheme());
    sync();

    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "data-concepts-site"],
    });

    const headObserver = new MutationObserver(sync);
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      headObserver.observe(meta, {
        attributes: true,
        attributeFilter: ["content"],
      });
    }

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", sync);
    return () => {
      observer.disconnect();
      headObserver.disconnect();
      media.removeEventListener("change", sync);
    };
  }, []);

  return theme;
}

export function useSitePalette(): SiteThemePalette {
  const theme = useResolvedTheme();
  const [accent, setAccent] = useState<string>(
    theme === "dark" ? "#818cf8" : "#4338ca"
  );

  useEffect(() => {
    if (typeof document === "undefined") return;
    const computed = getComputedStyle(document.documentElement);
    const rawAccent = computed.getPropertyValue("--brand-accent").trim();
    if (rawAccent && !rawAccent.startsWith("light-dark")) {
      setAccent(rawAccent);
    } else {
      const site = document.documentElement.dataset.conceptsSite;
      const isDark = theme === "dark";
      const map: Record<string, [string, string]> = {
        hub: ["#4338ca", "#818cf8"],
        robotics: ["#1d4ed8", "#60a5fa"],
        ai: ["#7c3aed", "#a78bfa"],
        agentic: ["#0f766e", "#2dd4bf"],
      };
      const pair = map[site ?? "hub"] ?? map.hub;
      setAccent(isDark ? pair[1] : pair[0]);
    }
  }, [theme]);

  const isDark = theme === "dark";
  return {
    theme,
    isDark,
    accent,
    accentSoft: isDark ? "rgba(129, 140, 248, 0.16)" : "rgba(67, 56, 202, 0.1)",
    pageBg: isDark ? "#0d1015" : "#fafaf7",
    cardBg: isDark ? "#141922" : "#ffffff",
    subtleBg: isDark ? "#1a212d" : "#f3f3ee",
    inkPrimary: isDark ? "#eef1f6" : "#151922",
    inkSecondary: isDark ? "#9aa4b5" : "#475162",
    inkMuted: isDark ? "#7d889b" : "#647082",
    borderSubtle: isDark ? "#242d3d" : "#e4e6eb",
    gridColor: isDark ? "rgba(238, 241, 246, 0.08)" : "rgba(21, 25, 34, 0.08)",
    seriesColors: isDark
      ? [accent, "#38bdf8", "#34d399", "#fbbf24", "#f87171", "#c084fc"]
      : [accent, "#0284c7", "#059669", "#d97706", "#dc2626", "#9333ea"],
  };
}

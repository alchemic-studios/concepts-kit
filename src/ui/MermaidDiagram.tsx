"use client";

import { useEffect, useId, useState } from "react";
import { GitBranch, Maximize2, Minimize2 } from "lucide-react";

export interface MermaidDiagramProps {
  /** Mermaid diagram definition (e.g. `flowchart LR\n  A[Sensor] --> B[Planner]`). */
  chart: string;
  /** Optional heading shown in the card header. */
  title?: string;
  /** Optional caption shown below the rendered SVG. */
  caption?: string;
  /** Allow expanding the diagram into a full-viewport overlay (defaults to true). */
  allowExpand?: boolean;
}

function resolveDocumentTheme(): "light" | "dark" {
  if (typeof document === "undefined") return "dark";
  const attr = document.documentElement.dataset.theme;
  if (attr === "light" || attr === "dark") return attr;
  if (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  ) {
    return "dark";
  }
  return "light";
}

/**
 * Lightweight declarative Mermaid diagram component (`<Mermaid />` / `<FlowDiagram />`).
 * Dynamically loads `mermaid` client-side only when rendered and automatically
 * syncs light/dark theme tokens with `<ThemeToggle />`.
 */
export function MermaidDiagram({
  chart,
  title,
  caption,
  allowExpand = true,
}: MermaidDiagramProps) {
  const reactId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [svg, setSvg] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const sync = () => setTheme(resolveDocumentTheme());
    sync();

    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", sync);
    return () => {
      observer.disconnect();
      media.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    if (!expanded) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [expanded]);

  useEffect(() => {
    let cancelled = false;
    const trimmed = chart.trim();
    if (!trimmed) return;

    async function renderChart() {
      try {
        const mod = await import("mermaid");
        const mermaid = mod.default;
        if (cancelled) return;

        const isDark = theme === "dark";
        const accent =
          getComputedStyle(document.documentElement)
            .getPropertyValue("--brand-accent")
            .trim() || (isDark ? "#818cf8" : "#4338ca");

        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          theme: "base",
          themeVariables: {
            darkMode: isDark,
            background: isDark ? "#141922" : "#ffffff",
            primaryColor: isDark ? "#1e2636" : "#eef2ff",
            primaryTextColor: isDark ? "#eef1f6" : "#151922",
            primaryBorderColor: accent,
            lineColor: isDark ? "#7d889b" : "#647082",
            secondaryColor: isDark ? "#1a212d" : "#f3f3ee",
            tertiaryColor: isDark ? "#11161f" : "#f0f2f6",
            fontFamily:
              "var(--font-geist-sans), system-ui, -apple-system, sans-serif",
            fontSize: "14px",
          },
        });

        const renderId = `concepts-mmd-${reactId}-${Date.now()}`;
        const { svg: renderedSvg } = await mermaid.render(renderId, trimmed);
        if (!cancelled) {
          setSvg(renderedSvg);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to render diagram."
          );
        }
      }
    }

    void renderChart();
    return () => {
      cancelled = true;
    };
  }, [chart, theme, reactId]);

  return (
    <>
      {expanded && (
        <div
          aria-hidden="true"
          onClick={() => setExpanded(false)}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs"
        />
      )}
      <figure
        className={`flex flex-col overflow-hidden border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs ${
          expanded
            ? "fixed inset-3 z-50 m-0 rounded-2xl shadow-2xl sm:inset-6"
            : "my-7 rounded-2xl"
        }`}
      >
        {(title || allowExpand) && (
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/55 px-4 py-2.5 sm:px-5">
            <span className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-primary)] sm:text-sm">
              <GitBranch
                className="h-3.5 w-3.5 text-[var(--brand-accent)]"
                aria-hidden="true"
              />
              <span>{title ?? "Architecture Diagram"}</span>
            </span>
            {allowExpand && (
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                aria-label={expanded ? "Collapse diagram" : "Expand diagram"}
                className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--brand-accent)] hover:text-[var(--brand-accent)]"
              >
                {expanded ? (
                  <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            )}
          </div>
        )}

        <div
          className={`overflow-x-auto p-4 sm:p-6 ${
            expanded ? "flex min-h-0 flex-1 items-center justify-center" : ""
          }`}
        >
          {error ? (
            <div className="space-y-2 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 font-mono text-xs text-[var(--ink-primary)]">
              <p className="m-0 font-semibold">Diagram syntax error</p>
              <pre className="m-0 whitespace-pre-wrap text-[11px] opacity-85">
                {error}
              </pre>
            </div>
          ) : svg ? (
            <div
              className="flex justify-center [&_svg]:h-auto [&_svg]:max-w-full"
              dangerouslySetInnerHTML={{ __html: svg }}
            />
          ) : (
            <div className="flex min-h-32 items-center justify-center font-mono text-xs text-[var(--ink-muted)]">
              Rendering diagram…
            </div>
          )}
        </div>

        {caption && !expanded && (
          <figcaption className="border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)]/60 px-4 py-2.5 text-xs text-[var(--ink-muted)] sm:px-5">
            {caption}
          </figcaption>
        )}
      </figure>
    </>
  );
}

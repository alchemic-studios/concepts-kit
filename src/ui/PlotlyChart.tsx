"use client";

import { useEffect, useRef, useState } from "react";
import type {
  PlotlyConfig,
  PlotlyLayout,
  PlotlyTrace,
} from "plotly.js-basic-dist-min";
import { useSitePalette } from "./theme";

export interface PlotlyChartProps {
  data: PlotlyTrace[];
  layout?: PlotlyLayout;
  config?: PlotlyConfig;
  height?: number;
  className?: string;
  ariaLabel?: string;
}

/**
 * Lazy-loaded, theme-synced MIT Plotly wrapper (`plotly.js-basic-dist-min`).
 * Only loads the Plotly bundle client-side when the chart enters the viewport.
 */
export function PlotlyChart({
  data,
  layout,
  config,
  height = 340,
  className = "",
  ariaLabel = "Interactive chart",
}: PlotlyChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">(
    "idle"
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const palette = useSitePalette();

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    const el = containerRef.current;
    if (!el) return;

    let cancelled = false;
    let plotlyRef: typeof import("plotly.js-basic-dist-min").default | null =
      null;

    async function renderPlot() {
      setStatus((prev) => (prev === "ready" ? "ready" : "loading"));
      try {
        const mod = await import("plotly.js-basic-dist-min");
        const Plotly = mod.default;
        plotlyRef = Plotly;
        if (cancelled || !containerRef.current) return;

        const mergedLayout: PlotlyLayout = {
          autosize: true,
          height,
          paper_bgcolor: "rgba(0,0,0,0)",
          plot_bgcolor: "rgba(0,0,0,0)",
          font: {
            family:
              "var(--font-geist-sans), system-ui, -apple-system, sans-serif",
            size: 12,
            color: palette.inkSecondary,
          },
          margin: { l: 52, r: 20, t: 24, b: 44 },
          colorway: palette.seriesColors,
          hoverlabel: {
            bgcolor: palette.cardBg,
            bordercolor: palette.borderSubtle,
            font: { color: palette.inkPrimary, size: 12 },
          },
          legend: {
            orientation: "h",
            yanchor: "bottom",
            y: 1.02,
            xanchor: "left",
            x: 0,
            font: { color: palette.inkSecondary, size: 11 },
          },
          ...layout,
          xaxis: {
            gridcolor: palette.gridColor,
            zerolinecolor: palette.borderSubtle,
            linecolor: palette.borderSubtle,
            tickfont: { color: palette.inkMuted, size: 11 },
            ...(layout?.xaxis ?? {}),
          },
          yaxis: {
            gridcolor: palette.gridColor,
            zerolinecolor: palette.borderSubtle,
            linecolor: palette.borderSubtle,
            tickfont: { color: palette.inkMuted, size: 11 },
            ...(layout?.yaxis ?? {}),
          },
        };

        const mergedConfig: PlotlyConfig = {
          responsive: true,
          displaylogo: false,
          displayModeBar: "hover",
          modeBarButtonsToRemove: ["lasso2d", "select2d", "sendDataToCloud"],
          ...config,
        };

        await Plotly.react(
          containerRef.current,
          data,
          mergedLayout,
          mergedConfig
        );

        if (!cancelled) {
          setStatus("ready");
          setErrorMsg(null);
        }
      } catch (err) {
        if (!cancelled) {
          setStatus("error");
          setErrorMsg(
            err instanceof Error ? err.message : "Failed to render chart"
          );
        }
      }
    }

    renderPlot();

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            if (plotlyRef?.Plots && containerRef.current) {
              plotlyRef.Plots.resize(containerRef.current);
            }
          })
        : null;
    if (resizeObserver && el) resizeObserver.observe(el);

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
    };
  }, [visible, data, layout, config, height, palette]);

  useEffect(() => {
    const el = containerRef.current;
    return () => {
      if (!el) return;
      import("plotly.js-basic-dist-min")
        .then((mod) => mod.default.purge(el))
        .catch(() => {});
    };
  }, []);

  return (
    <div
      className={`relative w-full ${className}`}
      style={{ minHeight: height }}
      role="img"
      aria-label={ariaLabel}
    >
      {status === "error" && (
        <div className="flex h-full min-h-40 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-600 dark:text-amber-300">
          {errorMsg ?? "Unable to render interactive chart."}
        </div>
      )}
      {status !== "ready" && status !== "error" && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-xl bg-[var(--surface-subtle)]/40 font-mono text-xs text-[var(--ink-muted)]">
          Loading interactive chart…
        </div>
      )}
      <div ref={containerRef} className="w-full" />
    </div>
  );
}

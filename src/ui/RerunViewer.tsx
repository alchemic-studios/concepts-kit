"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Box, Maximize2, Minimize2, Play } from "lucide-react";
import { RuntimeBadge } from "./RuntimeBadge";

export type RerunPanelState = "hidden" | "collapsed" | "expanded";
export type RerunAutoLoadMode = boolean | "visible";

export interface RerunViewerProps {
  /**
   * One or more `.rrd` recording URLs (or `.rbl` blueprint URLs).
   * Supports absolute URLs (e.g. `https://.../*.rrd`) as well as site-relative
   * paths served from `public/` (e.g. `/recordings/lidar-scan.rrd`).
   */
  src?: string | string[];
  /** Alias for `src` for convenience in MDX. */
  url?: string | string[];
  /** Optional `.rbl` blueprint URL loaded alongside `src`. */
  blueprint?: string;
  /** Heading displayed in the card header. */
  title?: string;
  /** Optional subtitle explaining what to inspect or scrub in the viewer. */
  description?: string;
  /** Optional editorial caption rendered beneath the viewport. */
  caption?: string;
  /** Desktop viewer height in pixels or any valid CSS length (defaults to 560). */
  height?: number | string;
  /** Mobile (`< 640px`) viewer height in pixels or CSS length (defaults to 380). */
  mobileHeight?: number | string;
  /**
   * Controls when the WebAssembly viewer boots automatically:
   * - `"visible"` *(default)*: Auto-loads via `IntersectionObserver` as soon as
   *   the card scrolls near the viewport (zero click required, no above-the-fold stall).
   * - `true`: Auto-loads immediately on mount even if far below the fold.
   * - `false`: Waits for a click on "Load Rerun WASM Viewer".
   */
  autoLoad?: RerunAutoLoadMode;
  /**
   * Color theme passed to the Rerun WASM viewer.
   * `"auto"` (default) syncs with the site's light/dark theme toggle.
   */
  theme?: "auto" | "light" | "dark";
  /** Initial state of Rerun's top bar (`"hidden" | "collapsed" | "expanded"`). */
  topPanel?: RerunPanelState;
  /** Initial state of Rerun's left blueprint panel (defaults to `"collapsed"` on desktop, `"hidden"` on mobile). */
  blueprintPanel?: RerunPanelState;
  /** Initial state of Rerun's right selection panel (defaults to `"collapsed"` on desktop, `"hidden"` on mobile). */
  selectionPanel?: RerunPanelState;
  /** Initial state of Rerun's bottom timeline panel. */
  timePanel?: RerunPanelState;
  /** Hides Rerun's default welcome screen (defaults to true). */
  hideWelcomeScreen?: boolean;
  /** Optional WebGPU / WebGL backend override (`"webgpu" | "webgl"`). */
  renderer?: "webgl" | "webgpu";
  /** Optional memory limit for the WASM viewer (e.g. `"512MiB"` or `"25%"`). */
  memoryLimit?: string;
  /**
   * Optional base URL serving `re_viewer_bg.wasm` (e.g. a CDN or Rerun host).
   * Omit to use the self-hosted WebAssembly binary bundled with `@rerun-io/web-viewer`.
   */
  wasmBaseUrl?: string;
  /**
   * Legacy alias for `autoLoad={false}` — when `true`, waits for a click
   * before booting the WebAssembly viewer.
   */
  deferLoad?: boolean;
  /**
   * External link for the "Open" button in the header; defaults to `false` (hidden)
   * so embeds blend seamlessly into articles. Pass a URL or `"auto"` to show it.
   */
  openUrl?: string | boolean;
  /** Shows the "Rerun WASM" runtime badge in the header (defaults to false). */
  showRuntimeBadge?: boolean;
  /** Shows a fullscreen expand/collapse button in the header (defaults to true). */
  allowFullscreen?: boolean;
}

function normalizeUrlList(input?: string | string[]): string[] {
  if (!input) return [];
  return (Array.isArray(input) ? input : [input])
    .map((item) => item.trim())
    .filter(Boolean);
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

function resolveSourceUrl(raw: string, origin: string): string {
  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(raw)) {
    return raw;
  }
  const basePath =
    (typeof process !== "undefined" && process.env.NEXT_PUBLIC_BASE_PATH) || "";
  const normalizedPath = raw.startsWith("/") ? raw : `/${raw}`;
  const prefixed =
    basePath && !normalizedPath.startsWith(`${basePath}/`)
      ? `${basePath}${normalizedPath}`
      : normalizedPath;
  return origin ? `${origin}${prefixed}` : prefixed;
}

function buildStandaloneRerunUrl(
  sources: string[],
  theme: "light" | "dark"
): string {
  const params = new URLSearchParams();
  for (const source of sources) {
    params.append("url", source);
  }
  params.set("theme", theme);
  params.set("analytics", "off");
  params.set("hide_welcome_screen", "1");
  return `https://app.rerun.io/version/latest/?${params.toString()}`;
}

/**
 * Editorial MDX component that mounts Rerun's native WebAssembly Web Viewer
 * (`@rerun-io/web-viewer`) directly onto a WebGPU/WebGL `<canvas>` inside a
 * Concepts card — with viewport auto-loading (`autoLoad="visible"`), mobile-first
 * sizing/panel collapse, and zero cross-origin iframe overhead.
 */
export function RerunViewer({
  src,
  url,
  blueprint,
  title = "Interactive Rerun Viewer",
  description,
  caption,
  height = 560,
  mobileHeight = 380,
  autoLoad,
  theme = "auto",
  topPanel = "hidden",
  blueprintPanel = "collapsed",
  selectionPanel = "collapsed",
  timePanel,
  hideWelcomeScreen = true,
  renderer,
  memoryLimit,
  wasmBaseUrl,
  deferLoad = false,
  openUrl = false,
  showRuntimeBadge = false,
  allowFullscreen = true,
}: RerunViewerProps) {
  const effectiveAutoLoad: RerunAutoLoadMode =
    autoLoad !== undefined ? autoLoad : deferLoad ? false : "visible";

  const cardRef = useRef<HTMLElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [origin, setOrigin] = useState<string>("");
  const [mounted, setMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [activated, setActivated] = useState(effectiveAutoLoad === true);
  const [viewerReady, setViewerReady] = useState(false);
  const [viewerError, setViewerError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">(
    theme === "auto" ? "dark" : theme
  );

  useEffect(() => {
    setMounted(true);
    setOrigin(window.location.origin);

    const mobileMedia = window.matchMedia("(max-width: 639px)");
    const syncMobile = () => setIsMobile(mobileMedia.matches);
    syncMobile();
    mobileMedia.addEventListener("change", syncMobile);

    if (theme !== "auto") {
      setResolvedTheme(theme);
      return () => {
        mobileMedia.removeEventListener("change", syncMobile);
      };
    }

    const syncTheme = () => setResolvedTheme(resolveDocumentTheme());
    syncTheme();

    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    const colorMedia = window.matchMedia("(prefers-color-scheme: dark)");
    colorMedia.addEventListener("change", syncTheme);

    return () => {
      mobileMedia.removeEventListener("change", syncMobile);
      observer.disconnect();
      colorMedia.removeEventListener("change", syncTheme);
    };
  }, [theme]);

  // Auto-load when scrolling near the viewport (`autoLoad="visible"`)
  useEffect(() => {
    if (!mounted || activated) return;
    if (effectiveAutoLoad === true) {
      setActivated(true);
      return;
    }
    if (effectiveAutoLoad !== "visible") return;

    const target = cardRef.current;
    if (!target || typeof IntersectionObserver === "undefined") {
      setActivated(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setActivated(true);
          observer.disconnect();
        }
      },
      { rootMargin: "320px 0px", threshold: 0.01 }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [mounted, activated, effectiveAutoLoad]);

  useEffect(() => {
    if (!expanded) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setExpanded(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [expanded]);

  const rawSources = useMemo(() => {
    const list = [...normalizeUrlList(src), ...normalizeUrlList(url)];
    if (blueprint && blueprint.trim()) {
      list.push(blueprint.trim());
    }
    return list;
  }, [src, url, blueprint]);

  const resolvedSources = useMemo(
    () => rawSources.map((item) => resolveSourceUrl(item, origin)),
    [rawSources, origin]
  );

  const sourcesKey = useMemo(() => resolvedSources.join("|"), [resolvedSources]);

  const effectiveTopPanel: RerunPanelState | undefined =
    topPanel ?? (isMobile && !expanded ? "collapsed" : undefined);
  const effectiveBlueprintPanel: RerunPanelState =
    isMobile && !expanded ? "hidden" : blueprintPanel;
  const effectiveSelectionPanel: RerunPanelState =
    isMobile && !expanded ? "hidden" : selectionPanel;
  const effectiveTimePanel: RerunPanelState | undefined =
    timePanel ?? (isMobile && !expanded ? "collapsed" : undefined);

  useEffect(() => {
    if (!mounted || !activated || resolvedSources.length === 0) return;
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let viewerInstance: { stop: () => void } | null = null;

    setViewerReady(false);
    setViewerError(null);
    container.innerHTML = "";

    const panelStateOverrides: Partial<
      Record<"top" | "blueprint" | "selection" | "time", RerunPanelState>
    > = {};
    if (effectiveTopPanel) panelStateOverrides.top = effectiveTopPanel;
    if (effectiveBlueprintPanel) {
      panelStateOverrides.blueprint = effectiveBlueprintPanel;
    }
    if (effectiveSelectionPanel) {
      panelStateOverrides.selection = effectiveSelectionPanel;
    }
    if (effectiveTimePanel) panelStateOverrides.time = effectiveTimePanel;

    async function bootViewer() {
      try {
        const { WebViewer } = await import("@rerun-io/web-viewer");
        if (cancelled || !containerRef.current) return;

        const viewer = new WebViewer();
        viewerInstance = viewer;

        const startOptions: Record<string, unknown> = {
          width: "100%",
          height: "100%",
          hideWelcomeScreen,
          theme: resolvedTheme,
          analytics: "off",
          checkForUpdatesOnStartup: false,
          allowFullscreen: false,
          notebook: true,
        };

        if (renderer) {
          startOptions.renderBackend = renderer;
        }
        if (memoryLimit) {
          startOptions.memoryLimit = memoryLimit;
        }
        if (wasmBaseUrl) {
          startOptions.baseUrl = wasmBaseUrl;
        }

        const rrdArg =
          resolvedSources.length === 1 ? resolvedSources[0] : resolvedSources;

        await viewer.start(rrdArg, containerRef.current, startOptions);

        if (cancelled) {
          viewer.stop();
          return;
        }

        for (const [panel, state] of Object.entries(panelStateOverrides)) {
          if (state) {
            try {
              viewer.overridePanelState(
                panel as "top" | "blueprint" | "selection" | "time",
                state
              );
            } catch {
              // Panel overrides are best-effort if blueprint locks them
            }
          }
        }

        setViewerReady(true);
      } catch (err) {
        if (!cancelled) {
          const message =
            err instanceof Error
              ? err.message
              : "Failed to start Rerun WASM viewer.";
          setViewerError(message);
        }
      }
    }

    void bootViewer();

    return () => {
      cancelled = true;
      if (viewerInstance) {
        try {
          viewerInstance.stop();
        } catch {
          // Ignore teardown errors on unmount
        }
        viewerInstance = null;
      }
      if (containerRef.current) {
        containerRef.current.innerHTML = "";
      }
    };
  }, [
    mounted,
    activated,
    sourcesKey,
    resolvedTheme,
    effectiveTopPanel,
    effectiveBlueprintPanel,
    effectiveSelectionPanel,
    effectiveTimePanel,
    hideWelcomeScreen,
    renderer,
    memoryLimit,
    wasmBaseUrl,
  ]);

  const standaloneHref = useMemo(() => {
    if (!openUrl) return "";
    if (typeof openUrl === "string" && openUrl !== "auto") return openUrl;
    if (!mounted || resolvedSources.length === 0) return "";
    return buildStandaloneRerunUrl(resolvedSources, resolvedTheme);
  }, [openUrl, mounted, resolvedSources, resolvedTheme]);

  const activeHeight = isMobile ? mobileHeight : height;
  const resolvedHeight =
    typeof activeHeight === "number" ? `${activeHeight}px` : activeHeight;

  const handleToggleFullscreen = () => {
    setExpanded((prev) => !prev);
  };

  return (
    <>
      {expanded && (
        <div
          aria-hidden="true"
          onClick={() => setExpanded(false)}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs"
        />
      )}
      <section
        ref={cardRef}
        data-rerun-autoload={String(effectiveAutoLoad)}
        data-rerun-mobile={isMobile ? "true" : "false"}
        className={`flex flex-col overflow-hidden border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs ${
          expanded
            ? "fixed inset-2 z-50 m-0 rounded-2xl shadow-2xl sm:inset-4"
            : "my-6 rounded-2xl sm:my-8"
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2.5 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/55 px-4 py-3 sm:gap-3 sm:px-6 sm:py-4">
          <div className="min-w-0 flex-1 space-y-1">
            <h3 className="m-0 text-sm font-semibold text-[var(--ink-primary)] sm:text-base">
              {title}
            </h3>
            {description && (
              <p className="m-0 text-xs leading-relaxed text-[var(--ink-secondary)]">
                {description}
              </p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {showRuntimeBadge && (
              <RuntimeBadge runtime="rerun" live={activated && !viewerError} />
            )}
            {allowFullscreen && mounted && (
              <button
                type="button"
                onClick={handleToggleFullscreen}
                title={expanded ? "Exit fullscreen" : "Expand viewer"}
                aria-label={expanded ? "Exit fullscreen" : "Expand viewer"}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--brand-accent)] hover:text-[var(--brand-accent)] sm:h-7 sm:w-7"
              >
                {expanded ? (
                  <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            )}
            {standaloneHref && (
              <a
                href={standaloneHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 font-mono text-[11px] font-medium text-[var(--ink-secondary)] no-underline transition-colors hover:border-[var(--brand-accent)] hover:text-[var(--brand-accent)] sm:h-7"
              >
                <span>Open</span>
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>

        <div
          className={`relative w-full overflow-hidden bg-[var(--surface-page)] ${
            expanded ? "min-h-0 flex-1" : ""
          }`}
          style={
            expanded
              ? undefined
              : {
                  height: resolvedHeight,
                  maxHeight: isMobile ? "66svh" : undefined,
                }
          }
        >
          {rawSources.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-xs text-[var(--ink-muted)]">
              <Box className="h-6 w-6 opacity-60" aria-hidden="true" />
              <p className="m-0 font-mono">
                Provide a <code>src</code> prop pointing to a <code>.rrd</code>{" "}
                recording.
              </p>
            </div>
          ) : !activated ? (
            <div className="bg-engineering-grid flex h-full flex-col items-center justify-center gap-4 p-5 text-center sm:p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--brand-accent)] shadow-xs">
                <Box className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="max-w-md space-y-1">
                <p className="m-0 text-sm font-semibold text-[var(--ink-primary)]">
                  {effectiveAutoLoad === "visible"
                    ? "Preparing 3D & Timeline Viewer…"
                    : "Interactive 3D & Timeline Recording"}
                </p>
                <p className="m-0 text-xs text-[var(--ink-secondary)]">
                  Starts the in-browser Rerun WebAssembly viewer to scrub
                  timelines, orbit 3D views, and inspect logged tensors or
                  sensor streams.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivated(true)}
                className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[var(--brand-accent)] px-4 py-2 font-mono text-xs font-medium text-white shadow-xs transition-opacity hover:opacity-90"
              >
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>Load Rerun WASM Viewer</span>
              </button>
            </div>
          ) : (
            <>
              <div
                ref={containerRef}
                data-rerun-ready={viewerReady ? "true" : "false"}
                className="relative h-full w-full"
              />
              {viewerError && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[var(--surface-page)]/95 p-6 text-center">
                  <p className="m-0 text-sm font-semibold text-[var(--ink-primary)]">
                    Unable to start Rerun WASM viewer
                  </p>
                  <p className="m-0 max-w-md font-mono text-xs text-[var(--ink-muted)]">
                    {viewerError}
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {(caption || isMobile) && !expanded && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)]/60 px-4 py-2 text-xs text-[var(--ink-muted)] sm:px-6 sm:py-2.5">
            {caption ? <span>{caption}</span> : <span />}
            {isMobile && (
              <span className="font-mono text-[10px] opacity-80">
                Pinch/drag to orbit · tap expand for full view
              </span>
            )}
          </div>
        )}
      </section>
    </>
  );
}

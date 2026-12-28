import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { RuntimeBadge } from "./RuntimeBadge";

export interface MarimoSectionProps {
  /** Heading displayed at the top of the reactive marimo notebook section */
  title?: string;
  /** Optional subtitle explaining what to explore or tweak in the cells */
  description?: string;
  /** Marks the runtime pill as live (defaults to true) */
  live?: boolean;
  /** Fenced `python marimo` / `sql marimo` / `markdown marimo` cells and prose */
  children: ReactNode;
}

/**
 * Editorial MDX section wrapper for grouping one or more live reactive marimo cells.
 * All marimo cells across an MDX page share a single reactive Python namespace in Pyodide.
 */
export function MarimoSection({
  title = "Interactive marimo Notebook",
  description,
  live = true,
  children,
}: MarimoSectionProps) {
  return (
    <section className="concepts-marimo-section my-6 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs sm:my-8">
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
        <RuntimeBadge runtime="marimo" live={live} />
      </div>
      <div className="space-y-4 p-4 sm:p-6">{children}</div>
    </section>
  );
}

export interface MarimoEmbedProps {
  /** URL of a hosted marimo notebook/app (e.g. marimo.app / molab) or local WASM HTML export */
  src: string;
  /** Card title */
  title?: string;
  /** Optional context shown under the title */
  description?: string;
  /** Embed iframe height in pixels or CSS value (defaults to 540) */
  height?: number | string;
  /** External link URL for "Open notebook" button; set `false` to hide (defaults to `src`) */
  openUrl?: string | false;
}

/**
 * Standalone MDX component for embedding a hosted or static-exported marimo
 * WebAssembly notebook inside a Concepts card.
 */
export function MarimoEmbed({
  src,
  title = "marimo Python Notebook",
  description,
  height = 540,
  openUrl,
}: MarimoEmbedProps) {
  const externalHref = openUrl === undefined ? src : openUrl;
  const resolvedHeight = typeof height === "number" ? `${height}px` : height;

  return (
    <section className="my-6 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs sm:my-8">
      <div className="flex flex-wrap items-start justify-between gap-2.5 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/55 px-4 py-3 sm:gap-3 sm:px-6 sm:py-4">
        <div className="space-y-1">
          <h3 className="m-0 text-sm font-semibold text-[var(--ink-primary)] sm:text-base">
            {title}
          </h3>
          {description && (
            <p className="m-0 text-xs leading-relaxed text-[var(--ink-secondary)]">
              {description}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2.5">
          <RuntimeBadge runtime="marimo" live />
          {externalHref && (
            <a
              href={externalHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--ink-secondary)] no-underline transition-colors hover:border-[var(--brand-accent)] hover:text-[var(--brand-accent)]"
            >
              <span>Open</span>
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>

      <div className="bg-[var(--surface-page)]">
        <iframe
          src={src}
          title={title}
          loading="lazy"
          style={{ height: resolvedHeight }}
          className="block w-full border-0"
          sandbox="allow-scripts allow-same-origin allow-downloads allow-popups allow-forms"
        />
      </div>
    </section>
  );
}

import type { ReactNode } from "react";
import {
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  Code2,
  Film,
  Minus,
} from "lucide-react";

/* ============================================================================
 * Derivation / DeepDive — Collapsible accessible proof & deep-dive accordion
 * ========================================================================== */

export interface DerivationProps {
  /** Accordion heading (e.g. "Why Var(q · k) = d_k (Full Proof)"). */
  title: string;
  /** Optional pill label on the right (defaults to "Derivation"). */
  badge?: string;
  /** Expand by default (defaults to false). */
  defaultOpen?: boolean;
  children: ReactNode;
}

export function Derivation({
  title,
  badge = "Derivation",
  defaultOpen = false,
  children,
}: DerivationProps) {
  return (
    <div className="course-accordion my-6">
      <details
        open={defaultOpen}
        className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs"
      >
        <summary className="flex min-h-12 items-center justify-between gap-3 bg-[var(--surface-subtle)]/55 px-4 py-3 text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-subtle)] sm:px-5">
          <span className="flex min-w-0 items-center gap-2.5">
            <ChevronDown
              className="accordion-chevron h-4 w-4 shrink-0 text-[var(--brand-accent)]"
              aria-hidden="true"
            />
            <span className="truncate sm:whitespace-normal">{title}</span>
          </span>
          {badge && (
            <span className="shrink-0 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[var(--ink-muted)]">
              {badge}
            </span>
          )}
        </summary>
        <div className="space-y-3 border-t border-[var(--border-subtle)] px-4 py-4 text-sm leading-relaxed text-[var(--ink-secondary)] sm:px-5 sm:py-5">
          {children}
        </div>
      </details>
    </div>
  );
}

export function DeepDive({
  badge = "Deep Dive",
  ...props
}: DerivationProps) {
  return <Derivation badge={badge} {...props} />;
}

/* ============================================================================
 * PaperCard — Editorial reference card for primary research papers
 * ========================================================================== */

export interface PaperCardProps {
  title: string;
  authors: string;
  year: number | string;
  venue?: string;
  url: string;
  codeUrl?: string;
  takeaway?: string;
  tags?: string[];
}

export function PaperCard({
  title,
  authors,
  year,
  venue,
  url,
  codeUrl,
  takeaway,
  tags,
}: PaperCardProps) {
  return (
    <aside className="my-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[var(--brand-accent)]">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>PAPER</span>
            <span aria-hidden="true">·</span>
            <span>{year}</span>
            {venue && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[var(--ink-muted)]">{venue}</span>
              </>
            )}
          </div>
          <h4 className="m-0 text-base font-semibold tracking-tight text-[var(--ink-primary)]">
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="!text-[var(--ink-primary)] !no-underline hover:!text-[var(--brand-accent)]"
            >
              {title}
            </a>
          </h4>
          <p className="m-0 text-xs text-[var(--ink-muted)]">{authors}</p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-8 items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-1 font-mono text-[11px] font-medium !text-[var(--ink-primary)] !no-underline transition-colors hover:border-[var(--brand-accent)] hover:!text-[var(--brand-accent)]"
          >
            <span>Read Paper</span>
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </a>
          {codeUrl && (
            <a
              href={codeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-8 items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-1 font-mono text-[11px] font-medium !text-[var(--ink-secondary)] !no-underline transition-colors hover:border-[var(--brand-accent)] hover:!text-[var(--brand-accent)]"
            >
              <Code2 className="h-3 w-3" aria-hidden="true" />
              <span>Code</span>
            </a>
          )}
        </div>
      </div>

      {takeaway && (
        <p className="mt-3 mb-0 border-t border-[var(--border-subtle)] pt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
          {takeaway}
        </p>
      )}

      {tags && tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-[10px] text-[var(--ink-muted)]"
            >
              {tag}
            </span>
          ))}
        </div>
      )}
    </aside>
  );
}

/* ============================================================================
 * MetricGrid & MetricCard — Systems & Wallet Reality Check KPI cards
 * ========================================================================== */

export type MetricTone = "default" | "accent" | "good" | "warning";

export interface MetricItem {
  label: string;
  value: string;
  detail?: string;
  tone?: MetricTone;
}

const METRIC_TONE_STYLES: Record<MetricTone, string> = {
  default: "text-[var(--ink-primary)]",
  accent: "text-[var(--brand-accent)]",
  good: "text-emerald-600 dark:text-emerald-400",
  warning: "text-amber-600 dark:text-amber-400",
};

export function MetricCard({
  label,
  value,
  detail,
  tone = "default",
}: MetricItem) {
  return (
    <div className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs">
      <p className="m-0 font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--ink-muted)]">
        {label}
      </p>
      <p
        className={`mt-2 mb-0 font-mono text-xl font-bold tracking-tight sm:text-2xl ${METRIC_TONE_STYLES[tone]}`}
      >
        {value}
      </p>
      {detail && (
        <p className="mt-1.5 mb-0 text-xs leading-snug text-[var(--ink-secondary)]">
          {detail}
        </p>
      )}
    </div>
  );
}

export interface MetricGridProps {
  /** Optional heading above the KPI cards. */
  title?: string;
  /** Optional caption underneath. */
  caption?: string;
  /** Number of columns on desktop (`2`, `3`, or `4`, defaults to `3`). */
  columns?: 2 | 3 | 4;
  /** Declarative metric array (alternative to passing `<MetricCard>` children). */
  items?: MetricItem[];
  children?: ReactNode;
}

const GRID_COL_CLASSES: Record<2 | 3 | 4, string> = {
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
};

export function MetricGrid({
  title,
  caption,
  columns = 3,
  items,
  children,
}: MetricGridProps) {
  return (
    <section className="my-7 space-y-3">
      {title && (
        <h4 className="m-0 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
          {title}
        </h4>
      )}
      <div className={`grid gap-3 ${GRID_COL_CLASSES[columns]}`}>
        {items
          ? items.map((item) => <MetricCard key={item.label} {...item} />)
          : children}
      </div>
      {caption && (
        <p className="m-0 text-xs text-[var(--ink-muted)]">{caption}</p>
      )}
    </section>
  );
}

/* ============================================================================
 * Compare & ComparePane — Side-by-side desktop / stacked mobile trade-off cards
 * ========================================================================== */

export interface ComparePaneData {
  title: string;
  badge?: string;
  summary?: string;
  pros?: string[];
  cons?: string[];
  tone?: "default" | "accent" | "warning";
}

export interface ComparePaneProps extends ComparePaneData {
  children?: ReactNode;
}

export function ComparePane({
  title,
  badge,
  summary,
  pros,
  cons,
  tone = "default",
  children,
}: ComparePaneProps) {
  const borderClass =
    tone === "accent"
      ? "border-[var(--brand-accent)]/45"
      : tone === "warning"
        ? "border-amber-500/40"
        : "border-[var(--border-subtle)]";

  return (
    <div
      className={`flex flex-col rounded-2xl border bg-[var(--surface-card)] p-4 shadow-xs sm:p-5 ${borderClass}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <h4 className="m-0 text-sm font-semibold text-[var(--ink-primary)] sm:text-base">
          {title}
        </h4>
        {badge && (
          <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--brand-accent-soft)] px-2.5 py-0.5 font-mono text-[10px] font-medium text-[var(--brand-accent)]">
            {badge}
          </span>
        )}
      </div>

      {summary && (
        <p className="mt-3 mb-0 text-sm leading-relaxed text-[var(--ink-secondary)]">
          {summary}
        </p>
      )}

      {pros && pros.length > 0 && (
        <div role="list" className="mt-3 space-y-1.5 text-xs text-[var(--ink-secondary)]">
          {pros.map((item) => (
            <div role="listitem" key={item} className="flex items-start gap-2">
              <Check
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500"
                aria-hidden="true"
              />
              <span>{item}</span>
            </div>
          ))}
        </div>
      )}

      {cons && cons.length > 0 && (
        <div role="list" className="mt-3 space-y-1.5 text-xs text-[var(--ink-secondary)]">
          {cons.map((item) => (
            <div role="listitem" key={item} className="flex items-start gap-2">
              <Minus
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500"
                aria-hidden="true"
              />
              <span>{item}</span>
            </div>
          ))}
        </div>
      )}

      {children && (
        <div className="mt-3 space-y-2 text-sm text-[var(--ink-secondary)]">
          {children}
        </div>
      )}
    </div>
  );
}

export interface CompareProps {
  title?: string;
  left?: ComparePaneData;
  right?: ComparePaneData;
  caption?: string;
  children?: ReactNode;
}

export function Compare({
  title,
  left,
  right,
  caption,
  children,
}: CompareProps) {
  return (
    <section className="my-7 space-y-3">
      {title && (
        <h4 className="m-0 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
          {title}
        </h4>
      )}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {left && <ComparePane {...left} />}
        {right && <ComparePane {...right} />}
        {children}
      </div>
      {caption && (
        <p className="m-0 text-xs text-[var(--ink-muted)]">{caption}</p>
      )}
    </section>
  );
}

/* ============================================================================
 * VideoClip / ShortEmbed — Drop concepts-video MP4s or Shorts into MDX
 * ========================================================================== */

export interface VideoClipProps {
  /** Video URL (e.g. `"/videos/sqrt-dk-short.mp4"` or external HTTPS `.mp4`). */
  src: string;
  /** Optional poster image shown before playback. */
  poster?: string;
  /** Optional card title. */
  title?: string;
  /** Optional caption shown beneath the player. */
  caption?: string;
  /** Aspect layout preset (`"16/9"` default, `"9/16"` centers a vertical Short cleanly, or `"auto"`). */
  aspect?: "16/9" | "9/16" | "auto";
  /** Loop playback (defaults to true). */
  loop?: boolean;
  /** Mute audio (defaults to true when autoPlay is enabled). */
  muted?: boolean;
  /** Autoplay when loaded (defaults to false). */
  autoPlay?: boolean;
  /** Show native playback controls (defaults to true). */
  controls?: boolean;
}

export function VideoClip({
  src,
  poster,
  title,
  caption,
  aspect = "16/9",
  loop = true,
  muted,
  autoPlay = false,
  controls = true,
}: VideoClipProps) {
  const isVertical = aspect === "9/16";
  const resolvedMuted = muted ?? autoPlay;

  return (
    <figure className="my-7 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs">
      {title && (
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/55 px-4 py-3 sm:px-5">
          <span className="flex items-center gap-2 text-sm font-semibold text-[var(--ink-primary)]">
            <Film
              className="h-4 w-4 text-[var(--brand-accent)]"
              aria-hidden="true"
            />
            <span>{title}</span>
          </span>
          <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--ink-muted)]">
            {isVertical ? "9:16 Short" : "Video"}
          </span>
        </div>
      )}

      <div
        className={`flex justify-center bg-black/95 ${isVertical ? "py-4" : ""}`}
      >
        <video
          src={src}
          poster={poster}
          controls={controls}
          loop={loop}
          muted={resolvedMuted}
          autoPlay={autoPlay}
          playsInline
          preload="metadata"
          className={
            isVertical
              ? "max-h-[560px] w-auto max-w-full rounded-xl"
              : aspect === "16/9"
                ? "aspect-video w-full"
                : "w-full"
          }
        />
      </div>

      {caption && (
        <figcaption className="border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)]/60 px-4 py-2.5 text-xs text-[var(--ink-muted)] sm:px-5">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

export function ShortEmbed(props: Omit<VideoClipProps, "aspect">) {
  return <VideoClip aspect="9/16" {...props} />;
}

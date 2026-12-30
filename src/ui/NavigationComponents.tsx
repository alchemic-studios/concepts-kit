"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookMarked,
  BookOpen,
  Clock,
  Compass,
  ExternalLink,
  GitBranch,
  History,
  Layers,
  Network,
  Route,
  X,
} from "lucide-react";
import {
  getConcept,
  getLearningPath,
  getRelatedConcepts,
  type ConceptRelationKind,
  type DifficultyLevel,
  type LearningPathStep,
} from "../concept-graph";
import { getConceptsSite, type ConceptsSiteId } from "../network";

/* ============================================================================
 * 1. <DifficultyBadge> — Beginner, intermediate, and advanced indicators
 * ========================================================================== */

export interface DifficultyBadgeProps {
  level: DifficultyLevel;
  size?: "sm" | "md";
}

const DIFFICULTY_META: Record<
  DifficultyLevel,
  { label: string; bars: number; colorClass: string }
> = {
  beginner: {
    label: "Beginner",
    bars: 1,
    colorClass:
      "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  intermediate: {
    label: "Intermediate",
    bars: 2,
    colorClass:
      "border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  },
  advanced: {
    label: "Advanced",
    bars: 3,
    colorClass:
      "border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  },
};

export function DifficultyBadge({
  level,
  size = "sm",
}: DifficultyBadgeProps) {
  const meta = DIFFICULTY_META[level] ?? DIFFICULTY_META.beginner;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-mono font-medium ${
        size === "md" ? "px-3 py-1 text-xs" : "px-2.5 py-0.5 text-[10px]"
      } ${meta.colorClass}`}
    >
      <span className="inline-flex items-end gap-0.5" aria-hidden="true">
        {[1, 2, 3].map((n) => (
          <span
            key={n}
            className={`w-1 rounded-xs ${
              n <= meta.bars ? "bg-current" : "bg-current opacity-25"
            }`}
            style={{ height: `${5 + n * 2}px` }}
          />
        ))}
      </span>
      <span>{meta.label}</span>
    </span>
  );
}

/* ============================================================================
 * 2. <LearningPath> — Ordered sequences of related tutorials
 * ========================================================================== */

export interface LearningPathProps {
  /** Load a curated path from the shared Concept Graph (e.g. "robotics-foundations") */
  pathId?: string;
  title?: string;
  description?: string;
  steps?: LearningPathStep[];
  /** Highlight the currently viewed tutorial slug */
  currentSlug?: string;
}

export function LearningPath({
  pathId,
  title,
  description,
  steps: customSteps,
  currentSlug,
}: LearningPathProps) {
  const curated = pathId ? getLearningPath(pathId) : undefined;
  const resolvedTitle = title ?? curated?.title ?? "Learning path";
  const resolvedDesc = description ?? curated?.description;
  const resolvedSteps =
    customSteps && customSteps.length > 0 ? customSteps : (curated?.steps ?? []);

  if (resolvedSteps.length === 0) return null;

  const totalMins = resolvedSteps.reduce(
    (sum, s) => sum + (s.estimatedMinutes ?? 0),
    0
  );

  return (
    <section
      aria-label={resolvedTitle}
      className="my-6 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs"
    >
      <div className="border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/55 px-4 py-3.5 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Route
              className="h-4 w-4 shrink-0 text-[var(--brand-accent)]"
              aria-hidden="true"
            />
            <h3 className="m-0 text-sm font-semibold text-[var(--ink-primary)] sm:text-base">
              {resolvedTitle}
            </h3>
          </div>
          <span className="font-mono text-[11px] text-[var(--ink-muted)]">
            {resolvedSteps.length} tutorials
            {totalMins > 0 ? ` · ~${totalMins} min` : ""}
          </span>
        </div>
        {resolvedDesc && (
          <p className="mt-1 mb-0 text-xs leading-relaxed text-[var(--ink-secondary)]">
            {resolvedDesc}
          </p>
        )}
      </div>

      <ol className="m-0 divide-y divide-[var(--border-subtle)] p-0 list-none">
        {resolvedSteps.map((step, idx) => {
          const siteMeta = getConceptsSite(step.site);
          const isCurrent =
            currentSlug !== undefined && step.slug === currentSlug;
          return (
            <li key={idx} className="m-0">
              <a
                href={step.href}
                className={`flex items-center justify-between gap-3 px-4 py-3 !no-underline transition-colors sm:px-5 ${
                  isCurrent
                    ? "bg-[var(--brand-accent-soft)]/55"
                    : "hover:bg-[var(--surface-subtle)]/50"
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold ${
                      isCurrent
                        ? "bg-[var(--brand-accent)] text-white"
                        : "border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)]"
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-medium text-[var(--ink-primary)]">
                        {step.title}
                      </span>
                      {isCurrent && (
                        <span className="rounded-full bg-[var(--brand-accent)] px-2 py-0.5 font-mono text-[10px] font-semibold text-white">
                          You are here
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[11px] text-[var(--ink-muted)]">
                      <span className="inline-flex items-center gap-1">
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: siteMeta.accentVar }}
                          aria-hidden="true"
                        />
                        {siteMeta.domain}
                      </span>
                      {step.estimatedMinutes && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{step.estimatedMinutes} min</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2.5">
                  <DifficultyBadge level={step.difficulty} />
                  <ArrowUpRight
                    className="h-4 w-4 text-[var(--ink-muted)]"
                    aria-hidden="true"
                  />
                </div>
              </a>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/* ============================================================================
 * 3. <ConceptMap> — Interactive graph showing relationships between concepts
 * ========================================================================== */

export interface ConceptMapProps {
  /** Center concept ID in the shared Concept Graph (e.g. "policy-gradient", "self-attention") */
  center: string;
  title?: string;
}

export function ConceptMap({ center, title }: ConceptMapProps) {
  const centerNode = useMemo(() => getConcept(center), [center]);
  const matches = useMemo(
    () => getRelatedConcepts(center, { limit: 10 }),
    [center]
  );

  const [selectedId, setSelectedId] = useState<string>(centerNode?.id ?? center);

  if (!centerNode) return null;

  const prereqs = matches.filter((m) => m.relation === "prerequisite").slice(0, 4);
  const related = matches.filter((m) => m.relation === "related").slice(0, 4);
  const nexts = matches.filter((m) => m.relation === "next").slice(0, 4);

  const allNodes = [
    { node: centerNode, x: 330, y: 140, kind: "center" as const },
    ...prereqs.map((m, i) => ({
      node: m.concept,
      x: 40,
      y: 40 + i * 74,
      kind: "prerequisite" as const,
    })),
    ...nexts.map((m, i) => ({
      node: m.concept,
      x: 610,
      y: 40 + i * 74,
      kind: "next" as const,
    })),
    ...related.map((m, i) => ({
      node: m.concept,
      x: 200 + i * 160,
      y: 268,
      kind: "related" as const,
    })),
  ];

  const activeNode =
    allNodes.find((n) => n.node.id === selectedId)?.node ?? centerNode;
  const activeSite = getConceptsSite(
    activeNode.site === "common" ? "hub" : activeNode.site
  );
  const activeHref =
    activeNode.tutorialUrl ?? `${activeSite.url}/glossary/#${activeNode.id}`;

  return (
    <section
      aria-label={title ?? `Concept map for ${centerNode.term}`}
      className="my-6 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/55 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Network
            className="h-4 w-4 shrink-0 text-[var(--brand-accent)]"
            aria-hidden="true"
          />
          <h3 className="m-0 text-sm font-semibold text-[var(--ink-primary)]">
            {title ?? `Concept map: ${centerNode.term}`}
          </h3>
        </div>
        <span className="font-mono text-[11px] text-[var(--ink-muted)]">
          Prerequisites → Focus → Next & Related
        </span>
      </div>

      <div className="overflow-x-auto bg-[var(--surface-page)]/60 p-3">
        <svg
          viewBox="0 0 800 340"
          className="h-auto w-full min-w-[580px]"
          role="img"
          aria-label={`Concept relationships around ${centerNode.term}`}
        >
          {/* Edges */}
          {allNodes
            .filter((n) => n.kind !== "center")
            .map((item) => {
              const cx = 330 + 75;
              const cy = 140 + 26;
              const nx = item.x + 75;
              const ny = item.y + 24;
              const isSelected = item.node.id === selectedId;
              return (
                <line
                  key={item.node.id}
                  x1={item.kind === "prerequisite" ? nx : cx}
                  y1={item.kind === "prerequisite" ? ny : cy}
                  x2={item.kind === "prerequisite" ? cx : nx}
                  y2={item.kind === "prerequisite" ? cy : ny}
                  stroke={
                    isSelected ? "var(--brand-accent)" : "var(--border-strong)"
                  }
                  strokeWidth={isSelected ? 2.2 : 1.4}
                  strokeDasharray={item.kind === "related" ? "4 4" : undefined}
                />
              );
            })}

          {/* Nodes */}
          {allNodes.map((item) => {
            const isSel = item.node.id === selectedId;
            const isCenter = item.kind === "center";
            const siteMeta = getConceptsSite(
              item.node.site === "common" ? "hub" : item.node.site
            );
            const w = 150;
            const h = isCenter ? 54 : 48;
            const label =
              item.node.term.split(" (")[0].length > 20
                ? `${item.node.term.split(" (")[0].slice(0, 18)}…`
                : item.node.term.split(" (")[0];

            return (
              <g
                key={item.node.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedId(item.node.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedId(item.node.id);
                  }
                }}
                className="cursor-pointer focus:outline-none"
              >
                <rect
                  x={item.x}
                  y={item.y}
                  width={w}
                  height={h}
                  rx={12}
                  fill={
                    isSel || isCenter
                      ? "var(--brand-accent-soft)"
                      : "var(--surface-card)"
                  }
                  stroke={
                    isSel
                      ? "var(--brand-accent)"
                      : isCenter
                        ? "var(--brand-accent)"
                        : "var(--border-strong)"
                  }
                  strokeWidth={isSel || isCenter ? 2.2 : 1.2}
                />
                <circle
                  cx={item.x + 14}
                  cy={item.y + h / 2}
                  r={4}
                  fill={siteMeta.accentVar}
                />
                <text
                  x={item.x + 26}
                  y={item.y + h / 2 + 4}
                  fill="var(--ink-primary)"
                  fontSize="12"
                  fontWeight={isCenter ? "700" : "500"}
                >
                  {label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Node Inspector */}
      <div className="border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)]/45 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-[var(--ink-primary)]">
              {activeNode.term}
            </span>
            <DifficultyBadge level={activeNode.difficulty} />
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--ink-muted)]">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: activeSite.accentVar }}
              />
              {activeSite.domain}
            </span>
          </div>
          <a
            href={activeHref}
            className="inline-flex items-center gap-1 font-mono text-xs font-medium !text-[var(--brand-accent)] !no-underline hover:underline"
          >
            <span>
              {activeNode.tutorialUrl ? "Open tutorial" : "View in glossary"}
            </span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
        <p className="mt-1.5 mb-0 text-sm leading-relaxed text-[var(--ink-secondary)]">
          {activeNode.definition}
        </p>
      </div>
    </section>
  );
}

/* ============================================================================
 * 4. <RelatedConcepts> — Recommend tutorials across the entire Concepts network
 * ========================================================================== */

export interface RelatedConceptsProps {
  /** Concept ID or tutorial slug to query in the shared Concept Graph */
  forConcept?: string;
  /** Or explicit list of concept IDs */
  concepts?: string[];
  currentSite?: ConceptsSiteId;
  title?: string;
  limit?: number;
}

const RELATION_LABEL: Record<ConceptRelationKind, string> = {
  prerequisite: "Prerequisite",
  related: "Related",
  next: "Next step",
};

export function RelatedConcepts({
  forConcept,
  concepts,
  currentSite,
  title = "Related across the Concepts network",
  limit = 6,
}: RelatedConceptsProps) {
  const items = useMemo(() => {
    if (forConcept) {
      return getRelatedConcepts(forConcept, { currentSite, limit });
    }
    if (concepts && concepts.length > 0) {
      return concepts
        .map((id) => getConcept(id))
        .filter((n): n is NonNullable<typeof n> => Boolean(n))
        .slice(0, limit)
        .map((node) => {
          const siteId: ConceptsSiteId =
            node.site === "common" ? "hub" : node.site;
          const siteMeta = getConceptsSite(siteId);
          return {
            concept: node,
            relation: "related" as ConceptRelationKind,
            siteName: siteMeta.name,
            siteDomain: siteMeta.domain,
            accentVar: siteMeta.accentVar,
            href:
              node.tutorialUrl ?? `${siteMeta.url}/glossary/#${node.id}`,
            crossSite:
              currentSite !== undefined &&
              siteId !== currentSite &&
              siteId !== "hub",
          };
        });
    }
    return [];
  }, [forConcept, concepts, currentSite, limit]);

  if (items.length === 0) return null;

  return (
    <section
      aria-label={title}
      className="my-8 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-6"
    >
      <div className="flex items-center gap-2">
        <Compass
          className="h-4 w-4 shrink-0 text-[var(--brand-accent)]"
          aria-hidden="true"
        />
        <h3 className="m-0 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink-primary)]">
          {title}
        </h3>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <a
            key={item.concept.id}
            href={item.href}
            className="flex flex-col justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/45 p-3.5 !no-underline transition-colors hover:border-[var(--brand-accent)]"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--ink-muted)]">
                  {RELATION_LABEL[item.relation]}
                </span>
                <ArrowUpRight
                  className="h-3.5 w-3.5 text-[var(--ink-muted)]"
                  aria-hidden="true"
                />
              </div>
              <h4 className="mt-2 mb-0 text-sm font-semibold text-[var(--ink-primary)]">
                {item.concept.term}
              </h4>
              <p className="mt-1 mb-0 line-clamp-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                {item.concept.definition}
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1 font-mono text-[10px] text-[var(--ink-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: item.accentVar }}
                />
                {item.siteDomain}
              </span>
              {item.crossSite && (
                <span className="text-[var(--brand-accent)]">Cross-site</span>
              )}
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}

/* ============================================================================
 * 5. <SeriesNavigation> — Previous and next articles within a series
 * ========================================================================== */

export interface SeriesLink {
  title: string;
  href: string;
  subtitle?: string;
}

export interface SeriesNavigationProps {
  seriesTitle?: string;
  currentIndex?: number;
  total?: number;
  prev?: SeriesLink;
  next?: SeriesLink;
}

export function SeriesNavigation({
  seriesTitle,
  currentIndex,
  total,
  prev,
  next,
}: SeriesNavigationProps) {
  if (!prev && !next) return null;

  return (
    <nav
      aria-label={seriesTitle ?? "Series navigation"}
      className="my-8 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5"
    >
      {(seriesTitle || (currentIndex && total)) && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[var(--ink-muted)]">
          <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider text-[var(--brand-accent)]">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            {seriesTitle ?? "In this series"}
          </span>
          {currentIndex && total && (
            <span>
              Part {currentIndex} of {total}
            </span>
          )}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {prev ? (
          <a
            href={prev.href}
            className="flex flex-col gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/45 p-3.5 !no-underline transition-colors hover:border-[var(--brand-accent)]"
          >
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--ink-muted)]">
              <ArrowLeft className="h-3 w-3" aria-hidden="true" />
              Previous
            </span>
            <span className="text-sm font-semibold text-[var(--ink-primary)]">
              {prev.title}
            </span>
            {prev.subtitle && (
              <span className="text-xs text-[var(--ink-secondary)]">
                {prev.subtitle}
              </span>
            )}
          </a>
        ) : (
          <div />
        )}

        {next && (
          <a
            href={next.href}
            className="flex flex-col items-end gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/45 p-3.5 text-right !no-underline transition-colors hover:border-[var(--brand-accent)]"
          >
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--ink-muted)]">
              Next
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </span>
            <span className="text-sm font-semibold text-[var(--ink-primary)]">
              {next.title}
            </span>
            {next.subtitle && (
              <span className="text-xs text-[var(--ink-secondary)]">
                {next.subtitle}
              </span>
            )}
          </a>
        )}
      </div>
    </nav>
  );
}

/* ============================================================================
 * 6. <ReadingProgress> — Estimated reading time & live completion progress
 * ========================================================================== */

export interface ReadingProgressProps {
  readingMinutes?: number;
  mode?: "bar" | "inline" | "both";
}

export function ReadingProgress({
  readingMinutes = 10,
  mode = "both",
}: ReadingProgressProps) {
  const [pct, setPct] = useState(0);

  useEffect(() => {
    const update = () => {
      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop;
      const maxScroll = doc.scrollHeight - window.innerHeight;
      if (maxScroll <= 0) {
        setPct(0);
        return;
      }
      setPct(Math.max(0, Math.min(100, Math.round((scrollTop / maxScroll) * 100))));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const remaining = Math.max(1, Math.ceil((readingMinutes * (100 - pct)) / 100));

  return (
    <>
      {(mode === "bar" || mode === "both") && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 bg-transparent"
        >
          <div
            className="h-full bg-[var(--brand-accent)] transition-[width] duration-150"
            style={{ width: `${pct}%` }}
          />
        </div>
      )}

      {(mode === "inline" || mode === "both") && (
        <div className="my-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/50 px-3.5 py-2 font-mono text-xs text-[var(--ink-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-[var(--brand-accent)]" aria-hidden="true" />
            <span>
              {pct >= 98
                ? "Finished reading"
                : `~${remaining} min left of ${readingMinutes} min`}
            </span>
          </span>
          <div className="flex items-center gap-2">
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[var(--border-subtle)]">
              <div
                className="h-full rounded-full bg-[var(--brand-accent)] transition-[width] duration-150"
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="tabular-nums">{pct}%</span>
          </div>
        </div>
      )}
    </>
  );
}

/* ============================================================================
 * 7. <ContinueLearning> — Resume previously visited tutorials
 * ========================================================================== */

export interface VisitedTutorialRecord {
  title: string;
  href: string;
  site?: ConceptsSiteId;
  visitedAt: string;
}

const CONTINUE_STORAGE_KEY = "concepts-continue-learning:v1";

export function recordTutorialVisit(entry: Omit<VisitedTutorialRecord, "visitedAt">) {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(CONTINUE_STORAGE_KEY);
    const list: VisitedTutorialRecord[] = raw ? JSON.parse(raw) : [];
    const next = [
      { ...entry, visitedAt: new Date().toISOString() },
      ...list.filter((item) => item.href !== entry.href),
    ].slice(0, 6);
    window.localStorage.setItem(CONTINUE_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

export interface ContinueLearningProps {
  title?: string;
  /** Optional fallback items if the reader has no local history yet */
  fallback?: Array<{ title: string; href: string; site?: ConceptsSiteId }>;
  maxItems?: number;
}

export function ContinueLearning({
  title = "Continue learning",
  fallback = [],
  maxItems = 3,
}: ContinueLearningProps) {
  const [items, setItems] = useState<VisitedTutorialRecord[]>([]);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CONTINUE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setItems(parsed.slice(0, maxItems));
      }
    } catch {
      // ignore
    }
  }, [maxItems]);

  if (dismissed) return null;

  const display =
    items.length > 0
      ? items
      : fallback.slice(0, maxItems).map((f) => ({
          ...f,
          visitedAt: "",
        }));

  if (display.length === 0) return null;

  return (
    <aside
      aria-label={title}
      className="my-6 rounded-2xl border border-[var(--brand-accent)]/30 bg-[var(--brand-accent-soft)]/45 p-4 sm:p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--brand-accent)]">
          <History className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{items.length > 0 ? title : "Recommended starting points"}</span>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss continue learning"
          className="cursor-pointer rounded-md border-0 bg-transparent p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
        {display.map((item) => {
          const siteMeta = item.site ? getConceptsSite(item.site) : undefined;
          return (
            <a
              key={item.href}
              href={item.href}
              className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3.5 py-2.5 !no-underline transition-colors hover:border-[var(--brand-accent)]"
            >
              <div className="min-w-0">
                <p className="m-0 truncate text-sm font-medium text-[var(--ink-primary)]">
                  {item.title}
                </p>
                {siteMeta && (
                  <p className="m-0 font-mono text-[10px] text-[var(--ink-muted)]">
                    {siteMeta.domain}
                  </p>
                )}
              </div>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--brand-accent)]" />
            </a>
          );
        })}
      </div>
    </aside>
  );
}

/* ============================================================================
 * 8. <ReferenceLink> — Inline expandable paper citations & references
 * ========================================================================== */

export interface ReferenceLinkProps {
  /** Short inline citation text, e.g. "Vaswani et al., 2017" */
  label: string;
  title: string;
  authors?: string;
  year?: number | string;
  venue?: string;
  url: string;
  takeaway?: string;
}

export function ReferenceLink({
  label,
  title,
  authors,
  year,
  venue,
  url,
  takeaway,
}: ReferenceLinkProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <span ref={ref} className="relative inline-block">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="mx-0.5 inline-flex cursor-pointer items-center rounded-md border border-[var(--brand-accent)]/35 bg-[var(--brand-accent-soft)] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[var(--brand-accent)] transition-opacity hover:opacity-85"
      >
        [{label}]
      </button>

      {open && (
        <span
          id={id}
          role="dialog"
          aria-label={`Reference: ${title}`}
          className="absolute bottom-full left-1/2 z-50 mb-2 block w-80 max-w-[88vw] -translate-x-1/2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] p-3.5 text-left shadow-lg"
        >
          <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--brand-accent)]">
            <BookMarked className="h-3 w-3" aria-hidden="true" />
            <span>Reference{year ? ` · ${year}` : ""}</span>
            {venue && <span className="text-[var(--ink-muted)]">· {venue}</span>}
          </span>
          <span className="mt-1 block text-xs font-semibold text-[var(--ink-primary)]">
            {title}
          </span>
          {authors && (
            <span className="mt-0.5 block text-[11px] text-[var(--ink-muted)]">
              {authors}
            </span>
          )}
          {takeaway && (
            <span className="mt-1.5 block text-xs leading-relaxed text-[var(--ink-secondary)]">
              {takeaway}
            </span>
          )}
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center gap-1 font-mono text-[11px] font-medium !text-[var(--brand-accent)] !no-underline hover:underline"
          >
            <span>Open source</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </span>
      )}
    </span>
  );
}

/* ============================================================================
 * 9. <ResourceCard> — Consistent presentation of books, repos & resources
 * ========================================================================== */

export type ResourceKind =
  | "book"
  | "repo"
  | "paper"
  | "course"
  | "tool"
  | "video"
  | "article";

export interface ResourceCardProps {
  title: string;
  author?: string;
  kind?: ResourceKind;
  url: string;
  description: string;
  tags?: string[];
}

export function ResourceCard({
  title,
  author,
  kind = "article",
  url,
  description,
  tags,
}: ResourceCardProps) {
  return (
    <aside className="my-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs transition-colors hover:border-[var(--brand-accent)]/60 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[var(--brand-accent)]">
            {kind === "repo" ? (
              <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{kind}</span>
            {author && (
              <>
                <span aria-hidden="true">·</span>
                <span className="normal-case text-[var(--ink-muted)]">
                  {author}
                </span>
              </>
            )}
          </div>
          <h4 className="m-0 text-base font-semibold text-[var(--ink-primary)]">
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="!text-[var(--ink-primary)] !no-underline hover:!text-[var(--brand-accent)]"
            >
              {title}
            </a>
          </h4>
          <p className="m-0 text-sm leading-relaxed text-[var(--ink-secondary)]">
            {description}
          </p>
        </div>

        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-1 font-mono text-xs font-medium !text-[var(--ink-primary)] !no-underline hover:border-[var(--brand-accent)] hover:!text-[var(--brand-accent)]"
        >
          <span>Open</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>

      {tags && tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {tags.map((t) => (
            <span
              key={t}
              className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-[10px] text-[var(--ink-muted)]"
            >
              {t}
            </span>
          ))}
        </div>
      )}
    </aside>
  );
}

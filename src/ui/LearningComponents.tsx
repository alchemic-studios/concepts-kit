"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Compass,
  Eye,
  EyeOff,
  Lightbulb,
  MessageSquareText,
  RotateCcw,
  Shuffle,
  Sparkles,
  Target,
  Wrench,
} from "lucide-react";
import {
  getConcept,
  getGlossaryEntry,
  type DifficultyLevel,
} from "../concept-graph";
import { getGlossary, type GlossaryEntry } from "../glossary";
import { getConceptsSite, type ConceptsSiteId } from "../network";

/* ============================================================================
 * 1. <LearningObjectives>
 * ========================================================================== */

export interface LearningObjectivesProps {
  title?: string;
  items?: string[];
  estimatedMinutes?: number;
  difficulty?: DifficultyLevel;
  children?: ReactNode;
}

export function LearningObjectives({
  title = "What you'll understand",
  items,
  estimatedMinutes,
  difficulty,
  children,
}: LearningObjectivesProps) {
  return (
    <section
      aria-label={title}
      className="my-6 rounded-2xl border border-[var(--brand-accent)]/30 bg-[var(--brand-accent-soft)]/55 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Target
            className="h-4 w-4 shrink-0 text-[var(--brand-accent)]"
            aria-hidden="true"
          />
          <h3 className="m-0 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink-primary)]">
            {title}
          </h3>
        </div>
        {(difficulty || estimatedMinutes) && (
          <div className="flex items-center gap-2 font-mono text-[11px] text-[var(--ink-muted)]">
            {difficulty && (
              <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-0.5 capitalize text-[var(--ink-secondary)]">
                {difficulty}
              </span>
            )}
            {estimatedMinutes && <span>{estimatedMinutes} min read</span>}
          </div>
        )}
      </div>

      {items && items.length > 0 && (
        <ul className="mt-3 mb-0 space-y-2 pl-0 list-none">
          {items.map((item, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2.5 text-sm leading-relaxed text-[var(--ink-primary)]"
            >
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-accent)]"
                aria-hidden="true"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      )}
      {children && (
        <div className="mt-3 space-y-2 text-sm leading-relaxed text-[var(--ink-primary)]">
          {children}
        </div>
      )}
    </section>
  );
}

/* ============================================================================
 * 2. <Prerequisites>
 * ========================================================================== */

export interface PrerequisiteItem {
  title: string;
  href?: string;
  concept?: string;
  site?: ConceptsSiteId;
  note?: string;
  required?: boolean;
}

export interface PrerequisitesProps {
  title?: string;
  /** Explicit prerequisite items */
  items?: Array<string | PrerequisiteItem>;
  /** Concept IDs to resolve automatically via the shared Concept Graph */
  concepts?: string[];
  /** Or pass the current article's concept ID to pull its graph prerequisites */
  forConcept?: string;
  children?: ReactNode;
}

export function Prerequisites({
  title = "Helpful background",
  items,
  concepts,
  forConcept,
  children,
}: PrerequisitesProps) {
  const resolved = useMemo<PrerequisiteItem[]>(() => {
    const out: PrerequisiteItem[] = [];
    const seen = new Set<string>();

    const addConceptId = (id: string) => {
      const node = getConcept(id);
      if (!node || seen.has(node.id)) return;
      seen.add(node.id);
      const siteId: ConceptsSiteId = node.site === "common" ? "hub" : node.site;
      const href =
        node.tutorialUrl ??
        `${getConceptsSite(siteId).url}/glossary/#${node.id}`;
      out.push({
        title: node.term,
        href,
        concept: node.id,
        site: siteId,
        note: node.definition,
      });
    };

    if (forConcept) {
      const node = getConcept(forConcept);
      if (node) {
        for (const prereqId of node.prerequisites) addConceptId(prereqId);
      }
    }

    if (concepts) {
      for (const id of concepts) addConceptId(id);
    }

    if (items) {
      for (const item of items) {
        if (typeof item === "string") {
          const node = getConcept(item);
          if (node) {
            addConceptId(node.id);
          } else {
            out.push({ title: item });
          }
        } else {
          const node = item.concept ? getConcept(item.concept) : undefined;
          const siteId: ConceptsSiteId | undefined =
            item.site ??
            (node ? (node.site === "common" ? "hub" : node.site) : undefined);
          const href =
            item.href ??
            node?.tutorialUrl ??
            (node && siteId
              ? `${getConceptsSite(siteId).url}/glossary/#${node.id}`
              : undefined);
          out.push({
            ...item,
            site: siteId,
            href,
            note: item.note ?? node?.definition,
          });
        }
      }
    }

    return out;
  }, [items, concepts, forConcept]);

  return (
    <aside
      aria-label={title}
      className="my-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5"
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

      {resolved.length > 0 && (
        <ul className="mt-3 mb-0 grid gap-2.5 pl-0 list-none sm:grid-cols-2">
          {resolved.map((item, idx) => {
            const siteMeta = item.site ? getConceptsSite(item.site) : undefined;
            const inner = (
              <div className="flex h-full flex-col justify-between gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/55 p-3 transition-colors hover:border-[var(--brand-accent)]/60">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-medium text-[var(--ink-primary)]">
                    {item.title}
                  </span>
                  {item.href && (
                    <ArrowUpRight
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]"
                      aria-hidden="true"
                    />
                  )}
                </div>
                {item.note && (
                  <p className="m-0 line-clamp-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {item.note}
                  </p>
                )}
                {siteMeta && (
                  <span
                    className="mt-1 inline-flex items-center gap-1.5 font-mono text-[10px] text-[var(--ink-muted)]"
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: siteMeta.accentVar }}
                      aria-hidden="true"
                    />
                    {siteMeta.domain}
                  </span>
                )}
              </div>
            );

            return (
              <li key={idx} className="m-0">
                {item.href ? (
                  <a
                    href={item.href}
                    className="block h-full !no-underline"
                  >
                    {inner}
                  </a>
                ) : (
                  inner
                )}
              </li>
            );
          })}
        </ul>
      )}
      {children && (
        <div className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
          {children}
        </div>
      )}
    </aside>
  );
}

/* ============================================================================
 * 3. <GlossaryTerm> — Inline definition popover powered by shared 116-term glossary
 * ========================================================================== */

export interface GlossaryTermProps {
  /** Glossary term name or ID (e.g. "gradient", "self-attention", "pid") */
  term: string;
  /** Optional custom inline label (defaults to children or term) */
  children?: ReactNode;
  /** Optional custom definition override if not yet in shared glossary */
  definition?: string;
  /** Optional explicit link URL */
  href?: string;
}

export function GlossaryTerm({
  term,
  children,
  definition,
  href,
}: GlossaryTermProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLSpanElement>(null);
  const popoverId = useId();
  const entry = useMemo(() => getGlossaryEntry(term), [term]);

  const resolvedDef =
    definition ??
    entry?.definition ??
    `Definition for "${term}" is available in the shared glossary.`;
  const resolvedTitle = entry?.term ?? term;
  const resolvedHref =
    href ??
    entry?.tutorial ??
    (entry
      ? `${getConceptsSite(entry.topic === "common" ? "hub" : entry.topic).url}/glossary/#${entry.id}`
      : "/glossary");
  const topicMeta =
    entry && entry.topic !== "common"
      ? getConceptsSite(entry.topic)
      : undefined;

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <span
      ref={containerRef}
      className="relative inline-block"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={popoverId}
        onClick={() => setOpen((prev) => !prev)}
        className="concepts-glossary-trigger inline cursor-pointer border-0 bg-transparent p-0 font-inherit text-inherit underline decoration-dotted decoration-[var(--brand-accent)] decoration-2 underline-offset-4 transition-colors hover:text-[var(--brand-accent)] focus-visible:rounded focus-visible:outline-2 focus-visible:outline-[var(--brand-accent)]"
      >
        {children ?? term}
      </button>

      {open && (
        <span
          id={popoverId}
          role="tooltip"
          className="absolute bottom-full left-1/2 z-50 mb-2 block w-72 max-w-[85vw] -translate-x-1/2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)] p-3.5 text-left shadow-lg"
        >
          <span className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs font-semibold text-[var(--ink-primary)]">
              {resolvedTitle}
            </span>
            {topicMeta && (
              <span
                className="shrink-0 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-[10px]"
                style={{ color: topicMeta.accentVar }}
              >
                {topicMeta.shortName}
              </span>
            )}
          </span>
          <span className="mt-1.5 block text-xs leading-relaxed text-[var(--ink-secondary)]">
            {resolvedDef}
          </span>
          <a
            href={resolvedHref}
            className="mt-2 inline-flex items-center gap-1 font-mono text-[11px] font-medium !text-[var(--brand-accent)] !no-underline hover:underline"
          >
            <span>{entry?.tutorial ? "Open tutorial" : "View in glossary"}</span>
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </a>
        </span>
      )}
    </span>
  );
}

/* ============================================================================
 * 4. <KeyTakeaways>
 * ========================================================================== */

export interface KeyTakeawaysProps {
  title?: string;
  items?: string[];
  children?: ReactNode;
}

export function KeyTakeaways({
  title = "Key takeaways",
  items,
  children,
}: KeyTakeawaysProps) {
  return (
    <section
      aria-label={title}
      className="my-8 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-card)] p-5 shadow-xs sm:p-6"
    >
      <div className="flex items-center gap-2">
        <Sparkles
          className="h-4 w-4 shrink-0 text-[var(--brand-accent)]"
          aria-hidden="true"
        />
        <h3 className="m-0 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--brand-accent)]">
          {title}
        </h3>
      </div>

      {items && items.length > 0 && (
        <ul className="mt-3.5 mb-0 space-y-2.5 pl-0 list-none">
          {items.map((item, idx) => (
            <li
              key={idx}
              className="flex items-start gap-3 text-sm leading-relaxed text-[var(--ink-primary)]"
            >
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--brand-accent-soft)] font-mono text-[11px] font-semibold text-[var(--brand-accent)]">
                {idx + 1}
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      )}
      {children && (
        <div className="mt-3 space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
          {children}
        </div>
      )}
    </section>
  );
}

/* ============================================================================
 * 5. <PredictionCheck> — Predict before revealing outcome
 * ========================================================================== */

export interface PredictionCheckProps {
  title?: string;
  prompt: string;
  /** Optional quick choices; if omitted, shows a free-text prediction box */
  options?: string[];
  /** Optional index of the best prediction when options are provided */
  correctIndex?: number;
  /** Revealed outcome summary */
  outcome?: string;
  children?: ReactNode;
}

export function PredictionCheck({
  title = "Predict before running",
  prompt,
  options,
  correctIndex,
  outcome,
  children,
}: PredictionCheckProps) {
  const [selected, setSelected] = useState<number | null>(null);
  const [guess, setGuess] = useState("");
  const [revealed, setRevealed] = useState(false);

  const canReveal =
    options && options.length > 0 ? selected !== null : true;

  return (
    <section
      aria-label={title}
      className="my-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-6"
    >
      <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--brand-accent)]">
        <CircleHelp className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{title}</span>
      </div>

      <p className="mt-2.5 mb-0 text-sm font-medium leading-relaxed text-[var(--ink-primary)] sm:text-base">
        {prompt}
      </p>

      {options && options.length > 0 ? (
        <div className="mt-4 space-y-2" role="radiogroup" aria-label={prompt}>
          {options.map((opt, idx) => {
            const isSelected = selected === idx;
            const isCorrect = revealed && correctIndex === idx;
            const isWrong =
              revealed && isSelected && correctIndex !== undefined && correctIndex !== idx;
            return (
              <button
                key={idx}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => setSelected(idx)}
                className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors ${
                  isCorrect
                    ? "border-emerald-500/60 bg-emerald-500/10 text-[var(--ink-primary)]"
                    : isWrong
                      ? "border-amber-500/60 bg-amber-500/10 text-[var(--ink-primary)]"
                      : isSelected
                        ? "border-[var(--brand-accent)] bg-[var(--brand-accent-soft)] text-[var(--ink-primary)]"
                        : "border-[var(--border-subtle)] bg-[var(--surface-subtle)]/50 text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
                }`}
              >
                <span>{opt}</span>
                {isCorrect && (
                  <Check className="h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="mt-3.5">
          <textarea
            value={guess}
            onChange={(e) => setGuess(e.target.value)}
            rows={2}
            placeholder="Jot down your quick prediction before revealing..."
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/60 px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--brand-accent)] focus:outline-none"
          />
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={!canReveal}
          onClick={() => setRevealed((r) => !r)}
          className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[var(--brand-accent)] px-4 py-1.5 font-mono text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {revealed ? (
            <>
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Hide outcome</span>
            </>
          ) : (
            <>
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reveal outcome</span>
            </>
          )}
        </button>
        {options && options.length > 0 && selected === null && (
          <span className="text-xs text-[var(--ink-muted)]">
            Pick a prediction first to unlock the reveal.
          </span>
        )}
      </div>

      {revealed && (
        <div className="mt-4 rounded-xl border border-[var(--brand-accent)]/30 bg-[var(--brand-accent-soft)]/50 p-4 text-sm leading-relaxed text-[var(--ink-primary)]">
          {outcome && <p className="m-0">{outcome}</p>}
          {children && <div className={outcome ? "mt-2 space-y-2" : "space-y-2"}>{children}</div>}
        </div>
      )}
    </section>
  );
}

/* ============================================================================
 * 6. <Exercise> — Practical challenge with progressive hints & solution
 * ========================================================================== */

export interface ExerciseProps {
  title: string;
  difficulty?: DifficultyLevel;
  prompt?: string;
  hints?: string[];
  solution?: string;
  children?: ReactNode;
}

export function Exercise({
  title,
  difficulty = "intermediate",
  prompt,
  hints = [],
  solution,
  children,
}: ExerciseProps) {
  const [hintsShown, setHintsShown] = useState(0);
  const [showSolution, setShowSolution] = useState(false);

  return (
    <section
      aria-label={title}
      className="my-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Wrench
            className="h-4 w-4 shrink-0 text-[var(--brand-accent)]"
            aria-hidden="true"
          />
          <h3 className="m-0 text-sm font-semibold text-[var(--ink-primary)] sm:text-base">
            {title}
          </h3>
        </div>
        <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[var(--ink-secondary)]">
          {difficulty}
        </span>
      </div>

      {prompt && (
        <p className="mt-3 mb-0 text-sm leading-relaxed text-[var(--ink-secondary)]">
          {prompt}
        </p>
      )}
      {children && (
        <div className="mt-3 space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
          {children}
        </div>
      )}

      {hints.length > 0 && hintsShown > 0 && (
        <div className="mt-4 space-y-2">
          {hints.slice(0, hintsShown).map((hint, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-sm text-[var(--ink-primary)]"
            >
              <Lightbulb
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-500"
                aria-hidden="true"
              />
              <div>
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  Hint {idx + 1}
                </span>
                <p className="mt-0.5 mb-0 text-[var(--ink-secondary)]">{hint}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        {hints.length > 0 && hintsShown < hints.length && (
          <button
            type="button"
            onClick={() => setHintsShown((c) => Math.min(hints.length, c + 1))}
            className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3.5 py-1 font-mono text-xs font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--brand-accent)] hover:text-[var(--brand-accent)]"
          >
            <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {hintsShown === 0
                ? `Show hint (1/${hints.length})`
                : `Next hint (${hintsShown + 1}/${hints.length})`}
            </span>
          </button>
        )}

        {solution && (
          <button
            type="button"
            onClick={() => setShowSolution((s) => !s)}
            className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--brand-accent)]/40 bg-[var(--brand-accent-soft)] px-3.5 py-1 font-mono text-xs font-medium text-[var(--brand-accent)] transition-opacity hover:opacity-90"
          >
            {showSolution ? (
              <>
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hide solution</span>
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Show solution</span>
              </>
            )}
          </button>
        )}
      </div>

      {showSolution && solution && (
        <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm leading-relaxed text-[var(--ink-primary)]">
          <p className="m-0 mb-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Solution
          </p>
          <p className="m-0 whitespace-pre-wrap text-[var(--ink-secondary)]">
            {solution}
          </p>
        </div>
      )}
    </section>
  );
}

/* ============================================================================
 * 7. <Misconception> — Common misunderstanding vs. what actually happens
 * ========================================================================== */

export interface MisconceptionProps {
  title?: string;
  myth: string;
  reality: string;
  why?: string;
  children?: ReactNode;
}

export function Misconception({
  title = "Common misconception",
  myth,
  reality,
  why,
  children,
}: MisconceptionProps) {
  return (
    <aside
      aria-label={title}
      className="my-6 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs"
    >
      <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] bg-amber-500/10 px-4 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{title}</span>
      </div>

      <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
        <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3.5">
          <p className="m-0 font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            What people assume
          </p>
          <p className="mt-1.5 mb-0 text-sm leading-relaxed text-[var(--ink-primary)]">
            {myth}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3.5">
          <p className="m-0 font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            What actually happens
          </p>
          <p className="mt-1.5 mb-0 text-sm leading-relaxed text-[var(--ink-primary)]">
            {reality}
          </p>
        </div>
      </div>

      {(why || children) && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)]/45 px-4 py-3 text-sm leading-relaxed text-[var(--ink-secondary)] sm:px-5">
          {why && (
            <p className="m-0">
              <strong className="text-[var(--ink-primary)]">Why this happens: </strong>
              {why}
            </p>
          )}
          {children}
        </div>
      )}
    </aside>
  );
}

/* ============================================================================
 * 8. <Flashcards> — Interactive revision cards (manual or glossary-backed)
 * ========================================================================== */

export interface FlashcardItem {
  front: string;
  back: string;
  tag?: string;
  href?: string;
}

export interface FlashcardsProps {
  title?: string;
  /** Explicit flashcard items */
  cards?: FlashcardItem[];
  /** Pull cards directly from the shared 116-term glossary by term/id */
  terms?: string[];
  /** Or generate a deck for a site topic ("ai" | "robotics" | "agentic" | "hub") */
  topic?: ConceptsSiteId;
  /** Maximum cards when using `topic` (defaults to 10) */
  limit?: number;
}

export function Flashcards({
  title = "Quick revision flashcards",
  cards,
  terms,
  topic,
  limit = 10,
}: FlashcardsProps) {
  const initialCards = useMemo<FlashcardItem[]>(() => {
    if (cards && cards.length > 0) return cards;
    if (terms && terms.length > 0) {
      return terms
        .map((t) => getGlossaryEntry(t))
        .filter((e): e is GlossaryEntry => Boolean(e))
        .map((e) => ({
          front: e.term,
          back: e.definition,
          tag: e.topic,
          href: e.tutorial,
        }));
    }
    const pool = getGlossary(topic ?? "hub").slice(0, limit);
    return pool.map((e) => ({
      front: e.term,
      back: e.definition,
      tag: e.topic,
      href: e.tutorial,
    }));
  }, [cards, terms, topic, limit]);

  const [deck, setDeck] = useState<FlashcardItem[]>(initialCards);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState<Record<number, boolean>>({});

  useEffect(() => {
    setDeck(initialCards);
    setIndex(0);
    setFlipped(false);
    setKnown({});
  }, [initialCards]);

  if (deck.length === 0) return null;

  const current = deck[index];
  const knownCount = Object.values(known).filter(Boolean).length;

  const go = (delta: number) => {
    setFlipped(false);
    setIndex((i) => (i + delta + deck.length) % deck.length);
  };

  const shuffle = () => {
    const copy = [...deck];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    setDeck(copy);
    setIndex(0);
    setFlipped(false);
    setKnown({});
  };

  return (
    <section
      aria-label={title}
      className="my-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BookOpen
            className="h-4 w-4 shrink-0 text-[var(--brand-accent)]"
            aria-hidden="true"
          />
          <h3 className="m-0 text-sm font-semibold text-[var(--ink-primary)]">
            {title}
          </h3>
        </div>
        <div className="flex items-center gap-3 font-mono text-xs text-[var(--ink-muted)]">
          <span>
            {index + 1} / {deck.length}
          </span>
          <span>·</span>
          <span>{knownCount} mastered</span>
          <button
            type="button"
            onClick={shuffle}
            aria-label="Shuffle flashcards"
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:border-[var(--brand-accent)] hover:text-[var(--brand-accent)]"
          >
            <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(1);
          if (e.key === "ArrowLeft") go(-1);
        }}
        aria-pressed={flipped}
        className="mt-4 flex min-h-44 w-full cursor-pointer flex-col items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-subtle)]/65 p-6 text-center transition-colors hover:border-[var(--brand-accent)] focus-visible:outline-2 focus-visible:outline-[var(--brand-accent)]"
      >
        <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[var(--brand-accent)]">
          {flipped ? "Definition" : "Term — tap or press Space to flip"}
        </span>
        {!flipped ? (
          <span className="mt-3 text-lg font-semibold tracking-tight text-[var(--ink-primary)] sm:text-xl">
            {current.front}
          </span>
        ) : (
          <span className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--ink-primary)] sm:text-base">
            {current.back}
          </span>
        )}
        {current.tag && (
          <span className="mt-4 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-0.5 font-mono text-[10px] uppercase text-[var(--ink-muted)]">
            {current.tag}
          </span>
        )}
      </button>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => go(-1)}
            className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-1 font-mono text-xs text-[var(--ink-secondary)] hover:border-[var(--brand-accent)] hover:text-[var(--ink-primary)]"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Prev</span>
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-1 font-mono text-xs text-[var(--ink-secondary)] hover:border-[var(--brand-accent)] hover:text-[var(--ink-primary)]"
          >
            <span>Next</span>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setKnown((prev) => ({ ...prev, [index]: !prev[index] }));
            }}
            className={`inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs font-medium transition-colors ${
              known[index]
                ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                : "border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:border-emerald-500/50"
            }`}
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{known[index] ? "Got it" : "Mark mastered"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setFlipped(false);
              setIndex(0);
              setKnown({});
            }}
            aria-label="Reset deck"
            className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 font-mono text-xs text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * 9. <FeynmanCheck> — Explain a concept in your own words
 * ========================================================================== */

export interface FeynmanCheckProps {
  id?: string;
  concept: string;
  prompt?: string;
  /** Key points the reader should verify they covered */
  checklist?: string[];
  /** Optional reference plain-English explanation */
  referenceExplanation?: string;
}

export function FeynmanCheck({
  id,
  concept,
  prompt,
  checklist = [],
  referenceExplanation,
}: FeynmanCheckProps) {
  const storageKey = id ? `concepts-feynman:${id}` : undefined;
  const [text, setText] = useState("");
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [showRef, setShowRef] = useState(false);

  useEffect(() => {
    if (!storageKey) return;
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) setText(saved);
    } catch {
      // ignore storage errors
    }
  }, [storageKey]);

  const handleChange = (val: string) => {
    setText(val);
    if (storageKey) {
      try {
        window.localStorage.setItem(storageKey, val);
      } catch {
        // ignore storage errors
      }
    }
  };

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  return (
    <section
      aria-label={`Feynman check: ${concept}`}
      className="my-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--brand-accent)]">
          <MessageSquareText className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Explain it back · Feynman check</span>
        </div>
        <span className="font-mono text-[11px] text-[var(--ink-muted)]">
          {wordCount} {wordCount === 1 ? "word" : "words"}
        </span>
      </div>

      <p className="mt-2.5 mb-0 text-sm font-medium text-[var(--ink-primary)] sm:text-base">
        {prompt ??
          `Explain ${concept} in 2–4 plain sentences as if teaching a teammate without using jargon.`}
      </p>

      <textarea
        value={text}
        onChange={(e) => handleChange(e.target.value)}
        rows={4}
        placeholder="Write your explanation here (saved locally in your browser)..."
        className="mt-3 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/60 p-3.5 text-sm leading-relaxed text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--brand-accent)] focus:outline-none"
      />

      {checklist.length > 0 && (
        <div className="mt-3.5 space-y-1.5">
          <p className="m-0 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Did your explanation cover:
          </p>
          {checklist.map((item, idx) => (
            <label
              key={idx}
              className="flex cursor-pointer items-start gap-2.5 text-sm text-[var(--ink-secondary)]"
            >
              <input
                type="checkbox"
                checked={Boolean(checked[idx])}
                onChange={() =>
                  setChecked((prev) => ({ ...prev, [idx]: !prev[idx] }))
                }
                className="mt-1 h-4 w-4 rounded accent-[var(--brand-accent)]"
              />
              <span className={checked[idx] ? "line-through opacity-75" : ""}>
                {item}
              </span>
            </label>
          ))}
        </div>
      )}

      {referenceExplanation && (
        <div className="mt-4">
          <button
            type="button"
            onClick={() => setShowRef((s) => !s)}
            className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3.5 py-1 font-mono text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--brand-accent)] hover:text-[var(--brand-accent)]"
          >
            {showRef ? (
              <>
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hide reference explanation</span>
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Compare with a plain-English version</span>
              </>
            )}
          </button>

          {showRef && (
            <div className="mt-3 rounded-xl border border-[var(--brand-accent)]/30 bg-[var(--brand-accent-soft)]/45 p-4 text-sm leading-relaxed text-[var(--ink-primary)]">
              {referenceExplanation}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

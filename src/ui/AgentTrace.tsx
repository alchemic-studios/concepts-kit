"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Bot,
  Brain,
  ChevronLeft,
  ChevronRight,
  Layers,
  Terminal,
  User,
  Wrench,
} from "lucide-react";

export type AgentTraceStepKind =
  | "user"
  | "thought"
  | "tool_call"
  | "tool_result"
  | "assistant"
  | "error";

export interface AgentTraceStep {
  kind: AgentTraceStepKind;
  /** Optional custom label overriding the default kind label. */
  label?: string;
  /** Tool name for `tool_call` / `tool_result` steps. */
  toolName?: string;
  /** Primary text, reasoning, or output payload. */
  content: string;
  /** Optional structured JSON arguments or payload displayed cleanly in monospace. */
  args?: Record<string, unknown> | string;
  /** Optional token count for this step. */
  tokens?: number;
  /** Optional latency in milliseconds for this step. */
  latencyMs?: number;
}

export interface AgentTraceProps {
  /** Card title (e.g. "ReAct Tool-Use Trace: Flights Lookup"). */
  title?: string;
  /** Optional subtitle explaining the agent pattern being demonstrated. */
  description?: string;
  /** Ordered sequence of agent execution steps. */
  steps: AgentTraceStep[];
  /** Start expanded showing all steps instead of stepping through 1-by-1 (defaults to false). */
  defaultShowAll?: boolean;
  /** Optional caption shown beneath the trace viewer. */
  caption?: string;
}

const STEP_META: Record<
  AgentTraceStepKind,
  { label: string; badgeClass: string; borderClass: string }
> = {
  user: {
    label: "User",
    badgeClass:
      "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300",
    borderClass: "border-l-blue-500/60",
  },
  thought: {
    label: "Reasoning",
    badgeClass:
      "border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300",
    borderClass: "border-l-violet-500/60",
  },
  tool_call: {
    label: "Tool Call",
    badgeClass:
      "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
    borderClass: "border-l-amber-500/60",
  },
  tool_result: {
    label: "Observation",
    badgeClass:
      "border-cyan-500/30 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300",
    borderClass: "border-l-cyan-500/60",
  },
  assistant: {
    label: "Assistant",
    badgeClass:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    borderClass: "border-l-emerald-500/60",
  },
  error: {
    label: "Error",
    badgeClass:
      "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
    borderClass: "border-l-rose-500/60",
  },
};

function StepIcon({ kind }: { kind: AgentTraceStepKind }) {
  const cls = "h-3.5 w-3.5 shrink-0";
  switch (kind) {
    case "user":
      return <User className={cls} aria-hidden="true" />;
    case "thought":
      return <Brain className={cls} aria-hidden="true" />;
    case "tool_call":
      return <Wrench className={cls} aria-hidden="true" />;
    case "tool_result":
      return <Terminal className={cls} aria-hidden="true" />;
    case "error":
      return <AlertTriangle className={cls} aria-hidden="true" />;
    default:
      return <Bot className={cls} aria-hidden="true" />;
  }
}

/**
 * Interactive step-by-step Agent execution trace viewer (`Prompt -> Thought ->
 * Tool Call -> Observation -> Final Answer`) with token & latency telemetry.
 */
export function AgentTrace({
  title = "Agent Execution Trace",
  description,
  steps,
  defaultShowAll = false,
  caption,
}: AgentTraceProps) {
  const [visibleCount, setVisibleCount] = useState(
    defaultShowAll ? steps.length : Math.min(2, steps.length)
  );
  const [showAll, setShowAll] = useState(defaultShowAll);

  if (!steps || steps.length === 0) return null;

  const shownSteps = showAll ? steps : steps.slice(0, visibleCount);
  const totalTokens = shownSteps.reduce((acc, s) => acc + (s.tokens ?? 0), 0);
  const totalLatency = shownSteps.reduce(
    (acc, s) => acc + (s.latencyMs ?? 0),
    0
  );

  const handlePrev = () => {
    setShowAll(false);
    setVisibleCount((prev) => Math.max(1, prev - 1));
  };

  const handleNext = () => {
    setShowAll(false);
    setVisibleCount((prev) => Math.min(steps.length, prev + 1));
  };

  const handleToggleAll = () => {
    setShowAll((prev) => {
      const next = !prev;
      if (next) setVisibleCount(steps.length);
      else setVisibleCount(Math.min(2, steps.length));
      return next;
    });
  };

  return (
    <section className="my-7 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs">
      <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/55 px-4 py-3 sm:flex-row sm:items-start sm:justify-between sm:px-6 sm:py-4">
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

        <div className="flex shrink-0 flex-wrap items-center gap-2 font-mono text-[11px]">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-500/30 bg-teal-500/10 px-2.5 py-0.5 font-medium text-teal-700 dark:text-teal-300">
            <Layers className="h-3 w-3" aria-hidden="true" />
            <span>
              {shownSteps.length}/{steps.length} steps
            </span>
          </span>
          {totalTokens > 0 && (
            <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-0.5 text-[var(--ink-muted)]">
              {totalTokens.toLocaleString()} tok
            </span>
          )}
          {totalLatency > 0 && (
            <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-0.5 text-[var(--ink-muted)]">
              {totalLatency >= 1000
                ? `${(totalLatency / 1000).toFixed(2)}s`
                : `${totalLatency}ms`}
            </span>
          )}
        </div>
      </div>

      {/* Step Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-page)]/60 px-4 py-2 sm:px-6">
        <div className="flex flex-wrap items-center gap-1">
          {steps.map((step, index) => {
            const isActive = showAll || index < visibleCount;
            const isCurrent = !showAll && index === visibleCount - 1;
            return (
              <button
                key={index}
                type="button"
                onClick={() => {
                  setShowAll(false);
                  setVisibleCount(index + 1);
                }}
                className={`min-h-7 rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium transition-colors ${
                  isCurrent
                    ? "border-[var(--brand-accent)] bg-[var(--brand-accent)] text-white"
                    : isActive
                      ? "border-[var(--brand-accent)]/35 bg-[var(--brand-accent-soft)] text-[var(--brand-accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-muted)] hover:border-[var(--border-strong)]"
                }`}
                title={`${index + 1}. ${step.label ?? STEP_META[step.kind].label}`}
              >
                {index + 1}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handlePrev}
            disabled={!showAll && visibleCount <= 1}
            className="inline-flex min-h-7 items-center gap-0.5 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2 py-0.5 font-mono text-[11px] text-[var(--ink-secondary)] transition-colors hover:border-[var(--brand-accent)] disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Prev</span>
          </button>
          <button
            type="button"
            onClick={handleNext}
            disabled={!showAll && visibleCount >= steps.length}
            className="inline-flex min-h-7 items-center gap-0.5 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2 py-0.5 font-mono text-[11px] text-[var(--ink-secondary)] transition-colors hover:border-[var(--brand-accent)] disabled:opacity-40"
          >
            <span>Next</span>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleToggleAll}
            className="inline-flex min-h-7 items-center rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--brand-accent)] hover:text-[var(--brand-accent)]"
          >
            {showAll ? "Step Mode" : "Show All"}
          </button>
        </div>
      </div>

      {/* Trace Timeline */}
      <div role="list" className="space-y-3 p-4 sm:p-6">
        {shownSteps.map((step, idx) => {
          const meta = STEP_META[step.kind];
          const formattedArgs =
            step.args === undefined
              ? undefined
              : typeof step.args === "string"
                ? step.args
                : JSON.stringify(step.args, null, 2);

          return (
            <div
              role="listitem"
              key={idx}
              className={`rounded-xl border border-[var(--border-subtle)] border-l-4 bg-[var(--surface-page)]/55 p-3.5 sm:p-4 ${meta.borderClass}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${meta.badgeClass}`}
                  >
                    <StepIcon kind={step.kind} />
                    <span>{step.label ?? meta.label}</span>
                  </span>
                  {step.toolName && (
                    <code className="rounded bg-[var(--surface-code)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--ink-primary)]">
                      {step.toolName}
                    </code>
                  )}
                </div>

                {(step.tokens !== undefined || step.latencyMs !== undefined) && (
                  <div className="flex items-center gap-2 font-mono text-[10px] text-[var(--ink-muted)]">
                    {step.tokens !== undefined && <span>{step.tokens} tok</span>}
                    {step.latencyMs !== undefined && (
                      <span>{step.latencyMs}ms</span>
                    )}
                  </div>
                )}
              </div>

              {step.content && (
                <p className="mt-2.5 mb-0 whitespace-pre-wrap text-sm leading-relaxed text-[var(--ink-primary)]">
                  {step.content}
                </p>
              )}

              {formattedArgs && (
                <pre className="mt-2.5 mb-0 overflow-x-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-code)] p-3 font-mono text-xs leading-relaxed text-[var(--ink-secondary)]">
                  <code>{formattedArgs}</code>
                </pre>
              )}
            </div>
          );
        })}
      </div>

      {caption && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)]/60 px-4 py-2.5 text-xs text-[var(--ink-muted)] sm:px-6">
          {caption}
        </div>
      )}
    </section>
  );
}

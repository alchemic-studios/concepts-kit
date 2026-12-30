"use client";

import { useMemo, useState } from "react";
import type { PlotlyTrace } from "plotly.js-basic-dist-min";
import {
  ArrowUpRight,
  Calculator,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  Database,
  Download,
  FileCode2,
  FlaskConical,
  Gauge,
  GitCompareArrows,
  Search,
  Terminal,
} from "lucide-react";
import { PlotlyChart } from "./PlotlyChart";

function parseHighlightLines(spec?: number[] | string): Set<number> {
  const out = new Set<number>();
  if (!spec) return out;
  if (Array.isArray(spec)) {
    for (const n of spec) out.add(n);
    return out;
  }
  for (const part of spec.split(",")) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    if (trimmed.includes("-")) {
      const [a, b] = trimmed.split("-").map(Number);
      if (Number.isFinite(a) && Number.isFinite(b)) {
        for (let i = Math.min(a, b); i <= Math.max(a, b); i++) out.add(i);
      }
    } else {
      const n = Number(trimmed);
      if (Number.isFinite(n)) out.add(n);
    }
  }
  return out;
}

/* ============================================================================
 * 1. <CodeWalkthrough> — Step through annotated code with synchronized highlights
 * ========================================================================== */

export interface CodeWalkthroughStep {
  title: string;
  lines: number[] | string;
  explanation: string;
}

export interface CodeWalkthroughProps {
  title?: string;
  filename?: string;
  language?: string;
  code: string;
  steps: CodeWalkthroughStep[];
}

export function CodeWalkthrough({
  title = "Code walkthrough",
  filename,
  language = "python",
  code,
  steps,
}: CodeWalkthroughProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [copied, setCopied] = useState(false);

  const lines = useMemo(() => code.replace(/\r\n/g, "\n").split("\n"), [code]);
  const activeStep = steps[stepIdx];
  const highlighted = useMemo(
    () => parseHighlightLines(activeStep?.lines),
    [activeStep]
  );

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <section
      aria-label={title}
      className="my-6 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/55 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Code2
            className="h-4 w-4 shrink-0 text-[var(--brand-accent)]"
            aria-hidden="true"
          />
          <span className="text-sm font-semibold text-[var(--ink-primary)]">
            {title}
          </span>
          {filename && (
            <span className="rounded bg-[var(--surface-code)] px-2 py-0.5 font-mono text-[11px] text-[var(--ink-muted)]">
              {filename}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
            {language}
          </span>
          <button
            type="button"
            onClick={copyCode}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2 py-1 font-mono text-[11px] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12">
        {/* Code pane */}
        <div className="overflow-x-auto bg-[var(--surface-code)] p-3 font-mono text-xs leading-6 lg:col-span-7 lg:border-r lg:border-[var(--border-subtle)]">
          {lines.map((line, i) => {
            const lineNum = i + 1;
            const isHl = highlighted.has(lineNum);
            const dimmed = highlighted.size > 0 && !isHl;
            return (
              <div
                key={lineNum}
                className={`flex gap-3 rounded px-2 transition-opacity ${
                  isHl
                    ? "border-l-2 border-[var(--brand-accent)] bg-[var(--brand-accent-soft)]/70 text-[var(--ink-primary)]"
                    : dimmed
                      ? "opacity-45"
                      : "text-[var(--ink-primary)]"
                }`}
              >
                <span className="w-7 shrink-0 select-none text-right text-[var(--ink-muted)]">
                  {lineNum}
                </span>
                <span className="whitespace-pre">{line || " "}</span>
              </div>
            );
          })}
        </div>

        {/* Synchronized explanation pane */}
        <div className="flex flex-col justify-between p-4 lg:col-span-5">
          <div className="space-y-2">
            {steps.map((s, idx) => {
              const isActive = idx === stepIdx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setStepIdx(idx)}
                  className={`block w-full cursor-pointer rounded-xl border p-3 text-left transition-colors ${
                    isActive
                      ? "border-[var(--brand-accent)] bg-[var(--brand-accent-soft)]/50"
                      : "border-[var(--border-subtle)] bg-[var(--surface-subtle)]/40 hover:border-[var(--border-strong)]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--ink-primary)]">
                      {idx + 1}. {s.title}
                    </span>
                    <span className="font-mono text-[10px] text-[var(--ink-muted)]">
                      L{Array.isArray(s.lines) ? s.lines.join(",") : s.lines}
                    </span>
                  </div>
                  {isActive && (
                    <p className="mt-1.5 mb-0 text-xs leading-relaxed text-[var(--ink-secondary)]">
                      {s.explanation}
                    </p>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
            <button
              type="button"
              disabled={stepIdx === 0}
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-1 font-mono text-xs text-[var(--ink-primary)] disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Prev</span>
            </button>
            <span className="font-mono text-[11px] text-[var(--ink-muted)]">
              {stepIdx + 1} / {steps.length}
            </span>
            <button
              type="button"
              disabled={stepIdx === steps.length - 1}
              onClick={() => setStepIdx((i) => Math.min(steps.length - 1, i + 1))}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-1 font-mono text-xs text-[var(--ink-primary)] disabled:opacity-40"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * 2. <CodeDiff> — Highlight changes between implementations
 * ========================================================================== */

export interface CodeDiffProps {
  title?: string;
  filename?: string;
  before: string;
  after: string;
  beforeLabel?: string;
  afterLabel?: string;
  defaultMode?: "unified" | "split";
}

interface DiffLine {
  kind: "same" | "add" | "remove";
  text: string;
}

function computeLineDiff(before: string, after: string): DiffLine[] {
  const a = before.replace(/\r\n/g, "\n").split("\n");
  const b = after.replace(/\r\n/g, "\n").split("\n");
  const m = a.length;
  const n = b.length;

  // Standard LCS DP table
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0)
  );
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] =
        a[i] === b[j]
          ? dp[i + 1][j + 1] + 1
          : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      out.push({ kind: "same", text: a[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push({ kind: "remove", text: a[i] });
      i++;
    } else {
      out.push({ kind: "add", text: b[j] });
      j++;
    }
  }
  while (i < m) out.push({ kind: "remove", text: a[i++] });
  while (j < n) out.push({ kind: "add", text: b[j++] });
  return out;
}

export function CodeDiff({
  title = "Implementation diff",
  filename,
  before,
  after,
  beforeLabel = "Before",
  afterLabel = "After",
  defaultMode = "unified",
}: CodeDiffProps) {
  const [mode, setMode] = useState<"unified" | "split">(defaultMode);
  const diffLines = useMemo(() => computeLineDiff(before, after), [before, after]);

  const adds = diffLines.filter((l) => l.kind === "add").length;
  const removes = diffLines.filter((l) => l.kind === "remove").length;

  return (
    <section
      aria-label={title}
      className="my-6 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/55 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <GitCompareArrows
            className="h-4 w-4 shrink-0 text-[var(--brand-accent)]"
            aria-hidden="true"
          />
          <span className="text-sm font-semibold text-[var(--ink-primary)]">
            {title}
          </span>
          {filename && (
            <span className="rounded bg-[var(--surface-code)] px-2 py-0.5 font-mono text-[11px] text-[var(--ink-muted)]">
              {filename}
            </span>
          )}
          <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
            +{adds}
          </span>
          <span className="font-mono text-[11px] text-rose-600 dark:text-rose-400">
            −{removes}
          </span>
        </div>

        <div className="flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] p-0.5 font-mono text-[11px]">
          <button
            type="button"
            onClick={() => setMode("unified")}
            className={`cursor-pointer rounded-full px-2.5 py-0.5 ${
              mode === "unified"
                ? "bg-[var(--brand-accent)] text-white"
                : "text-[var(--ink-secondary)]"
            }`}
          >
            Unified
          </button>
          <button
            type="button"
            onClick={() => setMode("split")}
            className={`cursor-pointer rounded-full px-2.5 py-0.5 ${
              mode === "split"
                ? "bg-[var(--brand-accent)] text-white"
                : "text-[var(--ink-secondary)]"
            }`}
          >
            Split
          </button>
        </div>
      </div>

      {mode === "unified" ? (
        <div className="overflow-x-auto bg-[var(--surface-code)] p-3 font-mono text-xs leading-6">
          {diffLines.map((line, idx) => (
            <div
              key={idx}
              className={`flex gap-2 rounded px-2 ${
                line.kind === "add"
                  ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-200"
                  : line.kind === "remove"
                    ? "bg-rose-500/15 text-rose-800 dark:text-rose-200"
                    : "text-[var(--ink-secondary)]"
              }`}
            >
              <span className="w-4 shrink-0 select-none font-semibold">
                {line.kind === "add" ? "+" : line.kind === "remove" ? "−" : " "}
              </span>
              <span className="whitespace-pre">{line.text || " "}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid divide-y divide-[var(--border-subtle)] bg-[var(--surface-code)] font-mono text-xs leading-6 md:grid-cols-2 md:divide-x md:divide-y-0">
          <div className="overflow-x-auto p-3">
            <p className="m-0 mb-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400">
              {beforeLabel}
            </p>
            {before.split("\n").map((l, i) => (
              <div key={i} className="whitespace-pre text-[var(--ink-secondary)]">
                {l || " "}
              </div>
            ))}
          </div>
          <div className="overflow-x-auto p-3">
            <p className="m-0 mb-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              {afterLabel}
            </p>
            {after.split("\n").map((l, i) => (
              <div key={i} className="whitespace-pre text-[var(--ink-primary)]">
                {l || " "}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

/* ============================================================================
 * 3. <NotebookCard> — Launch Colab, Kaggle, GitHub, marimo or download
 * ========================================================================== */

export interface NotebookCardProps {
  title: string;
  description?: string;
  colabUrl?: string;
  kaggleUrl?: string;
  githubUrl?: string;
  marimoUrl?: string;
  downloadUrl?: string;
  runtime?: string;
  estimatedMinutes?: number;
}

export function NotebookCard({
  title,
  description,
  colabUrl,
  kaggleUrl,
  githubUrl,
  marimoUrl,
  downloadUrl,
  runtime = "Python 3",
  estimatedMinutes,
}: NotebookCardProps) {
  const links = [
    colabUrl && { label: "Open in Colab", href: colabUrl, primary: true },
    kaggleUrl && { label: "Open in Kaggle", href: kaggleUrl, primary: false },
    marimoUrl && { label: "Open in marimo", href: marimoUrl, primary: !colabUrl },
    githubUrl && { label: "View on GitHub", href: githubUrl, primary: false },
  ].filter(Boolean) as Array<{ label: string; href: string; primary: boolean }>;

  return (
    <aside className="my-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[var(--brand-accent)]">
            <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>NOTEBOOK</span>
            <span aria-hidden="true">·</span>
            <span className="text-[var(--ink-muted)]">{runtime}</span>
            {estimatedMinutes && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[var(--ink-muted)]">
                  ~{estimatedMinutes} min
                </span>
              </>
            )}
          </div>
          <h4 className="m-0 text-base font-semibold text-[var(--ink-primary)]">
            {title}
          </h4>
          {description && (
            <p className="m-0 text-sm leading-relaxed text-[var(--ink-secondary)]">
              {description}
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {links.map((l) => (
          <a
            key={l.label}
            href={l.href}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex min-h-8 items-center gap-1 rounded-full px-3.5 py-1 font-mono text-xs font-medium !no-underline transition-opacity hover:opacity-90 ${
              l.primary
                ? "bg-[var(--brand-accent)] !text-white"
                : "border border-[var(--border-subtle)] bg-[var(--surface-subtle)] !text-[var(--ink-primary)] hover:border-[var(--brand-accent)]"
            }`}
          >
            <span>{l.label}</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        ))}
        {downloadUrl && (
          <a
            href={downloadUrl}
            download
            className="inline-flex min-h-8 items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-1 font-mono text-xs font-medium !text-[var(--ink-secondary)] !no-underline hover:border-[var(--brand-accent)] hover:!text-[var(--brand-accent)]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download .ipynb</span>
          </a>
        )}
      </div>
    </aside>
  );
}

/* ============================================================================
 * 4. <Experiment> — Hypothesis, variable runs, and observed results
 * ========================================================================== */

export interface ExperimentRun {
  label: string;
  variables: Record<string, string | number>;
  metrics: Record<string, string | number>;
  observation: string;
}

export interface ExperimentProps {
  title: string;
  hypothesis: string;
  runs: ExperimentRun[];
  conclusion?: string;
}

export function Experiment({
  title,
  hypothesis,
  runs,
  conclusion,
}: ExperimentProps) {
  const [runIdx, setRunIdx] = useState(0);
  const current = runs[runIdx];

  return (
    <section
      aria-label={title}
      className="my-6 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs"
    >
      <div className="border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/55 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--brand-accent)]">
          <FlaskConical className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Experiment · {title}</span>
        </div>
        <p className="mt-1.5 mb-0 text-sm text-[var(--ink-primary)]">
          <strong className="font-semibold">Hypothesis: </strong>
          {hypothesis}
        </p>
      </div>

      {runs.length > 0 && (
        <div className="p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-1.5">
            {runs.map((r, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setRunIdx(idx)}
                className={`cursor-pointer rounded-full border px-3 py-1 font-mono text-xs transition-colors ${
                  idx === runIdx
                    ? "border-[var(--brand-accent)] bg-[var(--brand-accent)] font-semibold text-white"
                    : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          {current && (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/45 p-3.5">
                <p className="m-0 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  Variables
                </p>
                <dl className="mt-2 mb-0 space-y-1.5">
                  {Object.entries(current.variables).map(([k, v]) => (
                    <div
                      key={k}
                      className="flex justify-between gap-2 font-mono text-xs"
                    >
                      <dt className="text-[var(--ink-secondary)]">{k}</dt>
                      <dd className="m-0 font-semibold text-[var(--ink-primary)]">
                        {String(v)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div className="rounded-xl border border-[var(--brand-accent)]/30 bg-[var(--brand-accent-soft)]/45 p-3.5">
                <p className="m-0 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--brand-accent)]">
                  Observed results
                </p>
                <dl className="mt-2 mb-0 space-y-1.5">
                  {Object.entries(current.metrics).map(([k, v]) => (
                    <div
                      key={k}
                      className="flex justify-between gap-2 font-mono text-xs"
                    >
                      <dt className="text-[var(--ink-secondary)]">{k}</dt>
                      <dd className="m-0 font-semibold text-[var(--ink-primary)]">
                        {String(v)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          )}

          {current?.observation && (
            <p className="mt-3.5 mb-0 text-sm leading-relaxed text-[var(--ink-secondary)]">
              {current.observation}
            </p>
          )}
        </div>
      )}

      {conclusion && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)]/45 px-4 py-3 text-sm text-[var(--ink-primary)] sm:px-5">
          <strong>Takeaway: </strong>
          {conclusion}
        </div>
      )}
    </section>
  );
}

/* ============================================================================
 * 5. <OutputBlock> — Expected terminal or model output display
 * ========================================================================== */

export interface OutputBlockProps {
  title?: string;
  command?: string;
  output: string;
  format?: "terminal" | "json" | "log" | "model";
  status?: "success" | "warning" | "error";
}

export function OutputBlock({
  title,
  command,
  output,
  format = "terminal",
  status = "success",
}: OutputBlockProps) {
  const [copied, setCopied] = useState(false);

  const statusColor =
    status === "error"
      ? "bg-rose-500"
      : status === "warning"
        ? "bg-amber-500"
        : "bg-emerald-500";

  return (
    <figure className="my-6 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-code)] shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/65 px-3.5 py-2">
        <div className="flex items-center gap-2 font-mono text-xs text-[var(--ink-secondary)]">
          <span className={`h-2 w-2 rounded-full ${statusColor}`} aria-hidden="true" />
          <Terminal className="h-3.5 w-3.5 text-[var(--ink-muted)]" aria-hidden="true" />
          <span>{title ?? `${format.toUpperCase()} output`}</span>
        </div>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(output);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            } catch {
              // ignore
            }
          }}
          className="inline-flex cursor-pointer items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2 py-0.5 font-mono text-[11px] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <div className="overflow-x-auto p-3.5 font-mono text-xs leading-relaxed">
        {command && (
          <div className="mb-2 text-[var(--brand-accent)]">
            <span className="select-none opacity-65">$ </span>
            {command}
          </div>
        )}
        <pre className="m-0 whitespace-pre-wrap text-[var(--ink-primary)]">
          {output}
        </pre>
      </div>
    </figure>
  );
}

/* ============================================================================
 * 6. <BenchmarkChart> — Compare algorithms & hardware via lazy Plotly
 * ========================================================================== */

export interface BenchmarkMetric {
  key: string;
  label: string;
  unit?: string;
  lowerIsBetter?: boolean;
}

export interface BenchmarkEntry {
  name: string;
  group?: string;
  values: Record<string, number>;
}

export interface BenchmarkChartProps {
  title?: string;
  caption?: string;
  metrics: BenchmarkMetric[];
  entries: BenchmarkEntry[];
  height?: number;
}

export function BenchmarkChart({
  title = "Performance benchmark",
  caption,
  metrics,
  entries,
  height = 300,
}: BenchmarkChartProps) {
  const [metricIdx, setMetricIdx] = useState(0);
  const activeMetric = metrics[metricIdx] ?? metrics[0];

  const traces = useMemo<PlotlyTrace[]>(() => {
    if (!activeMetric) return [];
    return [
      {
        type: "bar",
        name: activeMetric.label,
        x: entries.map((e) => e.name),
        y: entries.map((e) => e.values[activeMetric.key] ?? 0),
        text: entries.map(
          (e) =>
            `${e.values[activeMetric.key] ?? 0}${activeMetric.unit ? ` ${activeMetric.unit}` : ""}`
        ),
        textposition: "auto",
      },
    ];
  }, [entries, activeMetric]);

  return (
    <figure className="my-6 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/55 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Gauge
            className="h-4 w-4 shrink-0 text-[var(--brand-accent)]"
            aria-hidden="true"
          />
          <span className="text-sm font-semibold text-[var(--ink-primary)]">
            {title}
          </span>
        </div>
        {metrics.length > 1 && (
          <div className="flex flex-wrap gap-1">
            {metrics.map((m, idx) => (
              <button
                key={m.key}
                type="button"
                onClick={() => setMetricIdx(idx)}
                className={`cursor-pointer rounded-full px-2.5 py-0.5 font-mono text-[11px] ${
                  idx === metricIdx
                    ? "bg-[var(--brand-accent)] text-white"
                    : "border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-secondary)]"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="p-3 sm:p-4">
        {activeMetric && (
          <p className="m-0 mb-2 font-mono text-[11px] text-[var(--ink-muted)]">
            {activeMetric.label}
            {activeMetric.unit ? ` (${activeMetric.unit})` : ""} ·{" "}
            {activeMetric.lowerIsBetter ? "Lower is better" : "Higher is better"}
          </p>
        )}
        <PlotlyChart
          data={traces}
          layout={{
            yaxis: {
              title: {
                text: activeMetric?.unit
                  ? `${activeMetric.label} (${activeMetric.unit})`
                  : activeMetric?.label ?? "",
              },
            },
          }}
          height={height}
          ariaLabel={title}
        />
      </div>

      {caption && (
        <figcaption className="border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)]/50 px-4 py-2.5 text-xs text-[var(--ink-muted)]">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

/* ============================================================================
 * 7. <CostCalculator> — Estimate training, inference & infrastructure costs
 * ========================================================================== */

export interface CostTierOption {
  name: string;
  /** USD per 1M input tokens (inference) or USD per GPU-hour (training) */
  rateA: number;
  /** USD per 1M output tokens (inference) or GPUs per node (training) */
  rateB?: number;
  note?: string;
}

export interface CostCalculatorProps {
  title?: string;
  mode?: "inference" | "training";
  options?: CostTierOption[];
}

const DEFAULT_INFERENCE_TIERS: CostTierOption[] = [
  { name: "Fast / Flash tier", rateA: 0.15, rateB: 0.6, note: "High-throughput routing & extraction" },
  { name: "Frontier / Pro tier", rateA: 2.5, rateB: 10.0, note: "Complex reasoning & synthesis" },
  { name: "Self-hosted 8B (1× L40S)", rateA: 0.1, rateB: 0.25, note: "Amortized at ~50% utilization" },
];

const DEFAULT_TRAINING_TIERS: CostTierOption[] = [
  { name: "1× RTX 4090 (24 GB)", rateA: 0.45, note: "LoRA & small robotics policies" },
  { name: "1× H100 SXM (80 GB)", rateA: 2.9, note: "Mid-scale fine-tuning & RL" },
  { name: "8× H100 Node (640 GB)", rateA: 22.0, note: "Multi-GPU pretraining & large batches" },
];

export function CostCalculator({
  title,
  mode = "inference",
  options,
}: CostCalculatorProps) {
  const tiers =
    options && options.length > 0
      ? options
      : mode === "training"
        ? DEFAULT_TRAINING_TIERS
        : DEFAULT_INFERENCE_TIERS;

  const [tierIdx, setTierIdx] = useState(0);
  // Inference sliders
  const [requestsPerDay, setRequestsPerDay] = useState(10000);
  const [inputTokens, setInputTokens] = useState(1500);
  const [outputTokens, setOutputTokens] = useState(400);
  // Training sliders
  const [hours, setHours] = useState(24);
  const [runsPerMonth, setRunsPerMonth] = useState(4);

  const tier = tiers[tierIdx] ?? tiers[0];

  const stats = useMemo(() => {
    if (mode === "training") {
      const perRun = tier.rateA * hours;
      const monthly = perRun * runsPerMonth;
      return {
        primaryLabel: "Cost per run",
        primary: perRun,
        secondaryLabel: "Monthly total",
        secondary: monthly,
        detail: `${hours} hrs × $${tier.rateA.toFixed(2)}/hr × ${runsPerMonth} runs/mo`,
      };
    }
    const dailyIn = (requestsPerDay * inputTokens) / 1_000_000;
    const dailyOut = (requestsPerDay * outputTokens) / 1_000_000;
    const daily = dailyIn * tier.rateA + dailyOut * (tier.rateB ?? tier.rateA);
    const monthly = daily * 30;
    return {
      primaryLabel: "Daily cost",
      primary: daily,
      secondaryLabel: "Monthly (30d)",
      secondary: monthly,
      detail: `${dailyIn.toFixed(1)}M in + ${dailyOut.toFixed(1)}M out tokens/day`,
    };
  }, [mode, tier, requestsPerDay, inputTokens, outputTokens, hours, runsPerMonth]);

  return (
    <section
      aria-label={title ?? "Cost calculator"}
      className="my-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-6"
    >
      <div className="flex items-center gap-2">
        <Calculator
          className="h-4 w-4 shrink-0 text-[var(--brand-accent)]"
          aria-hidden="true"
        />
        <h3 className="m-0 text-sm font-semibold text-[var(--ink-primary)] sm:text-base">
          {title ??
            (mode === "training"
              ? "Training infrastructure cost estimator"
              : "Inference cost estimator")}
        </h3>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {tiers.map((t, idx) => (
          <button
            key={t.name}
            type="button"
            onClick={() => setTierIdx(idx)}
            className={`cursor-pointer rounded-full border px-3 py-1 font-mono text-xs transition-colors ${
              idx === tierIdx
                ? "border-[var(--brand-accent)] bg-[var(--brand-accent)] font-semibold text-white"
                : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)]"
            }`}
          >
            {t.name}
          </button>
        ))}
      </div>
      {tier.note && (
        <p className="mt-2 mb-0 text-xs text-[var(--ink-muted)]">{tier.note}</p>
      )}

      {mode === "training" ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/50 p-3 text-xs">
            <span className="flex justify-between">
              <span>Hours per run</span>
              <strong className="font-mono text-[var(--brand-accent)]">
                {hours} h
              </strong>
            </span>
            <input
              type="range"
              min={1}
              max={240}
              value={hours}
              onChange={(e) => setHours(Number(e.target.value))}
              className="accent-[var(--brand-accent)]"
            />
          </label>
          <label className="flex flex-col gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/50 p-3 text-xs">
            <span className="flex justify-between">
              <span>Runs per month</span>
              <strong className="font-mono text-[var(--brand-accent)]">
                {runsPerMonth}
              </strong>
            </span>
            <input
              type="range"
              min={1}
              max={30}
              value={runsPerMonth}
              onChange={(e) => setRunsPerMonth(Number(e.target.value))}
              className="accent-[var(--brand-accent)]"
            />
          </label>
        </div>
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <label className="flex flex-col gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/50 p-3 text-xs">
            <span className="flex justify-between">
              <span>Requests / day</span>
              <strong className="font-mono text-[var(--brand-accent)]">
                {requestsPerDay.toLocaleString()}
              </strong>
            </span>
            <input
              type="range"
              min={500}
              max={200000}
              step={500}
              value={requestsPerDay}
              onChange={(e) => setRequestsPerDay(Number(e.target.value))}
              className="accent-[var(--brand-accent)]"
            />
          </label>
          <label className="flex flex-col gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/50 p-3 text-xs">
            <span className="flex justify-between">
              <span>Avg input tokens</span>
              <strong className="font-mono text-[var(--brand-accent)]">
                {inputTokens.toLocaleString()}
              </strong>
            </span>
            <input
              type="range"
              min={100}
              max={32000}
              step={100}
              value={inputTokens}
              onChange={(e) => setInputTokens(Number(e.target.value))}
              className="accent-[var(--brand-accent)]"
            />
          </label>
          <label className="flex flex-col gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/50 p-3 text-xs">
            <span className="flex justify-between">
              <span>Avg output tokens</span>
              <strong className="font-mono text-[var(--brand-accent)]">
                {outputTokens.toLocaleString()}
              </strong>
            </span>
            <input
              type="range"
              min={50}
              max={4000}
              step={50}
              value={outputTokens}
              onChange={(e) => setOutputTokens(Number(e.target.value))}
              className="accent-[var(--brand-accent)]"
            />
          </label>
        </div>
      )}

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/45 p-3.5">
          <p className="m-0 font-mono text-[11px] uppercase text-[var(--ink-muted)]">
            {stats.primaryLabel}
          </p>
          <p className="mt-1 mb-0 font-mono text-2xl font-semibold text-[var(--ink-primary)]">
            ${stats.primary.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--brand-accent)]/35 bg-[var(--brand-accent-soft)]/50 p-3.5">
          <p className="m-0 font-mono text-[11px] uppercase text-[var(--brand-accent)]">
            {stats.secondaryLabel}
          </p>
          <p className="mt-1 mb-0 font-mono text-2xl font-semibold text-[var(--ink-primary)]">
            ${stats.secondary.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="mt-1 mb-0 font-mono text-[11px] text-[var(--ink-muted)]">
            {stats.detail}
          </p>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * 8. <DatasetExplorer> — Preview individual samples & dataset structure
 * ========================================================================== */

export interface DatasetSplitInfo {
  name: string;
  count: number;
}

export interface DatasetExplorerProps {
  name: string;
  description?: string;
  splits?: DatasetSplitInfo[];
  samples: Array<Record<string, unknown>>;
}

export function DatasetExplorer({
  name,
  description,
  splits,
  samples,
}: DatasetExplorerProps) {
  const [query, setQuery] = useState("");
  const [idx, setIdx] = useState(0);
  const [view, setView] = useState<"card" | "json">("card");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return samples;
    return samples.filter((s) =>
      JSON.stringify(s).toLowerCase().includes(q)
    );
  }, [samples, query]);

  const safeIdx = Math.min(idx, Math.max(0, filtered.length - 1));
  const current = filtered[safeIdx];
  const fields = useMemo(
    () => (samples[0] ? Object.keys(samples[0]) : []),
    [samples]
  );

  return (
    <section
      aria-label={`Dataset explorer: ${name}`}
      className="my-6 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/55 px-4 py-3">
        <div>
          <div className="flex items-center gap-2">
            <Database
              className="h-4 w-4 shrink-0 text-[var(--brand-accent)]"
              aria-hidden="true"
            />
            <h3 className="m-0 text-sm font-semibold text-[var(--ink-primary)]">
              {name}
            </h3>
            <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2 py-0.5 font-mono text-[10px] text-[var(--ink-muted)]">
              {fields.length} fields
            </span>
          </div>
          {description && (
            <p className="mt-0.5 mb-0 text-xs text-[var(--ink-secondary)]">
              {description}
            </p>
          )}
        </div>

        <div className="flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] p-0.5 font-mono text-[11px]">
          <button
            type="button"
            onClick={() => setView("card")}
            className={`cursor-pointer rounded-full px-2.5 py-0.5 ${
              view === "card"
                ? "bg-[var(--brand-accent)] text-white"
                : "text-[var(--ink-secondary)]"
            }`}
          >
            Fields
          </button>
          <button
            type="button"
            onClick={() => setView("json")}
            className={`cursor-pointer rounded-full px-2.5 py-0.5 ${
              view === "json"
                ? "bg-[var(--brand-accent)] text-white"
                : "text-[var(--ink-secondary)]"
            }`}
          >
            JSON
          </button>
        </div>
      </div>

      {splits && splits.length > 0 && (
        <div className="flex flex-wrap gap-3 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/30 px-4 py-2 font-mono text-[11px] text-[var(--ink-muted)]">
          {splits.map((s) => (
            <span key={s.name}>
              <strong className="text-[var(--ink-primary)]">{s.name}:</strong>{" "}
              {s.count.toLocaleString()}
            </span>
          ))}
        </div>
      )}

      <div className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="relative min-w-44 max-w-xs flex-1">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setIdx(0);
              }}
              placeholder="Search samples..."
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/50 py-1 pl-8 pr-2.5 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--brand-accent)] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5 font-mono text-xs text-[var(--ink-muted)]">
            <button
              type="button"
              disabled={safeIdx <= 0}
              onClick={() => setIdx((i) => Math.max(0, i - 1))}
              aria-label="Previous sample"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span>
              {filtered.length === 0 ? "0 / 0" : `${safeIdx + 1} / ${filtered.length}`}
            </span>
            <button
              type="button"
              disabled={safeIdx >= filtered.length - 1}
              onClick={() => setIdx((i) => Math.min(filtered.length - 1, i + 1))}
              aria-label="Next sample"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] disabled:opacity-40"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="mt-3">
          {!current ? (
            <p className="py-6 text-center text-xs text-[var(--ink-muted)]">
              No matching samples.
            </p>
          ) : view === "json" ? (
            <pre className="m-0 overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-code)] p-3.5 font-mono text-xs text-[var(--ink-primary)]">
              {JSON.stringify(current, null, 2)}
            </pre>
          ) : (
            <dl className="m-0 divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/35">
              {Object.entries(current).map(([k, v]) => (
                <div key={k} className="grid gap-1 px-3.5 py-2.5 sm:grid-cols-12">
                  <dt className="font-mono text-xs font-semibold text-[var(--ink-muted)] sm:col-span-3">
                    {k}
                  </dt>
                  <dd className="m-0 text-xs leading-relaxed text-[var(--ink-primary)] sm:col-span-9">
                    {typeof v === "object" && v !== null
                      ? JSON.stringify(v)
                      : String(v)}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </section>
  );
}

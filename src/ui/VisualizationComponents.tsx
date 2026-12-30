"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { PlotlyLayout, PlotlyTrace } from "plotly.js-basic-dist-min";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  MoveHorizontal,
  Pause,
  Play,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { PlotlyChart } from "./PlotlyChart";

/* ============================================================================
 * Safe Math Expression Evaluator (zero eval / Function)
 * Supports: + - * / ^ ( ) unary minus, identifiers, and common math functions.
 * ========================================================================== */

type MathToken =
  | { type: "num"; value: number }
  | { type: "id"; value: string }
  | { type: "op"; value: string }
  | { type: "paren"; value: "(" | ")" }
  | { type: "comma" };

function tokenizeMath(expr: string): MathToken[] {
  const tokens: MathToken[] = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let num = "";
      while (i < expr.length && /[0-9.eE]/.test(expr[i])) {
        num += expr[i++];
      }
      tokens.push({ type: "num", value: Number(num) });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let id = "";
      while (i < expr.length && /[a-zA-Z0-9_]/.test(expr[i])) {
        id += expr[i++];
      }
      tokens.push({ type: "id", value: id });
      continue;
    }
    if ("+-*/^".includes(ch)) {
      tokens.push({ type: "op", value: ch });
      i++;
      continue;
    }
    if (ch === "(" || ch === ")") {
      tokens.push({ type: "paren", value: ch });
      i++;
      continue;
    }
    if (ch === ",") {
      tokens.push({ type: "comma" });
      i++;
      continue;
    }
    i++;
  }
  return tokens;
}

const SAFE_MATH_FNS: Record<string, (...args: number[]) => number> = {
  sqrt: Math.sqrt,
  abs: Math.abs,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  exp: Math.exp,
  log: Math.log,
  ln: Math.log,
  log2: Math.log2,
  log10: Math.log10,
  pow: Math.pow,
  min: Math.min,
  max: Math.max,
  round: Math.round,
  floor: Math.floor,
  ceil: Math.ceil,
};

export function evaluateSafeMath(
  expression: string,
  vars: Record<string, number>
): number {
  const tokens = tokenizeMath(expression);
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseAddSub(): number {
    let left = parseMulDiv();
    while (
      peek()?.type === "op" &&
      ((peek() as { value: string }).value === "+" ||
        (peek() as { value: string }).value === "-")
    ) {
      const op = (consume() as { value: string }).value;
      const right = parseMulDiv();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }

  function parseMulDiv(): number {
    let left = parsePow();
    while (
      peek()?.type === "op" &&
      ((peek() as { value: string }).value === "*" ||
        (peek() as { value: string }).value === "/")
    ) {
      const op = (consume() as { value: string }).value;
      const right = parsePow();
      left = op === "*" ? left * right : right === 0 ? NaN : left / right;
    }
    return left;
  }

  function parsePow(): number {
    let base = parseUnary();
    if (peek()?.type === "op" && (peek() as { value: string }).value === "^") {
      consume();
      const exp = parsePow();
      base = Math.pow(base, exp);
    }
    return base;
  }

  function parseUnary(): number {
    if (peek()?.type === "op" && (peek() as { value: string }).value === "-") {
      consume();
      return -parseUnary();
    }
    if (peek()?.type === "op" && (peek() as { value: string }).value === "+") {
      consume();
      return parseUnary();
    }
    return parsePrimary();
  }

  function parsePrimary(): number {
    const tok = peek();
    if (!tok) return NaN;
    if (tok.type === "num") {
      consume();
      return tok.value;
    }
    if (tok.type === "id") {
      consume();
      if (peek()?.type === "paren" && (peek() as { value: string }).value === "(") {
        consume();
        const args: number[] = [];
        if (
          !(peek()?.type === "paren" && (peek() as { value: string }).value === ")")
        ) {
          args.push(parseAddSub());
          while (peek()?.type === "comma") {
            consume();
            args.push(parseAddSub());
          }
        }
        if (peek()?.type === "paren") consume();
        const fn = SAFE_MATH_FNS[tok.value.toLowerCase()];
        return fn ? fn(...args) : NaN;
      }
      if (tok.value.toLowerCase() === "pi") return Math.PI;
      if (tok.value.toLowerCase() === "e") return Math.E;
      return vars[tok.value] ?? NaN;
    }
    if (tok.type === "paren" && tok.value === "(") {
      consume();
      const val = parseAddSub();
      if (peek()?.type === "paren") consume();
      return val;
    }
    return NaN;
  }

  const result = parseAddSub();
  return Number.isFinite(result) ? result : 0;
}

/* ============================================================================
 * 1. <InteractivePlot> — Line, bar, scatter, area, histogram, box, pie (Plotly)
 * ========================================================================== */

export type PlotKind =
  | "line"
  | "bar"
  | "scatter"
  | "area"
  | "histogram"
  | "box"
  | "pie";

export interface PlotSeries {
  name: string;
  x?: Array<number | string>;
  y?: Array<number | string>;
  values?: number[];
  labels?: string[];
  type?: PlotKind;
  color?: string;
}

export interface InteractivePlotProps {
  title?: string;
  caption?: string;
  type?: PlotKind;
  series?: PlotSeries[];
  /** Raw Plotly traces escape hatch for advanced plots */
  traces?: PlotlyTrace[];
  xLabel?: string;
  yLabel?: string;
  height?: number;
  allowLogToggle?: boolean;
  defaultLogY?: boolean;
  barmode?: "group" | "stack" | "overlay";
}

export function InteractivePlot({
  title,
  caption,
  type = "line",
  series = [],
  traces,
  xLabel,
  yLabel,
  height = 340,
  allowLogToggle = false,
  defaultLogY = false,
  barmode = "group",
}: InteractivePlotProps) {
  const [logY, setLogY] = useState(defaultLogY);

  const plotlyData = useMemo<PlotlyTrace[]>(() => {
    if (traces && traces.length > 0) return traces;
    return series.map((s) => {
      const kind = s.type ?? type;
      const baseColor = s.color ? { color: s.color } : undefined;
      if (kind === "pie") {
        return {
          type: "pie",
          name: s.name,
          labels: s.labels ?? (s.x?.map(String) ?? []),
          values: s.values ?? (s.y?.map(Number) ?? []),
          hole: 0.35,
        };
      }
      if (kind === "histogram") {
        return {
          type: "histogram",
          name: s.name,
          x: s.x ?? s.values,
          opacity: 0.78,
          marker: baseColor,
        };
      }
      if (kind === "box") {
        return {
          type: "box",
          name: s.name,
          y: s.y ?? s.values,
          marker: baseColor,
        };
      }
      if (kind === "bar") {
        return {
          type: "bar",
          name: s.name,
          x: s.x,
          y: s.y,
          marker: baseColor,
        };
      }
      if (kind === "scatter") {
        return {
          type: "scatter",
          mode: "markers",
          name: s.name,
          x: s.x,
          y: s.y,
          marker: { size: 8, ...(baseColor ?? {}) },
        };
      }
      if (kind === "area") {
        return {
          type: "scatter",
          mode: "lines",
          fill: "tozeroy",
          name: s.name,
          x: s.x,
          y: s.y,
          line: { width: 2.2, ...(baseColor ?? {}) },
        };
      }
      return {
        type: "scatter",
        mode: "lines+markers",
        name: s.name,
        x: s.x,
        y: s.y,
        line: { width: 2.4, ...(baseColor ?? {}) },
        marker: { size: 5, ...(baseColor ?? {}) },
      };
    });
  }, [series, traces, type]);

  const layout = useMemo<PlotlyLayout>(
    () => ({
      barmode,
      xaxis: xLabel ? { title: { text: xLabel, standoff: 10 } } : {},
      yaxis: {
        ...(yLabel ? { title: { text: yLabel, standoff: 10 } } : {}),
        type: logY ? "log" : "linear",
      },
    }),
    [barmode, xLabel, yLabel, logY]
  );

  return (
    <figure className="my-6 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs">
      {(title || allowLogToggle) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/55 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <BarChart3
              className="h-4 w-4 shrink-0 text-[var(--brand-accent)]"
              aria-hidden="true"
            />
            {title && (
              <span className="text-sm font-semibold text-[var(--ink-primary)]">
                {title}
              </span>
            )}
          </div>
          {allowLogToggle && (
            <button
              type="button"
              onClick={() => setLogY((v) => !v)}
              className="cursor-pointer rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--ink-secondary)] hover:border-[var(--brand-accent)] hover:text-[var(--brand-accent)]"
            >
              Y-axis: {logY ? "Log" : "Linear"}
            </button>
          )}
        </div>
      )}
      <div className="p-3 sm:p-4">
        <PlotlyChart
          data={plotlyData}
          layout={layout}
          height={height}
          ariaLabel={title ?? "Interactive plot"}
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
 * 2. <ParameterPlayground> — Sliders & controls linked to live calculations
 * ========================================================================== */

export interface PlaygroundControl {
  id: string;
  label: string;
  min: number;
  max: number;
  step?: number;
  defaultValue: number;
  unit?: string;
}

export interface PlaygroundOutput {
  label: string;
  /** Safe math formula using control IDs (e.g. "2 * n * d_k / 1e6") */
  formula: string;
  unit?: string;
  decimals?: number;
  detail?: string;
}

export interface ParameterPlaygroundProps {
  title?: string;
  description?: string;
  controls: PlaygroundControl[];
  outputs?: PlaygroundOutput[];
  /** Optional custom React render/compute callback for TSX usage */
  renderResult?: (values: Record<string, number>) => ReactNode;
  /** Optional live Plotly curve evaluated across xRange using control values + `x` */
  plot?: {
    xLabel?: string;
    yLabel?: string;
    xMin: number;
    xMax: number;
    points?: number;
    series: Array<{ name: string; formula: string }>;
  };
}

export function ParameterPlayground({
  title = "Parameter playground",
  description,
  controls,
  outputs = [],
  renderResult,
  plot,
}: ParameterPlaygroundProps) {
  const defaults = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of controls) map[c.id] = c.defaultValue;
    return map;
  }, [controls]);

  const [values, setValues] = useState<Record<string, number>>(defaults);

  const computedOutputs = useMemo(
    () =>
      outputs.map((out) => {
        const val = evaluateSafeMath(out.formula, values);
        const formatted =
          out.decimals !== undefined
            ? val.toFixed(out.decimals)
            : Number.isInteger(val)
              ? val.toLocaleString()
              : val.toFixed(2);
        return { ...out, formatted };
      }),
    [outputs, values]
  );

  const plotTraces = useMemo<PlotlyTrace[] | null>(() => {
    if (!plot) return null;
    const n = Math.max(10, Math.min(200, plot.points ?? 60));
    const xs: number[] = [];
    for (let i = 0; i < n; i++) {
      xs.push(plot.xMin + ((plot.xMax - plot.xMin) * i) / (n - 1));
    }
    return plot.series.map((s) => ({
      type: "scatter",
      mode: "lines",
      name: s.name,
      x: xs,
      y: xs.map((x) => evaluateSafeMath(s.formula, { ...values, x })),
      line: { width: 2.5 },
    }));
  }, [plot, values]);

  return (
    <section
      aria-label={title}
      className="my-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <SlidersHorizontal
              className="h-4 w-4 shrink-0 text-[var(--brand-accent)]"
              aria-hidden="true"
            />
            <h3 className="m-0 text-sm font-semibold text-[var(--ink-primary)] sm:text-base">
              {title}
            </h3>
          </div>
          {description && (
            <p className="mt-1 mb-0 text-xs text-[var(--ink-secondary)]">
              {description}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => setValues(defaults)}
          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2.5 py-1 font-mono text-[11px] text-[var(--ink-muted)] hover:border-[var(--brand-accent)] hover:text-[var(--ink-primary)]"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {controls.map((c) => {
          const val = values[c.id] ?? c.defaultValue;
          return (
            <label
              key={c.id}
              className="flex flex-col gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/50 p-3"
            >
              <span className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-[var(--ink-primary)]">
                  {c.label}
                </span>
                <span className="font-mono font-semibold text-[var(--brand-accent)]">
                  {val}
                  {c.unit ? ` ${c.unit}` : ""}
                </span>
              </span>
              <input
                type="range"
                min={c.min}
                max={c.max}
                step={c.step ?? 1}
                value={val}
                onChange={(e) =>
                  setValues((prev) => ({
                    ...prev,
                    [c.id]: Number(e.target.value),
                  }))
                }
                className="w-full cursor-pointer accent-[var(--brand-accent)]"
              />
              <span className="flex justify-between font-mono text-[10px] text-[var(--ink-muted)]">
                <span>
                  {c.min}
                  {c.unit ?? ""}
                </span>
                <span>
                  {c.max}
                  {c.unit ?? ""}
                </span>
              </span>
            </label>
          );
        })}
      </div>

      {computedOutputs.length > 0 && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {computedOutputs.map((out, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-[var(--brand-accent)]/25 bg-[var(--brand-accent-soft)]/45 p-3.5"
            >
              <p className="m-0 font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                {out.label}
              </p>
              <p className="mt-1 mb-0 font-mono text-xl font-semibold text-[var(--ink-primary)]">
                {out.formatted}
                {out.unit && (
                  <span className="ml-1 text-xs font-normal text-[var(--ink-secondary)]">
                    {out.unit}
                  </span>
                )}
              </p>
              {out.detail && (
                <p className="mt-1 mb-0 text-xs text-[var(--ink-secondary)]">
                  {out.detail}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {renderResult && <div className="mt-4">{renderResult(values)}</div>}

      {plotTraces && plot && (
        <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-page)]/50 p-2">
          <PlotlyChart
            data={plotTraces}
            layout={{
              xaxis: plot.xLabel ? { title: { text: plot.xLabel } } : {},
              yaxis: plot.yLabel ? { title: { text: plot.yLabel } } : {},
            }}
            height={260}
            ariaLabel={`${title} live plot`}
          />
        </div>
      )}
    </section>
  );
}

/* ============================================================================
 * 3. <DataTable> — Sortable, searchable numerical table
 * ========================================================================== */

export interface DataTableColumn {
  key: string;
  label: string;
  align?: "left" | "right" | "center";
  unit?: string;
}

export interface DataTableProps {
  title?: string;
  caption?: string;
  columns: DataTableColumn[];
  rows: Array<Record<string, string | number | boolean | null | undefined>>;
  searchable?: boolean;
  exportCsv?: boolean;
}

export function DataTable({
  title,
  caption,
  columns,
  rows,
  searchable = true,
  exportCsv = true,
}: DataTableProps) {
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = q
      ? rows.filter((row) =>
          columns.some((col) =>
            String(row[col.key] ?? "")
              .toLowerCase()
              .includes(q)
          )
        )
      : rows;

    if (!sortKey) return base;
    return [...base].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      const an = typeof av === "number" ? av : Number(av);
      const bn = typeof bv === "number" ? bv : Number(bv);
      if (!Number.isNaN(an) && !Number.isNaN(bn)) {
        return sortDir === "asc" ? an - bn : bn - an;
      }
      return sortDir === "asc"
        ? String(av ?? "").localeCompare(String(bv ?? ""))
        : String(bv ?? "").localeCompare(String(av ?? ""));
    });
  }, [rows, columns, query, sortKey, sortDir]);

  const toggleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const downloadCsv = () => {
    const header = columns.map((c) => `"${c.label.replace(/"/g, '""')}"`).join(",");
    const body = filtered
      .map((r) =>
        columns
          .map((c) => `"${String(r[c.key] ?? "").replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");
    const blob = new Blob([`${header}\n${body}`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(title ?? "data").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <figure className="my-6 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs">
      {(title || searchable || exportCsv) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/55 px-4 py-2.5">
          {title && (
            <span className="text-sm font-semibold text-[var(--ink-primary)]">
              {title}
            </span>
          )}
          <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
            {searchable && (
              <div className="relative min-w-44 max-w-xs flex-1">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter rows..."
                  aria-label="Filter table rows"
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] py-1 pl-8 pr-2.5 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--brand-accent)] focus:outline-none"
                />
              </div>
            )}
            {exportCsv && (
              <button
                type="button"
                onClick={downloadCsv}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 font-mono text-[11px] text-[var(--ink-secondary)] hover:border-[var(--brand-accent)] hover:text-[var(--brand-accent)]"
              >
                <Download className="h-3 w-3" aria-hidden="true" />
                <span>CSV</span>
              </button>
            )}
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="m-0 w-full border-collapse text-left text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/35">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-3.5 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)] ${
                    col.align === "right"
                      ? "text-right"
                      : col.align === "center"
                        ? "text-center"
                        : "text-left"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleSort(col.key)}
                    className="inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 font-inherit uppercase text-inherit hover:text-[var(--ink-primary)]"
                  >
                    <span>
                      {col.label}
                      {col.unit ? ` (${col.unit})` : ""}
                    </span>
                    {sortKey === col.key ? (
                      sortDir === "asc" ? (
                        <ArrowUp className="h-3 w-3 text-[var(--brand-accent)]" />
                      ) : (
                        <ArrowDown className="h-3 w-3 text-[var(--brand-accent)]" />
                      )
                    ) : (
                      <ArrowUpDown className="h-3 w-3 opacity-45" />
                    )}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-6 text-center text-xs text-[var(--ink-muted)]"
                >
                  No matching rows.
                </td>
              </tr>
            ) : (
              filtered.map((row, rIdx) => (
                <tr
                  key={rIdx}
                  className="transition-colors hover:bg-[var(--surface-subtle)]/40"
                >
                  {columns.map((col) => {
                    const raw = row[col.key];
                    const isNum = typeof raw === "number";
                    return (
                      <td
                        key={col.key}
                        className={`px-3.5 py-2.5 text-[var(--ink-primary)] ${
                          isNum ? "font-mono tabular-nums" : ""
                        } ${
                          col.align === "right"
                            ? "text-right"
                            : col.align === "center"
                              ? "text-center"
                              : "text-left"
                        }`}
                      >
                        {raw === null || raw === undefined ? "—" : String(raw)}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {caption && (
        <figcaption className="border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)]/50 px-4 py-2 text-xs text-[var(--ink-muted)]">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

/* ============================================================================
 * 4. <StepThrough> — Walk through algorithms one operation at a time
 * ========================================================================== */

export interface AlgorithmStep {
  title: string;
  description: string;
  state?: Record<string, string | number | boolean>;
  code?: string;
  highlight?: string;
  note?: string;
}

export interface StepThroughProps {
  title?: string;
  steps: AlgorithmStep[];
  autoPlayMs?: number;
}

export function StepThrough({
  title = "Algorithm step-through",
  steps,
  autoPlayMs = 2200,
}: StepThroughProps) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing || steps.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((i) => {
        if (i >= steps.length - 1) {
          setPlaying(false);
          return i;
        }
        return i + 1;
      });
    }, autoPlayMs);
    return () => window.clearInterval(timer);
  }, [playing, steps.length, autoPlayMs]);

  if (steps.length === 0) return null;
  const current = steps[index];

  return (
    <section
      aria-label={title}
      className="my-6 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/55 px-4 py-3">
        <span className="text-sm font-semibold text-[var(--ink-primary)]">
          {title}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setIndex((i) => Math.max(0, i - 1));
            }}
            disabled={index === 0}
            aria-label="Previous step"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-primary)] disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (index >= steps.length - 1) setIndex(0);
              setPlaying((p) => !p);
            }}
            aria-label={playing ? "Pause" : "Play"}
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-[var(--brand-accent)] px-3 font-mono text-xs font-medium text-white"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{playing ? "Pause" : "Play"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setIndex((i) => Math.min(steps.length - 1, i + 1));
            }}
            disabled={index === steps.length - 1}
            aria-label="Next step"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-primary)] disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setIndex(0);
            }}
            aria-label="Reset steps"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Clickable step pills */}
      <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-subtle)] px-4 py-2.5">
        {steps.map((s, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => {
              setPlaying(false);
              setIndex(idx);
            }}
            className={`cursor-pointer rounded-full px-2.5 py-0.5 font-mono text-[11px] transition-colors ${
              idx === index
                ? "bg-[var(--brand-accent)] font-semibold text-white"
                : idx < index
                  ? "bg-[var(--brand-accent-soft)] text-[var(--brand-accent)]"
                  : "bg-[var(--surface-subtle)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
            }`}
          >
            {idx + 1}. {s.title}
          </button>
        ))}
      </div>

      <div className="grid gap-4 p-4 sm:p-5 md:grid-cols-12">
        <div className={current.state ? "md:col-span-7" : "md:col-span-12"}>
          <p className="m-0 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--brand-accent)]">
            Step {index + 1} of {steps.length}
          </p>
          <h4 className="mt-1 mb-0 text-base font-semibold text-[var(--ink-primary)]">
            {current.title}
          </h4>
          <p className="mt-2 mb-0 text-sm leading-relaxed text-[var(--ink-secondary)]">
            {current.description}
          </p>
          {current.code && (
            <pre className="mt-3 overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-code)] p-3 font-mono text-xs text-[var(--ink-primary)]">
              <code>{current.code}</code>
            </pre>
          )}
          {current.note && (
            <p className="mt-3 mb-0 rounded-xl border border-[var(--brand-accent)]/25 bg-[var(--brand-accent-soft)]/45 px-3 py-2 text-xs text-[var(--ink-primary)]">
              {current.note}
            </p>
          )}
        </div>

        {current.state && (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/55 p-3.5 md:col-span-5">
            <p className="m-0 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Current state
            </p>
            <dl className="mt-2.5 mb-0 space-y-2">
              {Object.entries(current.state).map(([k, v]) => {
                const isHl = current.highlight === k;
                return (
                  <div
                    key={k}
                    className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 font-mono text-xs ${
                      isHl
                        ? "border border-[var(--brand-accent)]/40 bg-[var(--brand-accent-soft)] text-[var(--ink-primary)]"
                        : "bg-[var(--surface-card)] text-[var(--ink-secondary)]"
                    }`}
                  >
                    <dt className="font-medium">{k}</dt>
                    <dd className="m-0 font-semibold text-[var(--ink-primary)]">
                      {String(v)}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </div>
        )}
      </div>
    </section>
  );
}

/* ============================================================================
 * 5. <BeforeAfter> — Draggable visual comparison between two results
 * ========================================================================== */

export interface BeforeAfterProps {
  title?: string;
  caption?: string;
  beforeImage?: string;
  afterImage?: string;
  beforeAlt?: string;
  afterAlt?: string;
  beforeLabel?: string;
  afterLabel?: string;
  before?: ReactNode;
  after?: ReactNode;
  initialPosition?: number;
}

export function BeforeAfter({
  title,
  caption,
  beforeImage,
  afterImage,
  beforeAlt = "Before",
  afterAlt = "After",
  beforeLabel = "Before",
  afterLabel = "After",
  before,
  after,
  initialPosition = 50,
}: BeforeAfterProps) {
  const [pos, setPos] = useState(initialPosition);
  const trackRef = useRef<HTMLDivElement>(null);

  const updateFromClientX = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPos(Math.max(2, Math.min(98, pct)));
  };

  return (
    <figure className="my-6 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs">
      {title && (
        <div className="border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/55 px-4 py-2.5 text-sm font-semibold text-[var(--ink-primary)]">
          {title}
        </div>
      )}
      <div
        ref={trackRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.buttons === 1) updateFromClientX(e.clientX);
        }}
        className="relative select-none overflow-hidden bg-[var(--surface-subtle)] touch-none"
      >
        {/* After layer (full width) */}
        <div className="w-full">
          {afterImage ? (
            <img
              src={afterImage}
              alt={afterAlt}
              className="block h-auto w-full object-cover"
              draggable={false}
            />
          ) : (
            <div className="min-h-56 p-6">{after}</div>
          )}
        </div>

        {/* Before layer (clipped) */}
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
        >
          {beforeImage ? (
            <img
              src={beforeImage}
              alt={beforeAlt}
              className="block h-full w-full object-cover"
              draggable={false}
            />
          ) : (
            <div className="h-full min-h-56 bg-[var(--surface-card)] p-6">
              {before}
            </div>
          )}
        </div>

        {/* Labels */}
        <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-black/65 px-2.5 py-0.5 font-mono text-[11px] font-medium text-white backdrop-blur-xs">
          {beforeLabel}
        </span>
        <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-black/65 px-2.5 py-0.5 font-mono text-[11px] font-medium text-white backdrop-blur-xs">
          {afterLabel}
        </span>

        {/* Draggable handle */}
        <div
          role="slider"
          tabIndex={0}
          aria-label="Comparison split position"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(pos)}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") setPos((p) => Math.max(2, p - 4));
            if (e.key === "ArrowRight") setPos((p) => Math.min(98, p + 4));
          }}
          style={{ left: `${pos}%` }}
          className="absolute inset-y-0 -ml-px w-0.5 cursor-ew-resize bg-white shadow"
        >
          <div className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 bg-[var(--brand-accent)] text-white shadow-md">
            <MoveHorizontal className="h-4 w-4" aria-hidden="true" />
          </div>
        </div>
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
 * 6. <Timeline> — Historical developments, iterations, or execution sequences
 * ========================================================================== */

export interface TimelineEvent {
  date?: string;
  badge?: string;
  title: string;
  summary: string;
  details?: string;
  highlight?: boolean;
}

export interface TimelineProps {
  title?: string;
  events: TimelineEvent[];
}

export function Timeline({ title, events }: TimelineProps) {
  const [expanded, setExpanded] = useState<number | null>(null);

  return (
    <section
      aria-label={title ?? "Timeline"}
      className="my-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-6"
    >
      {title && (
        <div className="mb-4 flex items-center gap-2">
          <Clock
            className="h-4 w-4 shrink-0 text-[var(--brand-accent)]"
            aria-hidden="true"
          />
          <h3 className="m-0 text-sm font-semibold text-[var(--ink-primary)] sm:text-base">
            {title}
          </h3>
        </div>
      )}

      <ol className="relative m-0 space-y-4 border-l-2 border-[var(--border-subtle)] pl-5 list-none">
        {events.map((ev, idx) => {
          const isOpen = expanded === idx;
          return (
            <li key={idx} className="relative">
              <span
                className={`absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-[var(--surface-card)] ${
                  ev.highlight
                    ? "bg-[var(--brand-accent)] ring-4 ring-[var(--brand-accent-soft)]"
                    : "bg-[var(--border-strong)]"
                }`}
                aria-hidden="true"
              />
              <div
                className={`rounded-xl border p-3.5 transition-colors ${
                  ev.highlight
                    ? "border-[var(--brand-accent)]/40 bg-[var(--brand-accent-soft)]/35"
                    : "border-[var(--border-subtle)] bg-[var(--surface-subtle)]/45"
                }`}
              >
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[var(--ink-muted)]">
                  {ev.date && (
                    <span className="font-semibold text-[var(--brand-accent)]">
                      {ev.date}
                    </span>
                  )}
                  {ev.badge && (
                    <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2 py-0.5 text-[10px] uppercase">
                      {ev.badge}
                    </span>
                  )}
                </div>
                <h4 className="mt-1 mb-0 text-sm font-semibold text-[var(--ink-primary)]">
                  {ev.title}
                </h4>
                <p className="mt-1 mb-0 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {ev.summary}
                </p>
                {ev.details && (
                  <div className="mt-2">
                    <button
                      type="button"
                      onClick={() => setExpanded(isOpen ? null : idx)}
                      className="cursor-pointer border-0 bg-transparent p-0 font-mono text-[11px] font-medium text-[var(--brand-accent)] hover:underline"
                    >
                      {isOpen ? "Hide details" : "More details →"}
                    </button>
                    {isOpen && (
                      <p className="mt-2 mb-0 border-t border-[var(--border-subtle)] pt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                        {ev.details}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

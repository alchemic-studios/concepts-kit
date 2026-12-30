"use client";

import { useMemo, useState } from "react";
import type { PlotlyTrace } from "plotly.js-basic-dist-min";
import {
  ArrowUpRight,
  Cpu,
  Grid3x3,
  Sigma,
  TrendingUp,
} from "lucide-react";
import { PlotlyChart } from "./PlotlyChart";
import { evaluateSafeMath } from "./VisualizationComponents";

/* ============================================================================
 * 7. <EquationExplorer> — Click/hover terms in an equation to reveal intuition
 * ========================================================================== */

export interface EquationTerm {
  id: string;
  /** Displayed symbol in the equation, e.g. "Q", "Kᵀ", "√dₖ", "softmax" */
  symbol: string;
  /** Short title shown in the explanation card */
  label: string;
  /** Plain-English explanation */
  explanation: string;
  /** Optional role pill (e.g. "Input", "Scaling", "Normalization") */
  role?: string;
  /** Optional accent color override */
  color?: string;
}

export type EquationPreset = "attention" | "pid" | "bayes" | "policy-gradient";

export interface EquationSegment {
  /** Either literal math text or a `termId` referencing `terms` */
  text?: string;
  termId?: string;
  /** Optional fraction layout: renders numerator over denominator */
  fraction?: {
    numerator: EquationSegment[];
    denominator: EquationSegment[];
  };
}

const EQUATION_PRESETS: Record<
  EquationPreset,
  { title: string; subtitle: string; segments: EquationSegment[]; terms: EquationTerm[] }
> = {
  attention: {
    title: "Scaled Dot-Product Attention",
    subtitle: "Click or hover any part of the equation to see what job it does.",
    terms: [
      {
        id: "softmax",
        symbol: "softmax",
        label: "Softmax normalization",
        role: "Weights",
        explanation:
          "Converts raw match scores into nonnegative attention weights that sum to 1, emphasizing the strongest matches.",
        color: "#8b5cf6",
      },
      {
        id: "Q",
        symbol: "Q",
        label: "Query matrix (Q)",
        role: "Search",
        explanation: "What information am I looking for at the current token position?",
        color: "#3b82f6",
      },
      {
        id: "K",
        symbol: "Kᵀ",
        label: "Key matrix transpose (Kᵀ)",
        role: "Index",
        explanation:
          "What information is available at every token position to match against? The dot product QKᵀ scores every pair.",
        color: "#10b981",
      },
      {
        id: "scale",
        symbol: "√dₖ",
        label: "Scaling factor (√dₖ)",
        role: "Stability",
        explanation:
          "Divides dot products by √dₖ so their variance stays near 1 as head dimension grows — preventing softmax from saturating into tiny gradients.",
        color: "#f59e0b",
      },
      {
        id: "V",
        symbol: "V",
        label: "Value matrix (V)",
        role: "Payload",
        explanation:
          "What information should I retrieve and blend once the attention weights decide where to look?",
        color: "#ec4899",
      },
    ],
    segments: [
      { text: "Attention(Q, K, V) = " },
      { termId: "softmax" },
      { text: " ( " },
      {
        fraction: {
          numerator: [{ termId: "Q" }, { text: " " }, { termId: "K" }],
          denominator: [{ termId: "scale" }],
        },
      },
      { text: " ) " },
      { termId: "V" },
    ],
  },
  pid: {
    title: "PID Controller",
    subtitle: "Click each term to see how present, past, and changing error drive control.",
    terms: [
      {
        id: "P",
        symbol: "Kₚ e(t)",
        label: "Proportional term",
        role: "Present",
        explanation:
          "Pushes back in proportion to the current error. Higher Kₚ reacts faster but can cause oscillation.",
        color: "#3b82f6",
      },
      {
        id: "I",
        symbol: "Kᵢ ∫ e(τ) dτ",
        label: "Integral term",
        role: "Past",
        explanation:
          "Accumulates persistent error over time to eliminate steady-state offset (like a constant slope or wind).",
        color: "#10b981",
      },
      {
        id: "D",
        symbol: "K_d (de/dt)",
        label: "Derivative term",
        role: "Trend",
        explanation:
          "Damps overshoot by reacting to how fast the error is changing.",
        color: "#f59e0b",
      },
    ],
    segments: [
      { text: "u(t) = " },
      { termId: "P" },
      { text: " + " },
      { termId: "I" },
      { text: " + " },
      { termId: "D" },
    ],
  },
  bayes: {
    title: "Bayes' Theorem",
    subtitle: "How beliefs update when new evidence arrives.",
    terms: [
      {
        id: "posterior",
        symbol: "P(H | E)",
        label: "Posterior",
        role: "Updated belief",
        explanation: "Probability of hypothesis H after observing evidence E.",
        color: "#8b5cf6",
      },
      {
        id: "likelihood",
        symbol: "P(E | H)",
        label: "Likelihood",
        role: "Evidence fit",
        explanation: "How likely we are to observe evidence E if hypothesis H were true.",
        color: "#3b82f6",
      },
      {
        id: "prior",
        symbol: "P(H)",
        label: "Prior",
        role: "Initial belief",
        explanation: "Probability of hypothesis H before seeing the new evidence.",
        color: "#10b981",
      },
      {
        id: "evidence",
        symbol: "P(E)",
        label: "Marginal likelihood",
        role: "Normalizer",
        explanation: "Total probability of seeing evidence E across all possible hypotheses.",
        color: "#f59e0b",
      },
    ],
    segments: [
      { termId: "posterior" },
      { text: " = " },
      {
        fraction: {
          numerator: [{ termId: "likelihood" }, { text: " · " }, { termId: "prior" }],
          denominator: [{ termId: "evidence" }],
        },
      },
    ],
  },
  "policy-gradient": {
    title: "Policy Gradient (REINFORCE)",
    subtitle: "How reinforcement learning nudges action probabilities using observed returns.",
    terms: [
      {
        id: "grad",
        symbol: "∇_θ J(θ)",
        label: "Objective gradient",
        role: "Direction",
        explanation: "Which way to adjust policy parameters θ to increase expected return.",
        color: "#8b5cf6",
      },
      {
        id: "logprob",
        symbol: "∇_θ log π_θ(aₜ | sₜ)",
        label: "Score function",
        role: "Sensitivity",
        explanation:
          "Direction in parameter space that makes the action aₜ we actually took more likely in state sₜ.",
        color: "#3b82f6",
      },
      {
        id: "advantage",
        symbol: "Aₜ",
        label: "Advantage / Return",
        role: "Credit",
        explanation:
          "How much better (or worse) the outcome was than expected — positive reinforces the action, negative discourages it.",
        color: "#10b981",
      },
    ],
    segments: [
      { termId: "grad" },
      { text: " = 𝔼 [ " },
      { termId: "logprob" },
      { text: " · " },
      { termId: "advantage" },
      { text: " ]" },
    ],
  },
};

export interface EquationExplorerProps {
  preset?: EquationPreset;
  title?: string;
  subtitle?: string;
  terms?: EquationTerm[];
  segments?: EquationSegment[];
}

export function EquationExplorer({
  preset = "attention",
  title,
  subtitle,
  terms: customTerms,
  segments: customSegments,
}: EquationExplorerProps) {
  const base = EQUATION_PRESETS[preset];
  const terms = customTerms && customTerms.length > 0 ? customTerms : base.terms;
  const segments =
    customSegments && customSegments.length > 0
      ? customSegments
      : customTerms && customTerms.length > 0
        ? customTerms.map((t) => ({ termId: t.id }))
        : base.segments;

  const [activeId, setActiveId] = useState<string>(terms[0]?.id ?? "");

  const termMap = useMemo(() => {
    const map = new Map<string, EquationTerm>();
    for (const t of terms) map.set(t.id, t);
    return map;
  }, [terms]);

  const activeTerm = termMap.get(activeId) ?? terms[0];

  const renderSegments = (segs: EquationSegment[]) =>
    segs.map((seg, idx) => {
      if (seg.fraction) {
        return (
          <span
            key={idx}
            className="mx-1 inline-flex flex-col items-center align-middle"
          >
            <span className="border-b border-[var(--ink-secondary)] px-1.5 pb-0.5 leading-tight">
              {renderSegments(seg.fraction.numerator)}
            </span>
            <span className="px-1.5 pt-0.5 leading-tight">
              {renderSegments(seg.fraction.denominator)}
            </span>
          </span>
        );
      }
      if (seg.termId) {
        const term = termMap.get(seg.termId);
        if (!term) return null;
        const isActive = term.id === activeTerm?.id;
        return (
          <button
            key={idx}
            type="button"
            onMouseEnter={() => setActiveId(term.id)}
            onFocus={() => setActiveId(term.id)}
            onClick={() => setActiveId(term.id)}
            aria-pressed={isActive}
            style={
              isActive && term.color
                ? { borderColor: term.color, color: term.color }
                : term.color
                  ? { borderColor: `${term.color}55` }
                  : undefined
            }
            className={`mx-0.5 inline-flex cursor-pointer items-center rounded-lg border px-2 py-0.5 font-serif text-lg font-semibold transition-all sm:text-xl ${
              isActive
                ? "scale-[1.03] bg-[var(--brand-accent-soft)] text-[var(--brand-accent)] shadow-xs"
                : "border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--ink-primary)] hover:border-[var(--brand-accent)]"
            }`}
          >
            {term.symbol}
          </button>
        );
      }
      return (
        <span
          key={idx}
          className="font-serif text-lg text-[var(--ink-secondary)] sm:text-xl"
        >
          {seg.text}
        </span>
      );
    });

  return (
    <section
      aria-label={title ?? base.title}
      className="my-6 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs"
    >
      <div className="border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/55 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2">
          <Sigma
            className="h-4 w-4 shrink-0 text-[var(--brand-accent)]"
            aria-hidden="true"
          />
          <h3 className="m-0 text-sm font-semibold text-[var(--ink-primary)] sm:text-base">
            {title ?? base.title}
          </h3>
        </div>
        <p className="mt-0.5 mb-0 text-xs text-[var(--ink-muted)]">
          {subtitle ?? base.subtitle}
        </p>
      </div>

      {/* Interactive Equation Canvas */}
      <div className="overflow-x-auto bg-[var(--surface-page)]/60 px-4 py-6 text-center sm:px-6">
        <div className="inline-flex flex-wrap items-center justify-center gap-y-2">
          {renderSegments(segments)}
        </div>
      </div>

      {/* Term Selector Pills (great for mobile & keyboard) */}
      <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--border-subtle)] px-4 py-2.5 sm:px-5">
        {terms.map((t) => {
          const isActive = t.id === activeTerm?.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveId(t.id)}
              className={`cursor-pointer rounded-full border px-2.5 py-0.5 font-mono text-xs transition-colors ${
                isActive
                  ? "border-[var(--brand-accent)] bg-[var(--brand-accent-soft)] font-semibold text-[var(--brand-accent)]"
                  : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              {t.symbol}
            </button>
          );
        })}
      </div>

      {/* Active Term Explanation */}
      {activeTerm && (
        <div
          aria-live="polite"
          className="border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)]/40 px-4 py-4 sm:px-5"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="rounded-md px-2 py-0.5 font-serif text-sm font-semibold text-white"
              style={{
                backgroundColor: activeTerm.color ?? "var(--brand-accent)",
              }}
            >
              {activeTerm.symbol}
            </span>
            <span className="text-sm font-semibold text-[var(--ink-primary)]">
              {activeTerm.label}
            </span>
            {activeTerm.role && (
              <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                {activeTerm.role}
              </span>
            )}
          </div>
          <p className="mt-2 mb-0 text-sm leading-relaxed text-[var(--ink-secondary)]">
            {activeTerm.explanation}
          </p>
        </div>
      )}
    </section>
  );
}

/* ============================================================================
 * 8. <MatrixViewer> — Inspect matrices, tensors, values & dimensions
 * ========================================================================== */

export interface MatrixSlice {
  label: string;
  data: number[][];
}

export interface MatrixViewerProps {
  title?: string;
  data?: number[][];
  slices?: MatrixSlice[];
  rowLabels?: string[];
  colLabels?: string[];
  decimals?: number;
  caption?: string;
}

export function MatrixViewer({
  title = "Matrix inspector",
  data,
  slices,
  rowLabels,
  colLabels,
  decimals = 2,
  caption,
}: MatrixViewerProps) {
  const [sliceIdx, setSliceIdx] = useState(0);
  const [selected, setSelected] = useState<{ r: number; c: number } | null>(null);

  const matrix = useMemo(() => {
    if (slices && slices.length > 0) {
      return slices[sliceIdx]?.data ?? [];
    }
    return data ?? [];
  }, [data, slices, sliceIdx]);

  const { min, max } = useMemo(() => {
    let mn = Infinity;
    let mx = -Infinity;
    for (const row of matrix) {
      for (const v of row) {
        if (v < mn) mn = v;
        if (v > mx) mx = v;
      }
    }
    return { min: Number.isFinite(mn) ? mn : 0, max: Number.isFinite(mx) ? mx : 1 };
  }, [matrix]);

  const rows = matrix.length;
  const cols = matrix[0]?.length ?? 0;
  const shapeLabel =
    slices && slices.length > 1
      ? `(${slices.length}, ${rows}, ${cols})`
      : `(${rows}, ${cols})`;

  const selectedVal =
    selected && matrix[selected.r]?.[selected.c] !== undefined
      ? matrix[selected.r][selected.c]
      : null;

  return (
    <figure className="my-6 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/55 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Grid3x3
            className="h-4 w-4 shrink-0 text-[var(--brand-accent)]"
            aria-hidden="true"
          />
          <span className="text-sm font-semibold text-[var(--ink-primary)]">
            {title}
          </span>
          <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2 py-0.5 font-mono text-[11px] text-[var(--ink-muted)]">
            shape {shapeLabel}
          </span>
        </div>

        {slices && slices.length > 1 && (
          <div className="flex flex-wrap items-center gap-1">
            {slices.map((s, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setSliceIdx(idx);
                  setSelected(null);
                }}
                className={`cursor-pointer rounded-full px-2.5 py-0.5 font-mono text-[11px] ${
                  idx === sliceIdx
                    ? "bg-[var(--brand-accent)] text-white"
                    : "bg-[var(--surface-card)] text-[var(--ink-secondary)]"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="overflow-x-auto p-4">
        <table className="m-auto border-separate border-spacing-1">
          {colLabels && (
            <thead>
              <tr>
                {rowLabels && <th />}
                {colLabels.map((lbl, c) => (
                  <th
                    key={c}
                    className="px-2 pb-1 font-mono text-[11px] font-medium text-[var(--ink-muted)]"
                  >
                    {lbl}
                  </th>
                ))}
              </tr>
            </thead>
          )}
          <tbody>
            {matrix.map((row, r) => (
              <tr key={r}>
                {rowLabels && (
                  <th className="pr-2 text-right font-mono text-[11px] font-medium text-[var(--ink-muted)]">
                    {rowLabels[r] ?? r}
                  </th>
                )}
                {row.map((val, c) => {
                  const norm = max === min ? 0.5 : (val - min) / (max - min);
                  const isSel = selected?.r === r && selected?.c === c;
                  return (
                    <td key={c} className="p-0">
                      <button
                        type="button"
                        onMouseEnter={() => setSelected({ r, c })}
                        onClick={() => setSelected({ r, c })}
                        style={{
                          backgroundColor: `color-mix(in srgb, var(--brand-accent) ${Math.round(
                            8 + norm * 42
                          )}%, var(--surface-subtle))`,
                        }}
                        className={`min-w-14 cursor-pointer rounded-lg border px-2.5 py-2 font-mono text-xs font-medium tabular-nums text-[var(--ink-primary)] transition-transform ${
                          isSel
                            ? "scale-105 border-[var(--brand-accent)] ring-2 ring-[var(--brand-accent)]/35"
                            : "border-[var(--border-subtle)]"
                        }`}
                      >
                        {val.toFixed(decimals)}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)]/45 px-4 py-2 font-mono text-xs text-[var(--ink-muted)]">
        <span>
          {selected && selectedVal !== null
            ? `Cell [${rowLabels?.[selected.r] ?? selected.r}, ${colLabels?.[selected.c] ?? selected.c}] = ${selectedVal}`
            : "Hover or tap a cell to inspect its exact value."}
        </span>
        <span>
          min {min.toFixed(decimals)} · max {max.toFixed(decimals)}
        </span>
      </div>

      {caption && (
        <figcaption className="border-t border-[var(--border-subtle)] px-4 py-2 text-xs text-[var(--ink-muted)]">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

/* ============================================================================
 * 9. <ArchitectureDiagram> — Interactive system diagram with explorable nodes
 * ========================================================================== */

export interface ArchitectureNode {
  id: string;
  label: string;
  sublabel?: string;
  /** Position in 0..800 x 0..360 SVG coordinate space */
  x: number;
  y: number;
  width?: number;
  height?: number;
  description: string;
  details?: string;
  href?: string;
}

export interface ArchitectureEdge {
  from: string;
  to: string;
  label?: string;
  dashed?: boolean;
}

export interface ArchitectureDiagramProps {
  title?: string;
  nodes: ArchitectureNode[];
  edges?: ArchitectureEdge[];
  height?: number;
}

export function ArchitectureDiagram({
  title = "System architecture",
  nodes,
  edges = [],
  height = 300,
}: ArchitectureDiagramProps) {
  const [activeId, setActiveId] = useState<string>(nodes[0]?.id ?? "");

  const nodeMap = useMemo(() => {
    const map = new Map<string, ArchitectureNode>();
    for (const n of nodes) map.set(n.id, n);
    return map;
  }, [nodes]);

  const activeNode = nodeMap.get(activeId) ?? nodes[0];

  return (
    <section
      aria-label={title}
      className="my-6 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs"
    >
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/55 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Cpu
            className="h-4 w-4 shrink-0 text-[var(--brand-accent)]"
            aria-hidden="true"
          />
          <h3 className="m-0 text-sm font-semibold text-[var(--ink-primary)]">
            {title}
          </h3>
        </div>
        <span className="font-mono text-[11px] text-[var(--ink-muted)]">
          Select a component
        </span>
      </div>

      <div className="overflow-x-auto bg-[var(--surface-page)]/60 p-3">
        <svg
          viewBox="0 0 800 340"
          style={{ minHeight: height }}
          className="h-auto w-full min-w-[540px]"
          role="img"
          aria-label={title}
        >
          <defs>
            <marker
              id="arch-arrow"
              markerWidth="8"
              markerHeight="8"
              refX="7"
              refY="4"
              orient="auto"
            >
              <path d="M0,0 L8,4 L0,8 Z" fill="var(--ink-muted)" />
            </marker>
            <marker
              id="arch-arrow-active"
              markerWidth="8"
              markerHeight="8"
              refX="7"
              refY="4"
              orient="auto"
            >
              <path d="M0,0 L8,4 L0,8 Z" fill="var(--brand-accent)" />
            </marker>
          </defs>

          {edges.map((e, idx) => {
            const src = nodeMap.get(e.from);
            const dst = nodeMap.get(e.to);
            if (!src || !dst) return null;
            const sw = src.width ?? 140;
            const sh = src.height ?? 62;
            const dw = dst.width ?? 140;
            const dh = dst.height ?? 62;
            const x1 = src.x + sw / 2;
            const y1 = src.y + sh / 2;
            const x2 = dst.x + dw / 2;
            const y2 = dst.y + dh / 2;
            const isConnected = e.from === activeId || e.to === activeId;
            return (
              <g key={idx}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={
                    isConnected ? "var(--brand-accent)" : "var(--border-strong)"
                  }
                  strokeWidth={isConnected ? 2.4 : 1.5}
                  strokeDasharray={e.dashed ? "5 4" : undefined}
                  markerEnd={
                    isConnected ? "url(#arch-arrow-active)" : "url(#arch-arrow)"
                  }
                />
                {e.label && (
                  <text
                    x={(x1 + x2) / 2}
                    y={(y1 + y2) / 2 - 6}
                    textAnchor="middle"
                    fill="var(--ink-muted)"
                    fontSize="11"
                    fontFamily="ui-monospace, monospace"
                  >
                    {e.label}
                  </text>
                )}
              </g>
            );
          })}

          {nodes.map((n) => {
            const w = n.width ?? 140;
            const h = n.height ?? 62;
            const isActive = n.id === activeId;
            return (
              <g
                key={n.id}
                role="button"
                tabIndex={0}
                onClick={() => setActiveId(n.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveId(n.id);
                  }
                }}
                className="cursor-pointer focus:outline-none"
              >
                <rect
                  x={n.x}
                  y={n.y}
                  width={w}
                  height={h}
                  rx={12}
                  fill={
                    isActive
                      ? "var(--brand-accent-soft)"
                      : "var(--surface-card)"
                  }
                  stroke={
                    isActive ? "var(--brand-accent)" : "var(--border-strong)"
                  }
                  strokeWidth={isActive ? 2.2 : 1.2}
                />
                <text
                  x={n.x + w / 2}
                  y={n.y + (n.sublabel ? h / 2 - 4 : h / 2 + 4)}
                  textAnchor="middle"
                  fill="var(--ink-primary)"
                  fontSize="13"
                  fontWeight="600"
                >
                  {n.label}
                </text>
                {n.sublabel && (
                  <text
                    x={n.x + w / 2}
                    y={n.y + h / 2 + 14}
                    textAnchor="middle"
                    fill="var(--ink-muted)"
                    fontSize="10"
                    fontFamily="ui-monospace, monospace"
                  >
                    {n.sublabel}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {activeNode && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)]/45 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-sm font-semibold text-[var(--ink-primary)]">
                {activeNode.label}
              </span>
              {activeNode.sublabel && (
                <span className="ml-2 font-mono text-xs text-[var(--ink-muted)]">
                  {activeNode.sublabel}
                </span>
              )}
            </div>
            {activeNode.href && (
              <a
                href={activeNode.href}
                className="inline-flex items-center gap-1 font-mono text-xs !text-[var(--brand-accent)] !no-underline hover:underline"
              >
                <span>Deep dive</span>
                <ArrowUpRight className="h-3 w-3" />
              </a>
            )}
          </div>
          <p className="mt-1.5 mb-0 text-sm leading-relaxed text-[var(--ink-secondary)]">
            {activeNode.description}
          </p>
          {activeNode.details && (
            <p className="mt-1.5 mb-0 text-xs text-[var(--ink-muted)]">
              {activeNode.details}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

/* ============================================================================
 * 10. <ScaleExplorer> — Visualize how time, memory & compute costs grow
 * ========================================================================== */

export interface ScaleCurve {
  name: string;
  /** Formula in terms of `n` (e.g. "n", "n * log2(n)", "n^2") */
  formula: string;
  unit?: string;
}

export interface ScaleExplorerProps {
  title?: string;
  inputLabel?: string;
  yLabel?: string;
  minN?: number;
  maxN?: number;
  defaultN?: number;
  curves?: ScaleCurve[];
}

const DEFAULT_SCALE_CURVES: ScaleCurve[] = [
  { name: "O(n) — Linear", formula: "n" },
  { name: "O(n log n)", formula: "n * log2(max(n, 2))" },
  { name: "O(n²) — Quadratic attention", formula: "n^2" },
];

export function ScaleExplorer({
  title = "Scaling & complexity explorer",
  inputLabel = "Input size (n)",
  yLabel = "Relative operations",
  minN = 8,
  maxN = 4096,
  defaultN = 512,
  curves = DEFAULT_SCALE_CURVES,
}: ScaleExplorerProps) {
  const [nVal, setNVal] = useState(defaultN);
  const [logScale, setLogScale] = useState(false);

  const traces = useMemo<PlotlyTrace[]>(() => {
    const steps = 40;
    const xs: number[] = [];
    for (let i = 0; i < steps; i++) {
      xs.push(Math.round(minN + ((nVal - minN) * i) / (steps - 1)));
    }
    return curves.map((c) => ({
      type: "scatter",
      mode: "lines",
      name: c.name,
      x: xs,
      y: xs.map((x) => evaluateSafeMath(c.formula, { n: x })),
      line: { width: 2.5 },
    }));
  }, [curves, minN, nVal]);

  const readouts = useMemo(
    () =>
      curves.map((c) => ({
        name: c.name,
        value: evaluateSafeMath(c.formula, { n: nVal }),
        unit: c.unit,
      })),
    [curves, nVal]
  );

  return (
    <section
      aria-label={title}
      className="my-6 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/55 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <TrendingUp
            className="h-4 w-4 shrink-0 text-[var(--brand-accent)]"
            aria-hidden="true"
          />
          <h3 className="m-0 text-sm font-semibold text-[var(--ink-primary)]">
            {title}
          </h3>
        </div>
        <button
          type="button"
          onClick={() => setLogScale((s) => !s)}
          className="cursor-pointer rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--ink-secondary)] hover:border-[var(--brand-accent)] hover:text-[var(--brand-accent)]"
        >
          Y-axis: {logScale ? "Log" : "Linear"}
        </button>
      </div>

      <div className="p-4 sm:p-5">
        <label className="flex flex-col gap-1.5">
          <span className="flex items-center justify-between text-xs">
            <span className="font-medium text-[var(--ink-primary)]">
              {inputLabel}
            </span>
            <span className="font-mono font-semibold text-[var(--brand-accent)]">
              n = {nVal.toLocaleString()}
            </span>
          </span>
          <input
            type="range"
            min={minN}
            max={maxN}
            step={Math.max(1, Math.round((maxN - minN) / 100))}
            value={nVal}
            onChange={(e) => setNVal(Number(e.target.value))}
            className="w-full cursor-pointer accent-[var(--brand-accent)]"
          />
        </label>

        <div className="mt-4">
          <PlotlyChart
            data={traces}
            layout={{
              xaxis: { title: { text: inputLabel } },
              yaxis: {
                title: { text: yLabel },
                type: logScale ? "log" : "linear",
              },
            }}
            height={280}
            ariaLabel={title}
          />
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
          {readouts.map((r, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/50 p-3"
            >
              <p className="m-0 font-mono text-[11px] text-[var(--ink-muted)]">
                {r.name}
              </p>
              <p className="mt-1 mb-0 font-mono text-base font-semibold text-[var(--ink-primary)]">
                {r.value >= 1e6
                  ? `${(r.value / 1e6).toFixed(2)}M`
                  : r.value >= 1e3
                    ? `${(r.value / 1e3).toFixed(1)}K`
                    : Math.round(r.value).toLocaleString()}
                {r.unit ? ` ${r.unit}` : ""}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

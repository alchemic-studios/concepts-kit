import type { ReactNode } from "react";
import type { SandboxRuntimeKind } from "../types";
import { AgentTrace } from "./AgentTrace";
import { CodeBlock, MdxPre } from "./CodeBlock";
import {
  Compare,
  ComparePane,
  DeepDive,
  Derivation,
  MetricCard,
  MetricGrid,
  PaperCard,
  ShortEmbed,
  VideoClip,
} from "./EditorialComponents";
import { MarimoEmbed, MarimoSection } from "./MarimoComponents";
import { MermaidDiagram } from "./MermaidDiagram";
import { QuickCheckCard } from "./QuickCheckCard";
import { RerunViewer } from "./RerunViewer";
import { RuntimeBadge } from "./RuntimeBadge";
import { Tab, Tabs } from "./Tabs";

const CALLOUT_STYLES = {
  note: "border-[var(--brand-accent)]/35 bg-[var(--brand-accent-soft)]",
  intuition: "border-[var(--brand-accent)]/35 bg-[var(--brand-accent-soft)]",
  tip: "border-emerald-500/35 bg-emerald-500/10",
  warning: "border-amber-500/35 bg-amber-500/10",
} as const;

export function Callout({
  type = "note",
  title,
  children,
}: {
  type?: keyof typeof CALLOUT_STYLES;
  title?: string;
  children: ReactNode;
}) {
  return (
    <aside
      className={`my-6 rounded-xl border px-4 py-3.5 text-sm leading-relaxed text-[var(--ink-primary)] ${CALLOUT_STYLES[type]}`}
    >
      {title && (
        <p className="mb-1 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink-primary)]">
          {title}
        </p>
      )}
      <div className="space-y-2 text-[var(--ink-secondary)]">{children}</div>
    </aside>
  );
}

export function SandboxFrame({
  title,
  description,
  runtime = "interactive-react",
  live = true,
  children,
}: {
  title: string;
  description?: string;
  runtime?: SandboxRuntimeKind;
  live?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="my-6 space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:my-8 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-[var(--ink-primary)] sm:text-base">
            {title}
          </h3>
          {description && (
            <p className="text-xs text-[var(--ink-secondary)]">{description}</p>
          )}
        </div>
        <RuntimeBadge runtime={runtime} live={live} />
      </div>
      <div>{children}</div>
    </section>
  );
}

export function Figure({
  caption,
  children,
}: {
  caption?: string;
  children: ReactNode;
}) {
  return (
    <figure className="my-8 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)]">
      <div className="p-4 sm:p-6">{children}</div>
      {caption && (
        <figcaption className="border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)]/60 px-4 py-2.5 text-xs text-[var(--ink-muted)]">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

/**
 * Base MDX component map shared across all Concepts sites.
 * Individual sites can spread this and add domain-specific interactive components:
 * `{ ...conceptsMdxComponents, MyCustomSandbox }`
 */
export const conceptsMdxComponents = {
  pre: MdxPre,
  Callout,
  SandboxFrame,
  Figure,
  QuickCheck: QuickCheckCard,
  MarimoSection,
  MarimoEmbed,
  RerunViewer,
  CodeBlock,
  Derivation,
  DeepDive,
  PaperCard,
  MetricGrid,
  MetricCard,
  Compare,
  ComparePane,
  Tabs,
  Tab,
  Mermaid: MermaidDiagram,
  FlowDiagram: MermaidDiagram,
  AgentTrace,
  VideoClip,
  ShortEmbed,
};

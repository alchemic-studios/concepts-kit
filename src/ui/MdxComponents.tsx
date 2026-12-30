import type { ReactNode } from "react";
import type { SandboxRuntimeKind } from "../types";
import { AgentTrace } from "./AgentTrace";
import { CodeBlock, MdxPre } from "./CodeBlock";
import {
  BenchmarkChart,
  CodeDiff,
  CodeWalkthrough,
  CostCalculator,
  DatasetExplorer,
  Experiment,
  NotebookCard,
  OutputBlock,
} from "./CodeExperimentComponents";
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
import {
  Exercise,
  FeynmanCheck,
  Flashcards,
  GlossaryTerm,
  KeyTakeaways,
  LearningObjectives,
  Misconception,
  PredictionCheck,
  Prerequisites,
} from "./LearningComponents";
import { MarimoEmbed, MarimoSection } from "./MarimoComponents";
import {
  ArchitectureDiagram,
  EquationExplorer,
  MatrixViewer,
  ScaleExplorer,
} from "./MathSystemComponents";
import { MermaidDiagram } from "./MermaidDiagram";
import {
  AnnotatedImage,
  AudioPlayer,
  ChapterVideo,
  ImageGallery,
  MediaComparison,
  ModelViewer,
  Transcript,
} from "./MultimediaComponents";
import {
  ConceptMap,
  ContinueLearning,
  DifficultyBadge,
  LearningPath,
  ReadingProgress,
  ReferenceLink,
  RelatedConcepts,
  ResourceCard,
  SeriesNavigation,
} from "./NavigationComponents";
import { QuickCheckCard } from "./QuickCheckCard";
import { RerunViewer } from "./RerunViewer";
import { RuntimeBadge } from "./RuntimeBadge";
import { Tab, Tabs } from "./Tabs";
import {
  BeforeAfter,
  DataTable,
  InteractivePlot,
  ParameterPlayground,
  StepThrough,
  Timeline,
} from "./VisualizationComponents";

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
  // 1. Learning and comprehension
  LearningObjectives,
  Prerequisites,
  GlossaryTerm,
  KeyTakeaways,
  PredictionCheck,
  Exercise,
  Misconception,
  Flashcards,
  FeynmanCheck,
  // 2. Interactive visualizations
  InteractivePlot,
  ParameterPlayground,
  DataTable,
  StepThrough,
  BeforeAfter,
  Timeline,
  EquationExplorer,
  MatrixViewer,
  ArchitectureDiagram,
  ScaleExplorer,
  // 3. Code and experimentation
  CodeWalkthrough,
  CodeDiff,
  NotebookCard,
  Experiment,
  OutputBlock,
  BenchmarkChart,
  CostCalculator,
  DatasetExplorer,
  // 4. Content discovery and navigation
  LearningPath,
  ConceptMap,
  RelatedConcepts,
  SeriesNavigation,
  DifficultyBadge,
  ReadingProgress,
  ContinueLearning,
  ReferenceLink,
  ResourceCard,
  // 5. Multimedia
  AudioPlayer,
  ChapterVideo,
  Transcript,
  ImageGallery,
  AnnotatedImage,
  ModelViewer,
  MediaComparison,
};

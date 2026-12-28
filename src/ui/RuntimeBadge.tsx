import {
  DEFAULT_RUNTIME_META,
  type RuntimeMeta,
  type SandboxRuntimeKind,
} from "../types";

const RUNTIME_STYLES: Record<SandboxRuntimeKind, string> = {
  "native-canvas":
    "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300",
  "interactive-react":
    "border-teal-500/30 bg-teal-500/10 text-teal-800 dark:text-teal-300",
  marimo:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  rerun:
    "border-cyan-500/30 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300",
  threejs:
    "border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300",
  "mujoco-wasm":
    "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  pyodide:
    "border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300",
};

export function RuntimeBadge({
  runtime,
  live = false,
  metaOverride,
}: {
  runtime: SandboxRuntimeKind;
  live?: boolean;
  metaOverride?: RuntimeMeta;
}) {
  const meta = metaOverride ?? DEFAULT_RUNTIME_META[runtime];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${RUNTIME_STYLES[runtime]}`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${
          live ? "bg-emerald-500" : "bg-current opacity-60"
        }`}
      />
      {meta.shortLabel}
      {live && <span className="opacity-80">· Live</span>}
    </span>
  );
}

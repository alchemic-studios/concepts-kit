export interface QuickCheckQuestion {
  id?: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface CurriculumModuleSummary {
  id: string;
  slug: string;
  title: string;
  summary?: string;
  estimatedMinutes?: number;
}

export interface CurriculumCourseSummary {
  id: string;
  number: number;
  slug: string;
  title: string;
  shortTitle: string;
  summary: string;
  modules: CurriculumModuleSummary[];
}

export type SandboxRuntimeKind =
  | "native-canvas"
  | "interactive-react"
  | "marimo"
  | "rerun"
  | "threejs"
  | "mujoco-wasm"
  | "pyodide";

export interface RuntimeMeta {
  shortLabel: string;
  label: string;
}

export const DEFAULT_RUNTIME_META: Record<SandboxRuntimeKind, RuntimeMeta> = {
  "native-canvas": {
    shortLabel: "Canvas",
    label: "Native Browser Canvas",
  },
  "interactive-react": {
    shortLabel: "Browser Lab",
    label: "Interactive Browser Lab",
  },
  marimo: {
    shortLabel: "marimo",
    label: "marimo Python Notebook",
  },
  rerun: {
    shortLabel: "Rerun",
    label: "Rerun 3D & Timeline Viewer",
  },
  threejs: {
    shortLabel: "Three.js",
    label: "3D WebGL Sandbox",
  },
  "mujoco-wasm": {
    shortLabel: "MuJoCo WASM",
    label: "MuJoCo Physics in Browser",
  },
  pyodide: {
    shortLabel: "Pyodide",
    label: "In-Browser Python",
  },
};

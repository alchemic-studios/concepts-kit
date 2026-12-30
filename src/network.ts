export type ConceptsSiteId = "hub" | "robotics" | "ai" | "agentic";

export type ConceptsSiteStatus = "live" | "building" | "coming-soon";

export interface ConceptsSiteMeta {
  id: ConceptsSiteId;
  name: string;
  shortName: string;
  domain: string;
  url: string;
  tagline: string;
  description: string;
  accentVar: string;
  accentLight: string;
  accentDark: string;
  status: ConceptsSiteStatus;
  repo: string;
}

export const CONCEPTS_BRAND = {
  studioName: "Alchemic Studios",
  umbrellaName: "Concepts",
  umbrellaDomain: "concepts.run",
  umbrellaUrl: "https://concepts.run",
  motto: "Visual intuition first — equations & code right behind it.",
} as const;

export const CONCEPTS_SITES: readonly ConceptsSiteMeta[] = [
  {
    id: "hub",
    name: "Concepts",
    shortName: "Hub",
    domain: "concepts.run",
    url: "https://concepts.run",
    tagline: "Interactive visual-first guides to modern computing",
    description:
      "The home of the Concepts network — interactive browser labs, plain-English mental models, and runnable notebooks across robotics, AI, and agentic systems.",
    accentVar: "var(--accent-hub)",
    accentLight: "#4338ca",
    accentDark: "#818cf8",
    status: "live",
    repo: "alchemic-studios/concepts-run",
  },
  {
    id: "robotics",
    name: "Robotics Concepts",
    shortName: "Robotics",
    domain: "roboticsconcepts.dev",
    url: "https://roboticsconcepts.dev",
    tagline: "How far can we get with just a browser?",
    description:
      "So, maybe you’re looking to get into robotics and you’re trying to figure out which robot to buy. What if we held off on buying one for a bit and saw how far we could get with just a browser?",
    accentVar: "var(--accent-robotics)",
    accentLight: "#1d4ed8",
    accentDark: "#60a5fa",
    status: "live",
    repo: "alchemicduncan/robotics-concepts-dev",
  },
  {
    id: "ai",
    name: "AI Concepts",
    shortName: "AI",
    domain: "aiconcepts.dev",
    url: "https://aiconcepts.dev",
    tagline: "First-principles visual intuition for modern AI and deep learning",
    description:
      "Interactive explorations of representations, attention, transformers, training dynamics, and generative models — with runnable code right alongside the visuals.",
    accentVar: "var(--accent-ai)",
    accentLight: "#7c3aed",
    accentDark: "#a78bfa",
    status: "live",
    repo: "alchemicduncan/ai-concepts-dev",
  },
  {
    id: "agentic",
    name: "Agentic Concepts",
    shortName: "Agentic",
    domain: "agenticconcepts.dev",
    url: "https://agenticconcepts.dev",
    tagline: "Interactive systems guide to AI agents, tools, memory & evals",
    description:
      "Understand how autonomous agents actually work under the hood — tool-use loops, context engineering, planning, memory, guardrails, and multi-agent orchestration.",
    accentVar: "var(--accent-agentic)",
    accentLight: "#0f766e",
    accentDark: "#2dd4bf",
    status: "building",
    repo: "alchemic-studios/agentic-concepts-dev",
  },
] as const;

export const CONCEPTS_SUBSITES: readonly ConceptsSiteMeta[] =
  CONCEPTS_SITES.filter((site) => site.id !== "hub");

export function getConceptsSite(id: ConceptsSiteId): ConceptsSiteMeta {
  const match = CONCEPTS_SITES.find((site) => site.id === id);
  if (!match) {
    throw new Error(`Unknown Concepts site id: ${id}`);
  }
  return match;
}

export const WAJO_WIDGET = {
  src: "https://wajo.ai/widget/loader.js",
  widgetId: "de166b2a-dfd6-4f95-94b6-8193a9bb8412",
} as const;

/**
 * Inline script to place in <head> before paint so saved light/dark preference
 * is applied to <meta name="color-scheme"> without FOUC.
 */
export const THEME_FOUC_SCRIPT = `try{var s=localStorage.getItem("color-scheme");var v=s==="light"||s==="dark"?s:null;var m=document.querySelector('meta[name="color-scheme"]');if(m)m.content=v||"light dark";if(v)document.documentElement.dataset.theme=v;else delete document.documentElement.dataset.theme;}catch(e){}`;

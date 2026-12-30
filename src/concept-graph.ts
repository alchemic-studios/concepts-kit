import { getGlossary, type GlossaryEntry } from "./glossary";
import { getConceptsSite, type ConceptsSiteId } from "./network";

export type DifficultyLevel = "beginner" | "intermediate" | "advanced";

export type ConceptRelationKind = "prerequisite" | "related" | "next";

export interface ConceptNode {
  /** Stable slug ID matching glossary IDs where applicable, e.g. "policy-gradient" */
  id: string;
  /** Human-readable display title */
  term: string;
  /** Plain-English definition (inherited from shared glossary when available) */
  definition: string;
  /** Primary Concepts site that owns this concept */
  site: Exclude<ConceptsSiteId, "hub"> | "common";
  /** Optional tutorial slug on the owning site */
  tutorialSlug?: string;
  /** Resolved full tutorial URL across the network */
  tutorialUrl?: string;
  /** Difficulty level */
  difficulty: DifficultyLevel;
  /** Concept IDs that help understand this concept */
  prerequisites: string[];
  /** Cross-domain or closely related concept IDs */
  related: string[];
  /** Concept IDs that naturally build on this concept */
  leadsTo: string[];
  /** Optional canonical paper or resource links */
  papers?: Array<{ title: string; year: number; url: string }>;
}

export interface LearningPathStep {
  title: string;
  slug?: string;
  conceptId?: string;
  site: Exclude<ConceptsSiteId, "hub"> | "hub";
  href: string;
  difficulty: DifficultyLevel;
  estimatedMinutes?: number;
  summary?: string;
}

export interface LearningPathDefinition {
  id: string;
  title: string;
  description: string;
  site: ConceptsSiteId;
  difficulty: DifficultyLevel;
  steps: LearningPathStep[];
}

export interface RelatedConceptMatch {
  concept: ConceptNode;
  relation: ConceptRelationKind;
  siteName: string;
  siteDomain: string;
  accentVar: string;
  href: string;
  crossSite: boolean;
}

function normalizeKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\*/g, "-star")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Curated cross-domain relationship edges connecting AI, Robotics, and Agentic concepts.
 * These enrich the 116-term shared glossary into a navigable Concept Graph.
 */
const GRAPH_EDGES: Record<
  string,
  {
    difficulty?: DifficultyLevel;
    prerequisites?: string[];
    related?: string[];
    leadsTo?: string[];
    papers?: Array<{ title: string; year: number; url: string }>;
  }
> = {
  gradient: {
    difficulty: "beginner",
    related: ["gradient-descent", "backpropagation", "loss-function"],
    leadsTo: ["gradient-descent", "backpropagation", "policy-gradient"],
  },
  "gradient-descent": {
    difficulty: "beginner",
    prerequisites: ["gradient", "loss-function", "learning-rate"],
    related: ["optimizer", "backpropagation"],
    leadsTo: ["backpropagation", "neural-network", "policy-gradient"],
  },
  backpropagation: {
    difficulty: "intermediate",
    prerequisites: ["gradient", "gradient-descent", "neural-network"],
    related: ["loss-function", "optimizer", "policy-gradient"],
    leadsTo: ["deep-learning", "transformer", "policy-gradient"],
  },
  "neural-network": {
    difficulty: "beginner",
    prerequisites: ["parameter", "activation-function", "bias-term"],
    related: ["deep-learning", "backpropagation", "policy"],
    leadsTo: ["deep-learning", "convolutional-neural-network", "transformer"],
  },
  attention: {
    difficulty: "intermediate",
    prerequisites: ["embedding", "softmax", "tensor"],
    related: ["self-attention", "key-query-and-value", "multi-head-attention"],
    leadsTo: ["self-attention", "multi-head-attention", "transformer"],
    papers: [
      {
        title: "Attention Is All You Need",
        year: 2017,
        url: "https://arxiv.org/abs/1706.03762",
      },
    ],
  },
  "self-attention": {
    difficulty: "intermediate",
    prerequisites: ["attention", "key-query-and-value", "softmax", "embedding"],
    related: ["causal-mask", "multi-head-attention", "kv-cache"],
    leadsTo: ["multi-head-attention", "transformer", "kv-cache"],
  },
  "key-query-and-value": {
    difficulty: "intermediate",
    prerequisites: ["embedding", "tensor"],
    related: ["attention", "self-attention", "softmax"],
    leadsTo: ["self-attention", "multi-head-attention"],
  },
  "multi-head-attention": {
    difficulty: "intermediate",
    prerequisites: ["self-attention", "key-query-and-value"],
    related: ["transformer", "kv-cache"],
    leadsTo: ["transformer"],
  },
  transformer: {
    difficulty: "intermediate",
    prerequisites: ["self-attention", "multi-head-attention", "token", "embedding"],
    related: ["llm", "kv-cache", "context-window", "vla"],
    leadsTo: ["llm", "fine-tuning", "vla"],
    papers: [
      {
        title: "Attention Is All You Need",
        year: 2017,
        url: "https://arxiv.org/abs/1706.03762",
      },
    ],
  },
  "kv-cache": {
    difficulty: "advanced",
    prerequisites: ["self-attention", "causal-mask", "inference"],
    related: ["context-window", "latency", "throughput"],
    leadsTo: ["context-engineering"],
  },
  softmax: {
    difficulty: "beginner",
    prerequisites: ["logit"],
    related: ["attention", "policy", "loss-function"],
    leadsTo: ["attention", "self-attention"],
  },
  "policy-gradient": {
    difficulty: "intermediate",
    prerequisites: ["policy", "reward", "return", "gradient", "backpropagation"],
    related: ["reinforce", "actor-critic", "ppo", "gradient-descent"],
    leadsTo: ["reinforce", "actor-critic", "ppo"],
  },
  reinforce: {
    difficulty: "intermediate",
    prerequisites: ["policy-gradient", "return", "rollout"],
    related: ["actor-critic", "advantage", "ppo"],
    leadsTo: ["actor-critic", "ppo"],
  },
  "actor-critic": {
    difficulty: "intermediate",
    prerequisites: ["policy-gradient", "reinforce", "advantage"],
    related: ["ppo", "sac", "q-learning", "backpropagation"],
    leadsTo: ["ppo", "sac"],
  },
  ppo: {
    difficulty: "advanced",
    prerequisites: ["policy-gradient", "actor-critic", "advantage"],
    related: ["sac", "sim-to-real-transfer", "domain-randomization"],
    leadsTo: ["sim-to-real-transfer", "vla"],
  },
  sac: {
    difficulty: "advanced",
    prerequisites: ["actor-critic", "q-learning", "policy"],
    related: ["ppo", "sim-to-real-transfer"],
  },
  "q-learning": {
    difficulty: "intermediate",
    prerequisites: ["state", "action", "reward", "return"],
    related: ["reinforcement-learning", "actor-critic", "sac"],
    leadsTo: ["actor-critic", "sac"],
  },
  pid: {
    difficulty: "beginner",
    prerequisites: ["control-loop", "state", "actuator"],
    related: ["kinematics", "dynamics", "differential-drive"],
    leadsTo: ["motion-planning", "policy"],
  },
  "differential-drive": {
    difficulty: "beginner",
    prerequisites: ["kinematics", "pose", "coordinate-frame"],
    related: ["odometry", "encoder", "pid"],
    leadsTo: ["odometry", "localization", "pid"],
  },
  "kalman-filter": {
    difficulty: "intermediate",
    prerequisites: ["state", "observation", "odometry", "sensor-fusion"],
    related: ["localization", "slam", "lidar"],
    leadsTo: ["slam", "localization"],
  },
  slam: {
    difficulty: "advanced",
    prerequisites: ["localization", "occupancy-grid", "lidar", "odometry"],
    related: ["loop-closure", "kalman-filter", "sensor-fusion"],
    leadsTo: ["motion-planning", "a-star"],
  },
  "a-star": {
    difficulty: "beginner",
    prerequisites: ["algorithm", "occupancy-grid"],
    related: ["motion-planning", "waypoint", "slam"],
    leadsTo: ["motion-planning"],
  },
  "behaviour-cloning": {
    difficulty: "beginner",
    prerequisites: ["supervised-learning", "policy", "dataset"],
    related: ["reinforcement-learning", "vla", "overfitting"],
    leadsTo: ["reinforcement-learning", "vla"],
  },
  "sim-to-real-transfer": {
    difficulty: "advanced",
    prerequisites: ["simulation", "domain-randomization", "policy"],
    related: ["ppo", "dynamics", "vla"],
  },
  vla: {
    difficulty: "advanced",
    prerequisites: ["transformer", "policy", "behaviour-cloning", "embedding"],
    related: ["llm", "sim-to-real-transfer", "agent"],
  },
  agent: {
    difficulty: "beginner",
    prerequisites: ["llm", "tool", "agent-loop"],
    related: ["agentic-ai", "policy", "orchestration", "memory"],
    leadsTo: ["agent-loop", "function-calling", "multi-agent-system"],
  },
  "agent-loop": {
    difficulty: "beginner",
    prerequisites: ["agent", "tool-call", "context"],
    related: ["control-loop", "orchestration", "trace", "guardrail"],
    leadsTo: ["context-engineering", "multi-agent-system"],
  },
  "context-engineering": {
    difficulty: "intermediate",
    prerequisites: ["context", "context-window", "prompt"],
    related: ["rag", "memory", "kv-cache", "grounding"],
    leadsTo: ["rag", "memory", "multi-agent-system"],
  },
  rag: {
    difficulty: "intermediate",
    prerequisites: ["embedding", "vector-search", "retrieval", "context"],
    related: ["grounding", "hallucination", "context-engineering"],
    leadsTo: ["grounding", "memory"],
  },
  mcp: {
    difficulty: "intermediate",
    prerequisites: ["tool", "api", "schema"],
    related: ["function-calling", "structured-output", "orchestration"],
    leadsTo: ["multi-agent-system"],
  },
  "multi-agent-system": {
    difficulty: "advanced",
    prerequisites: ["agent", "orchestration", "delegation"],
    related: ["mcp", "trace", "guardrail", "human-in-the-loop"],
  },
};

const ALL_GLOSSARY = getGlossary("hub");

const GLOSSARY_BY_KEY = new Map<string, GlossaryEntry>();
for (const entry of ALL_GLOSSARY) {
  GLOSSARY_BY_KEY.set(entry.id, entry);
  GLOSSARY_BY_KEY.set(normalizeKey(entry.term), entry);
  const baseTerm = entry.term.split(" (")[0];
  GLOSSARY_BY_KEY.set(normalizeKey(baseTerm), entry);
  const parenMatch = /\(([^)]+)\)/.exec(entry.term);
  if (parenMatch) {
    GLOSSARY_BY_KEY.set(normalizeKey(parenMatch[1]), entry);
  }
}

/**
 * Resolve any term or slug against the 116-entry shared glossary.
 */
export function getGlossaryEntry(termOrId: string): GlossaryEntry | undefined {
  if (!termOrId) return undefined;
  const key = normalizeKey(termOrId);
  const direct = GLOSSARY_BY_KEY.get(key);
  if (direct) return direct;
  // Prefix / substring fallback for convenience (e.g. "backprop" -> "backpropagation")
  for (const entry of ALL_GLOSSARY) {
    if (entry.id.startsWith(key) || normalizeKey(entry.term).startsWith(key)) {
      return entry;
    }
  }
  return undefined;
}

/**
 * Full shared Concept Graph built directly on top of the shared glossary
 * and enriched with cross-site prerequisites, relationships, and tutorials.
 */
export const CONCEPT_NODES: readonly ConceptNode[] = ALL_GLOSSARY.map((g) => {
  const edge = GRAPH_EDGES[g.id];
  const tutorialSlug = g.tutorial
    ? g.tutorial.replace(/\/+$/, "").split("/").pop()
    : undefined;
  return {
    id: g.id,
    term: g.term,
    definition: g.definition,
    site: g.topic,
    tutorialSlug,
    tutorialUrl: g.tutorial,
    difficulty: edge?.difficulty ?? "beginner",
    prerequisites: edge?.prerequisites ?? [],
    related: edge?.related ?? [],
    leadsTo: edge?.leadsTo ?? [],
    papers: edge?.papers,
  };
});

const CONCEPT_BY_KEY = new Map<string, ConceptNode>();
for (const node of CONCEPT_NODES) {
  CONCEPT_BY_KEY.set(node.id, node);
  CONCEPT_BY_KEY.set(normalizeKey(node.term), node);
  const baseTerm = node.term.split(" (")[0];
  CONCEPT_BY_KEY.set(normalizeKey(baseTerm), node);
}

/**
 * Look up a ConceptNode by ID, glossary term, or tutorial slug.
 */
export function getConcept(idOrTermOrSlug: string): ConceptNode | undefined {
  const key = normalizeKey(idOrTermOrSlug);
  const byKey = CONCEPT_BY_KEY.get(key);
  if (byKey) return byKey;
  return CONCEPT_NODES.find((node) => node.tutorialSlug === idOrTermOrSlug);
}

function resolveNodeHref(node: ConceptNode): string {
  if (node.tutorialUrl) return node.tutorialUrl;
  const siteId: ConceptsSiteId = node.site === "common" ? "hub" : node.site;
  return `${getConceptsSite(siteId).url}/glossary/#${node.id}`;
}

/**
 * Traverse the shared Concept Graph to find prerequisites, related concepts,
 * and next steps — automatically bridging across all four Concepts websites.
 */
export function getRelatedConcepts(
  conceptOrSlug: string,
  options?: {
    currentSite?: ConceptsSiteId;
    limit?: number;
    includeRelations?: ConceptRelationKind[];
  }
): RelatedConceptMatch[] {
  const source = getConcept(conceptOrSlug);
  if (!source) return [];

  const allowed = new Set<ConceptRelationKind>(
    options?.includeRelations ?? ["prerequisite", "related", "next"]
  );
  const results: RelatedConceptMatch[] = [];
  const seen = new Set<string>([source.id]);

  const pushRelation = (ids: string[], relation: ConceptRelationKind) => {
    if (!allowed.has(relation)) return;
    for (const id of ids) {
      if (seen.has(id)) continue;
      const target = getConcept(id);
      if (!target) continue;
      seen.add(id);
      const siteId: ConceptsSiteId =
        target.site === "common" ? "hub" : target.site;
      const siteMeta = getConceptsSite(siteId);
      results.push({
        concept: target,
        relation,
        siteName: siteMeta.name,
        siteDomain: siteMeta.domain,
        accentVar: siteMeta.accentVar,
        href: resolveNodeHref(target),
        crossSite:
          options?.currentSite !== undefined &&
          siteId !== options.currentSite &&
          siteId !== "hub",
      });
    }
  };

  pushRelation(source.prerequisites, "prerequisite");
  pushRelation(source.related, "related");
  pushRelation(source.leadsTo, "next");

  // Also include reverse-linked concepts pointing to `source`
  for (const candidate of CONCEPT_NODES) {
    if (seen.has(candidate.id)) continue;
    if (candidate.prerequisites.includes(source.id) && allowed.has("next")) {
      pushRelation([candidate.id], "next");
    } else if (candidate.related.includes(source.id) && allowed.has("related")) {
      pushRelation([candidate.id], "related");
    }
  }

  return options?.limit ? results.slice(0, options.limit) : results;
}

/**
 * Curated cross-network learning paths built on the shared Concept Graph.
 */
export const CONCEPT_PATHS: readonly LearningPathDefinition[] = [
  {
    id: "robotics-foundations",
    title: "Robotics Foundations: Motion to SLAM",
    description:
      "Build geometric intuition from wheel kinematics and PID control through odometry, Kalman filtering, and full SLAM.",
    site: "robotics",
    difficulty: "beginner",
    steps: [
      {
        title: "Differential Drive Kinematics",
        slug: "differential-drive",
        conceptId: "differential-drive",
        site: "robotics",
        href: "https://roboticsconcepts.dev/blog/differential-drive/",
        difficulty: "beginner",
        estimatedMinutes: 10,
      },
      {
        title: "PID Line Following",
        slug: "pid-line-following",
        conceptId: "pid",
        site: "robotics",
        href: "https://roboticsconcepts.dev/blog/pid-line-following/",
        difficulty: "beginner",
        estimatedMinutes: 12,
      },
      {
        title: "Wheel Odometry & Drift",
        slug: "wheel-odometry",
        conceptId: "odometry",
        site: "robotics",
        href: "https://roboticsconcepts.dev/blog/wheel-odometry/",
        difficulty: "beginner",
        estimatedMinutes: 10,
      },
      {
        title: "Kalman Filter Position Estimation",
        slug: "kalman-position",
        conceptId: "kalman-filter",
        site: "robotics",
        href: "https://roboticsconcepts.dev/blog/kalman-position/",
        difficulty: "intermediate",
        estimatedMinutes: 14,
      },
      {
        title: "SLAM & Loop Closure",
        slug: "slam-loop-closure",
        conceptId: "slam",
        site: "robotics",
        href: "https://roboticsconcepts.dev/blog/slam-loop-closure/",
        difficulty: "advanced",
        estimatedMinutes: 15,
      },
    ],
  },
  {
    id: "reinforcement-learning-robotics",
    title: "Robot Learning: Policies to Sim-to-Real",
    description:
      "Go from imitation learning and policy gradients to actor-critic, PPO clipping, and sim-to-real transfer.",
    site: "robotics",
    difficulty: "intermediate",
    steps: [
      {
        title: "What Is a Robot Policy?",
        slug: "robot-policy",
        conceptId: "policy",
        site: "robotics",
        href: "https://roboticsconcepts.dev/blog/robot-policy/",
        difficulty: "beginner",
        estimatedMinutes: 8,
      },
      {
        title: "Behavior Cloning",
        slug: "behavior-cloning",
        conceptId: "behaviour-cloning",
        site: "robotics",
        href: "https://roboticsconcepts.dev/blog/behavior-cloning/",
        difficulty: "beginner",
        estimatedMinutes: 10,
      },
      {
        title: "Training a Policy with REINFORCE",
        slug: "train-a-policy",
        conceptId: "policy-gradient",
        site: "robotics",
        href: "https://roboticsconcepts.dev/blog/train-a-policy/",
        difficulty: "intermediate",
        estimatedMinutes: 14,
      },
      {
        title: "Actor-Critic & Advantage",
        slug: "actor-critic",
        conceptId: "actor-critic",
        site: "robotics",
        href: "https://roboticsconcepts.dev/blog/actor-critic/",
        difficulty: "intermediate",
        estimatedMinutes: 14,
      },
      {
        title: "PPO Clipping",
        slug: "ppo-clipping",
        conceptId: "ppo",
        site: "robotics",
        href: "https://roboticsconcepts.dev/blog/ppo-clipping/",
        difficulty: "advanced",
        estimatedMinutes: 15,
      },
      {
        title: "Sim-to-Real Transfer",
        slug: "sim-to-real",
        conceptId: "sim-to-real-transfer",
        site: "robotics",
        href: "https://roboticsconcepts.dev/blog/sim-to-real/",
        difficulty: "advanced",
        estimatedMinutes: 12,
      },
    ],
  },
  {
    id: "transformers-to-agents",
    title: "From Self-Attention to Autonomous Agents",
    description:
      "Connect how transformers attend over tokens on AI Concepts with how tool-using agents manage context and memory on Agentic Concepts.",
    site: "hub",
    difficulty: "intermediate",
    steps: [
      {
        title: "Attention Is All You Need",
        slug: "attention-is-all-you-need",
        conceptId: "self-attention",
        site: "ai",
        href: "https://aiconcepts.dev/blog/attention-is-all-you-need/",
        difficulty: "intermediate",
        estimatedMinutes: 18,
      },
      {
        title: "KV Cache & Context Windows",
        conceptId: "kv-cache",
        site: "ai",
        href: "https://aiconcepts.dev/glossary/#kv-cache",
        difficulty: "advanced",
        estimatedMinutes: 8,
      },
      {
        title: "The Agent Loop & Tool Calling",
        conceptId: "agent-loop",
        site: "agentic",
        href: "https://agenticconcepts.dev/glossary/#agent-loop",
        difficulty: "beginner",
        estimatedMinutes: 10,
      },
      {
        title: "Context Engineering & RAG",
        conceptId: "context-engineering",
        site: "agentic",
        href: "https://agenticconcepts.dev/glossary/#context-engineering",
        difficulty: "intermediate",
        estimatedMinutes: 12,
      },
    ],
  },
];

export function getLearningPath(id: string): LearningPathDefinition | undefined {
  return CONCEPT_PATHS.find((path) => path.id === id);
}

export function getLearningPaths(
  site?: ConceptsSiteId
): readonly LearningPathDefinition[] {
  if (!site || site === "hub") return CONCEPT_PATHS;
  return CONCEPT_PATHS.filter((p) => p.site === site || p.site === "hub");
}

import type { ArticleDocument, ResourcesData } from "./content";
import {
  CONCEPTS_BRAND,
  CONCEPTS_SITES,
  getConceptsSite,
  type ConceptsSiteId,
} from "./network";

export interface ExtractedInteractiveAssets {
  manimScenes: string[];
  rerunRecordings: string[];
  hasMarimoLab: boolean;
}

export interface AgentPostIndexEntry {
  slug: string;
  title: string;
  description: string;
  date: string;
  updated?: string;
  author?: string;
  readingMinutes: number;
  labels: string[];
  tags: string[];
  htmlUrl: string;
  markdownUrl: string;
  agentViewUrl: string;
  interactiveAssets: ExtractedInteractiveAssets;
}

export interface AgentSiteIndex {
  schemaVersion: "1.0";
  generatedFor: "ai-agents";
  site: {
    id: ConceptsSiteId;
    name: string;
    domain: string;
    url: string;
    tagline: string;
    description: string;
  };
  endpoints: {
    llmsTxt: string;
    llmsFullTxt: string;
    agentIndexJson: string;
    sitemapXml: string;
    blogHtml: string;
    resourcesHtml: string;
  };
  network: Array<{
    id: ConceptsSiteId;
    name: string;
    url: string;
    llmsTxt: string;
  }>;
  posts: AgentPostIndexEntry[];
  resources: ResourcesData;
}

function normalizeBaseUrl(siteUrl: string): string {
  return siteUrl.replace(/\/+$/, "");
}

function extractAttr(attrs: string, name: string): string | undefined {
  const doubleQuoted = new RegExp(`\\b${name}\\s*=\\s*"([^"]*)"`, "s").exec(
    attrs
  );
  if (doubleQuoted) return doubleQuoted[1].trim();

  const singleQuoted = new RegExp(`\\b${name}\\s*=\\s*'([^']*)'`, "s").exec(
    attrs
  );
  if (singleQuoted) return singleQuoted[1].trim();

  const braceString = new RegExp(
    `\\b${name}\\s*=\\s*\\{\\s*(?:"([^"]*)"|'([^']*)'|\`([^\`]*)\`)\\s*\\}`,
    "s"
  ).exec(attrs);
  if (braceString) {
    return (braceString[1] ?? braceString[2] ?? braceString[3] ?? "").trim();
  }

  return undefined;
}

function unescapeJsString(raw: string): string {
  return raw
    .replace(/\\\\/g, "\\")
    .replace(/\\n/g, "\n")
    .replace(/\\"/g, '"')
    .replace(/\\'/g, "'");
}

function resolveAssetUrl(raw: string, baseUrl: string): string {
  if (!raw) return raw;
  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(raw)) return raw;
  return `${baseUrl}${raw.startsWith("/") ? raw : `/${raw}`}`;
}

/**
 * Extracts structured metadata about Manim presets, Rerun `.rrd` recordings,
 * and reactive marimo Python labs referenced inside an MDX article.
 */
export function extractInteractiveAssets(
  mdxContent: string,
  siteUrl: string
): ExtractedInteractiveAssets {
  const baseUrl = normalizeBaseUrl(siteUrl);
  const manimScenes = new Set<string>();
  const rerunRecordings = new Set<string>();

  for (const match of mdxContent.matchAll(/<ManimScene\b([\s\S]*?)\/>/g)) {
    const scene = extractAttr(match[1], "scene");
    if (scene) manimScenes.add(scene);
  }

  for (const match of mdxContent.matchAll(/<RerunViewer\b([\s\S]*?)\/>/g)) {
    const src = extractAttr(match[1], "src") ?? extractAttr(match[1], "url");
    if (src) rerunRecordings.add(resolveAssetUrl(src, baseUrl));
  }

  const hasMarimoLab =
    /```\s*(?:python|sql)\s+marimo\b/i.test(mdxContent) ||
    /<Marimo(?:Section|Embed)\b/.test(mdxContent);

  return {
    manimScenes: Array.from(manimScenes),
    rerunRecordings: Array.from(rerunRecordings),
    hasMarimoLab,
  };
}

/**
 * Converts a Concepts MDX article body into clean, agent-readable Markdown:
 * - KaTeX `<MathBlock>` / `<InlineMath>` -> standard `$$...$$` / `$...$`
 * - `<RerunViewer>` / `<ManimScene>` / `<MarimoEmbed>` -> descriptive structured callouts with asset URLs
 * - `<MarimoSection>` -> clean section heading + standard fenced Python code blocks
 * - `<Callout>` -> Markdown blockquotes
 * - `<QuickCheck>` -> structured question, options, answer, and explanation
 */
export function mdxToAgentMarkdown(
  mdxContent: string,
  siteUrl: string
): string {
  const baseUrl = normalizeBaseUrl(siteUrl);
  let out = mdxContent.replace(/\r\n/g, "\n");

  // Normalize fenced marimo code blocks into standard language fences for LLMs
  out = out.replace(
    /^```(python|sql|markdown)\s+marimo[^\n]*$/gim,
    (_, lang: string) => `\`\`\`${lang.toLowerCase()}`
  );

  // <MathBlock tex="..." caption="..." /> -> $$ ... $$
  out = out.replace(/<MathBlock\b([\s\S]*?)\/>/g, (_, attrs: string) => {
    const tex = extractAttr(attrs, "tex");
    const caption = extractAttr(attrs, "caption");
    if (!tex) return "";
    const cleanedTex = unescapeJsString(tex);
    return caption
      ? `\n$$\n${cleanedTex}\n$$\n*${caption}*\n`
      : `\n$$\n${cleanedTex}\n$$\n`;
  });

  // <InlineMath tex="..." /> -> $...$
  out = out.replace(/<InlineMath\b([\s\S]*?)\/>/g, (_, attrs: string) => {
    const tex = extractAttr(attrs, "tex");
    return tex ? `$${unescapeJsString(tex)}$` : "";
  });

  // <RerunViewer ... /> -> descriptive agent block with .rrd asset URL
  out = out.replace(/<RerunViewer\b([\s\S]*?)\/>/g, (_, attrs: string) => {
    const title = extractAttr(attrs, "title") ?? "Interactive Rerun 3D Recording";
    const description = extractAttr(attrs, "description");
    const caption = extractAttr(attrs, "caption");
    const src = extractAttr(attrs, "src") ?? extractAttr(attrs, "url");
    const blueprint = extractAttr(attrs, "blueprint");
    const lines = [`> **[Interactive Rerun 3D / Timeline Recording: ${title}]**`];
    if (description) lines.push(`> ${description}`);
    if (src) lines.push(`> Recording (.rrd): ${resolveAssetUrl(src, baseUrl)}`);
    if (blueprint) {
      lines.push(`> Blueprint (.rbl): ${resolveAssetUrl(blueprint, baseUrl)}`);
    }
    if (caption) lines.push(`> *${caption}*`);
    return `\n${lines.join("\n")}\n`;
  });

  // <ManimScene ... /> -> descriptive animation summary
  out = out.replace(/<ManimScene\b([\s\S]*?)\/>/g, (_, attrs: string) => {
    const scene = extractAttr(attrs, "scene") ?? "custom";
    const title = extractAttr(attrs, "title") ?? `Animation (${scene})`;
    const mode = extractAttr(attrs, "mode") ?? "loop";
    const caption = extractAttr(attrs, "caption");
    const lines = [
      `> **[Interactive Visual Animation: ${title}]** (preset: \`${scene}\`, mode: \`${mode}\`)`,
    ];
    if (caption) lines.push(`> ${caption}`);
    return `\n${lines.join("\n")}\n`;
  });

  // <MarimoEmbed ... /> -> standalone notebook link
  out = out.replace(/<MarimoEmbed\b([\s\S]*?)\/>/g, (_, attrs: string) => {
    const title = extractAttr(attrs, "title") ?? "Interactive marimo Notebook";
    const description = extractAttr(attrs, "description");
    const src = extractAttr(attrs, "src");
    const lines = [`> **[Interactive Notebook: ${title}]**`];
    if (description) lines.push(`> ${description}`);
    if (src) lines.push(`> URL: ${resolveAssetUrl(src, baseUrl)}`);
    return `\n${lines.join("\n")}\n`;
  });

  // <MarimoSection ...>...</MarimoSection>
  out = out.replace(
    /<MarimoSection\b([\s\S]*?)>([\s\S]*?)<\/MarimoSection>/g,
    (_, attrs: string, inner: string) => {
      const title =
        extractAttr(attrs, "title") ?? "Interactive Python Notebook";
      const description = extractAttr(attrs, "description");
      const header = description
        ? `\n### ${title}\n\n*${description}*\n`
        : `\n### ${title}\n`;
      return `${header}\n${inner.trim()}\n`;
    }
  );

  // <SandboxFrame ...>...</SandboxFrame>
  out = out.replace(
    /<SandboxFrame\b([\s\S]*?)>([\s\S]*?)<\/SandboxFrame>/g,
    (_, attrs: string, inner: string) => {
      const title = extractAttr(attrs, "title") ?? "Interactive Sandbox";
      const description = extractAttr(attrs, "description");
      const lines = [`> **[Interactive Sandbox: ${title}]**`];
      if (description) lines.push(`> ${description}`);
      const trimmedInner = inner.trim();
      return trimmedInner
        ? `\n${lines.join("\n")}\n\n${trimmedInner}\n`
        : `\n${lines.join("\n")}\n`;
    }
  );

  // <Callout ...>...</Callout>
  out = out.replace(
    /<Callout\b([\s\S]*?)>([\s\S]*?)<\/Callout>/g,
    (_, attrs: string, inner: string) => {
      const type = (extractAttr(attrs, "type") ?? "note").toUpperCase();
      const title = extractAttr(attrs, "title");
      const prefix = title ? `**${type} — ${title}:**` : `**${type}:**`;
      const quoted = inner
        .trim()
        .split("\n")
        .map((line) => (line.trim() ? `> ${line}` : ">"))
        .join("\n");
      return `\n> ${prefix}\n${quoted}\n`;
    }
  );

  // <Figure ...>...</Figure>
  out = out.replace(
    /<Figure\b([\s\S]*?)>([\s\S]*?)<\/Figure>/g,
    (_, attrs: string, inner: string) => {
      const caption = extractAttr(attrs, "caption");
      const body = inner.trim();
      if (caption && body) return `\n${body}\n\n*Figure: ${caption}*\n`;
      if (caption) return `\n*Figure: ${caption}*\n`;
      return body ? `\n${body}\n` : "";
    }
  );

  // <QuickCheck question={{ ... }} />
  out = out.replace(/<QuickCheck\b([\s\S]*?)\/>/g, (_, attrs: string) => {
    const qMatch = /question\s*:\s*(?:"([^"]*)"|'([^']*)')/.exec(attrs);
    const expMatch = /explanation\s*:\s*(?:"([^"]*)"|'([^']*)')/.exec(attrs);
    const idxMatch = /correctIndex\s*:\s*(\d+)/.exec(attrs);
    const optsBlock = /options\s*:\s*\[([\s\S]*?)\]/.exec(attrs);

    const question = qMatch ? unescapeJsString(qMatch[1] ?? qMatch[2] ?? "") : "";
    const explanation = expMatch
      ? unescapeJsString(expMatch[1] ?? expMatch[2] ?? "")
      : "";
    const correctIndex = idxMatch ? Number(idxMatch[1]) : -1;
    const options: string[] = [];
    if (optsBlock) {
      for (const m of optsBlock[1].matchAll(/"([^"]*)"|'([^']*)'/g)) {
        options.push(unescapeJsString(m[1] ?? m[2] ?? ""));
      }
    }

    if (!question) return "";
    const lines = [`### Concept Check`, ``, `**Question:** ${question}`];
    if (options.length > 0) {
      lines.push("");
      options.forEach((opt, i) => {
        const marker = i === correctIndex ? " *(Correct)*" : "";
        lines.push(`- ${opt}${marker}`);
      });
    }
    if (explanation) {
      lines.push("", `**Explanation:** ${explanation}`);
    }
    return `\n${lines.join("\n")}\n`;
  });

  // <CodeBlock filename="..." language="..." code="..." /> or <CodeBlock ...>...</CodeBlock>
  out = out.replace(
    /<CodeBlock\b([\s\S]*?)(?:\/>|>([\s\S]*?)<\/CodeBlock>)/g,
    (_, attrs: string, inner?: string) => {
      const filename = extractAttr(attrs, "filename");
      const lang = extractAttr(attrs, "language") ?? "";
      const caption = extractAttr(attrs, "caption");
      const codeProp = extractAttr(attrs, "code");
      const header = filename ? `**File:** \`${filename}\`\n\n` : "";
      const body = codeProp
        ? `\`\`\`${lang}\n${unescapeJsString(codeProp)}\n\`\`\``
        : (inner ?? "").trim();
      const footer = caption ? `\n\n*${caption}*` : "";
      return `\n${header}${body}${footer}\n`;
    }
  );

  // <Derivation / DeepDive title="...">...</Derivation>
  out = out.replace(
    /<(Derivation|DeepDive)\b([\s\S]*?)>([\s\S]*?)<\/\1>/g,
    (_, tag: string, attrs: string, inner: string) => {
      const title = extractAttr(attrs, "title") ?? tag;
      const badge = extractAttr(attrs, "badge") ?? tag;
      return `\n### ${badge}: ${title}\n\n${inner.trim()}\n`;
    }
  );

  // <PaperCard ... />
  out = out.replace(/<PaperCard\b([\s\S]*?)\/>/g, (_, attrs: string) => {
    const title = extractAttr(attrs, "title") ?? "Paper";
    const authors = extractAttr(attrs, "authors");
    const year = extractAttr(attrs, "year") ?? /\byear\s*=\s*\{\s*(\d+)\s*\}/.exec(attrs)?.[1];
    const venue = extractAttr(attrs, "venue");
    const url = extractAttr(attrs, "url");
    const codeUrl = extractAttr(attrs, "codeUrl");
    const takeaway = extractAttr(attrs, "takeaway");
    const linkTitle = url ? `[${title}](${url})` : title;
    const meta = [authors, year, venue].filter(Boolean).join(" · ");
    const lines = [`> **Paper:** ${linkTitle}${meta ? ` (${meta})` : ""}`];
    if (takeaway) lines.push(`> ${takeaway}`);
    if (codeUrl) lines.push(`> Code: ${codeUrl}`);
    return `\n${lines.join("\n")}\n`;
  });

  // <MetricCard ... /> (when used as children inside <MetricGrid>)
  out = out.replace(/<MetricCard\b([\s\S]*?)\/>/g, (_, attrs: string) => {
    const label = extractAttr(attrs, "label") ?? "Metric";
    const value = extractAttr(attrs, "value") ?? "";
    const detail = extractAttr(attrs, "detail");
    return `- **${label}:** \`${value}\`${detail ? ` — ${detail}` : ""}`;
  });

  // <MetricGrid ...>...</MetricGrid> or self-closing <MetricGrid items={[...]} />
  out = out.replace(
    /<MetricGrid\b([\s\S]*?)(?:\/>|>([\s\S]*?)<\/MetricGrid>)/g,
    (_, attrs: string, inner?: string) => {
      const title = extractAttr(attrs, "title");
      const caption = extractAttr(attrs, "caption");
      const lines: string[] = [];
      if (title) lines.push(`### ${title}`, "");
      if (inner && inner.trim()) {
        lines.push(inner.trim());
      } else {
        for (const m of attrs.matchAll(
          /label\s*:\s*(?:"([^"]*)"|'([^']*)')[\s\S]*?value\s*:\s*(?:"([^"]*)"|'([^']*)')(?:[\s\S]*?detail\s*:\s*(?:"([^"]*)"|'([^']*)'))?/g
        )) {
          const l = m[1] ?? m[2] ?? "";
          const v = m[3] ?? m[4] ?? "";
          const d = m[5] ?? m[6];
          lines.push(`- **${l}:** \`${v}\`${d ? ` — ${d}` : ""}`);
        }
      }
      if (caption) lines.push("", `*${caption}*`);
      return `\n${lines.join("\n")}\n`;
    }
  );

  // <ComparePane ...>...</ComparePane> or self-closing
  out = out.replace(
    /<ComparePane\b([\s\S]*?)(?:\/>|>([\s\S]*?)<\/ComparePane>)/g,
    (_, attrs: string, inner?: string) => {
      const title = extractAttr(attrs, "title") ?? "Option";
      const badge = extractAttr(attrs, "badge");
      const summary = extractAttr(attrs, "summary");
      const lines = [`#### ${title}${badge ? ` (${badge})` : ""}`];
      if (summary) lines.push("", summary);
      const prosMatch = /pros\s*=\s*\{\s*\[([\s\S]*?)\]\s*\}/.exec(attrs);
      if (prosMatch) {
        for (const m of prosMatch[1].matchAll(/"([^"]*)"|'([^']*)'/g)) {
          lines.push(`- **Pro:** ${unescapeJsString(m[1] ?? m[2] ?? "")}`);
        }
      }
      const consMatch = /cons\s*=\s*\{\s*\[([\s\S]*?)\]\s*\}/.exec(attrs);
      if (consMatch) {
        for (const m of consMatch[1].matchAll(/"([^"]*)"|'([^']*)'/g)) {
          lines.push(`- **Con:** ${unescapeJsString(m[1] ?? m[2] ?? "")}`);
        }
      }
      if (inner && inner.trim()) lines.push("", inner.trim());
      return `\n${lines.join("\n")}\n`;
    }
  );

  // <Compare ...>...</Compare>
  out = out.replace(
    /<Compare\b([\s\S]*?)(?:\/>|>([\s\S]*?)<\/Compare>)/g,
    (_, attrs: string, inner?: string) => {
      const title = extractAttr(attrs, "title");
      const caption = extractAttr(attrs, "caption");
      const lines: string[] = [];
      if (title) lines.push(`### ${title}`);
      if (inner && inner.trim()) lines.push(inner.trim());
      if (caption) lines.push("", `*${caption}*`);
      return `\n${lines.join("\n")}\n`;
    }
  );

  // <Tab label="...">...</Tab> and <Tabs ...>...</Tabs>
  out = out.replace(
    /<Tab\b([\s\S]*?)>([\s\S]*?)<\/Tab>/g,
    (_, attrs: string, inner: string) => {
      const label = extractAttr(attrs, "label") ?? "Tab";
      return `\n#### ${label}\n\n${inner.trim()}\n`;
    }
  );
  out = out.replace(
    /<Tabs\b([\s\S]*?)>([\s\S]*?)<\/Tabs>/g,
    (_, attrs: string, inner: string) => {
      const title = extractAttr(attrs, "title");
      return title ? `\n### ${title}\n${inner.trim()}\n` : `\n${inner.trim()}\n`;
    }
  );

  // <Mermaid / FlowDiagram chart="..." />
  out = out.replace(
    /<(Mermaid|FlowDiagram)\b([\s\S]*?)\/>/g,
    (_, _tag: string, attrs: string) => {
      const title = extractAttr(attrs, "title");
      const caption = extractAttr(attrs, "caption");
      const chart = extractAttr(attrs, "chart");
      if (!chart) return "";
      const lines: string[] = [];
      if (title) lines.push(`### ${title}`, "");
      lines.push("```mermaid", unescapeJsString(chart), "```");
      if (caption) lines.push("", `*${caption}*`);
      return `\n${lines.join("\n")}\n`;
    }
  );

  // <AgentTrace title="..." steps={[...]} />
  out = out.replace(/<AgentTrace\b([\s\S]*?)\/>/g, (_, attrs: string) => {
    const title = extractAttr(attrs, "title") ?? "Agent Execution Trace";
    const description = extractAttr(attrs, "description");
    const caption = extractAttr(attrs, "caption");
    const lines = [`### ${title}`];
    if (description) lines.push("", `*${description}*`);
    const stepMatches = attrs.matchAll(
      /kind\s*:\s*(?:"([^"]*)"|'([^']*)')[\s\S]*?(?:toolName\s*:\s*(?:"([^"]*)"|'([^']*)')[\s\S]*?)?content\s*:\s*(?:"([^"]*)"|'([^']*)')/g
    );
    let idx = 1;
    for (const m of stepMatches) {
      const kind = (m[1] ?? m[2] ?? "step").toUpperCase();
      const tool = m[3] ?? m[4];
      const content = unescapeJsString(m[5] ?? m[6] ?? "");
      lines.push(
        `${idx}. **${kind}${tool ? ` (\`${tool}\`)` : ""}:** ${content}`
      );
      idx++;
    }
    if (caption) lines.push("", `*${caption}*`);
    return `\n${lines.join("\n")}\n`;
  });

  // <VideoClip / ShortEmbed src="..." />
  out = out.replace(
    /<(VideoClip|ShortEmbed)\b([\s\S]*?)\/>/g,
    (_, tag: string, attrs: string) => {
      const title = extractAttr(attrs, "title") ?? (tag === "ShortEmbed" ? "Video Short" : "Video Clip");
      const src = extractAttr(attrs, "src");
      const caption = extractAttr(attrs, "caption");
      const lines = [`> **[${title}]**${src ? ` — ${resolveAssetUrl(src, baseUrl)}` : ""}`];
      if (caption) lines.push(`> *${caption}*`);
      return `\n${lines.join("\n")}\n`;
    }
  );

  // Inline <GlossaryTerm term="...">label</GlossaryTerm> or self-closing <GlossaryTerm term="..." />
  out = out.replace(
    /<GlossaryTerm\b([\s\S]*?)>([\s\S]*?)<\/GlossaryTerm>/g,
    (_, attrs: string, inner: string) => {
      const term = extractAttr(attrs, "term") ?? "";
      const label = inner.trim() || term;
      return `**${label}**`;
    }
  );
  out = out.replace(/<GlossaryTerm\b([\s\S]*?)\/>/g, (_, attrs: string) => {
    const term = extractAttr(attrs, "term") ?? "";
    return term ? `**${term}**` : "";
  });

  // Inline <ReferenceLink label="..." title="..." url="..." />
  out = out.replace(/<ReferenceLink\b([\s\S]*?)\/>/g, (_, attrs: string) => {
    const label = extractAttr(attrs, "label") ?? extractAttr(attrs, "title") ?? "ref";
    const url = extractAttr(attrs, "url");
    return url ? `[${label}](${url})` : `[${label}]`;
  });

  // Inline <DifficultyBadge level="..." />
  out = out.replace(/<DifficultyBadge\b([\s\S]*?)\/>/g, (_, attrs: string) => {
    const level = extractAttr(attrs, "level") ?? "beginner";
    return `*(Difficulty: ${level})*`;
  });

  // <Misconception myth="..." reality="..." why="..." />
  out = out.replace(/<Misconception\b([\s\S]*?)\/>/g, (_, attrs: string) => {
    const title = extractAttr(attrs, "title") ?? "Common Misconception";
    const myth = extractAttr(attrs, "myth");
    const reality = extractAttr(attrs, "reality");
    const why = extractAttr(attrs, "why");
    const lines = [`> **${title}**`];
    if (myth) lines.push(`> - **What people assume:** ${myth}`);
    if (reality) lines.push(`> - **What actually happens:** ${reality}`);
    if (why) lines.push(`> - **Why:** ${why}`);
    return `\n${lines.join("\n")}\n`;
  });

  // <PredictionCheck prompt="..." outcome="..." /> or with children
  out = out.replace(
    /<PredictionCheck\b([\s\S]*?)>([\s\S]*?)<\/PredictionCheck>/g,
    (_, attrs: string, body: string) => {
      const prompt = extractAttr(attrs, "prompt") ?? "";
      const outcome = extractAttr(attrs, "outcome") ?? body.trim();
      return `\n> **Predict:** ${prompt}\n>\n> **Outcome:** ${outcome}\n`;
    }
  );
  out = out.replace(/<PredictionCheck\b([\s\S]*?)\/>/g, (_, attrs: string) => {
    const prompt = extractAttr(attrs, "prompt") ?? "";
    const outcome = extractAttr(attrs, "outcome") ?? "";
    return `\n> **Predict:** ${prompt}${outcome ? `\n> **Outcome:** ${outcome}` : ""}\n`;
  });

  // <Exercise title="..." prompt="..." solution="..." /> or with children
  out = out.replace(
    /<Exercise\b([\s\S]*?)>([\s\S]*?)<\/Exercise>/g,
    (_, attrs: string, body: string) => {
      const title = extractAttr(attrs, "title") ?? "Exercise";
      const prompt = extractAttr(attrs, "prompt");
      const solution = extractAttr(attrs, "solution");
      const lines = [`\n### Exercise: ${title}`];
      if (prompt) lines.push("", prompt);
      if (body.trim()) lines.push("", body.trim());
      if (solution) lines.push("", `**Solution:** ${solution}`);
      return `${lines.join("\n")}\n`;
    }
  );
  out = out.replace(/<Exercise\b([\s\S]*?)\/>/g, (_, attrs: string) => {
    const title = extractAttr(attrs, "title") ?? "Exercise";
    const prompt = extractAttr(attrs, "prompt");
    const solution = extractAttr(attrs, "solution");
    const lines = [`\n### Exercise: ${title}`];
    if (prompt) lines.push("", prompt);
    if (solution) lines.push("", `**Solution:** ${solution}`);
    return `${lines.join("\n")}\n`;
  });

  // <ResourceCard> / <NotebookCard>
  out = out.replace(
    /<(ResourceCard|NotebookCard)\b([\s\S]*?)\/>/g,
    (_, tag: string, attrs: string) => {
      const title = extractAttr(attrs, "title") ?? tag;
      const url =
        extractAttr(attrs, "url") ??
        extractAttr(attrs, "colabUrl") ??
        extractAttr(attrs, "githubUrl") ??
        extractAttr(attrs, "marimoUrl");
      const desc = extractAttr(attrs, "description");
      return `\n- **${url ? `[${title}](${url})` : title}**${desc ? ` — ${desc}` : ""}\n`;
    }
  );

  // <OutputBlock command="..." output="..." />
  out = out.replace(/<OutputBlock\b([\s\S]*?)\/>/g, (_, attrs: string) => {
    const command = extractAttr(attrs, "command");
    const output = extractAttr(attrs, "output") ?? "";
    return `\n\`\`\`text\n${command ? `$ ${command}\n` : ""}${unescapeJsString(output)}\n\`\`\`\n`;
  });

  // Generic clean Markdown fallback for remaining self-closing interactive widgets
  const interactiveTags = [
    "LearningObjectives",
    "Prerequisites",
    "KeyTakeaways",
    "Flashcards",
    "FeynmanCheck",
    "InteractivePlot",
    "ParameterPlayground",
    "DataTable",
    "StepThrough",
    "BeforeAfter",
    "Timeline",
    "EquationExplorer",
    "MatrixViewer",
    "ArchitectureDiagram",
    "ScaleExplorer",
    "CodeWalkthrough",
    "CodeDiff",
    "Experiment",
    "BenchmarkChart",
    "CostCalculator",
    "DatasetExplorer",
    "LearningPath",
    "ConceptMap",
    "RelatedConcepts",
    "SeriesNavigation",
    "ReadingProgress",
    "ContinueLearning",
    "AudioPlayer",
    "ChapterVideo",
    "Transcript",
    "ImageGallery",
    "AnnotatedImage",
    "ModelViewer",
    "MediaComparison",
  ].join("|");

  out = out.replace(
    new RegExp(`<(${interactiveTags})\\b([\\s\\S]*?)\\/>`, "g"),
    (_, tag: string, attrs: string) => {
      const title =
        extractAttr(attrs, "title") ??
        extractAttr(attrs, "name") ??
        extractAttr(attrs, "concept") ??
        extractAttr(attrs, "preset") ??
        extractAttr(attrs, "pathId") ??
        extractAttr(attrs, "center");
      const src = extractAttr(attrs, "src");
      const caption = extractAttr(attrs, "caption") ?? extractAttr(attrs, "description");
      const header = title ? `[Interactive ${tag}: ${title}]` : `[Interactive ${tag}]`;
      const lines = [`> **${header}**${src ? ` — ${resolveAssetUrl(src, baseUrl)}` : ""}`];
      if (caption) lines.push(`> ${caption}`);
      return `\n${lines.join("\n")}\n`;
    }
  );

  // Clean up excessive blank lines
  return out.replace(/\n{3,}/g, "\n\n").trim();
}

/**
 * Generates a complete, self-contained Markdown document for a single article,
 * formatted specifically for AI coding/research agents and LLM context windows.
 */
export function buildAgentPostMarkdown(
  siteId: ConceptsSiteId,
  siteUrl: string,
  post: ArticleDocument
): string {
  const site = getConceptsSite(siteId);
  const baseUrl = normalizeBaseUrl(siteUrl);
  const htmlUrl = `${baseUrl}/blog/${post.slug}/`;
  const markdownUrl = `${baseUrl}/agent/posts/${post.slug}.md`;
  const labels = post.labels.map((l) =>
    l.sublabel ? `${l.label}/${l.sublabel}` : l.label
  );

  const metaLines = [
    `# ${post.title}`,
    "",
    `> ${post.description || site.description}`,
    "",
    `- **Site**: ${site.name} (${baseUrl})`,
    `- **Canonical URL**: ${htmlUrl}`,
    `- **Markdown URL**: ${markdownUrl}`,
    ...(post.author ? [`- **Author**: ${post.author}`] : []),
    ...(post.date ? [`- **Published**: ${post.date}`] : []),
    ...(post.updated ? [`- **Updated**: ${post.updated}`] : []),
    `- **Reading Time**: ${post.readingMinutes} min`,
    ...(labels.length > 0 ? [`- **Topics**: ${labels.join(", ")}`] : []),
    ...(post.tags.length > 0 ? [`- **Tags**: ${post.tags.join(", ")}`] : []),
    "",
    "---",
    "",
    mdxToAgentMarkdown(post.content, baseUrl),
    "",
  ];

  return metaLines.join("\n");
}

/**
 * Generates standard `/llms.txt` directory Markdown for AI agents discovering a Concepts site.
 */
export function buildLlmsTxt(
  siteId: ConceptsSiteId,
  siteUrl: string,
  posts: readonly ArticleDocument[],
  resources: ResourcesData
): string {
  const site = getConceptsSite(siteId);
  const baseUrl = normalizeBaseUrl(siteUrl);

  const lines: string[] = [
    `# ${site.name}`,
    "",
    `> ${site.description}`,
    "",
    `${CONCEPTS_BRAND.motto} Part of the ${CONCEPTS_BRAND.umbrellaName} network (${CONCEPTS_BRAND.umbrellaUrl}).`,
    "",
    "## Agent Access Endpoints",
    "",
    `- [Full Site Markdown Corpus (llms-full.txt)](${baseUrl}/llms-full.txt): All published tutorials and resources in clean Markdown.`,
    `- [Machine-Readable JSON Index (agent/index.json)](${baseUrl}/agent/index.json): Structured metadata, interactive asset links, and Markdown URLs.`,
    `- [Blog Index (HTML)](${baseUrl}/blog/)`,
    `- [Curated Resources (HTML)](${baseUrl}/resources/)`,
    `- Tip: Append \`?mode=agent\` to any article URL to open its clean plain-Markdown view in a browser.`,
    "",
    "## Tutorials & Articles",
    "",
  ];

  if (posts.length === 0) {
    lines.push("- No articles published yet.");
  } else {
    for (const post of posts) {
      const mdUrl = `${baseUrl}/agent/posts/${post.slug}.md`;
      const htmlUrl = `${baseUrl}/blog/${post.slug}/`;
      const labels = post.labels
        .map((l) => (l.sublabel ? `${l.label}/${l.sublabel}` : l.label))
        .join(", ");
      const summary = post.description ? `: ${post.description}` : "";
      const meta = [post.date, labels].filter(Boolean).join(" · ");
      lines.push(
        `- [${post.title}](${mdUrl})${summary}${meta ? ` (${meta})` : ""} — [HTML](${htmlUrl})`
      );
    }
  }

  if (resources.categories.length > 0) {
    lines.push("", "## Curated External Resources", "");
    for (const cat of resources.categories) {
      lines.push(`### ${cat.name}`);
      for (const item of cat.items) {
        const by = item.author ? ` by ${item.author}` : "";
        lines.push(`- [${item.title}](${item.url})${by}: ${item.description}`);
      }
      lines.push("");
    }
  }

  lines.push("## Concepts Network", "");
  for (const sibling of CONCEPTS_SITES) {
    if (sibling.id === siteId) continue;
    lines.push(
      `- [${sibling.name}](${sibling.url}/llms.txt) (${sibling.domain}): ${sibling.tagline}`
    );
  }
  lines.push("");

  return lines.join("\n");
}

/**
 * Generates `/llms-full.txt` containing the complete clean Markdown of all articles and resources.
 */
export function buildLlmsFullTxt(
  siteId: ConceptsSiteId,
  siteUrl: string,
  posts: readonly ArticleDocument[],
  resources: ResourcesData
): string {
  const indexSection = buildLlmsTxt(siteId, siteUrl, posts, resources);
  if (posts.length === 0) return indexSection;

  const articles = posts.map((post) =>
    buildAgentPostMarkdown(siteId, siteUrl, post)
  );

  return [
    indexSection.trimEnd(),
    "",
    "================================================================================",
    "",
    articles.join(
      "\n================================================================================\n\n"
    ),
  ].join("\n");
}

/**
 * Generates `/agent/index.json` structured JSON catalog for programmatic agent consumption.
 */
export function buildAgentSiteIndex(
  siteId: ConceptsSiteId,
  siteUrl: string,
  posts: readonly ArticleDocument[],
  resources: ResourcesData
): AgentSiteIndex {
  const site = getConceptsSite(siteId);
  const baseUrl = normalizeBaseUrl(siteUrl);

  return {
    schemaVersion: "1.0",
    generatedFor: "ai-agents",
    site: {
      id: site.id,
      name: site.name,
      domain: site.domain,
      url: baseUrl,
      tagline: site.tagline,
      description: site.description,
    },
    endpoints: {
      llmsTxt: `${baseUrl}/llms.txt`,
      llmsFullTxt: `${baseUrl}/llms-full.txt`,
      agentIndexJson: `${baseUrl}/agent/index.json`,
      sitemapXml: `${baseUrl}/sitemap.xml`,
      blogHtml: `${baseUrl}/blog/`,
      resourcesHtml: `${baseUrl}/resources/`,
    },
    network: CONCEPTS_SITES.map((s) => ({
      id: s.id,
      name: s.name,
      url: s.url,
      llmsTxt: `${s.url}/llms.txt`,
    })),
    posts: posts.map((post) => ({
      slug: post.slug,
      title: post.title,
      description: post.description,
      date: post.date,
      updated: post.updated,
      author: post.author,
      readingMinutes: post.readingMinutes,
      labels: post.labels.map((l) =>
        l.sublabel ? `${l.label}/${l.sublabel}` : l.label
      ),
      tags: post.tags,
      htmlUrl: `${baseUrl}/blog/${post.slug}/`,
      markdownUrl: `${baseUrl}/agent/posts/${post.slug}.md`,
      agentViewUrl: `${baseUrl}/blog/${post.slug}/?mode=agent`,
      interactiveAssets: extractInteractiveAssets(post.content, baseUrl),
    })),
    resources,
  };
}

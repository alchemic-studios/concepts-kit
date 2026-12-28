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

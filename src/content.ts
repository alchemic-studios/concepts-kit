import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

export interface ParsedLabel {
  /** Top-level subject label, e.g. "Kinematics" */
  label: string;
  labelSlug: string;
  /** Optional nested sublabel, e.g. "Coordinate Frames" */
  sublabel?: string;
  sublabelSlug?: string;
}

export interface ArticleMeta {
  slug: string;
  title: string;
  description: string;
  date: string;
  updated?: string;
  author?: string;
  draft: boolean;
  /** Normalized subject labels (supports label+sublabel or "Subject/Sublabel" strings) */
  labels: ParsedLabel[];
  /** Explicit top-navigation subject entries from `nav` frontmatter (subset of labels promoted to header menu) */
  nav: ParsedLabel[];
  /** Extra freeform tags */
  tags: string[];
  /** Optional sort weight inside subject views (lower comes first) */
  order?: number;
  readingMinutes: number;
}

export interface ArticleDocument extends ArticleMeta {
  content: string;
}

export interface SubjectSublabelNode {
  name: string;
  slug: string;
  href: string;
  count: number;
}

export interface SubjectNavNode {
  name: string;
  slug: string;
  href: string;
  count: number;
  /** True when at least one published post explicitly promotes this subject via `nav` frontmatter */
  inNav: boolean;
  sublabels: SubjectSublabelNode[];
}

export interface ResourceItem {
  title: string;
  author?: string;
  url: string;
  description: string;
  tags?: string[];
}

export interface ResourceCategory {
  name: string;
  description?: string;
  items: ResourceItem[];
}

export interface ResourcesData {
  title: string;
  description: string;
  categories: ResourceCategory[];
}

export function slugifyLabel(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parseLabelList(rawValue: unknown): ParsedLabel[] {
  const results: ParsedLabel[] = [];
  const seen = new Set<string>();

  const pushLabel = (rawLabel: string, rawSublabel?: string) => {
    const label = rawLabel.trim();
    if (!label) return;
    const sublabel = rawSublabel?.trim() || undefined;
    const labelSlug = slugifyLabel(label);
    const sublabelSlug = sublabel ? slugifyLabel(sublabel) : undefined;
    const key = `${labelSlug}::${sublabelSlug ?? ""}`;
    if (seen.has(key)) return;
    seen.add(key);
    results.push({ label, labelSlug, sublabel, sublabelSlug });
  };

  const handleEntry = (entry: unknown) => {
    if (typeof entry === "string") {
      if (entry.includes("/")) {
        const [parent, child] = entry.split("/", 2);
        pushLabel(parent, child);
      } else {
        pushLabel(entry);
      }
    } else if (entry && typeof entry === "object") {
      const obj = entry as Record<string, unknown>;
      if (typeof obj.label === "string") {
        pushLabel(
          obj.label,
          typeof obj.sublabel === "string" ? obj.sublabel : undefined
        );
      }
    }
  };

  if (Array.isArray(rawValue)) {
    for (const entry of rawValue) handleEntry(entry);
  } else if (rawValue !== undefined) {
    handleEntry(rawValue);
  }

  return results;
}

function parseRawLabels(
  data: Record<string, unknown>,
  navItems: readonly ParsedLabel[]
): ParsedLabel[] {
  const combined: ParsedLabel[] = [];
  const seen = new Set<string>();

  const addParsed = (item: ParsedLabel) => {
    const key = `${item.labelSlug}::${item.sublabelSlug ?? ""}`;
    if (seen.has(key)) return;
    seen.add(key);
    combined.push(item);
  };

  if (typeof data.label === "string") {
    const sub = typeof data.sublabel === "string" ? data.sublabel : undefined;
    const single = sub ? { label: data.label, sublabel: sub } : data.label;
    for (const item of parseLabelList(single)) addParsed(item);
  }

  for (const item of parseLabelList(data.labels)) addParsed(item);
  // Ensure any `nav` subject is also routable as a subject page if not already in `labels`
  for (const navItem of navItems) {
    const hasTopLevel = combined.some((c) => c.labelSlug === navItem.labelSlug);
    if (!hasTopLevel || navItem.sublabelSlug) {
      addParsed(navItem);
    }
  }

  return combined;
}

function estimateReadingMinutes(content: string): number {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

export function loadArticles(
  articlesDir: string,
  options?: { includeDrafts?: boolean }
): ArticleDocument[] {
  if (!fs.existsSync(articlesDir)) return [];

  const files = fs
    .readdirSync(articlesDir)
    .filter((f) => f.endsWith(".mdx") || f.endsWith(".md"));

  const docs: ArticleDocument[] = [];

  for (const file of files) {
    const slug = file.replace(/\.mdx?$/, "");
    const raw = fs.readFileSync(path.join(articlesDir, file), "utf-8");
    const parsed = matter(raw);
    const data = parsed.data as Record<string, unknown>;
    const draft = Boolean(data.draft);
    if (draft && !options?.includeDrafts) continue;

    const title = typeof data.title === "string" ? data.title : slug;
    const description =
      typeof data.description === "string" ? data.description : "";
    const date =
      typeof data.date === "string"
        ? data.date
        : data.date instanceof Date
          ? data.date.toISOString().slice(0, 10)
          : "";
    const updated =
      typeof data.updated === "string"
        ? data.updated
        : data.updated instanceof Date
          ? data.updated.toISOString().slice(0, 10)
          : undefined;
    const author = typeof data.author === "string" ? data.author : undefined;
    const order = typeof data.order === "number" ? data.order : undefined;
    const tags = Array.isArray(data.tags)
      ? data.tags.filter((t): t is string => typeof t === "string")
      : [];

    const nav = parseLabelList(data.nav);

    docs.push({
      slug,
      title,
      description,
      date,
      updated,
      author,
      draft,
      labels: parseRawLabels(data, nav),
      nav,
      tags,
      order,
      readingMinutes: estimateReadingMinutes(parsed.content),
      content: parsed.content,
    });
  }

  return docs.sort((a, b) => {
    if (a.order !== undefined && b.order !== undefined && a.order !== b.order) {
      return a.order - b.order;
    }
    return b.date.localeCompare(a.date) || a.title.localeCompare(b.title);
  });
}

export function loadArticleBySlug(
  articlesDir: string,
  slug: string
): ArticleDocument | null {
  for (const ext of [".mdx", ".md"]) {
    const filePath = path.join(articlesDir, `${slug}${ext}`);
    if (fs.existsSync(filePath)) {
      const all = loadArticles(articlesDir, { includeDrafts: true });
      return all.find((doc) => doc.slug === slug) ?? null;
    }
  }
  return null;
}

/**
 * Builds the hierarchical Subject -> Sublabel navigation tree from all published
 * MDX articles. Any top-level `label` automatically triggers a subject nav item;
 * any `sublabel` becomes a nested sub-item under that subject.
 */
export function buildSubjectTree(
  articles: readonly ArticleMeta[]
): SubjectNavNode[] {
  const subjects = new Map<
    string,
    {
      name: string;
      slug: string;
      inNav: boolean;
      articleSlugs: Set<string>;
      sublabels: Map<string, { name: string; slug: string; articleSlugs: Set<string> }>;
    }
  >();

  for (const article of articles) {
    const navSlugs = new Set((article.nav ?? []).map((n) => n.labelSlug));

    for (const item of article.labels) {
      let subject = subjects.get(item.labelSlug);
      if (!subject) {
        subject = {
          name: item.label,
          slug: item.labelSlug,
          inNav: false,
          articleSlugs: new Set(),
          sublabels: new Map(),
        };
        subjects.set(item.labelSlug, subject);
      }
      if (navSlugs.has(item.labelSlug)) {
        subject.inNav = true;
      }
      subject.articleSlugs.add(article.slug);

      if (item.sublabel && item.sublabelSlug) {
        let sub = subject.sublabels.get(item.sublabelSlug);
        if (!sub) {
          sub = {
            name: item.sublabel,
            slug: item.sublabelSlug,
            articleSlugs: new Set(),
          };
          subject.sublabels.set(item.sublabelSlug, sub);
        }
        sub.articleSlugs.add(article.slug);
      }
    }
  }

  return Array.from(subjects.values())
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((subject) => ({
      name: subject.name,
      slug: subject.slug,
      href: `/subjects/${subject.slug}`,
      count: subject.articleSlugs.size,
      inNav: subject.inNav,
      sublabels: Array.from(subject.sublabels.values())
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((sub) => ({
          name: sub.name,
          slug: sub.slug,
          href: `/subjects/${subject.slug}/${sub.slug}`,
          count: sub.articleSlugs.size,
        })),
    }));
}

export function filterArticlesBySubject(
  articles: readonly ArticleDocument[],
  labelSlug: string,
  sublabelSlug?: string
): ArticleDocument[] {
  return articles.filter((article) =>
    article.labels.some(
      (entry) =>
        entry.labelSlug === labelSlug &&
        (sublabelSlug === undefined || entry.sublabelSlug === sublabelSlug)
    )
  );
}

export function loadResources(resourcesPath: string): ResourcesData {
  if (!fs.existsSync(resourcesPath)) {
    return {
      title: "Resources",
      description:
        "Curated external courses, papers, visual guides, and tools for learning this domain.",
      categories: [],
    };
  }

  const raw = fs.readFileSync(resourcesPath, "utf-8");
  const { data } = matter(raw);
  const record = data as Record<string, unknown>;

  const categories: ResourceCategory[] = Array.isArray(record.categories)
    ? record.categories
        .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === "object"))
        .map((c) => {
          const rawItems = Array.isArray(c.items)
            ? c.items
            : Array.isArray(c.resources)
              ? c.resources
              : [];
          const items: ResourceItem[] = rawItems
            .filter((i): i is Record<string, unknown> => Boolean(i && typeof i === "object"))
            .map((i) => ({
              title: typeof i.title === "string" ? i.title : "",
              author: typeof i.author === "string" ? i.author : undefined,
              url: typeof i.url === "string" ? i.url : "#",
              description:
                typeof i.description === "string"
                  ? i.description
                  : typeof i.desc === "string"
                    ? i.desc
                    : "",
              tags: Array.isArray(i.tags)
                ? i.tags.filter((t): t is string => typeof t === "string")
                : undefined,
            }))
            .filter((i) => Boolean(i.title));

          return {
            name: typeof c.name === "string" ? c.name : "Resources",
            description:
              typeof c.description === "string" ? c.description : undefined,
            items,
          };
        })
    : [];

  return {
    title: typeof record.title === "string" ? record.title : "Resources",
    description:
      typeof record.description === "string"
        ? record.description
        : "Curated external courses, papers, visual guides, and tools.",
    categories,
  };
}

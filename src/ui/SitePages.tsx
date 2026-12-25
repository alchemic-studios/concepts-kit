import type { ComponentType, ReactNode } from "react";
import { ArrowRight, ArrowUpRight, BookOpen, FileText, FolderTree } from "lucide-react";
import type {
  ArticleMeta,
  ReferencesData,
  SubjectNavNode,
} from "../content";
import {
  CONCEPTS_SUBSITES,
  getConceptsSite,
  type ConceptsSiteId,
} from "../network";
import type { LinkComponentProps } from "./ConceptsHeader";
import { ConceptsMark } from "./ConceptsMark";

function DefaultLink({ href, className, children }: LinkComponentProps) {
  return (
    <a href={href} className={className}>
      {children}
    </a>
  );
}

function ArticleCard({
  article,
  LinkComponent = DefaultLink,
}: {
  article: ArticleMeta;
  LinkComponent?: ComponentType<LinkComponentProps>;
}) {
  return (
    <LinkComponent
      href={`/articles/${article.slug}`}
      className="group flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-6 shadow-xs transition-all hover:border-[var(--border-strong)] hover:shadow-sm"
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {article.labels.map((item) => (
            <span
              key={`${item.labelSlug}-${item.sublabelSlug ?? ""}`}
              className="rounded-full border border-[var(--border-subtle)] bg-[var(--brand-accent-soft)] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--brand-accent)]"
            >
              {item.sublabel ? `${item.label} / ${item.sublabel}` : item.label}
            </span>
          ))}
        </div>

        <h3 className="text-lg font-semibold tracking-tight text-[var(--ink-primary)] transition-colors group-hover:text-[var(--brand-accent)]">
          {article.title}
        </h3>

        {article.description && (
          <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
            {article.description}
          </p>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 font-mono text-xs text-[var(--ink-muted)]">
        <span>{article.date || "Unscheduled"}</span>
        <span>{article.readingMinutes} min read</span>
      </div>
    </LinkComponent>
  );
}

export function SiteHomeView({
  site,
  articles,
  subjects,
  referenceCount,
  LinkComponent = DefaultLink,
}: {
  site: ConceptsSiteId;
  articles: readonly ArticleMeta[];
  subjects: readonly SubjectNavNode[];
  referenceCount: number;
  LinkComponent?: ComponentType<LinkComponentProps>;
}) {
  const meta = getConceptsSite(site);
  const recent = articles.slice(0, 6);

  return (
    <div>
      {/* Hero */}
      <section className="bg-engineering-grid border-b border-[var(--border-subtle)]">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
          <div className="max-w-3xl space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-1 font-mono text-xs text-[var(--ink-secondary)] shadow-xs">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-[var(--brand-accent)]"
              />
              <span>
                {meta.domain}
                {site !== "hub" ? " · Part of concepts.run" : " · Concepts Network"}
              </span>
            </div>

            <h1 className="text-4xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-5xl">
              {meta.name}
            </h1>

            <p className="text-lg leading-relaxed text-[var(--ink-secondary)]">
              {meta.description}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <LinkComponent
                href="/articles"
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent)] px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-opacity hover:opacity-90"
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                <span>Read Articles</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </LinkComponent>
              <LinkComponent
                href="/references"
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-4 py-2.5 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--border-strong)]"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span>
                  References{referenceCount > 0 ? ` (${referenceCount})` : ""}
                </span>
              </LinkComponent>
            </div>
          </div>
        </div>
      </section>

      {/* Hub-only network directory */}
      {site === "hub" && (
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="space-y-2">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--brand-accent)]">
              The Network
            </p>
            <h2 className="text-2xl font-semibold tracking-tight text-[var(--ink-primary)]">
              Concepts Sites
            </h2>
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {CONCEPTS_SUBSITES.map((item) => (
              <a
                key={item.id}
                href={item.url}
                className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs transition-all hover:border-[var(--border-strong)] hover:shadow-md"
              >
                <div
                  aria-hidden="true"
                  className="h-1 w-full"
                  style={{ backgroundColor: item.accentVar }}
                />
                <div className="space-y-3 p-6">
                  <ConceptsMark site={item.id} size="md" />
                  <div>
                    <h3 className="flex items-center gap-1.5 text-base font-semibold text-[var(--ink-primary)]">
                      <span>{item.name}</span>
                      <ArrowUpRight
                        className="h-4 w-4 text-[var(--ink-muted)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden="true"
                      />
                    </h3>
                    <p
                      className="font-mono text-xs"
                      style={{ color: item.accentVar }}
                    >
                      {item.domain}
                    </p>
                  </div>
                  <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {item.description}
                  </p>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* Subjects discovered from MDX labels */}
      {subjects.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
          <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--brand-accent)]">
            <FolderTree className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Subjects</span>
          </div>
          <div className="mt-4 flex flex-wrap gap-2.5">
            {subjects.map((subject) => (
              <LinkComponent
                key={subject.slug}
                href={subject.href}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--brand-accent)]"
              >
                <span>{subject.name}</span>
                <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                  {subject.count}
                </span>
              </LinkComponent>
            ))}
          </div>
        </section>
      )}

      {/* Latest Articles */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--brand-accent)]">
              Blog &amp; Tutorials
            </p>
            <h2 className="text-2xl font-semibold tracking-tight text-[var(--ink-primary)]">
              Latest Articles
            </h2>
          </div>
          {articles.length > 0 && (
            <LinkComponent
              href="/articles"
              className="font-mono text-xs text-[var(--brand-accent)] hover:underline"
            >
              View all ({articles.length}) →
            </LinkComponent>
          )}
        </div>

        {recent.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-card)] p-8">
            <p className="text-sm font-medium text-[var(--ink-primary)]">
              No articles published yet.
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
              Add an MDX file to{" "}
              <code className="rounded bg-[var(--surface-code)] px-1.5 py-0.5 font-mono text-xs">
                content/articles/
              </code>{" "}
              with{" "}
              <code className="rounded bg-[var(--surface-code)] px-1.5 py-0.5 font-mono text-xs">
                label
              </code>{" "}
              and optional{" "}
              <code className="rounded bg-[var(--surface-code)] px-1.5 py-0.5 font-mono text-xs">
                sublabel
              </code>{" "}
              frontmatter — subjects automatically appear in the site navigation.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {recent.map((article) => (
              <ArticleCard
                key={article.slug}
                article={article}
                LinkComponent={LinkComponent}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export function ArticlesIndexView({
  articles,
  subjects,
  LinkComponent = DefaultLink,
}: {
  articles: readonly ArticleMeta[];
  subjects: readonly SubjectNavNode[];
  LinkComponent?: ComponentType<LinkComponentProps>;
}) {
  return (
    <div>
      <section className="bg-engineering-grid border-b border-[var(--border-subtle)]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--brand-accent)]">
            Blog &amp; Tutorials
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
            Articles
          </h1>
          <p className="mt-3 max-w-2xl text-base text-[var(--ink-secondary)]">
            Visual-first explainers, tutorials, and interactive MDX essays.
          </p>

          {subjects.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {subjects.map((subject) => (
                <LinkComponent
                  key={subject.slug}
                  href={subject.href}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-1 font-mono text-xs text-[var(--ink-secondary)] transition-colors hover:border-[var(--brand-accent)] hover:text-[var(--ink-primary)]"
                >
                  <span>{subject.name}</span>
                  <span className="text-[var(--ink-muted)]">{subject.count}</span>
                </LinkComponent>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        {articles.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-card)] p-8">
            <p className="text-sm font-medium text-[var(--ink-primary)]">
              Ready for your first MDX article.
            </p>
            <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
              Create{" "}
              <code className="rounded bg-[var(--surface-code)] px-1.5 py-0.5 font-mono text-xs">
                content/articles/my-first-post.mdx
              </code>{" "}
              to publish here.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {articles.map((article) => (
              <ArticleCard
                key={article.slug}
                article={article}
                LinkComponent={LinkComponent}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export function SubjectIndexView({
  subject,
  activeSublabelSlug,
  articles,
  LinkComponent = DefaultLink,
}: {
  subject: SubjectNavNode;
  activeSublabelSlug?: string;
  articles: readonly ArticleMeta[];
  LinkComponent?: ComponentType<LinkComponentProps>;
}) {
  const activeSub = subject.sublabels.find(
    (sub) => sub.slug === activeSublabelSlug
  );

  return (
    <div>
      <section className="bg-engineering-grid border-b border-[var(--border-subtle)]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="flex items-center gap-2 font-mono text-xs text-[var(--ink-muted)]">
            <LinkComponent href="/articles" className="hover:text-[var(--brand-accent)]">
              Articles
            </LinkComponent>
            <span>/</span>
            <LinkComponent href={subject.href} className="hover:text-[var(--brand-accent)]">
              {subject.name}
            </LinkComponent>
            {activeSub && (
              <>
                <span>/</span>
                <span className="text-[var(--ink-primary)]">{activeSub.name}</span>
              </>
            )}
          </div>

          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
            {activeSub ? `${subject.name}: ${activeSub.name}` : subject.name}
          </h1>

          {subject.sublabels.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              <LinkComponent
                href={subject.href}
                aria-current={!activeSublabelSlug ? "page" : undefined}
                className={`rounded-full border px-3 py-1 font-mono text-xs transition-colors ${
                  !activeSublabelSlug
                    ? "border-[var(--brand-accent)] bg-[var(--brand-accent-soft)] font-semibold text-[var(--brand-accent)]"
                    : "border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
                }`}
              >
                All ({subject.count})
              </LinkComponent>
              {subject.sublabels.map((sub) => {
                const isSelected = sub.slug === activeSublabelSlug;
                return (
                  <LinkComponent
                    key={sub.slug}
                    href={sub.href}
                    aria-current={isSelected ? "page" : undefined}
                    className={`rounded-full border px-3 py-1 font-mono text-xs transition-colors ${
                      isSelected
                        ? "border-[var(--brand-accent)] bg-[var(--brand-accent-soft)] font-semibold text-[var(--brand-accent)]"
                        : "border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    {sub.name} ({sub.count})
                  </LinkComponent>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {articles.map((article) => (
            <ArticleCard
              key={article.slug}
              article={article}
              LinkComponent={LinkComponent}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

export function ArticleShellView({
  article,
  children,
  LinkComponent = DefaultLink,
}: {
  article: ArticleMeta;
  children: ReactNode;
  LinkComponent?: ComponentType<LinkComponentProps>;
}) {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <LinkComponent
        href="/articles"
        className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--ink-muted)] transition-colors hover:text-[var(--brand-accent)]"
      >
        <span>←</span> Back to Articles
      </LinkComponent>

      <header className="mt-6 space-y-4 border-b border-[var(--border-subtle)] pb-8">
        {article.labels.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {article.labels.map((item) => (
              <span
                key={`${item.labelSlug}-${item.sublabelSlug ?? ""}`}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--brand-accent-soft)] px-2.5 py-0.5 font-mono text-xs font-medium text-[var(--brand-accent)]"
              >
                <LinkComponent href={`/subjects/${item.labelSlug}`}>
                  {item.label}
                </LinkComponent>
                {item.sublabel && item.sublabelSlug && (
                  <>
                    <span aria-hidden="true">/</span>
                    <LinkComponent
                      href={`/subjects/${item.labelSlug}/${item.sublabelSlug}`}
                    >
                      {item.sublabel}
                    </LinkComponent>
                  </>
                )}
              </span>
            ))}
          </div>
        )}

        <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
          {article.title}
        </h1>

        {article.description && (
          <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
            {article.description}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-[var(--ink-muted)]">
          {article.date && <span>{article.date}</span>}
          {article.author && (
            <>
              <span>·</span>
              <span>{article.author}</span>
            </>
          )}
          <span>·</span>
          <span>{article.readingMinutes} min read</span>
        </div>
      </header>

      <div className="prose-concepts mt-8">{children}</div>
    </article>
  );
}

export function ReferencesView({ data }: { data: ReferencesData }) {
  const totalItems = data.categories.reduce(
    (sum, cat) => sum + cat.items.length,
    0
  );

  return (
    <div>
      <section className="bg-engineering-grid border-b border-[var(--border-subtle)]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--brand-accent)]">
            External Learning Directory
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
            {data.title}
          </h1>
          <p className="mt-3 max-w-2xl text-base text-[var(--ink-secondary)]">
            {data.description}
          </p>

          {totalItems > 0 && (
            <div className="mt-5 inline-flex items-center gap-3 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-4 py-1.5 font-mono text-xs text-[var(--ink-secondary)]">
              <span>
                <strong className="text-[var(--brand-accent)]">
                  {totalItems}
                </strong>{" "}
                references
              </span>
              <span aria-hidden="true">·</span>
              <span>{data.categories.length} categories</span>
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-12 px-4 py-12 sm:px-6">
        {data.categories.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-card)] p-8">
            <p className="text-sm font-medium text-[var(--ink-primary)]">
              No references added yet.
            </p>
            <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
              Add categorized courses, books, papers, and interactive tools in{" "}
              <code className="rounded bg-[var(--surface-code)] px-1.5 py-0.5 font-mono text-xs">
                content/references.mdx
              </code>{" "}
              to populate this directory.
            </p>
          </div>
        ) : (
          data.categories.map((category) => (
            <section key={category.name}>
              <div className="mb-5 flex items-center gap-3">
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  {category.name}
                </h2>
                <div className="h-px flex-1 bg-[var(--border-subtle)]" />
                <span className="font-mono text-xs text-[var(--ink-muted)]">
                  {category.items.length} links
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {category.items.map((item) => (
                  <a
                    key={item.title}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-5 shadow-xs transition-all hover:border-[var(--border-strong)] hover:shadow-sm"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-[var(--ink-primary)] transition-colors group-hover:text-[var(--brand-accent)]">
                          {item.title}
                        </h3>
                        <ArrowUpRight
                          className="h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--brand-accent)]"
                          aria-hidden="true"
                        />
                      </div>
                      {item.author && (
                        <p className="mt-1 font-mono text-[11px] uppercase tracking-wide text-[var(--ink-muted)]">
                          {item.author}
                        </p>
                      )}
                      {item.description && (
                        <p className="mt-2.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </a>
                ))}
              </div>
            </section>
          ))
        )}
      </div>
    </div>
  );
}

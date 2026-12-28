import type { ReactNode } from "react";
import {
  CONCEPTS_BRAND,
  CONCEPTS_SITES,
  getConceptsSite,
  type ConceptsSiteId,
} from "../network";
import { ConceptsMark } from "./ConceptsMark";

export function ConceptsFooter({
  site,
  description,
  middleColumnTitle,
  middleColumnContent,
  footnote,
}: {
  site: ConceptsSiteId;
  description?: string;
  middleColumnTitle?: string;
  middleColumnContent?: ReactNode;
  footnote?: string;
}) {
  const currentSite = getConceptsSite(site);

  return (
    <footer className="mt-20 border-t border-[var(--border-subtle)] bg-[var(--surface-card)]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-3">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <ConceptsMark site={site} size="sm" />
              <p className="text-sm font-semibold tracking-tight text-[var(--ink-primary)]">
                {currentSite.name}
              </p>
            </div>
            <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
              {description ?? currentSite.description}
            </p>
          </div>

          <div>
            {middleColumnTitle && (
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                {middleColumnTitle}
              </h2>
            )}
            <div className="mt-3">{middleColumnContent}</div>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Concepts Network
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              {CONCEPTS_SITES.map((item) => {
                const isCurrent = item.id === site;
                return (
                  <li key={item.id}>
                    <a
                      href={item.url}
                      aria-current={isCurrent ? "page" : undefined}
                      className={`inline-flex items-center gap-2 transition-colors ${
                        isCurrent
                          ? "font-semibold text-[var(--ink-primary)]"
                          : "text-[var(--ink-secondary)] hover:text-[var(--brand-accent)]"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: item.accentVar }}
                      />
                      <span>{item.name}</span>
                      <span className="font-mono text-xs text-[var(--ink-muted)]">
                        {item.domain}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col justify-between gap-3 border-t border-[var(--border-subtle)] pt-6 text-xs text-[var(--ink-muted)] sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p>
              {currentSite.name} · Part of{" "}
              <a
                href={CONCEPTS_BRAND.umbrellaUrl}
                className="underline decoration-[var(--border-strong)] underline-offset-2 hover:text-[var(--ink-primary)]"
              >
                {CONCEPTS_BRAND.umbrellaDomain}
              </a>
            </p>
            <span aria-hidden="true" className="hidden sm:inline">
              ·
            </span>
            <p className="font-mono text-[11px]">
              Agents:{" "}
              <a
                href="/llms.txt"
                className="underline decoration-[var(--border-strong)] underline-offset-2 hover:text-[var(--brand-accent)]"
              >
                llms.txt
              </a>
              {" · "}
              <a
                href="/llms-full.txt"
                className="underline decoration-[var(--border-strong)] underline-offset-2 hover:text-[var(--brand-accent)]"
              >
                llms-full.txt
              </a>
              {" · "}
              <a
                href="/agent/index.json"
                className="underline decoration-[var(--border-strong)] underline-offset-2 hover:text-[var(--brand-accent)]"
              >
                index.json
              </a>
            </p>
          </div>
          <p>{footnote ?? CONCEPTS_BRAND.motto}</p>
        </div>
      </div>
    </footer>
  );
}

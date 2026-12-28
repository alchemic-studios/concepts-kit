"use client";

import type { ComponentType, ReactNode } from "react";
import { useEffect, useState } from "react";
import { Bot, Menu, X } from "lucide-react";
import { getConceptsSite, type ConceptsSiteId } from "../network";
import { ConceptsMark } from "./ConceptsMark";
import { ThemeToggle } from "./ThemeToggle";

export interface NavLinkItem {
  href: string;
  label: string;
}

export interface LinkComponentProps {
  href: string;
  className?: string;
  "aria-current"?: "page" | undefined;
  onClick?: () => void;
  children: ReactNode;
}

function DefaultLink({
  href,
  className,
  onClick,
  children,
  ...rest
}: LinkComponentProps) {
  return (
    <a href={href} className={className} onClick={onClick} {...rest}>
      {children}
    </a>
  );
}

export function ConceptsHeader({
  site,
  navLinks,
  currentPath = "/",
  LinkComponent = DefaultLink,
}: {
  site: ConceptsSiteId;
  navLinks: readonly NavLinkItem[];
  currentPath?: string;
  LinkComponent?: ComponentType<LinkComponentProps>;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const currentSite = getConceptsSite(site);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const isActive = (href: string) => {
    if (href === "/") return currentPath === "/";
    return currentPath === href || currentPath.startsWith(`${href}/`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--surface-page)]/92 backdrop-blur-md">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:h-16 sm:gap-4 sm:px-6">
        <LinkComponent
          href="/"
          className="group flex min-w-0 items-center gap-2.5 text-[var(--ink-primary)]"
        >
          <ConceptsMark site={site} />
          <span className="truncate text-sm font-semibold tracking-tight sm:text-base">
            {currentSite.name}
          </span>
        </LinkComponent>

        <nav aria-label="Primary" className="flex shrink-0 items-center gap-2">
          <ul className="hidden items-center gap-1 sm:flex">
            {navLinks.map((link) => {
              const active = isActive(link.href);
              return (
                <li key={link.href}>
                  <LinkComponent
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className="site-nav-link rounded-md px-3 py-2 text-sm text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
                  >
                    {link.label}
                  </LinkComponent>
                </li>
              );
            })}
          </ul>

          <div className="hidden h-5 w-px bg-[var(--border-subtle)] sm:block" />

          <ThemeToggle />

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-menu"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)] sm:hidden"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{mobileOpen ? "Close" : "Menu"}</span>
          </button>
        </nav>
      </div>

      {mobileOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 top-14 z-30 bg-black/35 backdrop-blur-[1px] sm:hidden"
          />
          <div
            id="mobile-nav-menu"
            className="relative z-40 border-t border-[var(--border-subtle)] bg-[var(--surface-card)] px-4 py-3 shadow-lg sm:hidden"
          >
            <ul className="flex flex-col gap-1">
              {navLinks.map((link) => {
                const active = isActive(link.href);
                return (
                  <li key={link.href}>
                    <LinkComponent
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMobileOpen(false)}
                      className="site-nav-link flex min-h-11 items-center rounded-lg px-3.5 py-2.5 text-sm font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
                    >
                      {link.label}
                    </LinkComponent>
                  </li>
                );
              })}
            </ul>
            <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 font-mono text-[11px] text-[var(--ink-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                <span>AI Agents</span>
              </span>
              <div className="flex items-center gap-3">
                <a
                  href="/llms.txt"
                  onClick={() => setMobileOpen(false)}
                  className="hover:text-[var(--brand-accent)]"
                >
                  llms.txt
                </a>
                <a
                  href="/agent/index.json"
                  onClick={() => setMobileOpen(false)}
                  className="hover:text-[var(--brand-accent)]"
                >
                  index.json
                </a>
              </div>
            </div>
          </div>
        </>
      )}
    </header>
  );
}

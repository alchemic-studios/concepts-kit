"use client";

import type { ComponentType, ReactNode } from "react";
import { useState } from "react";
import { Menu, X } from "lucide-react";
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

  const isActive = (href: string) => {
    if (href === "/") return currentPath === "/";
    return currentPath === href || currentPath.startsWith(`${href}/`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--surface-page)]/90 backdrop-blur-md">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <LinkComponent
          href="/"
          className="group flex items-center gap-2.5 text-[var(--ink-primary)]"
        >
          <ConceptsMark site={site} />
          <span className="text-sm font-semibold tracking-tight sm:text-base">
            {currentSite.name}
          </span>
        </LinkComponent>

        <nav aria-label="Primary" className="flex items-center gap-2">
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
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-2 text-xs font-medium text-[var(--ink-primary)] sm:hidden"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
            <span>Menu</span>
          </button>
        </nav>
      </div>

      {mobileOpen && (
        <div
          id="mobile-nav-menu"
          className="border-t border-[var(--border-subtle)] bg-[var(--surface-card)] px-4 py-3 sm:hidden"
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
                    className="site-nav-link block rounded-md px-3 py-2 text-sm text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
                  >
                    {link.label}
                  </LinkComponent>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </header>
  );
}

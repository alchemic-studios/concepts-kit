"use client";

import type { ComponentType, ReactNode } from "react";
import { useState } from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import {
  CONCEPTS_SITES,
  getConceptsSite,
  type ConceptsSiteId,
} from "../network";
import { ConceptsMark } from "./ConceptsMark";
import { ThemeToggle } from "./ThemeToggle";

export interface NavLinkItem {
  href: string;
  label: string;
  children?: readonly { href: string; label: string; count?: number }[];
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
  showNetworkSwitcher = true,
}: {
  site: ConceptsSiteId;
  navLinks: readonly NavLinkItem[];
  currentPath?: string;
  LinkComponent?: ComponentType<LinkComponentProps>;
  showNetworkSwitcher?: boolean;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [networkOpen, setNetworkOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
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
        <div className="flex items-center gap-3">
          <LinkComponent
            href="/"
            className="group flex items-center gap-2.5 text-[var(--ink-primary)]"
          >
            <ConceptsMark site={site} />
            <span className="text-sm font-semibold tracking-tight sm:text-base">
              {currentSite.name}
            </span>
          </LinkComponent>

          {showNetworkSwitcher && (
            <div className="relative hidden md:block">
              <button
                type="button"
                onClick={() => {
                  setOpenDropdown(null);
                  setNetworkOpen((prev) => !prev);
                }}
                aria-expanded={networkOpen}
                aria-haspopup="menu"
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
              >
                <span>concepts.run</span>
                <ChevronDown
                  className={`h-3 w-3 transition-transform ${
                    networkOpen ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              {networkOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    aria-hidden="true"
                    onClick={() => setNetworkOpen(false)}
                  />
                  <div
                    role="menu"
                    className="absolute left-0 z-50 mt-2 w-72 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-2 shadow-lg"
                  >
                    <p className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                      Concepts Network
                    </p>
                    <ul className="space-y-1">
                      {CONCEPTS_SITES.map((item) => {
                        const isCurrent = item.id === site;
                        return (
                          <li key={item.id}>
                            <a
                              href={item.url}
                              role="menuitem"
                              onClick={() => setNetworkOpen(false)}
                              className={`flex items-start gap-2.5 rounded-lg px-2.5 py-2 transition-colors ${
                                isCurrent
                                  ? "bg-[var(--brand-accent-soft)] text-[var(--ink-primary)]"
                                  : "text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
                              }`}
                            >
                              <ConceptsMark site={item.id} size="sm" />
                              <span className="min-w-0 flex-1">
                                <span className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--ink-primary)]">
                                  <span>{item.name}</span>
                                  <span className="font-mono text-[10px] font-normal text-[var(--ink-muted)]">
                                    {item.domain}
                                  </span>
                                </span>
                                <span className="mt-0.5 block truncate text-[11px] text-[var(--ink-secondary)]">
                                  {item.tagline}
                                </span>
                              </span>
                            </a>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        <nav aria-label="Primary" className="flex items-center gap-2">
          <ul className="hidden items-center gap-1 sm:flex">
            {navLinks.map((link) => {
              const active = isActive(link.href);
              const hasChildren = Boolean(link.children && link.children.length > 0);
              const dropdownOpen = openDropdown === link.href;

              if (!hasChildren) {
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
              }

              return (
                <li key={link.href} className="relative">
                  <div className="inline-flex items-center">
                    <LinkComponent
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      className="site-nav-link rounded-l-md py-2 pl-3 pr-1.5 text-sm text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
                    >
                      {link.label}
                    </LinkComponent>
                    <button
                      type="button"
                      aria-expanded={dropdownOpen}
                      aria-label={`Toggle ${link.label} sublabels`}
                      onClick={() => {
                        setNetworkOpen(false);
                        setOpenDropdown(dropdownOpen ? null : link.href);
                      }}
                      className="rounded-r-md py-2 pl-1 pr-2 text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
                    >
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform ${
                          dropdownOpen ? "rotate-180" : ""
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  {dropdownOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-40"
                        aria-hidden="true"
                        onClick={() => setOpenDropdown(null)}
                      />
                      <div
                        role="menu"
                        className="absolute right-0 z-50 mt-2 w-56 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-1.5 shadow-lg"
                      >
                        <LinkComponent
                          href={link.href}
                          onClick={() => setOpenDropdown(null)}
                          className="block rounded-lg px-3 py-2 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
                        >
                          All {link.label}
                        </LinkComponent>
                        <div className="my-1 h-px bg-[var(--border-subtle)]" />
                        {link.children?.map((sub) => (
                          <LinkComponent
                            key={sub.href}
                            href={sub.href}
                            onClick={() => setOpenDropdown(null)}
                            className="flex items-center justify-between rounded-lg px-3 py-1.5 text-xs text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
                          >
                            <span>{sub.label}</span>
                            {sub.count !== undefined && (
                              <span className="font-mono text-[10px] text-[var(--ink-muted)]">
                                {sub.count}
                              </span>
                            )}
                          </LinkComponent>
                        ))}
                      </div>
                    </>
                  )}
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
                  {link.children && link.children.length > 0 && (
                    <ul className="ml-4 mt-1 flex flex-col gap-0.5 border-l border-[var(--border-subtle)] pl-2">
                      {link.children.map((sub) => (
                        <li key={sub.href}>
                          <LinkComponent
                            href={sub.href}
                            onClick={() => setMobileOpen(false)}
                            className="block rounded-md px-2.5 py-1.5 text-xs text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
                          >
                            {sub.label}
                          </LinkComponent>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>

          {showNetworkSwitcher && (
            <div className="mt-3 border-t border-[var(--border-subtle)] pt-3">
              <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                Concepts Network
              </p>
              <ul className="mt-1.5 flex flex-col gap-1">
                {CONCEPTS_SITES.map((item) => (
                  <li key={item.id}>
                    <a
                      href={item.url}
                      className="flex items-center justify-between rounded-md px-3 py-1.5 text-xs text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
                    >
                      <span className="font-medium text-[var(--ink-primary)]">
                        {item.name}
                      </span>
                      <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                        {item.domain}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </header>
  );
}

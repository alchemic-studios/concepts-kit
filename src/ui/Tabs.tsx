"use client";

import {
  Children,
  isValidElement,
  useEffect,
  useId,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export interface TabProps {
  /** Tab button label (e.g. "PyTorch", "JAX", "ROS 2"). */
  label: string;
  /** Optional stable key used for synced `groupId` persistence (defaults to lowercase label). */
  value?: string;
  children: ReactNode;
}

export function Tab({ children }: TabProps) {
  return <>{children}</>;
}

export interface TabItem {
  label: string;
  value?: string;
  content: ReactNode;
}

export interface TabsProps {
  /** Optional sync group across the whole page (e.g. `groupId="framework"`). */
  groupId?: string;
  /** Initial tab value or label. */
  defaultValue?: string;
  /** Optional compact title shown on the left of the tab strip. */
  title?: string;
  /** Alternative declarative items array instead of `<Tab>` children. */
  items?: TabItem[];
  children?: ReactNode;
}

const SYNC_EVENT = "concepts-tabs-sync";

function normalizeValue(label: string, value?: string): string {
  return (value ?? label).trim().toLowerCase().replace(/\s+/g, "-");
}

/**
 * Accessible framework/language switcher (`PyTorch` / `JAX` / `NumPy`,
 * `Python` / `C++` / `ROS 2`) with optional page-wide `groupId` synchronization.
 */
export function Tabs({
  groupId,
  defaultValue,
  title,
  items,
  children,
}: TabsProps) {
  const baseId = useId();

  const resolvedTabs = useMemo(() => {
    if (items && items.length > 0) {
      return items.map((item) => ({
        label: item.label,
        value: normalizeValue(item.label, item.value),
        content: item.content,
      }));
    }

    const parsed: Array<{ label: string; value: string; content: ReactNode }> =
      [];
    Children.forEach(children, (child) => {
      if (isValidElement<TabProps>(child) && typeof child.props.label === "string") {
        parsed.push({
          label: child.props.label,
          value: normalizeValue(child.props.label, child.props.value),
          content: child.props.children,
        });
      }
    });
    return parsed;
  }, [items, children]);

  const initialValue = useMemo(() => {
    if (defaultValue) {
      const normalized = normalizeValue(defaultValue);
      const found = resolvedTabs.find((t) => t.value === normalized);
      if (found) return found.value;
    }
    return resolvedTabs[0]?.value ?? "";
  }, [defaultValue, resolvedTabs]);

  const [active, setActive] = useState(initialValue);

  useEffect(() => {
    if (!groupId || resolvedTabs.length === 0) return;

    const storageKey = `concepts-tab:${groupId}`;
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored && resolvedTabs.some((t) => t.value === stored)) {
        setActive(stored);
      }
    } catch {
      // Ignore storage access restrictions
    }

    const onSync = (event: Event) => {
      const detail = (event as CustomEvent<{ groupId: string; value: string }>)
        .detail;
      if (
        detail?.groupId === groupId &&
        resolvedTabs.some((t) => t.value === detail.value)
      ) {
        setActive(detail.value);
      }
    };

    window.addEventListener(SYNC_EVENT, onSync);
    return () => window.removeEventListener(SYNC_EVENT, onSync);
  }, [groupId, resolvedTabs]);

  const selectTab = (value: string) => {
    setActive(value);
    if (!groupId) return;
    try {
      localStorage.setItem(`concepts-tab:${groupId}`, value);
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(
      new CustomEvent(SYNC_EVENT, { detail: { groupId, value } })
    );
  };

  if (resolvedTabs.length === 0) return null;

  const activeTab =
    resolvedTabs.find((t) => t.value === active) ?? resolvedTabs[0];

  return (
    <section className="my-6 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/60 px-3 py-2 sm:px-4">
        {title && (
          <span className="font-mono text-xs font-medium text-[var(--ink-secondary)]">
            {title}
          </span>
        )}
        <div
          role="tablist"
          aria-label={title ?? "Content tabs"}
          className="flex flex-wrap items-center gap-1"
        >
          {resolvedTabs.map((tab) => {
            const isSelected = tab.value === activeTab.value;
            return (
              <button
                key={tab.value}
                id={`${baseId}-tab-${tab.value}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls={`${baseId}-panel-${tab.value}`}
                onClick={() => selectTab(tab.value)}
                className={`min-h-8 rounded-lg px-3 py-1 font-mono text-xs font-medium transition-colors ${
                  isSelected
                    ? "bg-[var(--brand-accent)] text-white shadow-xs"
                    : "text-[var(--ink-secondary)] hover:bg-[var(--surface-card)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div
        id={`${baseId}-panel-${activeTab.value}`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${activeTab.value}`}
        className="p-4 sm:p-5 [&>*:first-child]:mt-0 [&>*:last-child]:mb-0"
      >
        {activeTab.content}
      </div>
    </section>
  );
}

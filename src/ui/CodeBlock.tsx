"use client";

import {
  isValidElement,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from "react";
import { Check, ChevronDown, ChevronRight, Copy, FileCode2 } from "lucide-react";

function extractTextContent(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractTextContent).join("");
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractTextContent(node.props.children);
  }
  return "";
}

function detectLanguage(children: ReactNode): string | undefined {
  if (isValidElement<{ className?: string }>(children)) {
    const match = /language-([a-zA-Z0-9_+-]+)/.exec(
      children.props.className ?? ""
    );
    if (match) return match[1];
  }
  return undefined;
}

function parseHighlightLines(spec?: string | number[]): Set<number> {
  const result = new Set<number>();
  if (!spec) return result;
  if (Array.isArray(spec)) {
    for (const n of spec) {
      if (Number.isFinite(n) && n > 0) result.add(Math.floor(n));
    }
    return result;
  }
  for (const part of spec.split(",")) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const rangeMatch = /^(\d+)\s*-\s*(\d+)$/.exec(trimmed);
    if (rangeMatch) {
      const start = Number(rangeMatch[1]);
      const end = Number(rangeMatch[2]);
      for (let i = Math.min(start, end); i <= Math.max(start, end); i++) {
        result.add(i);
      }
    } else {
      const n = Number(trimmed);
      if (Number.isFinite(n) && n > 0) result.add(Math.floor(n));
    }
  }
  return result;
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand("copy");
      return true;
    } catch {
      return false;
    } finally {
      document.body.removeChild(area);
    }
  }
}

export interface CodeBlockProps {
  /** Optional filename shown in the header bar (e.g. `"pid_controller.py"`). */
  filename?: string;
  /** Optional language badge (auto-detected from fenced code if omitted). */
  language?: string;
  /** Line numbers to highlight (e.g. `"2,5-7"` or `[2, 5, 6, 7]`). */
  highlightLines?: string | number[];
  /** Show 1-based line numbers (defaults to true when `highlightLines` is set). */
  showLineNumbers?: boolean;
  /** Optional raw code string (alternative to wrapping a fenced code block as children). */
  code?: string;
  /** Optional caption shown beneath the code block. */
  caption?: string;
  /** Allow collapsing long snippets (defaults to false). */
  collapsible?: boolean;
  /** Initial collapsed state when `collapsible` is true (defaults to false). */
  defaultCollapsed?: boolean;
  children?: ReactNode;
}

/**
 * Editorial code block with optional filename bar, language badge, line
 * highlighting, collapse toggle, and 1-click Copy button.
 */
export function CodeBlock({
  filename,
  language,
  highlightLines,
  showLineNumbers,
  code,
  caption,
  collapsible = false,
  defaultCollapsed = false,
  children,
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const [collapsed, setCollapsed] = useState(collapsible && defaultCollapsed);

  const rawText = (code ?? extractTextContent(children)).replace(/\n$/, "");
  const resolvedLang = language ?? detectLanguage(children);
  const highlighted = parseHighlightLines(highlightLines);
  const renderNumbered = showLineNumbers ?? highlighted.size > 0;
  const lines = rawText.split("\n");

  const handleCopy = async () => {
    if (await copyToClipboard(rawText)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <figure className="not-prose my-6 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-code)] shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/75 px-3.5 py-2 sm:px-4">
        <div className="flex min-w-0 items-center gap-2 font-mono text-xs text-[var(--ink-secondary)]">
          <FileCode2
            className="h-3.5 w-3.5 shrink-0 text-[var(--brand-accent)]"
            aria-hidden="true"
          />
          <span className="truncate font-medium text-[var(--ink-primary)]">
            {filename ?? (resolvedLang ? resolvedLang.toUpperCase() : "CODE")}
          </span>
          {filename && resolvedLang && (
            <span className="rounded bg-[var(--surface-card)] px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
              {resolvedLang}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {collapsible && (
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              className="inline-flex min-h-7 items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2 py-1 font-mono text-[11px] text-[var(--ink-secondary)] transition-colors hover:border-[var(--brand-accent)] hover:text-[var(--brand-accent)]"
            >
              {collapsed ? (
                <>
                  <ChevronRight className="h-3 w-3" aria-hidden="true" />
                  <span>Expand ({lines.length}L)</span>
                </>
              ) : (
                <>
                  <ChevronDown className="h-3 w-3" aria-hidden="true" />
                  <span>Collapse</span>
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            aria-label="Copy code"
            className="inline-flex min-h-7 items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--brand-accent)] hover:text-[var(--brand-accent)]"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-500" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" aria-hidden="true" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="overflow-x-auto">
          {renderNumbered ? (
            <pre className="m-0 border-0 bg-transparent p-0 font-mono text-xs leading-6 text-[var(--ink-primary)] sm:text-[13px]">
              <code className="block py-3">
                {lines.map((line, index) => {
                  const lineNo = index + 1;
                  const isHighlighted = highlighted.has(lineNo);
                  return (
                    <span
                      key={lineNo}
                      className={`flex px-3.5 sm:px-4 ${
                        isHighlighted
                          ? "border-l-2 border-[var(--brand-accent)] bg-[var(--brand-accent-soft)]/70"
                          : "border-l-2 border-transparent"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="mr-4 w-7 shrink-0 select-none text-right text-[var(--ink-muted)]/70"
                      >
                        {lineNo}
                      </span>
                      <span className="whitespace-pre">{line || " "}</span>
                    </span>
                  );
                })}
              </code>
            </pre>
          ) : (
            <pre className="m-0 border-0 bg-transparent px-4 py-3.5 font-mono text-xs leading-6 text-[var(--ink-primary)] sm:text-[13px]">
              <code>{rawText}</code>
            </pre>
          )}
        </div>
      )}

      {caption && (
        <figcaption className="border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)]/55 px-4 py-2 text-xs text-[var(--ink-muted)]">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

/**
 * Drop-in MDX `pre` override that automatically equips every standard fenced
 * code block with a clean language badge and 1-click Copy button.
 */
export function MdxPre({
  children,
  className,
  ...rest
}: ComponentPropsWithoutRef<"pre">) {
  const preRef = useRef<HTMLPreElement>(null);
  const [copied, setCopied] = useState(false);
  const lang = detectLanguage(children);

  const handleCopy = async () => {
    const text =
      preRef.current?.innerText ?? extractTextContent(children).replace(/\n$/, "");
    if (await copyToClipboard(text)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="my-5 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-code)]">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/70 px-3.5 py-1.5">
        <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--ink-muted)]">
          {lang ?? "code"}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy code"
          className="inline-flex min-h-7 items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2 py-0.5 font-mono text-[11px] text-[var(--ink-secondary)] transition-colors hover:border-[var(--brand-accent)] hover:text-[var(--brand-accent)]"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-emerald-500" aria-hidden="true" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" aria-hidden="true" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre
        ref={preRef}
        className={`!m-0 !rounded-none !border-0 !bg-transparent overflow-x-auto px-4 py-3.5 font-mono text-xs leading-relaxed text-[var(--ink-primary)] sm:text-[13px] ${className ?? ""}`}
        {...rest}
      >
        {children}
      </pre>
    </div>
  );
}

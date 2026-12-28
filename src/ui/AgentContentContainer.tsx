"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Bot, Check, Copy, ExternalLink, Eye } from "lucide-react";

export interface AgentContentContainerProps {
  /** Clean agent-optimized Markdown for this article */
  agentMarkdown: string;
  /** Relative or absolute URL to the static `.md` endpoint (e.g. `/agent/posts/<slug>.md`) */
  markdownHref: string;
  /** Relative or absolute URL to `/llms.txt` (defaults to `/llms.txt`) */
  llmsHref?: string;
  /** Rendered interactive visual article body */
  children: ReactNode;
}

function shouldAutoEnableAgentMode(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const params = new URLSearchParams(window.location.search);
    const mode = (params.get("mode") ?? params.get("format") ?? "").toLowerCase();
    if (
      mode === "agent" ||
      mode === "md" ||
      mode === "markdown" ||
      mode === "llm" ||
      params.get("agent") === "1" ||
      params.get("agent") === "true"
    ) {
      return true;
    }
    const hash = window.location.hash.toLowerCase();
    return hash === "#agent" || hash === "#markdown";
  } catch {
    return false;
  }
}

/**
 * Wraps an article body with an unobtrusive Agent / Markdown Mode toolbar:
 * - Lets humans or browser-using AI agents flip any interactive post into clean
 *   plain Markdown (or activate automatically via `?mode=agent` / `#agent`).
 * - Provides 1-click "Copy Markdown" and direct links to the static `.md` and `/llms.txt`.
 */
export function AgentContentContainer({
  agentMarkdown,
  markdownHref,
  llmsHref = "/llms.txt",
  children,
}: AgentContentContainerProps) {
  const [agentMode, setAgentMode] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (shouldAutoEnableAgentMode()) {
      setAgentMode(true);
    }
  }, []);

  const handleToggleMode = () => {
    setAgentMode((prev) => {
      const next = !prev;
      try {
        const url = new URL(window.location.href);
        if (next) {
          url.searchParams.set("mode", "agent");
        } else {
          url.searchParams.delete("mode");
          url.searchParams.delete("agent");
          url.searchParams.delete("format");
        }
        window.history.replaceState(null, "", url.toString());
      } catch {
        // Ignore history restrictions
      }
      return next;
    });
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(agentMarkdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback for restricted clipboard contexts
      const area = document.createElement("textarea");
      area.value = agentMarkdown;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand("copy");
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      } finally {
        document.body.removeChild(area);
      }
    }
  };

  return (
    <div data-agent-mode={agentMode ? "true" : "false"}>
      {/* Compact Agent / Markdown toolbar */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/65 px-3 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleToggleMode}
            aria-pressed={agentMode}
            className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors ${
              agentMode
                ? "border-[var(--brand-accent)] bg-[var(--brand-accent)] text-white"
                : "border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-primary)] hover:border-[var(--brand-accent)] hover:text-[var(--brand-accent)]"
            }`}
          >
            {agentMode ? (
              <>
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Visual View</span>
              </>
            ) : (
              <>
                <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Agent View</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--brand-accent)] hover:text-[var(--brand-accent)]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy MD</span>
              </>
            )}
          </button>
        </div>

        <div className="flex items-center gap-3 font-mono text-[11px] text-[var(--ink-muted)]">
          <a
            href={markdownHref}
            className="inline-flex items-center gap-1 transition-colors hover:text-[var(--brand-accent)]"
          >
            <span>Raw .md</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
          <span aria-hidden="true">·</span>
          <a
            href={llmsHref}
            className="transition-colors hover:text-[var(--brand-accent)]"
          >
            llms.txt
          </a>
        </div>
      </div>

      {agentMode ? (
        <section
          aria-label="Agent Markdown View"
          className="mt-6 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/70 px-4 py-2.5 font-mono text-[11px] text-[var(--ink-secondary)]">
            <span>Agent / LLM Markdown Mode — Zero WASM / Canvas Noise</span>
            <span>{agentMarkdown.length.toLocaleString()} chars</span>
          </div>
          <pre className="m-0 max-h-[75vh] overflow-auto bg-[var(--surface-code)] p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words text-[var(--ink-primary)] sm:p-5">
            {agentMarkdown}
          </pre>
        </section>
      ) : (
        <div className="prose-concepts mt-8">{children}</div>
      )}
    </div>
  );
}

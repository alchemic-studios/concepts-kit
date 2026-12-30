"use client";

import { useEffect, useState, type ReactNode } from "react";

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
 * Renders the visual article body cleanly with no visible toolbar chrome,
 * while still supporting plain Markdown output when `?mode=agent` is requested.
 */
export function AgentContentContainer({
  agentMarkdown,
  children,
}: AgentContentContainerProps) {
  const [agentMode, setAgentMode] = useState(false);

  useEffect(() => {
    if (shouldAutoEnableAgentMode()) {
      setAgentMode(true);
    }
  }, []);

  if (agentMode) {
    return (
      <div data-agent-mode="true">
        <section
          aria-label="Agent Markdown View"
          className="mt-6 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)]"
        >
          <pre className="m-0 max-h-[75vh] overflow-auto bg-[var(--surface-code)] p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words text-[var(--ink-primary)] sm:p-5">
            {agentMarkdown}
          </pre>
        </section>
      </div>
    );
  }

  return (
    <div data-agent-mode="false">
      <div className="prose-concepts mt-8">{children}</div>
    </div>
  );
}

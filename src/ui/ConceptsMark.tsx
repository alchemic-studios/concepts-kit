import type { ConceptsSiteId } from "../network";

export function ConceptsMark({
  site,
  size = "md",
}: {
  site: ConceptsSiteId;
  size?: "sm" | "md" | "lg";
}) {
  const boxClass =
    size === "sm"
      ? "h-7 w-7 rounded-md"
      : size === "lg"
        ? "h-11 w-11 rounded-xl"
        : "h-8 w-8 rounded-lg";
  const svgClass =
    size === "sm" ? "h-4 w-4" : size === "lg" ? "h-6 w-6" : "h-5 w-5";

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs ${boxClass}`}
    >
      {site === "robotics" && (
        <svg viewBox="0 0 24 24" className={svgClass} fill="none">
          <circle cx="6" cy="18" r="2.2" fill="currentColor" opacity="0.85" />
          <line
            x1="6"
            y1="18"
            x2="19"
            y2="18"
            stroke="var(--axis-x)"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <line
            x1="6"
            y1="18"
            x2="6"
            y2="5"
            stroke="var(--axis-y)"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <line
            x1="6"
            y1="18"
            x2="15"
            y2="9"
            stroke="var(--axis-z)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="2 2.5"
          />
        </svg>
      )}

      {site === "ai" && (
        <svg viewBox="0 0 24 24" className={svgClass} fill="none">
          <line
            x1="5.5"
            y1="8"
            x2="12"
            y2="5.5"
            stroke="var(--accent-ai)"
            strokeWidth="1.6"
            opacity="0.55"
          />
          <line
            x1="5.5"
            y1="8"
            x2="12"
            y2="12"
            stroke="var(--accent-ai)"
            strokeWidth="1.6"
            opacity="0.55"
          />
          <line
            x1="5.5"
            y1="16"
            x2="12"
            y2="12"
            stroke="var(--accent-ai)"
            strokeWidth="1.6"
            opacity="0.55"
          />
          <line
            x1="5.5"
            y1="16"
            x2="12"
            y2="18.5"
            stroke="var(--accent-ai)"
            strokeWidth="1.6"
            opacity="0.55"
          />
          <line
            x1="12"
            y1="5.5"
            x2="18.5"
            y2="12"
            stroke="var(--accent-ai)"
            strokeWidth="1.6"
            opacity="0.7"
          />
          <line
            x1="12"
            y1="12"
            x2="18.5"
            y2="12"
            stroke="var(--accent-ai)"
            strokeWidth="1.8"
          />
          <line
            x1="12"
            y1="18.5"
            x2="18.5"
            y2="12"
            stroke="var(--accent-ai)"
            strokeWidth="1.6"
            opacity="0.7"
          />
          <circle cx="5.5" cy="8" r="2" fill="currentColor" opacity="0.8" />
          <circle cx="5.5" cy="16" r="2" fill="currentColor" opacity="0.8" />
          <circle cx="12" cy="5.5" r="2" fill="var(--accent-ai)" />
          <circle cx="12" cy="12" r="2.2" fill="var(--accent-ai)" />
          <circle cx="12" cy="18.5" r="2" fill="var(--accent-ai)" />
          <circle cx="18.5" cy="12" r="2.2" fill="currentColor" />
        </svg>
      )}

      {site === "agentic" && (
        <svg viewBox="0 0 24 24" className={svgClass} fill="none">
          <path
            d="M12 4.5a7.5 7.5 0 0 1 6.7 4.1"
            stroke="var(--accent-agentic)"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d="M19.3 13.5A7.5 7.5 0 0 1 12 19.5a7.5 7.5 0 0 1-5.8-2.8"
            stroke="var(--accent-agentic)"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d="M4.7 10.5A7.5 7.5 0 0 1 9 5.2"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            opacity="0.65"
          />
          <circle cx="12" cy="12" r="2.4" fill="var(--accent-agentic)" />
          <circle cx="18.8" cy="9" r="1.8" fill="currentColor" />
          <circle cx="6.2" cy="16.5" r="1.8" fill="currentColor" />
        </svg>
      )}

      {site === "hub" && (
        <svg viewBox="0 0 24 24" className={svgClass} fill="none">
          <line
            x1="12"
            y1="5.5"
            x2="6"
            y2="17"
            stroke="currentColor"
            strokeWidth="1.5"
            opacity="0.35"
          />
          <line
            x1="12"
            y1="5.5"
            x2="18"
            y2="17"
            stroke="currentColor"
            strokeWidth="1.5"
            opacity="0.35"
          />
          <line
            x1="6"
            y1="17"
            x2="18"
            y2="17"
            stroke="currentColor"
            strokeWidth="1.5"
            opacity="0.35"
          />
          <circle cx="12" cy="5.5" r="2.5" fill="var(--accent-robotics)" />
          <circle cx="6" cy="17" r="2.5" fill="var(--accent-ai)" />
          <circle cx="18" cy="17" r="2.5" fill="var(--accent-agentic)" />
          <circle cx="12" cy="13" r="1.7" fill="var(--accent-hub)" />
        </svg>
      )}
    </span>
  );
}

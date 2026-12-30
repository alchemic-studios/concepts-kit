"use client";

import { useState } from "react";
import { ArrowUp, ArrowUpRight, Link2, Search } from "lucide-react";
import type { GlossaryEntry } from "../glossary";

const topics = { ai: "AI", robotics: "Robotics", agentic: "Agentic systems", common: "Foundations" };

function normalize(text: string) {
  return text.toLowerCase().replaceAll("*", " star ").replace(/[^a-z0-9]+/g, " ").trim();
}

export function GlossaryView({ entries, description }: {
  entries: readonly GlossaryEntry[];
  description: string;
}) {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("");
  const words = normalize(query).split(" ");
  const matches = entries.filter((entry) => {
    if (topic && topic !== entry.topic) return false;
    const text = normalize(entry.term + " " + entry.definition);
    return words.every((word) => text.includes(word));
  });
  const groups = new Map<string, GlossaryEntry[]>();
  for (const entry of matches) {
    const letter = entry.term[0];
    if (!groups.has(letter)) groups.set(letter, []);
    groups.get(letter)!.push(entry);
  }
  const controls = "min-h-12 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] px-4 text-base text-[var(--ink-primary)] focus:outline-2 focus:outline-[var(--brand-accent)]";

  return (
    <div id="glossary" className="mx-auto max-w-4xl scroll-mt-20 px-4 py-12 sm:px-8 sm:py-16">
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Glossary</h1>
      <p className="mt-4 text-lg leading-relaxed text-[var(--ink-secondary)]">{description}</p>
      <div role="search" className="mt-7 flex flex-col gap-3 sm:flex-row">
        <label className="relative min-w-0 flex-1">
          <Search aria-hidden className="absolute left-4 top-4 size-4 text-[var(--ink-muted)]" />
          <input type="search" aria-label="Search terms and definitions" placeholder="Search terms and definitions"
            className={controls + " w-full pl-11"} value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <select aria-label="Filter by topic" className={controls} value={topic} onChange={(e) => setTopic(e.target.value)}>
          <option value="">All topics</option>
          {Object.entries(topics).filter(([key]) => entries.some((e) => e.topic === key))
            .map(([key, title]) => <option key={key} value={key}>{title}</option>)}
        </select>
      </div>
      <div className="my-4 flex items-center justify-between text-sm">
        <span role="status" className="text-[var(--ink-secondary)]">
          {matches.length} {matches.length === 1 ? "term" : "terms"}
        </span>
        {(query || topic) && <button className="text-[var(--brand-accent)] hover:underline"
          onClick={() => { setQuery(""); setTopic(""); }}>Clear filters</button>}
      </div>
      {matches.length === 0 ? <p>Try a shorter phrase or clear the topic filter.</p> : (
        <nav aria-label="Jump to a letter" className="flex flex-wrap gap-1">
          {Array.from(groups.keys(), (letter) => (
            <a key={letter} href={"#letter-" + letter}
              className="grid size-9 place-items-center rounded-lg bg-[var(--brand-accent-soft)] font-mono text-sm font-semibold text-[var(--brand-accent)] hover:underline">
              {letter}
            </a>
          ))}
        </nav>
      )}
      {Array.from(groups, ([letter, rows]) => (
        <section key={letter} id={"letter-" + letter} className="mt-9 scroll-mt-20 border-t border-[var(--border-subtle)] sm:grid sm:grid-cols-[5rem_1fr]">
          <h2 className="pt-5 text-3xl font-semibold text-[var(--brand-accent)]">{letter}</h2>
          <dl className="min-w-0 divide-y divide-[var(--border-subtle)]">
            {rows.map(({id, term, definition, topic, tutorial}) => (
              <div key={id} id={id} className="scroll-mt-20 py-5 target:bg-[var(--brand-accent-soft)]">
                <dt className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <a className="text-lg font-semibold hover:underline" href={"#" + id}>
                    {term} <Link2 aria-hidden className="inline size-4 text-[var(--ink-muted)]" />
                  </a>
                  <span className="text-xs text-[var(--ink-secondary)]">{topics[topic]}</span>
                </dt>
                <dd className="mt-1.5 leading-7 text-[var(--ink-secondary)]">
                  {definition}
                  {tutorial && <a href={tutorial} aria-label={"Read tutorial for " + term}
                    className="mt-2 block w-fit text-sm font-medium text-[var(--brand-accent)] hover:underline">
                    Read tutorial <ArrowUpRight aria-hidden className="inline size-4" />
                  </a>}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
      <a href="#glossary" className="mt-8 inline-flex items-center gap-1 text-sm text-[var(--brand-accent)]">
        <ArrowUp aria-hidden className="size-4" /> Back to search
      </a>
    </div>
  );
}

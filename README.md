# `@concepts-run/kit`

Shared brand identity, design tokens, UI chrome, and interactive curriculum primitives for the **Concepts** learning network (`concepts.run`).

## Brand Hierarchy

- **Alchemic Studios** (`alchemic-studios`) — Umbrella studio for **video games** (including *Gales of November* and *Parkbox*) and creative interactive projects.
- **`concepts.run`** — The **root domain and platform** for educational content, visual-first guides, interactive browser labs, and notebooks (`aiconcepts.dev`, `agenticconcepts.dev`, `roboticsconcepts.dev`, etc.).

## Brand System

Every site in the Concepts family shares the same clean, engineering-editorial visual language:

- **Typography:** Geist Sans + Geist Mono
- **Surfaces & Theme:** Native CSS `light-dark()` with `<meta name="color-scheme">` and zero-FOUC toggle (`#fafaf7` warm paper light / `#0d1015` deep slate dark)
- **Texture:** Subtle 20px engineering dot-grid (`.bg-engineering-grid`)
- **Voice:** *Visual intuition first — equations & code right behind it.*

Each site selects its signature accent via `data-concepts-site` on `<html>`:

| Site | Domain | `data-concepts-site` | Light Accent | Dark Accent |
| --- | --- | --- | --- | --- |
| **Concepts** (Hub) | `concepts.run` | `hub` | `#4338ca` | `#818cf8` |
| **Robotics Concepts** | `roboticsconcepts.dev` | `robotics` | `#1d4ed8` | `#60a5fa` |
| **AI Concepts** | `aiconcepts.dev` | `ai` | `#7c3aed` | `#a78bfa` |
| **Agentic Concepts** | `agenticconcepts.dev` | `agentic` | `#0f766e` | `#2dd4bf` |

## Exports

- `@concepts-run/kit` — Network registry (`CONCEPTS_SITES`, `CONCEPTS_SUBSITES`, `getConceptsSite`, `CONCEPTS_BRAND`), `THEME_FOUC_SCRIPT`, `createSiteConfig`, `createLocalProgressStore`, and shared curriculum types.
- `@concepts-run/kit/ui` — `ConceptsMark`, `ConceptsHeader` (with Concepts Network switcher), `ConceptsFooter`, `ThemeToggle`, `ProgressProvider`, `useProgress`, `CourseProgressBar`, `QuickCheckCard`, `InlineFormattedText`, `RuntimeBadge`.
- `@concepts-run/kit/styles/base.css` — Shared CSS tokens, per-site accent rules, accordion, progress bar, skip link, and theme toggle CSS.

## Usage in a Next.js + Tailwind v4 site

1. Install locally in the hub workspace:
   ```json
   "@concepts-run/kit": "file:../concepts-kit"
   ```
2. Import the shared stylesheet in `src/app/globals.css`:
   ```css
   @import "tailwindcss";
   @import "@concepts-run/kit/styles/base.css";
   @source "../../node_modules/@concepts-run/kit/dist";
   ```
3. Set `data-concepts-site="agentic"` (or `hub` / `robotics` / `ai`) on `<html>` and include `THEME_FOUC_SCRIPT` in `<head>`.

## Development

```bash
npm install
npm run build
```

# DESIGN.md — Ren's Courses

## Visual identity

Ren's Courses uses a dark-first, developer-inspired academic workspace aesthetic (`Read` + `Operate`) built on GitHub Dark Dimmed and GitHub Light surfaces, crisp `1px` borders, crimson/red accents, and monospace structural motifs (`./`, `#`, `>>`).

## Color tokens (`wwwroot/css/site.css` & `Styles/app.css`)

| Semantic class (`@theme`) | CSS variable | Dark (`:root`, default) | Light (`[data-theme="light"]`) | Role |
| --- | --- | --- | --- | --- |
| `bg-bg-base` | `--bg-base` | `#0d1117` | `#ffffff` | Page canvas, navbar, and footer background |
| `bg-surface` | `--bg-surface` | `#161b22` | `#f6f8fa` | Cards, panels, tooltips, diagram frames |
| `bg-surface-hover` | `--surface-hover` | `#21262d` | `#eaeef2` | Hover surfaces and calendar day headers |
| `border-border-muted` | `--border-muted` | `#30363d` | `#d0d7de` | Hairline `1px` borders and dividers |
| `text-text-main` | `--text-main` | `#c9d1d9` | `#1f2328` | Primary headings and body text |
| `text-text-dim` | `--text-dim` | `#8b949e` | `#656d76` | Secondary text, metadata, inactive navigation |
| `text-accent` / `bg-accent` | `--accent` | `#ef4444` | `#cf222e` | Brand accent, active states, focus rings |
| `bg-accent-dim` | `--accent-dim` | `rgba(239, 68, 68, 0.1)` | `rgba(207, 34, 46, 0.1)` | Active chips, inline code, course tag fill |
| `text-offline-ready` | `--offline-ready` | `#3fb950` | `#1a7f37` | Offline badge ready state |
| `text-offline-updating` | `--offline-updating` | `#d29922` | `#9a6700` | Offline badge updating state |
| `text-offline-error` | `--offline-error` | `#f85149` | `#cf222e` | Offline badge error/unsupported state |

### Contrast rules

- Normal text must meet WCAG 2.1 AA (`>= 4.5:1`); large text and UI components must meet `>= 3.0:1`.
- Dark-mode white text on filled red surfaces must use `#dc2626` (`4.83:1`) or dark text (`#0d1117` on `#ef4444`, `5.03:1`), not white on `#ef4444` (`3.76:1`).
- Do not apply `opacity-50` or `opacity-75` to `text-text-dim` copy (it drops contrast below 4.5:1).

## Typography

- **Body / UI:** `Inter` (`@fontsource/inter`, fallback `system-ui, -apple-system, sans-serif`).
- **Code, headings, metadata, and tabular figures:** `JetBrains Mono` (`@fontsource/jetbrains-mono`, `font-variant-numeric: tabular-nums` for dates/counters).
- **Floor:** Keep readable labels at `>= 12px` (`text-xs`), avoiding `text-[10px]` micro-labels.

## Layout and components

- **Article reading column:** Centered `max-w-[65ch]` with symmetric desktop `xl:grid-cols-[1fr_minmax(auto,65ch)_1fr]` TOC sidebar and touch-accessible mobile TOC disclosure.
- **Navigation (`NavMenu.razor`):** Fixed top bar with offline status indicator, brand mark, desktop links (`menu.json`), theme toggle, and accessible mobile drawer (`role="dialog"`, `aria-modal="true"`).
- **Material listing (proposed update in `B-045`):** Moving from 2–3 column cards (`PostsList.razor`) to a Moodle-inspired traditional topic/course section list with collapsible sections, activity-type icons, inline status badges, and crisp horizontal rows pending owner mockup confirmation.
- **Interactive diagrams (`InteractiveDiagram.razor`):** Step-by-step Mermaid viewer (`Previous` / `Next` + step counter, fixed step height across transitions, overflow scroll cues).
- **Accessibility:** Semantic landmarks (`<header>`, `<main>`, `<nav aria-label>`, `<footer>`), non-skipped heading hierarchy (`<h1>` -> `<h2>`), `aria-hidden="true"` on decorative terminal prefixes and SVGs, `>= 44px` phone touch targets, and `prefers-reduced-motion: reduce`.

# DESIGN.md: Ren's Courses

## Visual identity

Ren's Courses uses a dark-first, developer-inspired academic workspace aesthetic (`Read` + `Operate`) powered by a 17-theme WCAG-audited registry (`Models/SiteThemeRegistry.cs`) across four groups (Ren's Courses, UP, GitHub, and Community). The default `rens-courses-dark` and companion `rens-courses-light` themes pair crisp `1px` borders, crimson/red accents, and monospace structural motifs (`./`, `#`, `>>`).

## Color tokens (`wwwroot/css/site.css` & `Styles/app.css`)

| Semantic class (`@theme`) / CSS hook | CSS variable | `rens-courses-dark` (`:root`, default) | `rens-courses-light` | Role |
| --- | --- | --- | --- | --- |
| `bg-bg-base` | `--bg-base` | `#0d1117` | `#ffffff` | Page canvas, navbar, and footer background |
| `bg-surface` | `--bg-surface` | `#161b22` | `#f6f8fa` | Cards, panels, tooltips, diagram frames |
| `bg-surface-hover` | `--surface-hover` | `#21262d` | `#eaeef2` | Hover surfaces and calendar day headers |
| `border-border-muted` | `--border-muted` | `#656c76` | `#818b98` | Hairline `1px` borders and dividers |
| `text-text-main` | `--text-main` | `#e6edf3` | `#1f2328` | Primary headings and body text |
| `text-text-dim` | `--text-dim` | `#9198a1` | `#59636e` | Secondary text, metadata, inactive navigation |
| `text-accent` / `bg-accent` | `--accent` | `#f87171` | `#cf222e` | Brand accent, active states, focus rings |
| `bg-accent-dim` | `--accent-dim` | `rgba(248, 113, 113, 0.14)` | `rgba(207, 34, 46, 0.07)` | Active chips, inline code, course tag fill |
| `#offline-status-badge[data-offline-state="ready"]` (`site.css`) | `--offline-ready` | `#3fb950` | `#1a7f37` | Offline badge ready state |
| `#offline-status-badge[data-offline-state="updating"]` (`site.css`) | `--offline-updating` | `#d29922` | `#9a6700` | Offline badge updating state |
| `#offline-status-badge[data-offline-state="error"]` (`site.css`) | `--offline-error` | `#f87171` | `#cf222e` | Offline badge error/unsupported state |

### Contrast rules

- Normal text must meet WCAG 2.1 AA (`>= 4.5:1`), and large text and UI components must meet `>= 3.0:1`.
- Filled accent surfaces in `rens-courses-dark` pair `--accent` (`#f87171`) with dark `--accent-contrast` text (`#0d1117`), or use `#dc2626` (`4.83:1`) when white text is required.
- Do not apply `opacity-50` or `opacity-75` to `text-text-dim` copy (it drops contrast below 4.5:1).

## Typography

- **Body / UI:** `Inter` (`@fontsource/inter`, fallback `system-ui, sans-serif`).
- **Code, headings, metadata, and tabular figures:** `JetBrains Mono` (`@fontsource/jetbrains-mono`, `font-variant-numeric: tabular-nums` for dates/counters).
- **Floor:** Keep readable labels at `>= 12px` (`text-xs`), avoiding `text-[10px]` micro-labels.

## Layout and components

- **Article reading column:** Centered `max-w-[78ch]` with symmetrical desktop `xl:grid-cols-[minmax(240px,1fr)_minmax(0,78ch)_minmax(240px,1fr)]` left-TOC sidebar, matching right spacer, left-aligned article header, and touch-accessible mobile TOC disclosure.
- **Navigation (`NavMenu.razor`):** Fixed top bar with offline status indicator, brand mark, desktop links (`menu.json`), compact Palette icon 17-theme switcher (`#theme-switcher-btn` and grouped popover `#theme-switcher-menu`), and accessible mobile drawer (`role="dialog"`, `aria-modal="true"`).
- **Courses catalog, material listings, and slimmed course overviews (shipped in `B-045`, `B-050`, and `B-077`):** Dedicated course catalog and detail pages (`Courses.razor` at `/courses` and `/courses/{CourseKey}`) displaying course descriptions, prerequisites, material counts, and schedule/venue metadata from `Content/Courses/*.md`, paired with Moodle-inspired traditional topic and course section lists (`PostsList.razor`, `Materials.razor`) with collapsible sections, activity-type icons, inline status badges, crisp horizontal rows, a slimmed `Materials.razor` overview header linking to `/courses/{CourseKey}`, and umbrella course filter toggles.
- **Interactive diagrams (`InteractiveDiagram.razor`):** Step-by-step Mermaid viewer (`Previous` / `Next` + step counter, fixed step height across transitions, overflow scroll cues).
- **Accessibility:** Semantic landmarks (`<header>`, `<main>`, `<nav aria-label>`, `<footer>`), non-skipped heading hierarchy (`<h1>` -> `<h2>`), `aria-hidden="true"` on decorative terminal prefixes and SVGs, `>= 44px` phone touch targets, and `prefers-reduced-motion: reduce`.

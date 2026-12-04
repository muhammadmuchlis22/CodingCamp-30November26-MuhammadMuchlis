# Implementation Plan: To-Do List Life Dashboard

## Overview

Build a static, single-page dashboard (index.html, css/style.css, js/app.js, Vanilla JavaScript, no build step) in incremental layers: HTML skeleton and styles first, then the pure-logic functions with property tests, then the Local Storage store, then the DOM components (greeting, timer, to-do list, quick links, theme, name), each wired to events and persistence as it is added. The pure functions live in `js/app.js` attached to a `window.Dashboard` namespace (with a Node export guard) so fast-check property tests can import the same file the browser runs.

## Tasks

- [x] 1. Create project structure and HTML skeleton
  - Create `index.html`, `css/style.css`, `js/app.js` (Requirement 10.1)
  - In `index.html`, lay out sections: greeting header (time, date, greeting, name edit), focus timer (display + start/stop/reset), to-do list (form, status message, list), quick links (form + link area), theme toggle; load `js/app.js` with `defer` (Requirements 10.2, 9.1)
  - Add placeholder `window.Dashboard` namespace object and file section comments (pure helpers / store / render / events) in `js/app.js`
  - _Requirements: 10.1, 10.2, 10.3, 9.1_

- [x] 2. Implement pure logic functions
  - [x] 2.1 Implement greeting and name helpers
    - `getGreetingForHour(hour)`, `buildGreetingText(greeting, name)` per design signatures, attached to `window.Dashboard` and exported under Node (Requirements 1.3–1.5, 6.1)
    - _Requirements: 1.3, 1.4, 1.5, 6.1, 6.3_

  - [x] 2.2 Implement timer math helpers
    - `formatClock(totalSeconds)` zero-padded MM:SS, `nextTick(remainingSeconds)` clamped at 0 (Requirements 2.1, 2.5)
    - _Requirements: 2.1, 2.2, 2.5_

  - [x] 2.3 Implement label validation and duplicate detection
    - `normalizeLabel`, `isDuplicateLabel`, `isValidTaskLabel`, `isValidQuickLink` (with https:// scheme normalization) (Requirements 3.5, 7.1, 4.1)
    - _Requirements: 3.5, 7.1, 4.1_

  - [ ]* 2.4 Write property tests for pure logic (greeting, timer, labels)
    - **Property 2: Greeting selection is total and correct** — Validates: Requirements 1.3, 1.4, 1.5
    - **Property 3: Timer never goes below zero and formats consistently** — Validates: Requirements 2.1, 2.2, 2.5
    - **Property 4: Whitespace-only and empty labels are always rejected** — Validates: Requirements 3.5, 3.1
    - **Property 5: Duplicate detection is invariant under trimming and case** — Validates: Requirements 7.1, 7.2
    - **Property 7: Greeting text composes the name only when present** — Validates: Requirements 6.1, 6.2, 6.3
    - Set up vitest + fast-check dev dependencies and run with `npx vitest run`
    - _Requirements: 1.3–1.5, 2.1–2.5, 3.5, 7.1, 7.2, 6.1–6.3_

- [x] 3. Checkpoint - Pure logic verified
  - Ensure all tests pass, ask the user if questions arise.

- [x] 4. Implement the state and storage layer
  - [x] 4.1 Implement store module
    - `loadState()` / `saveState(state)` over Local Storage key `todo-dashboard:state`, per-section and per-entry validation, malformed entries dropped, defaults `{ tasks: [], quickLinks: [], name: '', theme: 'light' }`, try/catch around storage access (Requirements 8.1, 8.2, 5.2)
    - Task IDs via `crypto.randomUUID()` with timestamp fallback
    - _Requirements: 8.1, 8.2, 5.2, 3.7_

  - [x] 4.2 Implement theme application on load
    - Apply `loadState().theme` as first action, set `document.documentElement.dataset.theme`, no-flash via deferred script (Requirements 5.1, 5.2)
    - _Requirements: 5.1, 5.2_

  - [ ]* 4.3 Write property tests for the store
    - **Property 1: State serialization round trip** — Validates: Requirements 8.1, 3.7, 4.3, 5.3
    - **Property 6: Load sanitizes without discarding valid data** — Validates: Requirements 8.1, 8.2
    - _Requirements: 8.1, 8.2, 3.7, 4.3, 5.3_

- [x] 5. Implement rendering and event layer, component by component
  - [x] 5.1 Greeting and name component
    - Clock updated at 1-second interval, date via `toLocaleDateString()`, greeting + name rendered; name input with trim, save, and clear behavior (Requirements 1.1, 1.2, 6.1–6.3)
    - _Requirements: 1.1, 1.2, 6.1, 6.2, 6.3_

  - [x] 5.2 Focus timer component
    - Start (setInterval 1000 ms, `nextTick`), stop (retain remaining), reset (restore 1500), auto-stop at 00:00; render via `formatClock` (Requirements 2.1–2.5)
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

  - [x] 5.3 To-Do List component
    - Add (validate + duplicate check, inline "Task already exists" message), inline edit with duplicate check excluding self, toggle done with strikethrough class, delete, persist via `saveState` on every mutation, render in saved order on load (Requirements 3.1–3.7, 7.1, 7.2)
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 7.1, 7.2_

  - [x] 5.4 Quick Links component
    - Add with `isValidQuickLink` + URL scheme normalization, render `<a>` styled as button with `target="_blank"` and `rel="noopener noreferrer"`, remove control, persist (Requirements 4.1–4.4)
    - _Requirements: 4.1, 4.2, 4.3, 4.4_

  - [x] 5.5 Theme toggle component
    - Toggle light/dark, update `data-theme`, persist via `saveState` (Requirements 5.1, 5.3)
    - _Requirements: 5.1, 5.3_

- [x] 6. Implement styles and full-page wiring
  - [x] 6.1 Write `css/style.css`
    - Layout for all sections, CSS custom properties for light theme and `[data-theme="dark"]` overrides, `done` task strikethrough, button styling for quick links and controls (Requirements 5.1, 3.3, 9.2)
    - _Requirements: 5.1, 3.3, 9.2, 10.1_

  - [x] 6.2 Wire init sequence in `js/app.js`
    - On DOMContentLoaded: `loadState()`, apply theme, render greeting, timer, tasks, quick links, name; bind all event handlers; every mutation persists then re-renders the affected section (Requirements 9.1, 9.2, 8.1)
    - _Requirements: 9.1, 9.2, 8.1, 3.6, 4.3, 5.2_

  - [ ]* 6.3 Write property test for toggle round trip and unit/integration tests
    - **Property 8: Toggling done status is a round trip** — Validates: Requirements 3.3
    - Unit tests: `formatClock` boundaries (0, 1, 59, 60, 599, 1500); duplicate check with mixed-case/padded labels; timer full cycle with fake timers; theme toggle round with persisted key
    - Integration tests (jsdom): seeded storage renders tasks/links/name/theme; DOM add-task updates storage; corrupt JSON reloads with defaults
    - _Requirements: 3.3, 2.1–2.5, 7.1, 5.1–5.3, 8.1, 8.2, 3.1, 3.7_

- [x] 7. Checkpoint - Final verification
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- All property tests use fast-check with `numRuns: 100`, tagged `// Feature: todo-life-dashboard, Property N`
- `js/app.js` attaches pure functions to `window.Dashboard` and exports under `typeof module !== 'undefined'` so the same file runs in browser and Node tests
- Test dependencies (vitest, fast-check) are dev-only; the deployed site stays a pure static page (Requirement 10.3)
- Manual checks not covered by tasks: greeting aesthetics, theme contrast, GitHub Pages deployment

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1", "2.2", "2.3"] },
    { "id": 2, "tasks": ["2.4"] },
    { "id": 3, "tasks": ["3"] },
    { "id": 4, "tasks": ["4.1", "4.2"] },
    { "id": 5, "tasks": ["4.3"] },
    { "id": 6, "tasks": ["5.1", "5.2", "5.3", "5.4", "5.5"] },
    { "id": 7, "tasks": ["6.1", "6.2"] },
    { "id": 8, "tasks": ["6.3"] },
    { "id": 9, "tasks": ["7"] }
  ]
}
```

- [x] 8. Show seconds in the header clock
  - Change ormatClockTime(date) in js/app.js to return HH:MM:SS (append ":" + pad2(date.getSeconds())); clock already re-renders every second via startGreetingClock
  - _Requirements: 1.1_

- [x] 9. Restyle accent/buttons to orange-brass
  - Change --accent in css/style.css to an orange-to-brass (kuningan) tone for both light and dark themes, update --accent-soft accordingly; ensure button text contrast stays readable
  - _Requirements: 9.2_

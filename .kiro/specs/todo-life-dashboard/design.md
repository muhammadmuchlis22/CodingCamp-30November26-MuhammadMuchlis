# Design Document

## Overview

The To-Do List Life Dashboard is a client-side single-page web application composed of a single HTML page, one CSS file, and one Vanilla JavaScript file. All state lives in Local Storage; no backend or build step is required, and the finished site is publishable directly via GitHub Pages.

The design separates the application into three logical layers inside the single JavaScript file:

1. **Pure logic functions** — greeting selection, duplicate detection, timer math, validation. These take inputs and return outputs with no side effects, and they are the target of the property-based tests.
2. **State and storage layer** — a small store module that reads/writes a typed state object to Local Storage with per-entry validation.
3. **Rendering and events layer** — DOM rendering functions and event handlers that call pure logic, then ask the store to persist and the renderer to update.

This layering lets all business rules be tested as pure functions while the DOM and Local Storage code stays thin.

## Architecture

```mermaid
flowchart TD
    subgraph UI[Rendering and Events Layer]
        R[render functions] 
        E[event handlers]
    end
    subgraph P[Pure Logic]
        G[getGreetingForHour]
        D[isDuplicateTask / normalizeLabel]
        T[timer formatting + tick math]
        V[validation]
    end
    subgraph S[State and Storage]
        ST[store: getState / setState]
        LS[Local Storage]
    end
    B[Browser DOM]
    E --> R
    E --> P
    E --> ST
    ST --> LS
    R --> B
```

Key decisions and rationale:

- **One JavaScript file, module-organized by sections** (Requirement 10): the Mini Course constrains us to `index.html`, `css/style.css`, and `js/app.js`. Within `app.js` we keep clearly commented sections (pure helpers, store, render, events) so the separation of concerns survives the single-file constraint.
- **Render-on-change**: every mutating event handler updates state, persists immediately, then calls a render of the affected section. This satisfies the 100 ms update requirement (Requirement 9.2) trivially, since renders are synchronous DOM updates.
- **In-memory state as source of truth during a session**: Local Storage is written on every mutation and read only at load. This keeps reads cheap and makes the storage write path a single, testable function.
- **Theme via `data-theme` attribute on `<html>`**: CSS custom properties switch under `[data-theme="dark"]`. This is the standard, dependency-free dark mode approach and makes the toggle a one-attribute change.

## Components and Interfaces

### File layout (Requirement 10)

```
/
├── index.html
├── css/
│   └── style.css
└── js/
    └── app.js
```

### Pure logic functions (in `js/app.js`, exposed for tests)

| Function | Signature | Description |
|---|---|---|
| `getGreetingForHour(hour)` | `number -> 'Good morning' \| 'Good afternoon' \| 'Good evening'` | Maps hour (0–23) to greeting text per Requirements 1.3–1.5. |
| `formatClock(totalSeconds)` | `number -> string` | Formats seconds as `MM:SS`, zero-padded (e.g. 1500 -> `"25:00"`). |
| `nextTick(remainingSeconds)` | `number -> number` | Returns `max(0, remaining - 1)`; pure decrement used by the timer tick. |
| `normalizeLabel(label)` | `string -> string` | Trims leading/trailing whitespace and lowercases, for duplicate comparison (Requirement 7.1). |
| `isDuplicateLabel(label, tasks)` | `(string, Task[]) -> boolean` | True when `normalizeLabel(label)` equals any existing task's normalized label. |
| `isValidTaskLabel(label)` | `string -> boolean` | False for empty or whitespace-only strings (Requirement 3.5). |
| `isValidQuickLink(label, url)` | `(string, string) -> boolean` | Label non-empty; URL starts with `http://` or `https://` (URLs are normalized by prefixing `https://` when no scheme is given). |
| `buildGreetingText(greeting, name)` | `(string, string?) -> string` | Returns `greeting + ", " + name` when name is non-empty, else `greeting` (Requirement 6.1/6.3). |

### Store module

- `loadState()` — reads the single Local Storage key `todo-dashboard:state`, JSON-parses it, validates each section (`tasks`, `quickLinks`, `name`, `theme`) with type checks; a malformed section is replaced by its default and the rest is kept (Requirement 8.2).
- `saveState(state)` — serializes the whole state object with `JSON.stringify` and writes it. Called synchronously in every mutation handler (satisfies the 100 ms write requirement, 3.7).
- Default state: `{ tasks: [], quickLinks: [], name: '', theme: 'light' }` (Requirement 5.2).

### Timer component

- State: `remaining` (seconds, initialized 1500), `running` (boolean), `intervalId`.
- Start: sets `running`, uses `setInterval` at 1000 ms; each tick applies `nextTick`, re-renders the display, and at 0 stops automatically and clears the interval (Requirement 2.5).
- Stop: clears the interval, keeps `remaining` (Requirement 2.3).
- Reset: clears the interval, sets `remaining = 1500`, re-renders (Requirement 2.4).
- The timer is intentionally not persisted across sessions; every load starts at 25:00 (Requirement 2.1).

### Greeting component

- `setInterval` at 1000 ms (or 500 ms to be safe) updates the clock display from `new Date()` (Requirement 1.1) and calls `getGreetingForHour` with the current hour, then `buildGreetingText` with the stored name.
- Date is rendered with `toLocaleDateString()` for locale formatting (Requirement 1.2).

### To-Do List component

- Add: validate with `isValidTaskLabel`, then `isDuplicateLabel`; on duplicate, show an inline message "Task already exists" (Requirement 7.2); on success append a Task `{ id, label, done: false }` (Requirement 3.1) and persist.
- Edit: inline edit on the task row; save applies the same validation/duplicate check (excluding the task being edited) then updates the label in place (Requirement 3.2).
- Toggle: flips `done`, re-renders row with a `done` CSS class (strikethrough) (Requirement 3.3).
- Delete: removes the task from the array, persists, re-renders (Requirement 3.4).
- Load: `loadState()` then render in array order (Requirement 3.6). Task IDs are generated with `crypto.randomUUID()` (with a timestamp fallback) so edits target the right task even after duplicates of content are impossible.

### Quick Links component

- Add: validate with `isValidQuickLink`, normalize URL scheme, append `{ id, label, url }`, persist, render as a button (Requirement 4.1).
- Open: an `<a>` styled as a button with `target="_blank"` and `rel="noopener noreferrer"` (Requirement 4.2, and a security default).
- Remove: a small remove control on each link; deletes from array and storage (Requirement 4.4).

### Theme component

- Toggle button switches `theme` between `'light'` and `'dark'`, sets `document.documentElement.dataset.theme`, and persists (Requirements 5.1, 5.3).
- On load, `loadState().theme` is applied; default `'light'` (Requirement 5.2). To avoid a flash, `app.js` is loaded with `defer` in `<head>` and applies the theme as its first action.

### Name component

- An editable name field (or prompt-free inline input) in the greeting area; on change, trims, stores, and re-renders the greeting; empty value clears the stored name (Requirements 6.1–6.3).

## Data Models

### State object (single Local Storage key `todo-dashboard:state`)

```json
{
  "tasks": [
    { "id": "uuid", "label": "string", "done": false }
  ],
  "quickLinks": [
    { "id": "uuid", "label": "string", "url": "https://example.com" }
  ],
  "name": "string",
  "theme": "light"
}
```

Validation rules applied by `loadState` (Requirement 8.2):

- `tasks` must be an array whose elements are objects with string `id`, string `label`, boolean `done`; malformed elements are dropped.
- `quickLinks` must be an array of objects with string `id`, non-empty string `label`, string `url`; malformed elements are dropped.
- `name` must be a string (empty string allowed); otherwise reset to `''`.
- `theme` must be `'light'` or `'dark'`; otherwise reset to `'light'`.

Serialization is plain JSON via `JSON.stringify`/`JSON.parse`, giving a natural round-trip property to test.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

This feature contains a substantial pure-logic layer (greeting selection, timer math, label normalization and duplicate detection, state validation, JSON serialization), so property-based testing applies to that layer. DOM rendering and Local Storage side effects are covered by example-based and integration tests instead.

### Property 1: State serialization round trip

*For any* valid state object (tasks, quick links, name, theme), serializing to JSON and deserializing back through the storage layer yields an object equal to the original.

**Validates: Requirements 8.1, 3.7, 4.3, 5.3**

### Property 2: Greeting selection is total and correct

*For any* hour value 0–23, `getGreetingForHour` returns exactly one of the three greetings, matching the time bands in Requirements 1.3–1.5 (05:00–11:59 morning, 12:00–17:59 afternoon, 18:00–04:59 evening).

**Validates: Requirements 1.3, 1.4, 1.5**

### Property 3: Timer never goes below zero and formats consistently

*For any* non-negative remaining-seconds value, one tick decreases the value by exactly one unless it is already zero (where it stays zero), and `formatClock(n)` always returns a zero-padded `MM:SS` string such that `formatClock(1500) = "25:00"` and `formatClock(0) = "00:00"`.

**Validates: Requirements 2.1, 2.2, 2.5**

### Property 4: Whitespace-only and empty labels are always rejected

*For any* string composed entirely of whitespace (or empty), `isValidTaskLabel` returns false, so the task list can never gain a task with an empty label.

**Validates: Requirements 3.5, 3.1**

### Property 5: Duplicate detection is invariant under trimming and case

*For any* task label L and existing task list T, if a label L' differs from L only in leading/trailing whitespace or letter case, then `isDuplicateLabel(L', T)` is true whenever L is in T; and adding a task only ever succeeds when its normalized label is distinct from every existing normalized label.

**Validates: Requirements 7.1, 7.2**

### Property 6: Load sanitizes without discarding valid data

*For any* persisted payload, `loadState` returns a well-formed state (valid types for every section), and every entry of the input that was already well-formed appears unchanged in the output.

**Validates: Requirements 8.1, 8.2**

### Property 7: Greeting text composes the name only when present

*For any* greeting string and name, `buildGreetingText` includes the name appended after a comma whenever the name is non-empty, and never contains a trailing comma or empty name when the name is empty/whitespace.

**Validates: Requirements 6.1, 6.2, 6.3**

### Property 8: Toggling done status is a round trip

*For any* task and any number of consecutive toggles, the done status after an even number of toggles equals the original status, and after an odd number equals its negation.

**Validates: Requirements 3.3**

## Error Handling

- **Invalid task label / duplicate task** (3.5, 7.1): submission is ignored, the list is unchanged, and an inline status message explains why (e.g. "Task already exists"). The message clears on the next successful action or after a timeout.
- **Malformed Local Storage data** (8.2): `loadState` catches JSON parse errors and per-entry type errors, drops only the malformed parts, and continues with defaults for those sections. The user is never shown a blank page due to corrupt storage.
- **Local Storage unavailable** (private mode, quota): wrap writes in `try/catch`; the app continues working in-memory for the session.
- **Quick Link URL without scheme**: the URL is normalized to `https://` + input; inputs that are still not parseable are rejected with an inline message.
- **Timer edge**: `nextTick` clamps at zero, so no negative-time display is possible even if a tick fires twice late.
- **External links**: all `target="_blank"` links carry `rel="noopener noreferrer"`.

## Testing Strategy

**Property-based tests** (targeting the pure-logic layer) using a JavaScript PBT library — **fast-check** (installed as a dev dependency; the production site ships no dependencies, and tests run only in development):

- Each property above is implemented as a single fast-check `fc.property` test with a minimum of 100 iterations (`numRuns: 100`).
- Each test is tagged: `// Feature: todo-life-dashboard, Property N: <property text>`.
- Generators: `fc.string()` (with whitespace-heavy variants for Property 4), `fc.integer({min: 0, max: 23})` for hours, `fc.integer({min: 0, max: 100000})` for seconds, `fc.array()` of task objects, `fc.constantFrom` for themes.
- The pure functions are exported (ES modules in `app.js` guarded so the file still runs as a plain script, or a separate `js/app.js` with functions attached to a `window.Dashboard` namespace when loaded with a test flag). Concretely: `app.js` attaches pure functions to `window.Dashboard` and a small `export` block runs only under Node (via `typeof module !== 'undefined'`), so the same file serves the browser and the tests.
- Tests run with `vitest --run` (or `npx vitest run`) in development only; nothing test-related is deployed.

**Example-based unit tests** for edge cases and DOM wiring:

- `formatClock` boundary values (0, 1, 59, 60, 599, 1500).
- Duplicate check with mixed-case and padded labels.
- Timer full cycle: start ticks, stop retains remaining, reset restores 25:00 (using fake timers).
- Theme toggle round: light → dark → light, persisted key value each time.

**Integration tests** (jsdom or manual browser check) for the 1–3 example scenarios PBT does not cover:

- Load the page with a pre-seeded `localStorage` state and assert the rendered task list, quick links, name, and theme all match (Requirements 8.1, 3.6, 4.3, 5.2).
- Add a task through the DOM and assert it appears and the storage key updated (Requirement 3.1/3.7).
- Corrupt the stored JSON and reload; assert the page still renders with defaults (Requirement 8.2).

**Manual/visual checks** (not automatable): greeting aesthetics, theme contrast, GitHub Pages deployment.

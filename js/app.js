/* ============================================================
   To-Do List Life Dashboard — js/app.js
   Single-file Vanilla JS app organized in sections:
     0. Bootstrap      (theme application on load)
     1. Pure helpers   (greeting, timer, validation)
     2. Store          (Local Storage load/save)
     3. Render         (DOM rendering functions)
     4. Events         (event handlers + init)
     5. Bootstrap invocation (apply stored theme)
   Pure functions are attached to window.Dashboard and also
   exported under Node (typeof module !== 'undefined') so the
   same file runs in the browser and in vitest/fast-check.
   ============================================================ */

/* ------------------------------------------------------------
   0. BOOTSTRAP: THEME ON LOAD
   Applied during deferred-script evaluation. Because
   index.html loads this file with `defer`, this runs after the
   document is parsed but before first paint, so the saved
   theme is applied with no flash (Requirements 5.1, 5.2).
   See the invocation at the END of this file (section 5).
   ------------------------------------------------------------ */

/**
 * Set the theme attribute on <html>. Values other than
 * 'light'/'dark' fall back to 'light' (Requirement 5.2).
 * No-ops when there is no document (Node tests).
 * @param {string} theme - 'light' or 'dark'
 * @returns {string} the theme actually applied
 */
function applyTheme(theme) {
  var value = theme === "dark" ? "dark" : "light";
  if (typeof document !== "undefined" && document.documentElement) {
    document.documentElement.dataset.theme = value;
  }
  return value;
}

/**
 * Minimal theme read for bootstrap: the full store's
 * loadState() (Task 4.1) already validates the theme value
 * ('light' or 'dark', else 'light' — Requirement 5.2) and
 * falls back to defaults when storage is unavailable, so the
 * bootstrap simply delegates to it.
 * @returns {string} 'light' or 'dark'
 */
function readStoredTheme() {
  return loadState().theme;
}

// The actual invocation lives at the END of this file, after
// the store section's `var` initializers (STORAGE_KEY) have run,
// so loadState() reads the correct key. It still executes
// during deferred-script evaluation, i.e. before first paint,
// giving no-flash theme application (Requirements 5.1, 5.2).

/* ------------------------------------------------------------
   1. PURE HELPERS
   ------------------------------------------------------------ */

/**
 * Map an hour of the day (0–23) to one of the three greetings.
 * 05:00–11:59 → "Good morning"   (Requirements 1.3)
 * 12:00–17:59 → "Good afternoon" (Requirement 1.4)
 * 18:00–04:59 → "Good evening"   (Requirement 1.5)
 * @param {number} hour - hour of the day, 0–23
 * @returns {'Good morning'|'Good afternoon'|'Good evening'}
 */
function getGreetingForHour(hour) {
  if (hour >= 5 && hour < 12) {
    return "Good morning";
  }
  if (hour >= 12 && hour < 18) {
    return "Good afternoon";
  }
  return "Good evening";
}

/**
 * Compose the full greeting line: the greeting followed by
 * ", <name>" only when a non-empty (non-whitespace-only) name
 * is given; otherwise the greeting alone, never with a
 * trailing comma (Requirements 6.1, 6.3).
 * @param {string} greeting
 * @param {string} [name]
 * @returns {string}
 */
function buildGreetingText(greeting, name) {
  var trimmed = typeof name === "string" ? name.trim() : "";
  if (trimmed === "") {
    return greeting;
  }
  return greeting + ", " + trimmed;
}

/**
 * Formats a number of seconds as zero-padded "MM:SS".
 * Minutes may exceed 59 (e.g. 1500 -> "25:00"); the timer
 * starts at 1500 seconds = 25:00 (Requirement 2.1).
 * Non-numeric or negative input is clamped to 0.
 * @param {number} totalSeconds
 * @returns {string} zero-padded "MM:SS"
 */
function formatClock(totalSeconds) {
  var total = Math.floor(Number(totalSeconds) || 0);
  if (total < 0) total = 0;
  var minutes = Math.floor(total / 60);
  var seconds = total % 60;
  function pad(n) {
    return n < 10 ? "0" + n : String(n);
  }
  return pad(minutes) + ":" + pad(seconds);
}

/**
 * Pure timer tick: returns max(0, remaining - 1). Clamping at
 * zero guarantees the countdown can never display negative
 * time and stops at 00:00 (Requirement 2.5).
 * @param {number} remainingSeconds
 * @returns {number}
 */
function nextTick(remainingSeconds) {
  var remaining = Number(remainingSeconds) || 0;
  return remaining > 0 ? remaining - 1 : 0;
}

/**
 * Trim leading/trailing whitespace and lowercase, for
 * duplicate comparison (Requirement 7.1).
 * @param {string} label
 * @returns {string}
 */
function normalizeLabel(label) {
  return String(label == null ? "" : label)
    .trim()
    .toLowerCase();
}

/**
 * True when the normalized label equals any existing task's
 * normalized label (Requirement 7.1). An optional excludeId
 * skips a task (used by the edit flow so a task never
 * collides with itself, Requirement 3.2).
 * @param {string} label
 * @param {Array<{id: string, label: string, done: boolean}>} tasks
 * @param {string} [excludeId]
 * @returns {boolean}
 */
function isDuplicateLabel(label, tasks, excludeId) {
  if (!Array.isArray(tasks)) return false;
  var normalized = normalizeLabel(label);
  return tasks.some(function (task) {
    if (!task || typeof task.label !== "string") return false;
    if (excludeId != null && task.id === excludeId) return false;
    return normalizeLabel(task.label) === normalized;
  });
}

/**
 * False for empty or whitespace-only strings (Requirement 3.5).
 * Non-string input is also rejected.
 * @param {string} label
 * @returns {boolean}
 */
function isValidTaskLabel(label) {
  if (typeof label !== "string") return false;
  return label.trim().length > 0;
}

/**
 * Prefix "https://" when no scheme is given, so a stored URL
 * always carries a scheme (Requirement 4.1).
 * @param {string} url
 * @returns {string}
 */
function normalizeUrl(url) {
  var value = typeof url === "string" ? url.trim() : "";
  if (value === "") return "";
  if (/^https?:\/\//i.test(value)) return value;
  return "https://" + value;
}

/**
 * Label non-empty; URL (after scheme normalization) must start
 * with http:// or https:// (Requirement 4.1).
 * @param {string} label
 * @param {string} url
 * @returns {boolean}
 */
function isValidQuickLink(label, url) {
  if (!isValidTaskLabel(label)) return false;
  var normalized = normalizeUrl(url);
  if (normalized === "") return false;
  return /^https?:\/\//i.test(normalized);
}


/* ------------------------------------------------------------
   2. STORE (Local Storage)
   ------------------------------------------------------------ */

/** Local Storage key for the whole state object (Requirement 8.1). */
var STORAGE_KEY = "todo-dashboard:state";

/**
 * Generate a unique ID for tasks and quick links.
 * Uses crypto.randomUUID() when available, with a
 * timestamp + random fallback (Requirement 3.7).
 * @returns {string}
 */
function generateId() {
  var cryptoObj =
    typeof globalThis !== "undefined"
      ? globalThis.crypto
      : typeof crypto !== "undefined"
        ? crypto
        : null;
  if (cryptoObj && typeof cryptoObj.randomUUID === "function") {
    return cryptoObj.randomUUID();
  }
  return (
    "id-" +
    Date.now().toString(36) +
    "-" +
    Math.random().toString(36).slice(2, 10)
  );
}

/**
 * Default state (Requirements 5.2, 8.1).
 * Returns a fresh object each call so callers can never
 * mutate a shared default.
 * @returns {{tasks: Array, quickLinks: Array, name: string, theme: string}}
 */
function defaultState() {
  return { tasks: [], quickLinks: [], name: "", theme: "light" };
}

/**
 * Validate a single persisted task entry: must be an object
 * with string id, string label, boolean done (Requirement 8.2).
 * @param {*} entry
 * @returns {boolean}
 */
function isValidTaskEntry(entry) {
  return (
    !!entry &&
    typeof entry === "object" &&
    typeof entry.id === "string" &&
    entry.id !== "" &&
    typeof entry.label === "string" &&
    typeof entry.done === "boolean"
  );
}

/**
 * Validate a single persisted quick link entry: must be an
 * object with string id, non-empty string label, string url
 * (Requirement 8.2).
 * @param {*} entry
 * @returns {boolean}
 */
function isValidQuickLinkEntry(entry) {
  return (
    !!entry &&
    typeof entry === "object" &&
    typeof entry.id === "string" &&
    entry.id !== "" &&
    typeof entry.label === "string" &&
    entry.label.trim() !== "" &&
    typeof entry.url === "string"
  );
}

/**
 * Resolve the Local Storage object: the browser's
 * window.localStorage when present, else whatever is set on
 * the namespace root (lets Node tests stub globalThis.localStorage).
 * @returns {Storage | undefined}
 */
function getStorage() {
  if (typeof window !== "undefined" && window.localStorage) {
    return window.localStorage;
  }
  if (typeof globalThis !== "undefined" && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  return undefined;
}

/**
 * Read the persisted state from Local Storage and sanitize
 * it per section (Requirement 8.2):
 *   - a missing/corrupt payload yields the default state;
 *   - JSON parse errors fall back to defaults (no crash);
 *   - malformed entries inside tasks/quickLinks are dropped
 *     while valid ones are kept;
 *   - name must be a string else '';
 *   - theme must be 'light' or 'dark' else 'light'.
 * Unavailable Local Storage (private mode) also falls back
 * to defaults; the app then runs in-memory for the session.
 * @returns {{tasks: Array, quickLinks: Array, name: string, theme: string}}
 */
function loadState() {
  var state = defaultState();
  var raw;
  try {
    var storage = getStorage();
    if (!storage) return state;
    raw = storage.getItem(STORAGE_KEY);
  } catch (e) {
    return state;
  }
  if (raw == null) return state;

  var parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    return state;
  }
  if (!parsed || typeof parsed !== "object") return state;

  // tasks: keep only well-formed entries (Requirement 8.2).
  if (Array.isArray(parsed.tasks)) {
    state.tasks = parsed.tasks.filter(isValidTaskEntry);
  }

  // quickLinks: keep only well-formed entries (Requirement 8.2).
  if (Array.isArray(parsed.quickLinks)) {
    state.quickLinks = parsed.quickLinks.filter(isValidQuickLinkEntry);
  }

  // name: any string (empty allowed), else reset (Requirement 8.2).
  if (typeof parsed.name === "string") {
    state.name = parsed.name;
  }

  // theme: 'light' or 'dark', else 'light' (Requirement 5.2).
  if (parsed.theme === "light" || parsed.theme === "dark") {
    state.theme = parsed.theme;
  }

  return state;
}

/**
 * Persist the whole state object synchronously with
 * JSON.stringify (Requirements 8.1, 3.7). Storage failures
 * (quota, private mode) are swallowed so the app keeps
 * working in-memory for the session.
 * @param {{tasks: Array, quickLinks: Array, name: string, theme: string}} state
 */
function saveState(state) {
  try {
    var storage = getStorage();
    if (!storage) return;
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    /* in-memory session continues without persistence */
  }
}

/* ------------------------------------------------------------
   3. RENDER
   Rendering functions per section.
   ------------------------------------------------------------ */

/**
 * Zero-pad a number to two digits (helper for the clock).
 * @param {number} n
 * @returns {string}
 */
function pad2(n) {
  return n < 10 ? "0" + n : String(n);
}

/**
 * Format a Date as a 24-hour "HH:MM" clock string
 * (Requirement 1.1).
 * @param {Date} date
 * @returns {string}
 */
function formatClockTime(date) {
  return (
    pad2(date.getHours()) +
    ":" +
    pad2(date.getMinutes()) +
    ":" +
    pad2(date.getSeconds())
  );
}

/**
 * Render the greeting section: clock (HH:MM), date via
 * toLocaleDateString(), and the greeting text composed from
 * the current hour and the stored name (Requirements 1.1,
 * 1.2, 6.1–6.3). Node-safe: no-ops without a document.
 * `now` may be injected for testability.
 * @param {{name: string}} state - shared app state
 * @param {Date} [now]
 * @returns {string} the greeting text rendered
 */
function renderGreeting(state, now) {
  var date = now instanceof Date ? now : new Date();
  var greeting = getGreetingForHour(date.getHours());
  var text = buildGreetingText(greeting, state && state.name);
  if (typeof document !== "undefined") {
    var clockEl = document.getElementById("clock");
    var dateEl = document.getElementById("date");
    var greetingEl = document.getElementById("greeting-text");
    if (clockEl) clockEl.textContent = formatClockTime(date);
    if (dateEl) dateEl.textContent = date.toLocaleDateString();
    if (greetingEl) greetingEl.textContent = text;
  }
  return text;
}

/**
 * Sync the name input's value with the stored name
 * (Requirement 6.2). Node-safe.
 * @param {{name: string}} state
 * @returns {string} the value applied to the input
 */
function renderNameInput(state) {
  var value = state && typeof state.name === "string" ? state.name : "";
  if (typeof document !== "undefined") {
    var input = document.getElementById("name-input");
    if (input) input.value = value;
  }
  return value;
}

/**
 * Render the focus timer display from the component's
 * remaining seconds, via formatClock (Requirements 2.1, 2.2).
 * No-ops under Node (no document). The display element is
 * #timer-display in index.html.
 * @returns {string} the rendered clock text
 */
function renderTimerDisplay() {
  var text = formatClock(timerState.remaining);
  if (typeof document !== "undefined") {
    var el = document.getElementById("timer-display");
    if (el) el.textContent = text;
  }
  return text;
}

/**
 * Render the quick links area from state.quickLinks
 * (Requirement 4.3). Each link is an `<a>` styled as a button
 * with target="_blank" and rel="noopener noreferrer"
 * (Requirement 4.2 + security default), plus a remove
 * control (Requirement 4.4). Node-safe: no-ops without a
 * document. The container is #link-area in index.html.
 * @param {Array<{id: string, label: string, url: string}>} quickLinks
 * @param {{quickLinks: Array, name: string, theme: string, tasks: Array}} [state]
 *   shared app state; the remove handler mutates and persists it
 * @returns {number} the number of links rendered
 */
function renderQuickLinks(quickLinks, state) {
  var count = Array.isArray(quickLinks) ? quickLinks.length : 0;
  if (typeof document === "undefined") return count;
  var area = document.getElementById("link-area");
  if (!area) return count;

  area.innerHTML = "";

  if (count === 0) {
    var empty = document.createElement("p");
    empty.className = "link-area-empty";
    empty.textContent = "No quick links yet.";
    area.appendChild(empty);
    return count;
  }

  quickLinks.forEach(function (link) {
    var item = document.createElement("div");
    item.className = "link-item";
    item.dataset.linkId = link.id;

    var anchor = document.createElement("a");
    anchor.className = "link-button";
    anchor.href = link.url;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    anchor.textContent = link.label;

    var remove = document.createElement("button");
    remove.type = "button";
    remove.className = "link-remove";
    remove.setAttribute("aria-label", 'Remove link "' + link.label + '"');
    remove.textContent = "\u00D7";
    remove.addEventListener("click", function () {
      handleRemoveQuickLink(link.id, state);
    });

    item.appendChild(anchor);
    item.appendChild(remove);
    area.appendChild(item);
  });

  return count;
}

/* ------------------------------------------------------------
   3a. TO-DO LIST RENDER (Task 5.3)
   ------------------------------------------------------------ */

/**
 * Handle for the pending task-status auto-clear timeout, so a
 * new status message replaces the previous timer instead of
 * stacking them.
 */
var taskStatusTimeout = null;

/**
 * Show an inline status message in the to-do section
 * (Requirement 7.2). Empty text hides the message immediately;
 * non-empty text auto-clears after 4 seconds so the message
 * never lingers after a subsequent successful action
 * (successful actions also clear it explicitly).
 * Node-safe: without a document only the text is returned.
 * @param {string} message
 * @returns {string} the message shown
 */
function showTaskStatus(message) {
  var text = typeof message === "string" ? message : "";
  if (taskStatusTimeout != null) {
    clearTimeout(taskStatusTimeout);
    taskStatusTimeout = null;
  }
  if (typeof document !== "undefined") {
    var status = document.getElementById("task-status");
    if (status) status.textContent = text;
  }
  if (text !== "" && typeof setTimeout === "function") {
    taskStatusTimeout = setTimeout(function () {
      taskStatusTimeout = null;
      if (typeof document !== "undefined") {
        var el = document.getElementById("task-status");
        if (el) el.textContent = "";
      }
    }, 4000);
  }
  return text;
}

/**
 * Find a task by id in the shared state's tasks array.
 * @param {Array<{id: string, label: string, done: boolean}>} tasks
 * @param {string} id
 * @returns {Object|null} the task, or null when absent
 */
function findTaskById(tasks, id) {
  if (!Array.isArray(tasks)) return null;
  for (var i = 0; i < tasks.length; i++) {
    if (tasks[i] && tasks[i].id === id) return tasks[i];
  }
  return null;
}

/**
 * Build one task row (<li class="task-item">, plus the 'done'
 * class for strikethrough — Requirement 3.3) with:
 *   - a label span (double-click or Edit enters inline edit),
 *   - a toggle-done checkbox (Requirement 3.3),
 *   - an Edit and a Delete button (Requirements 3.2, 3.4).
 * The buttons carry data-action / data-task-id so a single
 * delegated listener on #task-list dispatches them.
 * @param {{id: string, label: string, done: boolean}} task
 * @param {{tasks: Array, name: string, theme: string, quickLinks: Array}} state
 * @returns {HTMLLIElement}
 */
function buildTaskRow(task, state) {
  var li = document.createElement("li");
  li.className = "task-item" + (task.done ? " done" : "");
  li.dataset.taskId = task.id;

  var toggle = document.createElement("input");
  toggle.type = "checkbox";
  toggle.className = "task-toggle";
  toggle.checked = !!task.done;
  toggle.setAttribute("aria-label", 'Mark "' + task.label + '" done');
  toggle.dataset.action = "toggle";

  var label = document.createElement("span");
  label.className = "task-label";
  label.textContent = task.label;
  label.title = "Double-click to edit";
  label.addEventListener("dblclick", function () {
    startTaskEdit(li, task, state);
  });

  var edit = document.createElement("button");
  edit.type = "button";
  edit.className = "task-edit";
  edit.textContent = "Edit";
  edit.dataset.action = "edit";

  var remove = document.createElement("button");
  remove.type = "button";
  remove.className = "task-delete";
  remove.textContent = "\u00D7";
  remove.setAttribute("aria-label", 'Delete task "' + task.label + '"');
  remove.dataset.action = "delete";

  li.appendChild(toggle);
  li.appendChild(label);
  li.appendChild(edit);
  li.appendChild(remove);
  return li;
}

/**
 * Render the task list from state.tasks in saved array order
 * (Requirement 3.6). Node-safe: without a document only the
 * count is returned. The container is #task-list in
 * index.html.
 * @param {Array<{id: string, label: string, done: boolean}>} tasks
 * @param {{tasks: Array, name: string, theme: string, quickLinks: Array}} state
 * @returns {number} the number of tasks rendered
 */
function renderTasks(tasks, state) {
  var count = Array.isArray(tasks) ? tasks.length : 0;
  if (typeof document === "undefined") return count;
  var list = document.getElementById("task-list");
  if (!list) return count;

  list.innerHTML = "";

  if (count === 0) {
    var empty = document.createElement("li");
    empty.className = "task-empty";
    empty.textContent = "No tasks yet. Add one above!";
    list.appendChild(empty);
    return count;
  }

  tasks.forEach(function (task) {
    list.appendChild(buildTaskRow(task, state));
  });

  return count;
}

/* ------------------------------------------------------------
   4b. TO-DO LIST EVENTS (Task 5.3)
   ------------------------------------------------------------ */

/**
 * Add a task from the form input (Requirements 3.1, 3.5, 7.1,
 * 7.2): reject empty/whitespace-only labels and duplicates
 * (case-insensitive, trimmed); on duplicate show the inline
 * "Task already exists" message; on success append
 * { id: generateId(), label: trimmed, done: false }, persist
 * synchronously via saveState (Requirement 3.7), clear the
 * input and status, and re-render.
 * @param {{tasks: Array, name: string, theme: string, quickLinks: Array}} state
 * @returns {{ok: boolean, message: string, task: Object|null}}
 */
function handleAddTask(state) {
  var result = { ok: false, message: "", task: null };
  var input =
    typeof document !== "undefined"
      ? document.getElementById("task-input")
      : null;
  var value = input ? input.value : "";

  if (!Array.isArray(state.tasks)) state.tasks = [];

  if (!isValidTaskLabel(value)) {
    result.message = "Task label cannot be empty.";
    showTaskStatus(result.message);
    return result;
  }

  var trimmed = value.trim();
  if (isDuplicateLabel(trimmed, state.tasks)) {
    result.message = "Task already exists";
    showTaskStatus(result.message);
    return result;
  }

  var task = { id: generateId(), label: trimmed, done: false };
  state.tasks.push(task);
  saveState(state); // synchronous persist (Requirement 3.7)
  result.ok = true;
  result.task = task;

  if (input) input.value = "";
  showTaskStatus("");
  renderTasks(state.tasks, state);
  return result;
}

/**
 * Toggle a task's done flag (Requirement 3.3): flip done,
 * persist via saveState, re-render so the row gains/loses the
 * 'done' strikethrough class.
 * @param {string} id
 * @param {{tasks: Array, name: string, theme: string, quickLinks: Array}} state
 * @returns {Object|null} the updated task
 */
function handleToggleTask(id, state) {
  var task = findTaskById(state.tasks, id);
  if (!task) return null;
  task.done = !task.done;
  saveState(state);
  showTaskStatus("");
  renderTasks(state.tasks, state);
  return task;
}

/**
 * Delete a task by id (Requirement 3.4): remove from the state
 * array, persist via saveState, re-render.
 * @param {string} id
 * @param {{tasks: Array, name: string, theme: string, quickLinks: Array}} state
 * @returns {number} tasks remaining after deletion
 */
function handleDeleteTask(id, state) {
  state.tasks = state.tasks.filter(function (task) {
    return task && task.id !== id;
  });
  saveState(state);
  showTaskStatus("");
  renderTasks(state.tasks, state);
  return state.tasks.length;
}

/**
 * Rename a task in place (Requirement 3.2): validate with
 * isValidTaskLabel and duplicate-check excluding the task
 * itself (isDuplicateLabel with excludeId), update the label,
 * persist via saveState, re-render.
 * @param {string} id
 * @param {string} newLabel
 * @param {{tasks: Array, name: string, theme: string, quickLinks: Array}} state
 * @returns {{ok: boolean, message: string}}
 */
function handleSaveTaskEdit(id, newLabel, state) {
  var result = { ok: false, message: "" };
  var task = findTaskById(state.tasks, id);
  if (!task) {
    result.message = "Task no longer exists.";
    showTaskStatus(result.message);
    return result;
  }

  if (!isValidTaskLabel(newLabel)) {
    result.message = "Task label cannot be empty.";
    showTaskStatus(result.message);
    return result;
  }

  var trimmed = newLabel.trim();
  if (isDuplicateLabel(trimmed, state.tasks, id)) {
    result.message = "Task already exists";
    showTaskStatus(result.message);
    return result;
  }

  task.label = trimmed;
  saveState(state);
  result.ok = true;
  showTaskStatus("");
  renderTasks(state.tasks, state);
  return result;
}

/**
 * Enter inline-edit mode on a task row (Requirement 3.2):
 * replace the label span with a text input pre-filled with
 * the current label, plus Save and Cancel controls. Enter
 * saves, Escape cancels. Duplicate/empty results surface via
 * the inline status while keeping the row in edit mode.
 * @param {HTMLLIElement} li - the task row element
 * @param {{id: string, label: string, done: boolean}} task
 * @param {{tasks: Array, name: string, theme: string, quickLinks: Array}} state
 */
function startTaskEdit(li, task, state) {
  if (!li || li.querySelector(".task-edit-input")) return; // already editing

  var labelEl = li.querySelector(".task-label");
  if (!labelEl) return;

  var input = document.createElement("input");
  input.type = "text";
  input.className = "task-edit-input";
  input.value = task.label;
  input.setAttribute("aria-label", "Edit task label");

  var save = document.createElement("button");
  save.type = "button";
  save.className = "task-edit-save";
  save.textContent = "Save";

  var cancel = document.createElement("button");
  cancel.type = "button";
  cancel.className = "task-edit-cancel";
  cancel.textContent = "Cancel";

  function finishEdit() {
    renderTasks(state.tasks, state); // restore the row from state
  }

  function commit() {
    var outcome = handleSaveTaskEdit(task.id, input.value, state);
    if (!outcome.ok) {
      input.focus(); // stay in edit mode on failure
    }
  }

  save.addEventListener("click", commit);
  cancel.addEventListener("click", function () {
    showTaskStatus("");
    finishEdit();
  });
  input.addEventListener("keydown", function (event) {
    if (event.key === "Enter" || event.keyCode === 13) {
      event.preventDefault();
      commit();
    } else if (event.key === "Escape" || event.keyCode === 27) {
      event.preventDefault();
      showTaskStatus("");
      finishEdit();
    }
  });

  labelEl.parentNode.replaceChild(input, labelEl);
  // Place Save/Cancel where the old Edit button sat.
  var editBtn = li.querySelector(".task-edit");
  if (editBtn) {
    editBtn.parentNode.insertBefore(save, editBtn);
    editBtn.parentNode.insertBefore(cancel, editBtn);
    editBtn.style.display = "none";
  }

  input.focus();
  // Select the text so quick overwriting is possible.
  if (typeof input.select === "function") input.select();
}

/**
 * Initialize the To-Do List component (Task 6.2 calls this on
 * DOMContentLoaded with the shared state object): render the
 * saved tasks in array order (Requirement 3.6), bind the add
 * form submit, and delegate row actions (toggle/edit/delete)
 * on #task-list. Node-safe: no-ops without a document.
 * @param {{tasks: Array, name: string, theme: string, quickLinks: Array}} state
 */
function initTodoComponent(state) {
  if (typeof document === "undefined") return;
  var local = state || loadState();
  if (!Array.isArray(local.tasks)) local.tasks = [];

  renderTasks(local.tasks, local);

  var form = document.getElementById("task-form");
  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      handleAddTask(local);
    });
  }

  var list = document.getElementById("task-list");
  if (list) {
    list.addEventListener("click", function (event) {
      var target = event.target;
      if (!target || !target.dataset) return;
      var action = target.dataset.action;
      var row = target.closest ? target.closest(".task-item") : null;
      if (!row) return;
      var id = row.dataset.taskId;
      if (action === "toggle") {
        handleToggleTask(id, local);
      } else if (action === "edit") {
        var task = findTaskById(local.tasks, id);
        if (task) startTaskEdit(row, task, local);
      } else if (action === "delete") {
        handleDeleteTask(id, local);
      }
    });
  }
}

/**
 * Show an inline status message in the quick links section
 * (Requirement 4.1). Empty text hides the message. The
 * element is #link-status in index.html.
 * @param {string} message
 * @returns {string} the message shown
 */
function showLinkStatus(message) {
  var text = typeof message === "string" ? message : "";
  if (typeof document !== "undefined") {
    var status = document.getElementById("link-status");
    if (status) status.textContent = text;
  }
  return text;
}

/* ------------------------------------------------------------
   4. EVENTS + INIT
   Component state, event handlers and init functions.
   ------------------------------------------------------------ */

/**
 * Focus timer component state. Not persisted across
 * sessions — a fresh page load always starts at 25:00
 * (Requirements 2.1, 2.3, 2.4, 2.5).
 *   remaining: seconds left, init 1500 (25:00)
 *   running:   whether the countdown is active
 *   intervalId: setInterval handle while running
 */
var timerState = {
  remaining: 1500,
  running: false,
  intervalId: null,
};

/**
 * Clear the running interval (if any) and mark the timer
 * stopped. Safe to call repeatedly.
 */
function stopTimerInterval() {
  if (timerState.intervalId != null) {
    clearInterval(timerState.intervalId);
    timerState.intervalId = null;
  }
  timerState.running = false;
}

/**
 * Start the countdown: setInterval every 1000 ms, each tick
 * applies nextTick to remaining and re-renders the display.
 * When the countdown reaches 0 the interval is cleared and
 * the timer auto-stops (Requirements 2.2, 2.5). Starting an
 * already-running timer is a no-op.
 */
function startTimer() {
  if (timerState.running) return;
  if (timerState.remaining <= 0) return; // already at 00:00
  timerState.running = true;
  timerState.intervalId = setInterval(function () {
    timerState.remaining = nextTick(timerState.remaining);
    renderTimerDisplay();
    if (timerState.remaining <= 0) {
      stopTimerInterval(); // auto-stop at 00:00 (Requirement 2.5)
    }
  }, 1000);
}

/**
 * Stop the countdown, clearing the interval but retaining
 * the remaining seconds so Start resumes where it left off
 * (Requirement 2.3).
 */
function stopTimer() {
  stopTimerInterval();
}

/**
 * Reset: clear the interval, restore remaining to 1500
 * seconds (25:00) and re-render the display
 * (Requirement 2.4).
 */
function resetTimer() {
  stopTimerInterval();
  timerState.remaining = 1500;
  renderTimerDisplay();
}

/**
 * Initialize the focus timer component: reset state to
 * 25:00, render the initial display, and bind the
 * start/stop/reset buttons. Exposed as
 * Dashboard.initTimerComponent() for the DOMContentLoaded
 * init sequence (Task 6.2). Node-safe: no-ops without a
 * document.
 */
function initTimerComponent() {
  timerState.remaining = 1500;
  stopTimerInterval();
  renderTimerDisplay();
  if (typeof document === "undefined") return;
  var startBtn = document.getElementById("timer-start");
  var stopBtn = document.getElementById("timer-stop");
  var resetBtn = document.getElementById("timer-reset");
  if (startBtn) startBtn.addEventListener("click", startTimer);
  if (stopBtn) stopBtn.addEventListener("click", stopTimer);
  if (resetBtn) resetBtn.addEventListener("click", resetTimer);
}

/* ------------------------------------------------------------
   4b. GREETING + NAME COMPONENT (Task 5.1)
   Renders clock/date/greeting from new Date() on a
   1-second interval and manages the stored name: save trims
   the input and persists via saveState, an empty value
   clears the name (Requirements 1.1, 1.2, 6.1–6.3).
   ------------------------------------------------------------ */

/** Interval handle for the 1-second clock tick (Requirement 1.1). */
var greetingClockInterval = null;

/**
 * Stop the greeting clock interval. Restart-safe.
 */
function stopGreetingClock() {
  if (greetingClockInterval != null) {
    clearInterval(greetingClockInterval);
    greetingClockInterval = null;
  }
}

/**
 * Start the 1-second clock interval: renders once
 * immediately, then re-renders the clock/date/greeting
 * every 1000 ms from `new Date()` (Requirement 1.1).
 * @param {{name: string}} state - shared app state
 */
function startGreetingClock(state) {
  if (typeof document === "undefined") return;
  stopGreetingClock();
  renderGreeting(state);
  greetingClockInterval = setInterval(function () {
    renderGreeting(state);
  }, 1000);
}

/**
 * Commit a name value: trim it, write it to state.name
 * (empty string clears the stored name, Requirement 6.3),
 * persist via saveState, and re-render the input and the
 * greeting (Requirements 6.1, 6.2, 8.1).
 * @param {string} rawValue - the input's value
 * @param {{name: string}} state - shared app state
 * @returns {string} the trimmed name now stored
 */
function commitName(rawValue, state) {
  var trimmed = typeof rawValue === "string" ? rawValue.trim() : "";
  state.name = trimmed;
  saveState(state);
  renderNameInput(state);
  renderGreeting(state);
  return trimmed;
}

/**
 * Bind the name form (#name-form): submit saves the trimmed
 * name; the Clear button (#name-clear) clears it. Node-safe:
 * no-ops without a document.
 * @param {{name: string}} state - shared app state
 */
function bindGreetingEvents(state) {
  if (typeof document === "undefined") return;

  var form = document.getElementById("name-form");
  var clearBtn = document.getElementById("name-clear");

  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var input = document.getElementById("name-input");
      commitName(input ? input.value : "", state);
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener("click", function () {
      commitName("", state);
    });
  }
}

/**
 * Initialize the greeting and name component (Task 6.2
 * calls this on DOMContentLoaded with the shared state
 * object): render the initial clock/date/greeting and the
 * name input, bind the save/clear handlers, and start the
 * 1-second clock. Node-safe: no-ops without a document.
 * @param {{name: string}} state - shared app state
 */
function initGreetingComponent(state) {
  if (typeof document === "undefined") return;
  renderGreeting(state);
  renderNameInput(state);
  bindGreetingEvents(state);
  startGreetingClock(state);
}

/* ------------------------------------------------------------
   4a. THEME TOGGLE COMPONENT (Task 5.5)
   Pure value flip + DOM wiring. The toggle flips the current
   theme, applies it via applyTheme (which updates
   document.documentElement.dataset.theme), and persists the
   whole state through saveState (Requirements 5.1, 5.3).
   ------------------------------------------------------------ */

/**
 * Pure flip: given the current theme, return the other one.
 * Anything other than 'dark' is treated as 'light', so the
 * first toggle from an unknown state always lands on dark
 * (Requirement 5.1).
 * @param {string} theme - current theme, 'light' or 'dark'
 * @returns {string} the opposite theme
 */
function toggleThemeValue(theme) {
  return theme === "dark" ? "light" : "dark";
}

/**
 * Core toggle behavior, decoupled from the DOM so tests can
 * drive it: flips state.theme, applies it to <html> via
 * applyTheme, and persists via saveState (Requirements 5.1,
 * 5.3). Safe under Node: applyTheme no-ops without a document
 * and saveState no-ops without storage.
 * @param {{theme: string}} state - shared app state object
 * @returns {string} the theme now in effect
 */
function toggleTheme(state) {
  var next = toggleThemeValue(state && state.theme);
  if (state) state.theme = next;
  applyTheme(next);
  if (state) saveState(state);
  return next;
}

/**
 * Wire the theme toggle button (Task 6.2 calls this on
 * DOMContentLoaded with the shared state object). Clicking
 * #theme-toggle toggles the theme; the button's label tracks
 * the current mode (moon in light, sun in dark). No-ops
 * gracefully when the button or document is missing (Node).
 * @param {{theme: string}} state - shared app state object
 */
function initThemeToggle(state) {
  if (typeof document === "undefined") return;
  var button = document.getElementById("theme-toggle");
  if (!button) return;

  function updateButtonLabel(theme) {
    button.textContent = theme === "dark" ? "☀️ Light" : "🌙 Dark";
  }

  // Reflect the initial (bootstrap-applied) theme in the label.
  updateButtonLabel(state && state.theme === "dark" ? "dark" : "light");

  button.addEventListener("click", function () {
    var next = toggleTheme(state);
    updateButtonLabel(next);
  });
}

/**
 * Add a quick link from the form inputs (Requirement 4.1):
 * validate with isValidQuickLink (label non-empty; URL
 * normalizes to http:// or https://), on invalid show an
 * inline status message and add nothing; on success append
 * { id: generateId(), label, url: normalizeUrl(url) }, persist
 * via saveState, and re-render (Requirement 4.1).
 * @param {{quickLinks: Array, name: string, theme: string, tasks: Array}} state
 *   shared app state object
 * @returns {{ok: boolean, message: string, link: Object|null}}
 */
function handleAddQuickLink(state) {
  var result = { ok: false, message: "", link: null };
  var labelInput =
    typeof document !== "undefined"
      ? document.getElementById("link-label-input")
      : null;
  var urlInput =
    typeof document !== "undefined"
      ? document.getElementById("link-url-input")
      : null;

  var label = labelInput ? labelInput.value : "";
  var url = urlInput ? urlInput.value : "";

  if (!Array.isArray(state.quickLinks)) state.quickLinks = [];

  if (!isValidQuickLink(label, url)) {
    result.message = "Enter a label and a valid URL (e.g. example.com).";
    showLinkStatus(result.message);
    return result;
  }

  var link = {
    id: generateId(),
    label: label.trim(),
    url: normalizeUrl(url),
  };
  state.quickLinks.push(link);
  saveState(state);
  result.ok = true;
  result.link = link;

  if (labelInput) labelInput.value = "";
  if (urlInput) urlInput.value = "";
  showLinkStatus("");
  renderQuickLinks(state.quickLinks, state);
  return result;
}

/**
 * Remove a quick link by id (Requirement 4.4): delete from the
 * state array, persist via saveState, re-render. Falls back to
 * loadState() when no shared state object was provided (so
 * the control also works standalone).
 * @param {string} id - the link's id
 * @param {{quickLinks: Array, name: string, theme: string, tasks: Array}} [state]
 *   shared app state object
 * @returns {number} links remaining after removal
 */
function handleRemoveQuickLink(id, state) {
  var local = state;
  if (!local) local = loadState();
  local.quickLinks = local.quickLinks.filter(function (link) {
    return link.id !== id;
  });
  saveState(local);
  renderQuickLinks(local.quickLinks, local);
  return local.quickLinks.length;
}

/**
 * Initialize the Quick Links component (Task 6.2 calls this
 * on DOMContentLoaded with the shared state object): render
 * saved links from state (Requirement 4.3) and bind the add
 * form submit. Node-safe: no-ops without a document.
 * @param {{quickLinks: Array, name: string, theme: string, tasks: Array}} state
 */
function initQuickLinksComponent(state) {
  if (typeof document === "undefined") return;
  var local = state || loadState();
  renderQuickLinks(local.quickLinks, local);

  var form = document.getElementById("link-form");
  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      handleAddQuickLink(local);
    });
  }
}

// Namespace: pure helpers (and later the store API) attach here.
// Under Node (tests) there is no `window`, so fall back to globalThis.
var DASH_ROOT = typeof window !== "undefined" ? window : globalThis;
DASH_ROOT.Dashboard = DASH_ROOT.Dashboard || {};
DASH_ROOT.Dashboard.getGreetingForHour = getGreetingForHour;
DASH_ROOT.Dashboard.buildGreetingText = buildGreetingText;
// Theme application (Task 4.2) — reused by the toggle handler (Task 5.5).
DASH_ROOT.Dashboard.applyTheme = applyTheme;
// Timer math helpers (Task 2.2).
DASH_ROOT.Dashboard.formatClock = formatClock;
DASH_ROOT.Dashboard.nextTick = nextTick;
// Focus timer component (Task 5.2).
DASH_ROOT.Dashboard.renderTimerDisplay = renderTimerDisplay;
DASH_ROOT.Dashboard.startTimer = startTimer;
DASH_ROOT.Dashboard.stopTimer = stopTimer;
DASH_ROOT.Dashboard.resetTimer = resetTimer;
DASH_ROOT.Dashboard.initTimerComponent = initTimerComponent;
DASH_ROOT.Dashboard.timerState = timerState;
// Greeting + name component (Task 5.1) — init is called by Task 6.2.
DASH_ROOT.Dashboard.formatClockTime = formatClockTime;
DASH_ROOT.Dashboard.renderGreeting = renderGreeting;
DASH_ROOT.Dashboard.renderNameInput = renderNameInput;
DASH_ROOT.Dashboard.startGreetingClock = startGreetingClock;
DASH_ROOT.Dashboard.stopGreetingClock = stopGreetingClock;
DASH_ROOT.Dashboard.commitName = commitName;
DASH_ROOT.Dashboard.bindGreetingEvents = bindGreetingEvents;
DASH_ROOT.Dashboard.initGreetingComponent = initGreetingComponent;
// Validation + duplicate detection helpers (Task 2.3).
DASH_ROOT.Dashboard.normalizeLabel = normalizeLabel;
DASH_ROOT.Dashboard.isDuplicateLabel = isDuplicateLabel;
DASH_ROOT.Dashboard.isValidTaskLabel = isValidTaskLabel;
DASH_ROOT.Dashboard.isValidQuickLink = isValidQuickLink;
DASH_ROOT.Dashboard.normalizeUrl = normalizeUrl;
// Store API (Task 4.1).
DASH_ROOT.Dashboard.generateId = generateId;
DASH_ROOT.Dashboard.defaultState = defaultState;
DASH_ROOT.Dashboard.loadState = loadState;
DASH_ROOT.Dashboard.saveState = saveState;
DASH_ROOT.Dashboard.STORAGE_KEY = STORAGE_KEY;
// Theme toggle component (Task 5.5) — init is called by Task 6.2.
DASH_ROOT.Dashboard.toggleThemeValue = toggleThemeValue;
DASH_ROOT.Dashboard.toggleTheme = toggleTheme;
DASH_ROOT.Dashboard.initThemeToggle = initThemeToggle;
// Quick links component (Task 5.4) — init is called by Task 6.2.
DASH_ROOT.Dashboard.renderQuickLinks = renderQuickLinks;
DASH_ROOT.Dashboard.showLinkStatus = showLinkStatus;
DASH_ROOT.Dashboard.handleAddQuickLink = handleAddQuickLink;
DASH_ROOT.Dashboard.handleRemoveQuickLink = handleRemoveQuickLink;
DASH_ROOT.Dashboard.initQuickLinksComponent = initQuickLinksComponent;
// To-Do List component (Task 5.3) — init is called by Task 6.2.
DASH_ROOT.Dashboard.renderTasks = renderTasks;
DASH_ROOT.Dashboard.buildTaskRow = buildTaskRow;
DASH_ROOT.Dashboard.showTaskStatus = showTaskStatus;
DASH_ROOT.Dashboard.findTaskById = findTaskById;
DASH_ROOT.Dashboard.handleAddTask = handleAddTask;
DASH_ROOT.Dashboard.handleToggleTask = handleToggleTask;
DASH_ROOT.Dashboard.handleDeleteTask = handleDeleteTask;
DASH_ROOT.Dashboard.handleSaveTaskEdit = handleSaveTaskEdit;
DASH_ROOT.Dashboard.startTaskEdit = startTaskEdit;
DASH_ROOT.Dashboard.initTodoComponent = initTodoComponent;

// Node export guard: lets tests require this file and read the
// same functions the browser gets via window.Dashboard.
if (typeof module !== "undefined" && module.exports) {
  module.exports = DASH_ROOT.Dashboard;
}

/* ------------------------------------------------------------
   5. BOOTSTRAP INVOCATION (Task 4.2)
   Runs at the end of deferred-script evaluation, after the
   store's `var` initializers, but still before first paint, so
   the saved theme is applied with no flash (Requirements 5.1,
   5.2). Guarded so the file still loads under Node.
   ------------------------------------------------------------ */
if (typeof document !== "undefined") {
  applyTheme(readStoredTheme());
}

/* ------------------------------------------------------------
   6. INIT SEQUENCE (Task 6.2, Requirements 9.1, 9.2, 8.1)
   One shared state object created via loadState() and passed
   to every component init so all mutation paths persist
   through saveState on the same object and re-render the
   affected section. The stored theme was already applied by
   the bootstrap above (before first paint); the toggle's
   button label reflects it here.
   ------------------------------------------------------------ */

/**
 * Full init: create the shared state (loadState, Requirement
 * 8.1), then init each component with that same object so
 * every handler mutates and persists one state:
 *   - theme toggle (button label reflects the bootstrap-
 *     applied theme, Requirements 5.1, 5.2),
 *   - greeting + name (renders clock/date/greeting/name,
 *     binds save/clear, starts the 1s clock),
 *   - focus timer (renders 25:00, binds start/stop/reset),
 *   - to-do list (renders saved tasks in array order,
 *     Requirement 3.6, binds add form + delegated actions),
 *   - quick links (renders saved links, Requirement 4.3,
 *     binds the add form).
 * Re-entrant: guarded by a flag so a late duplicate
 * DOMContentLoaded/readystatechange cannot double-bind.
 * @returns {Object} the shared state object, or null under Node
 */
function initApp() {
  if (typeof document === "undefined") return null;
  if (initApp.done) return initApp.state;
  initApp.done = true;

  var state = loadState(); // shared state (Requirement 8.1)
  initApp.state = state;

  initThemeToggle(state); // theme button label + click handler
  initGreetingComponent(state); // clock/date/greeting + name
  initTimerComponent(); // 25:00 display + start/stop/reset
  initTodoComponent(state); // saved tasks in order + handlers
  initQuickLinksComponent(state); // saved links + add form

  return state;
}

// Expose for tests / manual re-init.
DASH_ROOT.Dashboard.initApp = initApp;

// Single DOMContentLoaded wiring. The script is deferred, so at
// evaluation time the document is fully parsed: if it is not
// interactive/complete yet, wait for DOMContentLoaded; otherwise
// run immediately (readiness fallback).
if (typeof document !== "undefined") {
  if (
    document.readyState === "interactive" ||
    document.readyState === "complete"
  ) {
    initApp();
  } else {
    document.addEventListener("DOMContentLoaded", initApp);
  }
}



# Decision Log

A chronological record of architectural and design decisions made during development.

---

## 2026-03-25 — Use Vanilla HTML/CSS/JS (no framework)

**Decision:** Build with plain HTML, CSS, and JavaScript. No React, Vue, or build tooling.

**Rationale:**

- Calculator logic is self-contained — no component hierarchy or state management complexity needed.
- Zero setup: users can open `index.html` directly in a browser without `npm install` or a dev server.
- Easier to audit, modify, and share as a standalone file.

**Trade-offs:** Manual DOM updates instead of reactive bindings; acceptable for this scope.

---

## 2026-03-25 — Use Chart.js via CDN for charts

**Decision:** Load Chart.js from a CDN `<script>` tag rather than bundling it.

**Rationale:**

- Keeps the project dependency-free (no `package.json`, no `node_modules`).
- Chart.js is a well-maintained library with good canvas-based charting out of the box.
- CDN load is cached by browsers across sites.

**Trade-offs:** Requires internet connection on first load for charts; offline fallback not implemented.

---

## 2026-03-25 — Separate `calculator.js` and `charts.js`

**Decision:** Split calculation logic from chart rendering into two separate JS files.

**Rationale:**

- `calculator.js` can be tested independently of the DOM/canvas.
- Chart rendering can be swapped out without touching core math.
- Keeps each file focused and readable.

---

## 2026-03-25 — Prepayment reduces tenure (not EMI) by default

**Decision:** When a prepayment is applied, the remaining tenure shrinks while the EMI stays constant (rather than reducing EMI and keeping tenure fixed).

**Rationale:**

- Reducing tenure saves more interest overall — the financially optimal choice.
- Most borrowers want to see how much faster they can pay off the loan.
- A toggle to switch modes can be added as a future enhancement.

---

## 2026-03-25 — Currency formatted as Indian Rupees (₹)

**Decision:** All monetary values displayed with ₹ symbol and Indian number formatting (lakhs/crores grouping via `en-IN` locale).

**Rationale:**

- Home loans in India are the primary use-case.
- `Intl.NumberFormat('en-IN')` handles grouping natively in modern browsers.

---

## 2026-03-25 — Production hosting on GitHub Pages (free tier)

**Decision:** Publish the static app using GitHub Pages with the default github.io domain and branch-based deployment from `main`.

**Rationale:**

- Zero hosting cost and no additional platform account required.
- Matches project architecture (pure static HTML/CSS/JS, no backend or build step).
- Keeps release flow simple: push to `main`, then GitHub Pages serves latest version.

**Trade-offs:** Limited control over advanced response headers and no built-in runtime monitoring in v1.

---

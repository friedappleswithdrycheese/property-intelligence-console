# Property Intelligence Console — Demonstration

A full-scale, interactive demonstration of a **property-tax (UIPT) intelligence layer**: one
immutable, append-only, audit-logged record per property as the single source of truth, powering
reconciliation, self-assessment validation, collection, analytics, reporting, and assistive
decisions.

> **Demonstration on representative sample data.** The capability and logic are real; the data is
> generated and labelled as sample throughout. Not a production system and not connected to any
> live government data. The applied rate used for recoverable estimates is **illustrative** — a
> pilot applies the department's own notified rates on its own data.

## Run it

```bash
npm install
npm run dev          # local dev server (http://localhost:5173)
```

## Run it offline (meeting-safe)

The build produces a static bundle with **no runtime CDN and no network calls**. All data is
generated in-app from a deterministic seed.

```bash
npm run build        # outputs static files to dist/
npm run preview      # serves dist/ locally with no internet required
```

`dist/` can also be opened from any static file host. Fonts use the local system humanist-sans and
monospace stacks, so nothing is fetched at runtime.

## Where to look

- **Overview** — KPIs, collection vs target, leakage by cause, recommended actions.
- **Property Explorer → Property 360** — source-tagged fields + the signature **immutable ledger**
  (hash-chained, with "Verify chain").
- **Reconciliation / Self-Assessment / Collection** — the operational worklists.
- **Analytics / Reporting** — leadership views (Reporting has a sample CSV/print export).
- **Architecture** — the pipeline, data lineage, and the formulas in plain language.
- **Imagery** — advanced, later-phase module (clearly badged; illustrative shapes, fully offline).
- **Guided tour** (top bar) — walks the full narrative end-to-end.
- **Method** (top bar) — every formula and the illustrative DC-rate table.

## Stack

React 18 · TypeScript · Vite · Tailwind CSS · React Router · Zustand · Recharts · lucide-react.
No backend. Data: ~2,810 deterministically seeded properties for one illustrative Lahore zone,
plus 10 curated "hero" properties. See `src/data/` for the generator and methods.

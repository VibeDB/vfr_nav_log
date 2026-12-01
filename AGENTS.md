# AGENTS.md

Contributor and agent notes for **v1.0.0.0** (package version `1.0.0`). Read this before editing. Product history is in [CHANGELOG.md](CHANGELOG.md).

A client-only French VFR navigation log (Vite + React + TypeScript). No backend and no accounts. The flight is stored in `localStorage`. It is a planning aid, not a certified navigation tool.

## Stack

- Vite, React 19, TypeScript (`strict` in `tsconfig.json`)
- Vitest (`tests/**/*.test.ts`)
- ESLint flat config (`eslint.config.js`) and Prettier
- `npm run build` and `make lint` run `tsc` from the `typescript` package, which is `@typescript/typescript6` (the API typescript-eslint loads)

## Commands

- `make install` — `npm ci`, or `npm install` if there is no lockfile
- `make test` — Vitest
- `make lint` — ESLint, Prettier check, and `tsc --noEmit`
- `npm run dev` — http://localhost:5173/ (Vite `base` is `./`, so the build also works at https://vibedb.github.io/vfr_nav_log/)
- `npm run build` — `tsc --noEmit`, then the production build
- `npm run format` — Prettier write

## Layout

- `src/components/Sheet.tsx` — the printable sheet and the on-sheet editor
- `src/components/EditCell.tsx` — in-place cell editing
- `src/components/I18n.tsx`, `src/lib/i18n.ts`, `src/lib/i18n-context.ts` — French and English
- `src/lib/calc.ts`, `flight.ts`, `layout.ts`, `tabOrder.ts`, `storage.ts`, `units.ts` — logic
- `src/App.tsx` — toolbar and print pages
- `public/` — favicon, PNG icons, Apple touch icon, `site.webmanifest`
- `docs/Log.xlsx` — the original Excel form
- `tests/` — calc, edit, lines, tab order, i18n

## Conventions

- Keep code short. Put calculations and flight edits in `src/lib`, not in the sheet markup.
- Add UI copy to the typed dictionaries in `src/lib/i18n.ts`. French and English must have the same keys. Do not translate text the pilot typed. French is the default.
- Do not change the printed layout, band geometry, or print CSS unless the task asks for it. Bands stay at the Excel height and are never compressed. A flight has 1 to 20 legs.
- Print is always two-up (page 1 beside page 2, then 3 beside 4; a blank form fills an empty right half). Do not add a checkbox for it.
- Do not bring back a Déroutement column, a sample-flight toolbar button, or the long edit-view help paragraph.
- The working branch is `develop`. Small commits. Do not commit `node_modules` or secrets.

## Verification

Before a task is done:

- `make test`
- `make lint`
- `npm run build`
- For a visual change, check a zoomed screenshot of the affected area, including print when the sheet changed, and confirm text is not clipped.
- Read the surrounding code before editing. Do not invent behaviour.

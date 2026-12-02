# AGENTS.md

Contributor and agent notes for the VFR nav log. Read this before editing. History is in [CHANGELOG.md](CHANGELOG.md). Max's requests are logged in [docs/INPUTS.md](docs/INPUTS.md): add a new section there for each version, and do not rewrite older sections.

A client-only app. Vite, React, and TypeScript. No backend and no accounts. The flight is stored in `localStorage` (`vfr_nav_log:flight:v1`). The thing a pilot uses is the on-screen SVG sheet, printed two-up on A4 landscape. It is a planning aid, not a certified navigation tool.

How the work is done is in [LOOP.md](LOOP.md). A new feature starts from [brief-template.md](brief-template.md).

## Stack

- Vite, React 19, TypeScript (`strict` in `tsconfig.json`)
- Vitest (`tests/**/*.test.ts`)
- ESLint flat config (`eslint.config.js`) and Prettier
- `tsc` comes from the `typescript` package, which is `@typescript/typescript6`

## Commands

- `make install` — `npm ci`, or `npm install` if there is no lockfile
- `make test` — Vitest
- `make lint` — ESLint, Prettier check, and `tsc --noEmit`
- `npm run typecheck` — `tsc --noEmit`
- `npm run dev` — http://localhost:5173/
- `npm run build` — `tsc --noEmit`, then Vite. `base` is `./`, so the build works at https://vibedb.github.io/vfr_nav_log/ and at https://vibedb.github.io/vfr_nav_log/develop/
- `npm run format` — Prettier write

## Verification

The harness is `.cursor/skills/verify-vfr-nav-log/`. Read `SKILL.md`, then the feature file. Launch, doctor, drive, and clean up with `verify.mjs`. Proof stays in `artifacts/verify/`.

Before a task is done: `make test`, `make lint`, `npm run typecheck`, and `npm run build`. For a visual change, check a zoomed screenshot, including print when the sheet changed, and confirm text is not clipped.

## Conventions

- Keep code short. Put calculations and flight edits in `src/lib`, not in the sheet markup.
- UI copy goes in `src/lib/i18n.ts`. French and English have the same keys. Do not translate text the pilot typed. French is the default. Do not put a help paragraph in the UI.
- Do not change the printed layout, band geometry, or print CSS unless the task asks for it. Bands stay at the Excel height and are never compressed. A flight has 1 to 20 legs. Print is always two-up. Do not add a checkbox for it.
- Do not bring back a Déroutement column or a sample-flight toolbar button.
- Fuel litres print to one decimal, with a trailing zero dropped.
- A contingency outside 0–100 warns and counts as 0%. A track above 360 is not used for heading or estimated time. A headwind that makes ground speed zero or negative leaves the heading blank.
- `localStorage` is shared by the whole `vibedb.github.io` origin, so the live site and the develop preview see the same saved flight.

## Branches and pull requests

- Feature branch off `develop`. One GitHub issue per pull request. One pull request per issue.
- Fill in the pull request template. CI (`ci`) is green before review. Max merges.
- A release is `develop` merged to `main`. A push to `main` publishes `dist` to the `gh-pages` root and does not delete `develop/`.
- A push to `develop` publishes the same build to `gh-pages/develop/` at https://vibedb.github.io/vfr_nav_log/develop/.
- Do not commit `node_modules`, `dist`, or secrets.

## Project board

The board is https://github.com/orgs/VibeDB/projects/2. Issues and pull requests in this repo are added automatically. A new item lands in Todo. Closing an issue or merging a pull request moves that card to Done. Max moves cards to In Progress and In Review by hand. Agents have no project access, so they do not move cards.

## Lessons

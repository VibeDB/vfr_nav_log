# AGENTS.md

Contributor and agent notes for the VFR nav log. Read this before editing. History is in [CHANGELOG.md](CHANGELOG.md). Admin's requests are logged in [docs/INPUTS.md](docs/INPUTS.md): add a new section there for each version, and do not rewrite older sections.

A client-only app. Vite, React, and TypeScript. No backend and no accounts. The flight is stored in `localStorage` (`vfr_nav_log:flight:v1`). The thing a pilot uses is the on-screen SVG sheet, printed two-up on A4 landscape. It is a planning aid, not a certified navigation tool.

How the work is done is in [LOOP.md](LOOP.md). A new feature starts from [brief-template.md](brief-template.md).

## Stack

- Vite, React 19, TypeScript (`strict` in `tsconfig.json`)
- Vitest (`tests/**/*.test.ts`)
- ESLint flat config (`eslint.config.js`) and Prettier
- The scripts' `tsc` is TypeScript 7 from `@typescript/native`. TypeScript 6 (`typescript`) is only what typescript-eslint loads.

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
- Fuel quantities print to one decimal, including a trailing zero (7.0 L, 4.7 G).
- A contingency outside 0–100 warns and counts as 0%. A track above 360 is not used for heading or estimated time. A headwind that makes ground speed zero or negative leaves the heading blank.
- `localStorage` is shared by the whole `vibedb.github.io` origin, so the live site and the develop preview see the same saved flight.

## Branches and pull requests

- Feature branch off `develop`. One GitHub issue per pull request. One pull request per issue. Open the pull request only after the Admin validates the work in In progress.
- Fill in the pull request template. CI (`ci`) is green before Code Auditor reviews. The Admin merges.
- A release ships from `develop` to `main`. Bump the version in `package.json` and `package-lock.json`, and update `CHANGELOG.md`. Open a pull request from `develop` into `main`. The Admin merges it. Tag `vX.Y.Z` on `main`, then publish a GitHub Release whose notes are that changelog section. A push to `main` publishes `dist` to the `gh-pages` root and does not delete `develop/`.
- Syncs and releases between `develop` and `main`, in either direction, must use "Create a merge commit", never a squash. A feature pull request into `develop` can be squashed.
- A push to `develop` publishes the same build to `gh-pages/develop/` at https://vibedb.github.io/vfr_nav_log/develop/.
- Do not commit `node_modules`, `dist`, or secrets.

## Project board

NavLog RoadMap is https://github.com/orgs/VibeDB/projects/2. Statuses are Backlog, Ready, In progress, In review, and Done. Issues and pull requests are auto-added. A closed issue or a merged pull request moves to Done. The orchestrating bot (VFR Nav Log App) moves the other cards with a project token. Cloud agents have no project access and do not move cards.

An issue created by the coordinator bot (AI chief of staff), or that it asks a dev bot to create, lands in Backlog and stays there. No work starts until the Admin moves it to Ready. A request the Admin makes directly to a dev bot can start immediately: open the issue, branch off `develop`, and set the card to In progress, because those subjects are smaller.

Pick up a Ready card, then set In progress when the feature branch off `develop` is pushed. While it is In progress, the branch stays pushed, screenshots and verification are reported to the Admin, and no pull request is opened. Fixes stay on that branch. After the Admin validates, set In review, open the pull request into `develop`, get CI green, and run the Code Auditor review. The Admin merges, which moves the card to Done.

## Lessons

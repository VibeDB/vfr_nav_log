# VFR nav log verification map

This directory is the maintained source for verifying the user-facing behavior of the VFR nav log. Read the index before driving the app, then use the matching feature file as the recipe.

## Baseline preconditions

- Launch with `node .cursor/skills/verify-vfr-nav-log/verify.mjs launch` so the app is at `http://127.0.0.1:5199/` (or `VERIFY_PORT`). Run `doctor` and require the recorded pid, port, and a 200 response that contains `id="root"`.
- Never drive an instance that was not started by this verification run.
- Start from a new Playwright context with empty storage. French is the default. The sheet is an empty flight with six blank legs and does not contain `LFPN`.

## Driving conventions

- Start every recipe from that baseline. Prefer roles and accessible names over coordinates. The **Importer** button only opens the file picker; choosing a file is `input[type="file"]`.
- Build JSON fixtures with `toFileContent(exampleFlight())` from `src/lib/example.ts` and `src/lib/storage.ts`. Do not seed `localStorage` from the harness.
- Do not remove proof artifacts during cleanup.

## Proof and skip reporting

- Capture the user action and the resulting state, not only the final screen. Mutation proof includes a reload of `localStorage` (`vfr_nav_log:flight:v1`) or the JSON file **Exporter** downloaded. Record the feature id and the entry point with every artifact.
- Report an unreachable path with the attempted command and the unmet precondition. Do not report a skipped entry point as verified through a different path.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph describing the user-visible behavior, then exactly four H2s in order: `Sub-features`, `How to get to it (user POV)`, `Driving it with verify.mjs`, `Gotchas`. Keep implementation details out of the map.

## Features

- [Import and export a flight](./import-export.md) — load a JSON file, keep it across reload, and export it again.
- [Edit legs and calculations](./edit-legs.md) — change distance and track and see heading, time, and fuel update.
- [Add and remove legs](./legs-add-remove.md) — insert, append, and delete legs, including a flight long enough to paginate.
- [Print two-up](./print.md) — the printed sheet pairs pages, with a blank form on an empty right half.
- [Language and warnings](./language-warnings.md) — switch to English, and surface the three input warnings.
- [Undo and redo](./undo-redo.md) — undo and redo the last 15 edits from the keyboard.
- [Route plot](./route-plot.md) — open a dead-reckoning sketch of the route from the Navlog section.

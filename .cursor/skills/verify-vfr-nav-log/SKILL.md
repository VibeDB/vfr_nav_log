---
name: verify-vfr-nav-log
description: Drive the VFR nav log (Vite + React, on-screen sheet and two-up print) with Playwright against a fresh browser context. Use to prove a user-facing change end to end, capture screenshots, and check localStorage or an exported JSON file.
---

# Verify the VFR nav log

The primary surface is the on-screen sheet in the browser. Print is the same flight, shown only under print media, always two pages side by side. French is the default. There is no backend and no account. The flight is stored in `localStorage` under `vfr_nav_log:flight:v1`.

One recorded instance per state file. A second instance needs its own `VERIFY_PORT` and `VERIFY_STATE`. Do not drive a dev server you did not start.

## Launch

From the repo root, with an empty browser context (the script creates one; do not reuse a profile):

```bash
node .cursor/skills/verify-vfr-nav-log/verify.mjs launch
```

This runs `npm run dev -- --host 127.0.0.1 --port 5199 --strictPort` (override the port with `VERIFY_PORT`). It is ready when `GET /` returns 200 and the HTML contains `id="root"`. The pid and URL are written to `artifacts/verify/instance.json`. The server log is `artifacts/verify/dev.log`.

A fresh page shows the title `Log de nav VFR` and an empty flight with as many blank legs as fit on one printed page. It does not show `LFPN`.

## Doctor

```bash
node .cursor/skills/verify-vfr-nav-log/verify.mjs doctor
```

Read-only. It checks that the recorded pid is alive, that `VERIFY_PORT` matches that instance, and that `GET /` is still the nav log shell. Run it before driving whenever the page looks wrong.

## Drive

```bash
node .cursor/skills/verify-vfr-nav-log/verify.mjs drive import-export
```

`import-export` is the scripted journey. Other features in `features/` are driven with the same browser rules; the script refuses an unknown id instead of pretending it ran them.

Use a new Playwright context (no `storageState`). Google Chrome is launched with `channel: 'chrome'`. Accept downloads. Fail if a `window.confirm` appears during import: a fresh flight is pristine, so **Importer** does not ask. A dialog means the profile was not empty.

Stable handles, French default:

- Title: role `heading`, name `Log de nav VFR`.
- **Importer** is `button` name `Importer`. It only opens `input[type="file"]`. Set that input's files; that is the change handler a chosen file uses.
- **Exporter** is `button` name `Exporter`.
- Status line: role `status` (`Importé : …`, `Vol exporté.`).
- Leg distance for leg 1: role `textbox`, name `Branche 1 : distance (Nm)`.
- Leg track: `Branche 1 : RM, route magnétique (°)`.
- TAS: `input[data-tab="top:tas"]`. Contingency: `textbox` name `Contingence (%)`.
- Add a leg: `button` name matching `Ajouter une branche`.
- Insert under leg 1: `button` name `Insérer une branche après la branche 1`.
- Remove leg 1: `button` name `Supprimer la branche 1`.
- Language: `button` name `EN` or `FR` inside `role=group` name `Langue`.
- Warnings: `ul.warnings`.
- Screen sheet: `.screen-sheet .sheet`. Print sheets (only after `emulateMedia({ media: 'print' })`): `.print-pages .sheet`.

The sample file is built at drive time from `src/lib/example.ts` through Vite `ssrLoadModule` and `toFileContent` in `src/lib/storage.ts`. Do not write `localStorage` from the script.

## Evidence

Proof for a journey lives in `artifacts/verify/<feature-id>/` (gitignored). Capture the action and the resulting state. For a mutation, also read `localStorage` after a reload, or the file **Exporter** downloaded. A status string alone is not proof.

`drive import-export` writes:

- `example-flight.json` — the fixture that was chosen in the file input
- `screen.png` — the sheet after import
- `after-reload.png` — the same flight after reload
- `localStorage-before-reload.json` and `localStorage-after-reload.json`
- `exported.json` — the file **Exporter** downloaded
- `print.png` — print media of that same flight (two `.print-pages .sheet` nodes)
- `result.json` — feature id, entry point, pass

## Cleanup

```bash
node .cursor/skills/verify-vfr-nav-log/verify.mjs cleanup
```

Sends `SIGTERM` to the process group of the pid this run started, then deletes `instance.json`. It does not delete `artifacts/verify/` screenshots, JSON dumps, or `dev.log`.

## Helpers

The only helper is `verify.mjs`. It is executable. Subcommands are `launch`, `doctor`, `drive <feature-id>`, and `cleanup`.

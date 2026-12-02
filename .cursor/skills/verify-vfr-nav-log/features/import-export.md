# Import and export a flight

Importer reads a JSON flight file and replaces the sheet. The flight stays after a reload. Exporter downloads that same flight as JSON.

## Sub-features

- `import-file` replaces the empty flight with the chosen file.
- `import-persist` keeps the flight in the browser across reload.
- `export-file` downloads the current flight.

## How to get to it (user POV)

- Choose **Importer** and pick a `.json` file. On an empty flight this does not ask for confirmation.
- Choose **Exporter**. The browser downloads `navlog-LFPN-LFPT.json` for the sample flight.

## Driving it with verify.mjs

Preconditions:

- `doctor` reports the instance healthy. The Playwright context has empty storage, so the sheet does not contain `LFPN`.
- The fixture is `toFileContent(exampleFlight())`, saved as `artifacts/verify/import-export/example-flight.json`.

- **Import.** Choose the file the **Importer** button would open. Run `node .cursor/skills/verify-vfr-nav-log/verify.mjs drive import-export` (it sets `input[type="file"]`). The status reads `Importé : example-flight.json`. The sheet shows `LFPN`, `Etangs HOL`, and `47 Nm`.
- **Persist.** Reload the page. `LFPN` is still visible. `localStorage` key `vfr_nav_log:flight:v1` still contains `LFPN`.
- **Export.** Choose **Exporter**. The download's `flight.start.report` contains `LFPN` and the first leg `dist` is `11`. The status reads `Vol exporté.`
- **Proof.** The command writes `screen.png`, `after-reload.png`, both localStorage dumps, `exported.json`, `print.png`, and `result.json` under `artifacts/verify/import-export/`.

## Gotchas

- If the sheet is not the empty new flight, import opens `Remplacer le vol en cours ?`. Dismissing it leaves the old flight in place. A fresh context does not open that dialog.
- The **Importer** button does not itself parse a file. Setting files on `input[type="file"]` is the same change event a chosen file produces.
- A status line alone is not proof. The reload dump and the downloaded JSON are the stored state.
- `print.png` shows the imported flight under print media. It is not a substitute for the print feature's own journey.

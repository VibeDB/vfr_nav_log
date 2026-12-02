# vfr_nav_log

A web version of a French VFR navigation log ("log de nav"), meant to be **printed on paper for the
kneeboard**. It follows the Excel sheet in `docs/Log.xlsx`: you type the legs, the app does the wind
triangle, times and fuel, and prints that page layout.

Release **v0.1.0** (package version `0.1.0`). See [CHANGELOG.md](CHANGELOG.md).

> **Planning aid only. Not a certified navigation tool.** Cross-check every figure with an E6B /
> dead reckoning and with your instructor.

![Filled VFR nav log for the LFPN to LFPT sample flight](docs/screenshot.png)

It is a client-only app (Vite + React + TypeScript). No backend and no account. The flight is kept
in this browser's `localStorage` and restored on the next visit.

## Run it

```bash
make install      # npm ci, or npm install when there is no lockfile
make test         # Vitest
make lint         # ESLint (flat config), Prettier check, and tsc --noEmit
npm run dev       # http://localhost:5173/
npm run build     # tsc --noEmit, then the production build in dist/
npm run preview   # serve that build (http://localhost:4173/)
```

`npm run format` rewrites sources with Prettier. `make` lists the Make targets.

The scripts' `tsc` is TypeScript 7 from `@typescript/native`. TypeScript 6 (`typescript`) is only
what typescript-eslint loads. Vite's `base` is `./`, so the built files load from the site root
or from a project path such as GitHub Pages. The working branch is `develop`.

The live app is [https://vibedb.github.io/vfr_nav_log/](https://vibedb.github.io/vfr_nav_log/).
A push to `develop` publishes the same build to
[https://vibedb.github.io/vfr_nav_log/develop/](https://vibedb.github.io/vfr_nav_log/develop/).
A push to `main` publishes `dist` to the root of the `gh-pages` branch and does not delete
`develop/`. Pages has to be set to deploy from the `gh-pages` branch (folder `/`) for those
URLs to update.

Icons: `public/favicon.ico`, `public/favicon-32.png`, `public/apple-touch-icon.png`,
`public/icons/`, and `public/site.webmanifest` (linked from `index.html`).

## What it does

The on-screen log is the editor, in the same layout as the printed page. French is the default.
A flag switch at the bottom of the sidebar selects English. The choice is stored in `localStorage`
and sets `<html lang>`. Entered text is never translated. In English the column titles are Alt, MSA,
Dist., Nm left, MT, TAS time, ETE, ETA, and ATA. The title stays **Log de nav VFR** above the sheet.

**Sidebar** (screen only, left of the sheet): **Avion** holds TAS (default 144 kt) with the unit
beside it (km/h or kt), fuel flow (default 53 L/h, or US G/h) beside it, and contingency %
(default 10, range 0–100).
**Route** holds
**Nouveau vol**, **Importer**, and **Exporter**. **Navlog** holds **Tracé de route** and **Imprimer**.
The FR/EN flags sit at the bottom. **Nouveau vol** clears the legs and keeps the aircraft and fuel settings. **Importer**
and **Exporter** read and write the flight as JSON. Import and export messages, and calculation
warnings, sit under the title. The fuel minute boxes stay on the sheet.

**Editing.** Click a cell to type. **Tab / Shift+Tab** and **Enter** move through: TAS, TAS unit,
fuel flow, the L/h or G/h unit, contingency, then each leg's Z vol, Z sécu, Dist., and RM, then every TSV, every Report,
every Observations, then Bloc off, Bloc on, wind direction, wind speed, fuel Alt, Reserv, Extra,
Next, and Commentaires. Sidebar buttons, the language flags, the AD checkboxes, and the row
**×** / **+** / add-leg controls are mouse-only. In a multi-line cell, Enter adds a line and
Ctrl/Cmd+Enter or Tab leaves it. Esc leaves the cell. Leaving a field is one undo step.
Ctrl/Cmd+Z undoes when focus is not in a text field; while typing, that shortcut stays with the
field. Ctrl+Y or Cmd+Y redoes. History keeps 15 steps and is cleared on reload.

The **×** above **+** on each band removes that leg. The **+** inserts a blank row directly under
that leg's Report name, which stays on the boundary beneath the band. **+ Ajouter une branche**
(English: **+ Add a leg**) does the same for the focused leg, or appends when no leg is current.
Focus moves to the new row. A flight has 1 to 20 legs. Each band keeps the Excel
height. The sheet grows on screen. The AD checkbox beside Report marks an airfield. The first Report
line is then bold red. Any other Report line, and any Observations line, is green when it contains a
frequency. In Observations, only those frequency lines are bold. Other Observations lines use the
same face and size at normal weight.

Calculated cells (heading, Nm Rest., TSV, TE, the Total row, Xmax, and the fuel minutes) are
read-only. Number cells accept digits and one decimal separator. RM or wind direction above 360 is
flagged red.

**Total row.** Under the last leg: Total, the total distance, a blank track cell, the total
still-air time, and the total estimated time. Bloc, Vw, and Xmax stay in the bar below that row.
The last Report and Observations block keeps its full height beside the Total row.

**Fuel.** Trip, Cont., Alt, Reserv, Extra, Next, and Sum, each in minutes and in the
selected flow unit (litres, or US gallons when G/h is selected). Defaults: Alt 20', Reserv 30',
Extra 15'. Contingency is a percentage of trip time. The lower boxes are Point tournant, Fuel,
and Commentaires.

**TAS and wind.** TAS is entered in kt or km/h (1 kt = 1.852 km/h). The unit dropdown converts the
value already entered. Wind speed is always in knots. A saved flight that stored Vw in km/h is
converted to knots on load. Calculations run in knots.

**Print.** A4 landscape, 5 mm margins. **Imprimer** (or Ctrl/Cmd+P) hides the editing controls.
Enable background graphics if the browser does not print the colours. Pages always sit side by
side: page 1 beside page 2, page 3 beside page 4. A one-page log, or an odd last page, has a blank
form on the right. Each page repeats the column header and the footer. The last band of a page is
drawn again as the hatched first row of the next page. That copy is display-only. The first row of
every page, including that repeated row, is hatched, and so is its HE cell.

A planning-aid note under the sheet, on screen only, is the same width as the sheet.

### Calculations

With `TAS`, wind from `Wdir` at `Vw`, leg track `RM` and distance `Dist`:

```
θ    = Wdir − RM
WCA  = round( asin( Vw·sin θ / TAS ) )                 (degrees, + = steer right)
Cap  = (RM + WCA) mod 360                              (magnetic heading, red on the sheet)
GS   = round( √(TAS² − (Vw·sin θ)²) − Vw·cos θ )       (kt)
TSV  = round( Dist · 60 / TAS , 0.1 )                  (still-air time, min)
TE   = round( Dist / GS · 60 , 0.1 )                   (wind-corrected time, min)
Xmax = 60 · Vw / TAS                                   (max drift, degrees)
Nm rest. = total distance − distance of the legs before this one   (remaining at the START of the leg)
Fuel = (ΣTE · (1 + Cont% / 100) + Alt + Réserve + Extra + Next) · flow / 60
```

`flow` is L/h or US G/h, and the result is in that same unit. Times print as whole minutes.
Each fuel figure prints to 1 decimal, including a trailing zero. The fuel sum is computed from
the unrounded minutes, then shown the same way.
Wind direction uses the same reference as RM. The app does not apply magnetic variation.

Nm restants follows one rule: remaining distance at the start of the leg. Totals use only the real
legs.

Abbreviations: **Z vol** altitude de vol, **Z sécu** altitude de sécurité, **RM** route magnétique,
**TSV** temps sans vent, **TE** temps estimé, **HE / HR** heure estimée / réelle, **Vw** vent,
**Xmax** dérive maximale, **Bloc** heure bloc.

## Layout of the code

```
src/lib/calc.ts       calculations (pure, unit-tested)
src/lib/format.ts     display formats
src/lib/flight.ts     defaults, import validation, leg add/insert/remove
src/lib/layout.ts     fixed band height and page splits (bands are not compressed)
src/lib/i18n.ts       French and English dictionaries (same keys)
src/lib/tabOrder.ts   Tab / Enter order
src/lib/units.ts      kt ↔ km/h
src/lib/input.ts      numeric cell sanitizing
src/lib/storage.ts    localStorage and JSON export/import
src/lib/example.ts    sample flight used by tests, not by a toolbar button
src/components/       Sheet, EditCell, language switch
src/App.tsx           toolbar and two-up print pages
tests/                calc, edit, lines, tab order, i18n
public/               favicon, icons, web manifest
docs/                 original Excel and a layout screenshot
```

Specification: [docs/SPEC.md](docs/SPEC.md).

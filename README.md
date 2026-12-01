# vfr_nav_log

A web version of a French VFR navigation log ("log de nav"), meant to be **printed on paper for the
kneeboard**. It replaces an Excel sheet (`docs/Log.xlsx`): you type your legs, the app does the wind
triangle, times and fuel, and prints the same page layout as the spreadsheet.

> **Planning aid only.** Always cross-check the figures with your E6B / dead-reckoning and with your
> instructor. Nothing here replaces proper flight preparation.

It is a client-only app (Vite + React + TypeScript). No backend, no account: your flight is kept in
your browser's `localStorage`.

## Run it

```bash
npm i
npm run dev       # http://localhost:5173/vfr_nav_log/
npm test          # unit tests (Vitest)
npm run build     # type-check + production build into dist/
npm run preview   # serve the production build (http://localhost:4173/vfr_nav_log/)
```

The same checks are available through Make (`make` lists them):

```bash
make install    # npm ci, or npm install when there is no lockfile
make test       # unit tests
make lint       # ESLint, Prettier check, and tsc --noEmit
```

`npm run format` rewrites sources with Prettier. `npm run typecheck` is `tsc --noEmit`
(TypeScript 7). ESLint still imports the TypeScript 6 API via the `typescript` package
alias `@typescript/typescript6`, which is what typescript-eslint can load today.

The Vite `base` is `/vfr_nav_log/` (GitHub Pages), so local URLs include that path.

## What it does

- **Editable sheet**: the on-screen log _is_ the editor, laid out like the printed page (French
  labels as on the sheet). Click a cell to type in it: Z vol, Z sécu, Dist (Nm), RM (magnetic track),
  Report (first line = waypoint name, bold; tick **AD** in the gutter if it is an airfield — that name stays bold red. Every other Report line, and every Observations line, is green when it contains a frequency such as 120.755 or 118.8, and black otherwise. A non-airfield name is bold black unless that line itself contains a frequency), Observations, the wind (Vw
  direction + speed), and the fuel minutes Alt / Reserv / Extra / Next. Calculated cells (heading,
  Nm rest., TSV, TE, totals, Xmax, Trip, Cont., Sum) are read-only and update live. Number cells only
  accept digits and one decimal separator; RM / wind direction above 360 are flagged red.
  **Tab / Shift+Tab** and **Enter** move to the next / previous cell (in multi-line cells Enter adds a
  line; use Ctrl/Cmd+Enter or Tab to leave), **Esc** leaves the cell.
  The sheet shows **only the actual legs** (it grows and shrinks, on screen and in print).
  The **+ / ×** buttons left of each band insert a leg after it / remove it, and
  "+ Ajouter une branche" sits under the sheet (screen only; 1 to 20 legs). Every band keeps
  the Excel height, and the last waypoint block keeps its full height. On screen the sheet
  simply grows. In print, whole bands flow onto further **A4 landscape** pages. Each
  page repeats the column header and the footer (totals and Fuel / Commentaires, the
  same flight totals, not a second sum). The last band of a page is drawn again as
  the first row of the next page, with the same hatched departure layout; that copy
  is display-only and is not calculated.
  TAS (default 144 kt) and fuel flow (53 L/h) are in the strip above the sheet. TAS can be entered in
  **kt** or **km/h** (1 kt = 1.852 km/h); a screen-only dropdown sets the TAS unit and converts the
  value already entered (it is not reinterpreted). Wind speed (Vw) is always in knots, on screen and
  on the printed sheet. A saved flight that stored Vw in km/h is converted back to knots on load.
  Calculations always run in knots. Defaults: Alt 20', Réserve 30', Extra 15'. Contingency
  defaults to 10% of trip time; a screen-only field in the top strip (0–100, comma decimals
  allowed) changes it. The Cont. line on the sheet still prints only the resulting minutes.
- **Calculations** (ported from the Excel, see below), shown live next to each leg and on the sheet.
- **Print view**: A4 landscape, 5 mm margins, one page. Click **Imprimer** (or Ctrl/Cmd+P) – the
  editing controls, buttons and highlights are hidden and only the sheet is printed. Enable "background graphics" if your browser does
  not do it by itself (the sheet asks for it). Tick **2 exemplaires côte à côte** to place
  pages side by side to cut in half: a one-page log has a blank form on the right, and a
  longer log pairs page 1 with page 2, page 3 with page 4, and so on (a blank form fills an
  odd last half). Otherwise each page is printed once, about 119 × 200 mm.
- **Persistence**: the current flight is saved automatically. **Exporter JSON / Importer JSON**
  move flights between browsers/computers. **Charger l'exemple** loads the LFPN → LFPT flight from
  the Excel. **Nouveau vol** clears the legs but keeps the aircraft and fuel settings.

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
Fuel = (ΣTE · (1 + Cont% / 100) + Alt + Réserve + Extra + Next) · L/h / 60
```

Times print as whole minutes (like the Excel), fuel as whole litres (rounded to nearest, like the
Excel), but sums use the unrounded values. Wind direction must use the same reference as RM
(magnetic); the app does not apply magnetic variation.

Differences from the Excel: _Nm restants_ is computed consistently (the Excel's formulas mixed two
conventions), and totals only use the real legs (the Excel also summed a hidden second copy).
Empty or unused slots are no longer printed: only real legs appear.

Abbreviations: **Z vol** altitude de vol, **Z sécu** altitude de sécurité, **RM** route magnétique,
**TSV** temps sans vent, **TE** temps estimé, **HE / HR** heure estimée / réelle, **Vw** vent,
**Xmax** dérive maximale, **Bloc** heure bloc.

## Deploy (GitHub Pages)

`.github/workflows/deploy.yml` runs tests, builds and deploys `dist/` on every push to `develop`.
One-time, in the repository settings: **Settings → Pages → Build and deployment → Source: GitHub
Actions**. The site is then at `https://<user>.github.io/vfr_nav_log/`.

## Layout of the code

```
src/lib/calc.ts      calculations (pure, unit-tested)
src/lib/format.ts    display formats (Excel-like)
src/lib/flight.ts    defaults, import validation, leg add/insert/remove
src/lib/layout.ts     dynamic band geometry (compress above 8 legs)
src/lib/units.ts      kt ↔ km/h conversion
src/lib/input.ts     numeric cell sanitizing
src/lib/storage.ts   localStorage + JSON export/import
src/components/      Sheet (print layout in a 609×1023 design grid, editable on screen) and EditCell
tests/calc.test.ts   Excel sample + hand-checked wind cases
tests/edit.test.ts   cell editing, add/remove legs, layout, speed units
docs/                original Excel and layout screenshot
```

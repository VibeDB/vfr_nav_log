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

The Vite `base` is `/vfr_nav_log/` (GitHub Pages), so local URLs include that path.

## What it does

- **Form** (French labels as on the sheet): up to 8 legs. Per leg: Z vol, Z sécu, RM (magnetic
  track), Dist (Nm), Report (waypoint name on the first line, frequencies on the next lines) and
  Observations. The first block is the departure. One wind for the whole flight (direction + speed,
  empty = calm). Aircraft profile (TAS 144 kt, 53 L/h by default) and fuel minutes
  (Alt 20', Réserve 30', Extra 15', Next optional, +10 % contingency on trip time).
- **Calculations** (ported from the Excel, see below), shown live next to each leg and on the sheet.
- **Print view**: A4 landscape, 5 mm margins, one page. Click **Imprimer** (or Ctrl/Cmd+P) – the
  form is hidden and only the sheet is printed. Enable "background graphics" if your browser does
  not do it by itself (the sheet asks for it). Tick **2 exemplaires côte à côte** to print two
  copies on one page to cut in half; otherwise one copy is printed with the Excel's proportions
  (about 119 × 200 mm).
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
Fuel = (ΣTE · 1.1 + Alt + Réserve + Extra + Next) · L/h / 60
```

Times print as whole minutes (like the Excel), fuel as whole litres (rounded to nearest, like the
Excel), but sums use the unrounded values. Wind direction must use the same reference as RM
(magnetic); the app does not apply magnetic variation.

Differences from the Excel: *Nm restants* is computed consistently (the Excel's formulas mixed two
conventions), and totals only use the real legs (the Excel also summed a hidden second copy).
Unused legs print blank (no red `0°`).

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
src/lib/flight.ts    defaults + import validation
src/lib/storage.ts   localStorage + JSON export/import
src/components/      FlightForm (screen) and Sheet (print layout, 609×1023 design grid)
tests/calc.test.ts   Excel sample + hand-checked wind cases
docs/                original Excel and layout screenshot
```

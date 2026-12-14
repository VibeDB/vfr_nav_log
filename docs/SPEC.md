# VFR nav log — specification

A client-only planning aid for a French VFR navigation log ("log de nav"). The pilot types the legs; the app computes the wind triangle, times, and fuel, and prints the sheet. It is a planning aid, not a certified navigation tool. Cross-check every figure with an E6B or dead reckoning and with an instructor.

The on-screen SVG sheet is the editor. Print is that same flight, two sheets side by side on A4 landscape. There is no backend and no account.

Figures: [screen](spec/screen.png) (sidebar and the LFPN → LFPT sample), [print](spec/print.png) (that flight on the left, a blank form on the right).

`docs/Log.xlsx` was the original layout reference. This file is the authority where the app has diverged.

## Stack, build, hosting

|            |                                                                                                                 |
| ---------- | --------------------------------------------------------------------------------------------------------------- |
| UI         | React 19, Vite 8, TypeScript strict (`ES2022`, `jsx: react-jsx`, `noUnusedLocals`, `noUnusedParameters`)        |
| `tsc`      | TypeScript 7 (`@typescript/native`). The `typescript` package is TypeScript 6, loaded only by typescript-eslint |
| Tests      | Vitest 5, `tests/**/*.test.ts`, environment `node`                                                              |
| Lint       | ESLint flat config, Prettier, `tsc --noEmit`                                                                    |
| Node in CI | 22                                                                                                              |
| `base`     | `./`                                                                                                            |

| Command             | Effect                                             |
| ------------------- | -------------------------------------------------- |
| `make install`      | `npm ci`, or `npm install` if there is no lockfile |
| `make test`         | Vitest                                             |
| `make lint`         | ESLint, Prettier check, `tsc --noEmit`             |
| `npm run typecheck` | `tsc --noEmit`                                     |
| `npm run dev`       | http://localhost:5173/                             |
| `npm run build`     | `tsc --noEmit`, then Vite into `dist/`             |
| `npm run preview`   | serve `dist/`                                      |
| `npm run format`    | Prettier write                                     |

Calculations and flight edits live in `src/lib`. The sheet markup only draws. UI copy is only in `src/lib/i18n.ts`. Do not put a help paragraph in the UI.

| Path                               | Role                                                 |
| ---------------------------------- | ---------------------------------------------------- |
| `src/lib/calc.ts`                  | Wind triangle, times, fuel, warnings                 |
| `src/lib/format.ts`                | Display rounding                                     |
| `src/lib/units.ts`                 | kt ↔ km/h, L/h ↔ G/h                                 |
| `src/lib/flight.ts`                | Defaults, import normalisation, leg edits            |
| `src/lib/storage.ts`               | `localStorage` and the JSON file                     |
| `src/lib/layout.ts`                | Band height, pages, two-up                           |
| `src/lib/lines.ts`                 | Frequency, airfield, and controlled-airspace colours |
| `src/lib/tabOrder.ts`              | Tab order                                            |
| `src/lib/history.ts`               | Undo stack                                           |
| `src/lib/track.ts`                 | Route sketch from RM and distance                    |
| `src/lib/i18n.ts`                  | French and English                                   |
| `src/components/Sheet.tsx`         | The sheet                                            |
| `src/components/ReportToolbar.tsx` | Report-cell toolbar (AD, CTR)                        |
| `src/components/RoutePlot.tsx`     | Route-plot dialog                                    |
| `src/App.tsx`                      | Sidebar, print pages, history, route plot            |
| `public/`                          | Favicon, icons, manifest                             |

Icons (kneeboard mark): `public/favicon.ico`, `public/favicon-32.png`, `public/apple-touch-icon.png`, `public/icons/icon-{16,32,48,64,128,192,256,512}.png`, `public/icons/icon-maskable-512.png`. `public/site.webmanifest`: name "Log de nav VFR", short name "Nav log", `display: standalone`, `start_url: "."`, `theme_color` and the HTML `theme-color` are `#0b2a5b`, background `#ffffff`. No service worker.

Hosting is GitHub Pages from the `gh-pages` branch, folder `/`.

| Push      | Publish                                                  | URL                                           |
| --------- | -------------------------------------------------------- | --------------------------------------------- |
| `main`    | `dist/` at the `gh-pages` root. Do not delete `develop/` | https://vibedb.github.io/vfr_nav_log/         |
| `develop` | the same build at `gh-pages/develop/`                    | https://vibedb.github.io/vfr_nav_log/develop/ |

Both deploys run `npm ci`, `make test`, and `npm run build` on Node 22 before publishing. `localStorage` is shared by the whole `vibedb.github.io` origin, so the live site and the develop preview see the same flight and the same language.

## Data model and storage

Every typed value is a string, so an empty cell and `"118,8"` survive. Parsing happens at calculation time. A leg's `report`, `obs`, `isAirfield`, and `isControlled` are the **arrival** waypoint, drawn on the boundary under that leg. `start` is the departure waypoint.

| Field                                         | Meaning                                        | Default of a new flight      |
| --------------------------------------------- | ---------------------------------------------- | ---------------------------- |
| `start`                                       | `{ report, obs, isAirfield, isControlled }`    | empty, neither flag          |
| `legs`                                        | 1 to 20 legs                                   | 6 empty legs                 |
| `legs[].zVol`, `zSecu`                        | Altitude, free text                            | `""`                         |
| `legs[].dist`                                 | Distance, Nm                                   | `""`                         |
| `legs[].rm`                                   | Magnetic track, degrees                        | `""`                         |
| `legs[].report`, `obs`                        | Arrival text, multi-line                       | `""`                         |
| `legs[].isAirfield`                           | First report line is an airfield name          | `false`                      |
| `legs[].isControlled`                         | That report's frequency lines are controlled   | `false`                      |
| `tas`                                         | True airspeed, in `speedUnit`                  | `"144"`                      |
| `speedUnit`                                   | `kt` or `kmh`                                  | `kt`                         |
| `windDir`                                     | Wind FROM, same reference as RM. Empty = calm  | `""`                         |
| `windSpeed`                                   | Knots. Empty = calm                            | `""`                         |
| `fuelFlow`                                    | In `fuelUnit`                                  | `"53"`                       |
| `fuelUnit`                                    | `lh` (L/h) or `gph` (US G/h)                   | `lh`                         |
| `contingencyPct`                              | Percent of trip time, typed (`"10"`, `"12,5"`) | `"10"`                       |
| `altMin`, `reserveMin`, `extraMin`, `nextMin` | Fuel minutes                                   | `"20"`, `"30"`, `"15"`, `""` |
| `blockOut`, `blockIn`                         | Block times, free text, not calculated         | `""`                         |
| `comments`                                    | Free text                                      | `""`                         |

`MAX_LEGS` is 20. A missing `localStorage` entry or **Nouveau vol** uses the table above. Normalising a file is different: omitted legs become **one** empty leg, not six; omitted aircraft fields use the defaults; a numeric JSON value is stringified; `isAirfield` is true only when the JSON value is boolean `true`. `isControlled` is true only when the JSON value is boolean `true`. A missing `isControlled` is false, so an older saved flight still loads.

| Key                     | Value                                                     |
| ----------------------- | --------------------------------------------------------- |
| `vfr_nav_log:flight:v1` | `{ "app": "vfr_nav_log", "version": 2, "flight": { … } }` |
| `vfr_nav_log:lang`      | `"en"`, or anything else (including absent) for French    |

The flight is written on every change. A storage failure is ignored and the page keeps working. Version 2 stores `windSpeed` in knots. A wrapper with `version` &lt; 2, or a bare flight, that has `speedUnit: "kmh"` converts `windSpeed` from km/h to knots once; the next save is version 2, so it is not converted again. An unknown `speedUnit` becomes `kt`. An unknown or missing `fuelUnit` becomes `lh`. A saved flight is restored as stored; it is not rewritten to 6 legs.

Undo history is not stored. It lives in memory, with the caps under Keyboard, and is empty after a reload. Language is not part of the flight.

## Sidebar

Screen only. Left column, 188px, white, 1px `#d0d7de` border, radius 8px. Section titles are the dictionary words, drawn uppercase (CSS), 0.68rem, weight 650, letter-spacing 0.04em, colour `#6a737d`.

The page background is `#f3f5f8`. The title sits above the sheet, centred on the sheet width plus the two 38px gutters. The app logo is the first item in that title: `public/icons/icon-128.png` (the kneeboard mark, the same artwork as the favicon), 64×64px, vertically centred with the title text, 8px before it. The logo is screen only, inside `.sheet-head`, and is not printed. The status line and the warning list sit under the title. The disclaimer sits under the sheet, the sheet's width, centred, and is not printed.

| Section | Controls, top to bottom                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Avion   | Three rows. Column 1 labels, column 2 values (same width, right-aligned), column 3 the unit. TAS + dropdown `km/h` then `kt`. Conso + dropdown `L/h` then `G/h`. Cont. + the text `%`. The dropdown and `%` are 0.7rem, smaller than the values                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Route   | **Nouveau vol**, **Importer**, **Exporter**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Navlog  | **Tracé de route**, then **Imprimer** (filled `#1f5fae`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Footer  | FR / EN flag switch, then one centred line: the X link and `v` + the `package.json` version. The link box stays 14×14; the SVG inside it stays 12×12. The painted X glyph is 10px tall (40px on a 4× crop) because of padding in the 24-unit viewBox. The on-screen version is 13.4px, line-height 1, shifted down 0.75px, so the digit ink is also 10px and the two ink boxes share a vertical centre. Both are `#6a737d`. The link has no visible text and no `title`; `aria-label` is `xLink` (`X` in both languages). It points to `https://x.com/mx_ld_ld` with `target="_blank"` and `rel="noopener noreferrer"`. The logo is an inline SVG, `viewBox="0 0 24 24"`, `fill: currentColor`. Hover colour `#1b1f24`. The sidebar is `screen-only`, so print omits the line and the sheet is unchanged. The printed version mark stays 7pt |

There is no undo or redo button, no two-up checkbox, no sample-flight button, and no Déroutement control.

**Nouveau vol** always asks `confirmNew`. It then replaces the flight with a new 6-leg flight but keeps `tas`, `speedUnit`, `fuelFlow`, `fuelUnit`, `contingencyPct`, `altMin`, `reserveMin`, `extraMin`, and `nextMin`.

**Imprimer** calls `window.print()` and prints the nav log. That print hides the route-plot dialog. The dialog's own **Imprimer** is under Route plot.

A contingency above 100 gets a `#d92d20` outline. The field can still be stored. See warnings below.

## Fields, units, formulas

| Quantity           | Unit                                                                                                | Entry                                                                                  |
| ------------------ | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| TAS                | kt or km/h. `1 kt = 1.852 km/h`                                                                     | Sidebar. Changing the dropdown converts the stored TAS                                 |
| Wind speed         | knots, always. The cell shows `kt` even when empty                                                  | Footer                                                                                 |
| Wind direction, RM | degrees, magnetic. The app does not apply variation                                                 | Wind direction and RM share one reference                                              |
| Distance, Nm left  | Nm                                                                                                  |                                                                                        |
| Altitude           | ft when the whole string matches `^\d+([.,]\d+)?$`; otherwise the typed text (`1300+ (1500)` stays) | Z vol and Z sécu are free text                                                         |
| Time               | minutes                                                                                             |                                                                                        |
| Fuel flow          | L/h or US gal/h. `1 US gal = 3.78541 L`                                                             | Changing the dropdown converts the stored flow. Quantities then use that stored number |
| Fuel quantity      | `L` or `G`, same unit as the flow                                                                   | Computed                                                                               |

Switching units rounds with `formatSpeed`: one decimal, half away from zero, trailing `.0` dropped. `144` kt ↔ `266.7` km/h. `20` kt → `37` km/h. `53` L/h ↔ `14` G/h (and back to `53`). An empty or non-numeric string is left as typed. Calculations convert TAS to knots with `value / 1.852` and do not round before the wind triangle. Ground speed is in knots. Wind is not converted at calculation time.

Number cells (distance, RM, wind, fuel minutes, TAS, flow, contingency) keep digits and at most one `.` or `,`. A minus sign is dropped. RM or wind direction above 360, and a contingency above 100, draw a `#d92d20` outline (`n > max`; 360 and 100 are allowed).

### Parsing and rounding

`parseNum` trims, turns `,` into `.`, and returns `null` for empty or non-numeric text.

```
roundHalfAway(x, digits) = sign(x) × round(|x| × 10^digits + 1e-9) / 10^digits
```

The `1e-9` term keeps binary noise on the right side of a half (`3.75` → `3.8` at 1 decimal). The result `-0` becomes `0`. Half goes away from zero (`-7.5` → `-8`).

### When a leg is computed

A leg is active when its distance parses as **> 0**. Inactive legs are blank in the calculated cells and are left out of totals.

Let `TAS` and `Vw` be knots, `Vw` used only when the typed speed is **> 0** and a direction was parsed. Otherwise the wind is calm. `θ`, `WCA`, and the track are degrees.

```
θ       = windDir − RM
cross   = Vw × sin θ
head    = Vw × cos θ          (positive = headwind)
WCA     = roundHalfAway( asin(cross / TAS) in degrees , 0 )
heading = (RM + WCA) mod 360  (positive remainder)
GS      = roundHalfAway( √(TAS² − cross²) − head , 0 )
TSV     = roundHalfAway( Dist × 60 / TAS , 1 )
TE      = roundHalfAway( Dist / GS × 60 , 1 )
Xmax    = 60 × Vw / TAS       (not rounded; null when TAS is unusable)
Nm left = (sum of active distances) − (active distances of earlier legs)
```

`WCA` &gt; 0 means steer right. `GS` and `WCA` are not printed. The lower half of the RM cell prints the heading.

Warnings are listed under the title, in French or English, colour `#b42318`, and are not printed. `{n}` is the leg number starting at 1. Text the pilot typed is never translated. Push them in this order. For one leg, the first matching row among `dist`, `rm`, `rmRange`, `crosswind`, and `gs` stops that leg. `TSV` is filled as soon as TAS and distance are usable, and it stays when a later check fails.

| Code          | When                                                          | Effect                                                                    |
| ------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `tas`         | TAS missing, not a number, or ≤ 0                             | none; `Xmax` null; no `TSV`                                               |
| `windSpeed`   | Wind speed &lt; 0                                             | wind treated as calm                                                      |
| `windDir`     | Wind speed &gt; 0 and direction empty                         | wind ignored                                                              |
| `dist`        | Distance text and RM text both non-empty, distance not &gt; 0 | leg inactive                                                              |
| `rm`          | Active, RM empty                                              | blank heading, GS, and TE. `TSV` kept                                     |
| `rmRange`     | Active, RM &gt; 360                                           | blank heading, GS, and TE. `TSV` kept. The typed RM still shows, outlined |
| `crosswind`   | abs(cross) ≥ TAS                                              | blank heading, GS, and TE. `TSV` kept                                     |
| `gs`          | `GS ≤ 0`                                                      | blank heading, GS, and TE. `TSV` kept. The computed `WCA` is discarded    |
| `contingency` | Contingency text present and not in 0–100                     | counts as 0%. An empty field is 0% and does not warn                      |
| `flow`        | Flow missing, not a number, or ≤ 0                            | every quantity blank; the minute text can still show                      |

### Totals

| Cell           | Value                                                            | Printed                                                                                   |
| -------------- | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Total distance | sum of active distances, unrounded                               | `fmtNum`                                                                                  |
| Total TSV      | sum of per-leg `TSV` values that are &gt; 0 (already at 0.1 min) | whole minutes                                                                             |
| Total TE       | sum of per-leg `TE` (already at 0.1 min). This is the trip time  | whole minutes                                                                             |
| `Xmax`         | the formula above                                                | whole degrees and ` °`, including `0 °` when the wind is calm. Blank when TAS is unusable |

### Display

| Value                    | Rule                                                                                               | Example                       |
| ------------------------ | -------------------------------------------------------------------------------------------------- | ----------------------------- |
| Distance, Nm left        | `roundHalfAway` to 1 decimal, drop a trailing `.0`, then ` Nm`                                     | `11 Nm`, `11.5 Nm`            |
| Typed RM                 | same number, then ` °`                                                                             | `250 °`                       |
| Heading, `Xmax`          | `roundHalfAway` to 0 decimals, then ` °`                                                           | `352 °`, `0 °`                |
| Wind direction           | `roundHalfAway` to 0 decimals, then `°` (no space). The stored text is unchanged                   | `270°`                        |
| Wind speed               | up to 1 decimal, trailing `.0` dropped, and only when &gt; 0. `kt` is always drawn                 | `20`                          |
| `TSV`, `TE`, total times | `roundHalfAway` to 0 decimals and a prime, hidden when null or ≤ 0                                 | `4.6` prints `5'`             |
| Fuel minutes             | `Math.round` and a prime, hidden when ≤ 0. For a positive number this matches `roundHalfAway` to 0 | `19.7` prints `20'`           |
| Fuel quantity            | `roundHalfAway` to 1 decimal, `toFixed(1)`, then ` L` or ` G`. Hidden when not &gt; 0              | `7` prints `7.0 L` or `7.0 G` |
| Altitude                 | append ` ft` only for a plain number                                                               | `1500 ft`                     |

### Fuel

Minutes below are unrounded. `flow` is the stored flow in the selected unit. Each quantity is `minutes × flow / 60` from those minutes, not from the rounded minute text, and not a conversion of a litre figure. The sum quantity is `totalMin × flow / 60`, not the sum of the rounded lines.

```
tripMin   = total TE                         (0 when no active distance)
contMin   = tripMin × pct / 100              (pct = 0 when empty, invalid, or outside 0–100)
altMin    = parse > 0, else 0                (same for reserve, extra, next)
totalMin  = tripMin + contMin + altMin + reserveMin + extraMin + nextMin
quantity  = minutes × flow / 60
```

`Trip` and `Cont.` are blank when there is no active distance. `Alt`, `Reserv`, `Extra`, `Next`, and `Sum` still show. Contingency and flow warnings are in the table above.

On a new flight (no distance, flow 53 L/h) the fuel block shows Alt `20'` / `17.7 L`, Reserv `30'` / `26.5 L`, Extra `15'` / `13.3 L`, and Sum `65'` / `57.4 L`. Trip, Cont., and Next are blank. The three rounded lines add to 57.5 L; Sum is 57.4 L because it rounds `65 × 53 / 60`.

### Worked flight

LFPN → LFPT, TAS 144 kt, no wind, flow 53 L/h, contingency 10, Alt 20, Reserv 30, Extra 15, Next empty. Heading equals RM, GS = 144, `Xmax` prints `0 °`.

| Leg | Dist | RM  | Nm left | TSV = TE | Printed time |
| --- | ---- | --- | ------- | -------- | ------------ |
| 1   | 11   | 250 | 47      | 4.6      | `5'`         |
| 2   | 16   | 345 | 36      | 6.7      | `7'`         |
| 3   | 9    | 20  | 20      | 3.8      | `4'`         |
| 4   | 11   | 76  | 11      | 4.6      | `5'`         |

Distance total 47 Nm. TSV sum and TE sum 19.7, both printed `20'`.

| Line   | Minutes | Printed | Quantity |
| ------ | ------- | ------- | -------- |
| Trip   | 19.7    | `20'`   | `17.4 L` |
| Cont.  | 1.97    | `2'`    | `1.7 L`  |
| Alt    | 20      | `20'`   | `17.7 L` |
| Reserv | 30      | `30'`   | `26.5 L` |
| Extra  | 15      | `15'`   | `13.3 L` |
| Next   | 0       |         |          |
| Sum    | 86.67   | `87'`   | `76.6 L` |

Same route, wind 270/20. `TSV` is unchanged. `WCA` 3, −8, −7, −2. Heading 253, 337, 13, 74. GS 125, 138, 150, 163. `TE` 5.3, 7, 3.6, 4 (printed `5'`, `7'`, `4'`, `4'`). Total TE 19.9, printed `20'`.

| Case                       | Result                            |
| -------------------------- | --------------------------------- |
| RM 270, wind 270/20, 31 Nm | WCA 0, heading 270, GS 124, TE 15 |
| RM 270, wind 090/20, 41 Nm | GS 164, TE 15                     |
| RM 0, wind 090/20, 50 Nm   | WCA +8, heading 8, GS 143, TE 21  |
| RM 0, wind 270/20, 50 Nm   | WCA −8, heading 352               |

### Line colour

A line is a frequency when it matches `\b\d{3}\.\d{1,3}\b` (`120.755`, `118.8`, `111.6`). A comma is not a frequency (`120,755`). The first report line of an airfield is red even when it contains a frequency. Later lines of that cell are tested normally. A controlled report paints its first line and its frequency lines `#1f5fae`, with no underline, on screen and in print. If that waypoint is also an airfield, the first line stays `#ff0000` (AD wins) and the later frequencies stay `#1f5fae`. Observations stay on the frequency green `#00b050` (`--freq`). That is the Excel font colour `FF00B050` in `docs/Log.xlsx` (Times New Roman, bold, on the frequency text such as `120.755` in H3). It is not the fuel-minute fill. The inks print. The toolbar does not.

| Text                          | Colour                              | Weight                                                                    |
| ----------------------------- | ----------------------------------- | ------------------------------------------------------------------------- |
| Report, first line, airfield  | `#ff0000`                           | bold, 19.9. AD wins over CTR                                              |
| Report, first line, otherwise | `#000`, or `#00b050` if a frequency | bold, 19.9. Controlled: `#1f5fae`, no underline                           |
| Report, later lines           | `#000`, or `#00b050` if a frequency | bold, 14.3. Controlled frequency: `#1f5fae`, no underline                 |
| Observations                  | `#000`, or `#00b050` if a frequency | normal, except frequency lines bold. 14.3, same face as a report sub-line |

## Report toolbar

Screen only. Focusing a Report cell opens one bar, `.report-toolbar.screen-only`, `role="toolbar"`, label `reportActions`. It replaces the gutter AD checkbox. There is no `.ad-flag`.

The bar is a vertical stack, padding 4px, gap 4px, white, 1px `#d0d7de`, radius 8px, shadow `0 2px 8px rgba(0, 0, 0, 0.12)`, UI font 11px weight 600. It is `position: absolute` on `.sheet-frame`, `z-index: 10`. It sits 6px to the right of the cell's border box and 4px below the cell's top. If that would pass the viewport or the `.print-root` scrollport, it sits 6px to the left of the cell. It does not move the grid.

**AD** (`ad`, `adTitle`, `ariaAd`) is the top button. **CTR** (`ctr`, `ctrTitle`, `ariaCtr`) is the button below it. Both are toggles, `aria-pressed`, 28px tall, horizontal padding 8px, radius 6px, a 16px icon then the label. AD's icon is a control tower. CTR's icon is a shield. Both are inline SVG in `currentColor`.

| State                | Fill                              | Border    | Glyph     |
| -------------------- | --------------------------------- | --------- | --------- |
| Off                  | `#fff`                            | `#d0d7de` | `#6a737d` |
| Hover or active, off | `#f3f5f8`                         | `#1f5fae` | `#1b1f24` |
| AD on                | `#d92d20`                         | `#d92d20` | `#fff`    |
| CTR on               | `#1f5fae`                         | `#1f5fae` | `#fff`    |
| Hover, on            | 8% darker fill                    | same      | `#fff`    |
| `:focus-visible`     | 2px `#1f5fae` outline, offset 2px |           |           |     |

`mousedown` on the bar calls `preventDefault`, so the editor does not blur before the toggle. The bar closes when the cell blurs, when the pointer goes down outside the cell and the bar, or on Escape. Escape also leaves the cell. The flags stay on the waypoint. Toggling records a history step immediately.

Tab from the report editor moves to AD, then CTR, then the overflow button when it is present, then the next sheet stop. That is the visual order, top to bottom. Shift+Tab reverses. Space or Enter flips the focused toggle. Up and Down move between the bar's buttons in that same order. Focus is not trapped.

Further actions are 28×28 icon-only buttons. A 1×16px `#d0d7de` divider, horizontal margin 2px, separates groups. AD and CTR stay in the first group. After five actions, the rest sit in a menu on a 28×28 `…` button (`aria-haspopup="menu"`, `moreActions`). The menu uses the same chrome and opens downward. This pass has only AD and CTR, so the menu is not shown. Design notes are in [docs/design/report-toolbar/spec.md](design/report-toolbar/spec.md).

Report is centred and top-aligned. Observations are left-aligned and top-aligned. Both have 4 units of top padding. Displayed report lines are trimmed and empty lines are dropped. Observations keep empty lines. A selected Report or Observations cell keeps that same type: family, size, weight, line-height, letter-spacing, padding, alignment, wrapping, and colour. The report's first line stays 19.9 units, line-height 1; later report lines stay 14.3, line-height 1.05, with the 1-unit gap. Observations stay 14.3, line-height 1.05, and a frequency line stays bold. AD red and CTR blue are unchanged. The text does not move. The cell still takes the yellow background `rgba(255, 244, 179, 0.75)` and the 2px `#1f5fae` outline.

HE and HR have headings and no inputs. They are blank on screen and on paper.

## Rows

Each band is 94 units tall and is never scaled or compressed. The on-screen sheet grows. Print splits onto more pages. A flight has 1 to 20 legs.

A printed page fits 7 bands. The 6-leg new flight (and **Nouveau vol**) is that chosen default, not the geometric maximum.

The `×` sits above the `+` in the left gutter of each band (screen only). Both are round 24px buttons, out of the tab order.

| Control                                        | Effect                                                                                                                                                     |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `+` on a band                                  | Insert an empty leg directly under that leg. The clicked leg keeps its arrival name; the blank arrival is the next row. Focus moves to the new leg's Z vol |
| `×` on a band                                  | Remove that leg and its arrival text. Disabled when one leg remains. Earlier and later names stay with their own legs                                      |
| `+ Ajouter une branche (n/20)` under the sheet | Same insert, using the focused leg. Appends when focus is not on a leg (departure, fuel, wind, or nothing focused). Hidden at 20 legs                      |
| Either `+` at 20 legs                          | No-op. The band `+` is disabled                                                                                                                            |

There is no drag, button, or shortcut to reorder legs, and no shortcut to add or delete one.

The arrival name is drawn under the band, so the blank row appears under that name. Inserting under the leg whose name is `fqsd` yields the names `…, fqsd, (blank), (the old next name), …`. Totals, Nm left, and tab order follow the new list. An empty inserted leg does not change the totals.

## Printed layout

Design grid: width **609**, one A4 content height **1023**. On screen, one unit is `min(1.3px, (100vw − 120px) / 609)`. In print, one unit is `199mm / 1023`. `--gutter` is 38px on screen (the `×` / `+` controls) and 0 in print.

The sheet face is Times New Roman, Liberation Serif, Times, serif, black. Footer labels and the three bottom boxes use Calibri, Carlito, Liberation Sans, Arial, sans-serif. Footer labels are bold italic.

### Frame and columns

One black stroke, width 1, inset 0.5, corner radius 5.5. Fills and inner rules are clipped to a radius of 5 inset by 1. The HTML sheet also has radius 6 units and `overflow: hidden` (about 8px at the 1.3px screen scale, the same as the sidebar's 8px). Screen shadow `0 1px 6px rgba(0,0,0,.25)`; no shadow in print.

Right edge of each column, and its width:

| Column          | x   | Width | Header                                     |
| --------------- | --- | ----- | ------------------------------------------ |
| Z vol / Z sécu  | 59  | 59    | Split at y = 42. Z vol above, Z sécu below |
| Dist. / Nm left | 111 | 52    | Split at y = 42                            |
| RM / heading    | 157 | 46    | Full header height 62. No heading label    |
| TSV             | 196 | 39    | Full height 62                             |
| TE              | 236 | 40    | Full height 62                             |
| HE              | 269 | 33    | Top 22 only. Same width as HR              |
| HR              | 302 | 33    | Top 22 only                                |
| Report          | 470 | 168   | Top 22 only. Was 176; gave 8 to HE         |
| Observations    | 609 | 139   | Top 22 only. Was 146; gave 7 to HE         |

Header fill `#b8cce4`. Header font sizes, in units: Z vol, Dist., TSV, TE 14.3 bold; Z sécu 12.7 bold; Nm left 11 regular; RM 12.7 bold; HE and HR 9 bold; Report and Observations 12 bold.

| Size              | Use                                                     |
| ----------------- | ------------------------------------------------------- |
| 19.9 bold         | Report name                                             |
| 18 bold           | Typed RM                                                |
| 16 bold `#ff0000` | Heading                                                 |
| 20 bold           | TSV. TE is the same and `#ff0000`                       |
| 15.9              | Distance. Box titles, bold                              |
| 14.3 bold         | Z vol. Report sub-lines                                 |
| 14.3              | Observations. Z sécu and Nm left are 12.7               |
| 14 bold italic    | Footer labels (Bloc, Vw, Xmax)                          |
| 16                | Footer values                                           |
| 12.7, sum bold    | Fuel minute and quantity cells. Checklist rows are 12.5 |

### Bands

`Y0 = 62`, band `94`, lower strip `19` (so the upper cell is 75), waypoint half-height `40`.

| x range                         | Fill                                                    |
| ------------------------------- | ------------------------------------------------------- |
| 0–157                           | `#dbe5f1` on an even leg index, `#d9d9d9` on an odd one |
| 157–196 (TSV)                   | `#d9d9d9`                                               |
| 196–236 (TE)                    | `#dbe5f1`                                               |
| 236–609 between waypoint blocks | `#d9d9d9` bar, 14 units tall                            |
| Waypoint blocks                 | white                                                   |
| Total strip, x 0–236, 40 tall   | `#dbe5f1`                                               |

A thin rule crosses each band at 19 units above its bottom, from x = 0 to x = 157. A 1.8-wide rule runs along each band boundary.

The right-hand block is 80 units tall, centred on the boundary (`40` above and below), except it is clipped at the footer. The departure block starts at y = 22. HE, HR, Report, and Observations of a leg run the full block height, including beside the Total row on the last page. The Total row covers only x = 0–236.

### Chevrons and hatching

Hatch: a 5×5 pattern rotated 45°, white ground, black line of width 1.6.

Every page, including a continuation page:

- The first HE cell (x 236–269, y 22–102) is hatched.
- A hatched triangle sits in the TE column of that first row: `(236, 22)`, `(204, 62)`, `(236, 102)`, black stroke 1.5. Its right edge is the TE/HE line. The boundary rule stops at x = 204.
- The TE vertical rule stops at y = 22, where the triangle starts.

Each later waypoint boundary has a white `<` chevron into the TE column, tip `(207, Y)`, from `(236, Y−40)` to `(236, bottom of the block)`, with a 1px outline.

On the screen sheet and on the **last** printed page, that chevron is not drawn on the boundary above the Total row. A vertical rule at x = 236 runs from the lower point of the previous chevron down to the footer, and the Total TE cell is a rectangle. The upper diagonal of that previous chevron stays.

### Footer and bottom boxes

Footer bar: y = `Y0 + bands×94 + 40`, height 55, fill `#dbe5f1`, black stroke. Value boxes are 38 tall, centred (`y + 8.5`).

| Item                       | x        | Width  | Fill                |
| -------------------------- | -------- | ------ | ------------------- |
| Bloc label                 | 236      | 51     |                     |
| Block off, block on        | 287, 331 | 44, 51 | `#fbd4b4`, stroke 2 |
| Vw label                   | 382      | 39     |                     |
| Wind direction, wind speed | 421, 463 | 42, 44 | `#fbd4b4`, stroke 2 |
| Xmax label                 | 510      | 60     |                     |
| Xmax value                 | 570      | 38     | `#dbe5f1`, stroke 2 |

Gap 12, then three boxes. Title bar 20 tall, `#b8cce4`. Body 121 tall, white.

| Box            | x   | Width |
| -------------- | --- | ----- |
| Point tournant | 0   | 156   |
| Fuel           | 156 | 140   |
| Commentaires   | 296 | 313   |

Point tournant is six static lines, not checkboxes: Top, Cap / Recalage gyro, Axe / Altitude, Météo / Moteur, Estimée / Essence, Radio / Radio nav. (English in the dictionary.) Row height 17. Rules `#9a9a9a` width 0.7 between the rows of Point tournant and of Fuel. Fuel has black vertical rules at x = 206 and x = 246.

Fuel columns: label (x 159, width 46), minutes (x 206, width 40), quantity (x 246, width 50). Seven rows: Trip, Cont., Alt, Reserv, Extra, Next, Sum. Minute cells of Trip, Cont., and Sum are `#92d050` (`--fuel`), the Excel fill `FF92D050` on J48, J49, and J52. Frequency text does not use that fill. The **Next:** label cell is `#ff7b00`; its minute cell is not. Alt, Reserv, Extra, and Next minutes are editable. Trip, Cont., Sum, and every quantity are computed.

Commentaires is one multi-line field inset by 4 units.

### Pages

```
slots = floor((1023 − 62 − 208 − 40) / 94) = 7
```

`208` is the footer block (55 + 12 + 20 + 121). The screen sheet is one column of every leg and always shows the Total row.

| Legs | Printed pages `(start, count, carry)`                     |
| ---- | --------------------------------------------------------- |
| 1–7  | one page `(0, n, none)`                                   |
| 8    | `(0, 7, none)`, `(7, 1, 6)`                               |
| 20   | `(0, 7, none)`, `(7, 6, 6)`, `(13, 6, 12)`, `(19, 1, 18)` |

The first page takes up to 7 legs. Each later page spends one band on the carried leg, then up to 6 new legs. `carry` is the last real leg of the previous page. It is drawn again and is not a new leg: totals, Nm left, and fuel use the real legs only.

On a continuation page the hatched top block shows the carried leg's arrival (the last fix). The first band repeats that leg's altitude, distance, track, heading, Nm left, times, and arrival text, so the fix name appears twice. The bands after that are the new legs. Leg colours use the real leg index. The Total row (the word Total, total distance, blank RM cell, total TSV, total TE) is on the screen sheet and on the last printed page only.

Every printed page repeats the column header and the footer. The footer fuel figures are the whole flight on every page.

### Two-up print and the version mark

`@page` is A4 landscape, margin 5mm. `print-color-adjust: exact`. The sidebar, title, header logo, warnings, disclaimer, gutters, the report toolbar, and row buttons are not printed. Airfield red, frequency green `#00b050` (`--freq`), and controlled-airspace blue `#1f5fae` do print. The fuel minute fill stays `#92d050`. Controlled frequencies are not underlined. Each physical sheet is a flex row, centred, gap 10mm, and the next sheet starts a new page.

Pages are paired: 1 beside 2, 3 beside 4. A one-page log, or an odd last page, has a blank form on the right with the same number of bands as the left page (the carry band counts). The blank form is an empty flight: no TAS, no flow, no altitudes, no contingency. It still draws the frame, the labels, the hatch, `kt`, the Total label, the green minute cells, and the orange Next label. It does not draw the aircraft defaults.

The version is `v` plus `package.json` (`v0.1.0` today). On screen it is under the flags, on the same centred line as the X link, at 13.4px so the digits match the visible X glyph (see Sidebar). In print it is `position: fixed`, right 2mm, bottom 1.5mm, 7pt, regular, `#c4c4c4`, one mark per physical page, outside the sheet. That printed mark has no icon. A route-plot print hides this mark.

## Route plot

A dead-reckoning sketch, not a map. Leg position comes from the distance column and RM only. Ground speed is not used to place a leg. There is no zoom, pan, or map background.

**Tracé de route** sits in Navlog, directly above **Imprimer**, with `tabIndex = -1`. It opens a modal (`role="dialog"`, `aria-modal="true"`). The overlay is `position: fixed; inset: 0`, z-index 30, padding 24px, background `rgba(15, 23, 42, 0.45)`. The card is white, width `min(860px, 100%)`, max-height `calc(100vh - 48px)`, 1px `#d0d7de` border, radius 8px, padding `12px 14px 14px`, gap 8px. The title is `routePlot`, 1rem.

**Fermer** / **Close** closes it. A `keydown` listener on `document` closes it on Escape and does not look at the event target. A click on the dimmed overlay does not close it.

**Imprimer** inside the dialog is not rendered when the route has a gap. Otherwise it adds the class `print-plot` on `body`, calls `window.print()`, and removes that class on `afterprint`. With `print-plot`, the workspace and the version mark are hidden, the dialog is `position: static` with no padding and no buttons, and the SVG is full width, white, with no border. Without `print-plot`, `.route-plot` is `display: none` and the nav log prints. `@page` stays A4 landscape, 5mm.

### Which legs are drawn

A leg is drawable when its distance parses as **> 0** and its RM parses as a finite number. `0°` is north and `90°` is east. Before the trigonometry, RM is reduced with `((rm % 360) + 360) % 360`, so an RM of `400` is drawn as `40°` even though the sheet leaves TE blank above 360.

```
x (east, Nm)  += dist × sin(rm)
y (north, Nm) += dist × cos(rm)
```

The departure is `(0, 0)`. Each drawable leg starts where the previous drawable leg ended. Legs that are not drawable at the start or at the end are skipped. If none are drawable, the sketch is that single departure point and there is no error, so **Imprimer** stays. If a non-drawable leg sits strictly between the first and the last drawable leg, no line is drawn and those row numbers (from 1) are the error. One row uses `plotGap`; two or more use `plotGaps`. The numbers are joined with `", "`. The text is `#b42318`, 0.92rem, `role="alert"`. Leg 2 alone reads `Branche 2 : distance ou RM manquante entre deux branches valides.`

`routeSpanNm` is the longer side of the point box, in Nm. One point has span 0.

The SVG viewBox uses those Nm on both axes (uniform scale). SVG y is north negated, so north is up. Let `span = max(routeSpanNm, 1)` and `pad = span × 0.18`. The view extends `pad` west, east, and south of the points, and `pad × 1.7` north of the northernmost point. `font = span × 0.045`.

### Marks

| Mark     | Drawing                                                                                                                                                                                                                                                                                             |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Leg      | `#1d4ed8`, stroke width `span × 0.007`, `stroke-linejoin: round`                                                                                                                                                                                                                                    |
| Waypoint | Disc radius `font × 0.28`, fill `#0f172a`. The name is the first report line, trimmed. An empty arrival uses `Branche n` / `Leg n`. The departure uses the first line of `start.report`, or Départ / Departure. The name sits `font × 0.7` above the disc, size `font`, weight 650, fill `#0f172a`  |
| Heading  | That leg's RM, not the wind-corrected heading. `Math.round` of the value already in `[0, 360)`, then `% 360` so a rounded `360` becomes `0`, zero-padded to 3 digits, then `°`. `20` prints `020°`. Size `font × 0.8`, fill `#1e3a8a`                                                               |
| Time     | `fmtMin` of that leg's TE (the sheet's whole-minute rule). Omitted when TE is null. Also omitted when the leg is shorter than the threshold below. Size `font × 0.75`, fill `#475569`, placed `font × 0.95` under the heading                                                                       |
| Offset   | The midpoint, moved by `font × 1.7` along a unit perpendicular. The first candidate is `(-dy, dx) / length`, the left of the leg from its start to its end. It is flipped when that direction points toward the centroid of the points. A dot product of 0 is not flipped. The points are not moved |
| North    | Near the north-east corner. Base centre `(maxX − font × 2.2, maxY − font × 2.4)`. The tip is `font × 1.7` further north; the base half-width is `font × 0.42`. Fill `#0f172a`. The letter `N` is size `font`, weight 700, fill `#0f172a`                                                            |
| Scale    | Bar and label below                                                                                                                                                                                                                                                                                 |

The time threshold is `max(routeSpanNm × 0.08, 0.5)` Nm. A length that is not `> 0` is hidden. A length strictly below that threshold is hidden. The span in the threshold is the unpadded `routeSpanNm`, not `span`.

Scale length, in Nm, drawn in the same coordinates so it matches the route unless the clamp applies:

```
target   = max(span × 0.28, 1)
steps    = 1, 2, 5, 10, 20, 50, 100, 200
nice     = largest step that is ≤ target
scaleNm  = min(nice, viewWidth × 0.45)
```

`viewWidth` is the padded east-west width. The bar starts at `(minX + font, minY + font × 1.3)` and runs east for `scaleNm`. Stroke `#0f172a`, width `span × 0.008`, square caps. The label is `{scaleNm} Nm` centred under the bar, size `font × 0.85`, fill `#334155`. A long north-south route can make `viewWidth × 0.45` smaller than `nice`, and then the label is that shorter number, not a step from the list.

On screen the SVG background is `#f8fafc`, with a 1px `#d0d7de` border and radius 6px.

Checks. 60 Nm at RM 0, 90, 180, and 270 ends 60 Nm north, east, south, and west. Four chained 10 Nm legs at those same tracks return to the start, and `routeSpanNm` is 10. The LFPN → LFPT sample (no wind) has span about 26.6 Nm, so the time threshold is about 2.13 Nm and every leg shows its time. Headings are `250°`, `345°`, `020°`, `076°`. Times are `5'`, `7'`, `4'`, `5'`. The scale bar reads `5 Nm`. Markers are LFPN, Etangs HOL, PT SW, PT W, LFPT.

## Language

French is the default. `<html lang>` and `document.title` follow the switch. The choice is `vfr_nav_log:lang`. The flags are inline SVGs (French tricolour, Union Jack), `aria-pressed` on the active one, and they are not in the tab order. The pressed button is `#1f5fae` with white text.

Both dictionaries have the same keys. `{name}`, `{n}`, `{label}`, `{max}`, and `{rows}` are replaced; an unknown `{token}` is left as written. Sidebar section titles are uppercased by CSS (see Sidebar). Where the French and English cells below are identical, that string is not translated.

| Key               | French                                                                                                                                                                                 | English                                                                                                                               |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `title`           | Log de nav VFR                                                                                                                                                                         | VFR nav log                                                                                                                           |
| `xLink`           | X                                                                                                                                                                                      | X                                                                                                                                     |
| `sidebarLabel`    | Commandes                                                                                                                                                                              | Controls                                                                                                                              |
| `sectionAircraft` | Avion                                                                                                                                                                                  | Aircraft                                                                                                                              |
| `sectionRoute`    | Route                                                                                                                                                                                  | Route                                                                                                                                 |
| `sectionNavlog`   | Navlog                                                                                                                                                                                 | Navlog                                                                                                                                |
| `print`           | Imprimer                                                                                                                                                                               | Print                                                                                                                                 |
| `routePlot`       | Tracé de route                                                                                                                                                                         | Route plot                                                                                                                            |
| `close`           | Fermer                                                                                                                                                                                 | Close                                                                                                                                 |
| `plotGap`         | Branche {rows} : distance ou RM manquante entre deux branches valides.                                                                                                                 | Leg {rows}: distance or RM missing between two valid legs.                                                                            |
| `plotGaps`        | Branches {rows} : distance ou RM manquante entre deux branches valides.                                                                                                                | Legs {rows}: distance or RM missing between two valid legs.                                                                           |
| `newFlight`       | Nouveau vol                                                                                                                                                                            | New flight                                                                                                                            |
| `exportJson`      | Exporter                                                                                                                                                                               | Export                                                                                                                                |
| `importJson`      | Importer                                                                                                                                                                               | Import                                                                                                                                |
| `tas`             | TAS                                                                                                                                                                                    | TAS                                                                                                                                   |
| `tasUnit`         | Unité TAS                                                                                                                                                                              | TAS unit                                                                                                                              |
| `tasUnitLabel`    | Unité de la TAS                                                                                                                                                                        | TAS unit                                                                                                                              |
| `flow`            | Conso                                                                                                                                                                                  | Flow                                                                                                                                  |
| `flowUnitLabel`   | Unité de la consommation                                                                                                                                                               | Fuel flow unit                                                                                                                        |
| `cont`            | Cont.                                                                                                                                                                                  | Cont.                                                                                                                                 |
| `contLabel`       | Contingence (%)                                                                                                                                                                        | Contingency (%)                                                                                                                       |
| `confirmReplace`  | Remplacer le vol en cours ?                                                                                                                                                            | Replace the current flight?                                                                                                           |
| `confirmNew`      | Effacer le vol en cours (avion et carburant conservés) ?                                                                                                                               | Clear the current flight (aircraft and fuel are kept)?                                                                                |
| `exported`        | Vol exporté.                                                                                                                                                                           | Flight exported.                                                                                                                      |
| `imported`        | Importé : {name}                                                                                                                                                                       | Imported: {name}                                                                                                                      |
| `importError`     | Import impossible : fichier JSON invalide.                                                                                                                                             | Import failed: invalid JSON file.                                                                                                     |
| `disclaimer`      | Aide à la préparation uniquement. Recouper systématiquement les valeurs avec l'E6B / la navigation à l'estime et valider avec ton instructeur. Les données restent dans ce navigateur. | Planning aid only. Cross-check every value with an E6B / dead reckoning and confirm with your instructor. Data stays in this browser. |
| `langGroup`       | Langue                                                                                                                                                                                 | Language                                                                                                                              |
| `langFr`          | FR                                                                                                                                                                                     | FR                                                                                                                                    |
| `langEn`          | EN                                                                                                                                                                                     | EN                                                                                                                                    |
| `zVol`            | Z vol                                                                                                                                                                                  | Alt                                                                                                                                   |
| `zSecu`           | Z sécu                                                                                                                                                                                 | MSA                                                                                                                                   |
| `dist`            | Dist.                                                                                                                                                                                  | Dist.                                                                                                                                 |
| `nmRest`          | Nm Rest.                                                                                                                                                                               | Nm left                                                                                                                               |
| `rm`              | RM                                                                                                                                                                                     | MT                                                                                                                                    |
| `tsv`             | TSV                                                                                                                                                                                    | TAS time                                                                                                                              |
| `te`              | TE                                                                                                                                                                                     | ETE                                                                                                                                   |
| `he`              | HE                                                                                                                                                                                     | ETA                                                                                                                                   |
| `hr`              | HR                                                                                                                                                                                     | ATA                                                                                                                                   |
| `report`          | Report                                                                                                                                                                                 | Report                                                                                                                                |
| `obs`             | Observations                                                                                                                                                                           | Observations                                                                                                                          |
| `total`           | Total                                                                                                                                                                                  | Total                                                                                                                                 |
| `block`           | Bloc                                                                                                                                                                                   | Block                                                                                                                                 |
| `wind`            | Vw                                                                                                                                                                                     | Wind                                                                                                                                  |
| `xmax`            | Xmax                                                                                                                                                                                   | Xmax                                                                                                                                  |
| `turningPoint`    | Point tournant                                                                                                                                                                         | Turning point                                                                                                                         |
| `fuel`            | Fuel                                                                                                                                                                                   | Fuel                                                                                                                                  |
| `comments`        | Commentaires                                                                                                                                                                           | Comments                                                                                                                              |
| `point1`          | Top                                                                                                                                                                                    | Top                                                                                                                                   |
| `point2`          | Cap / Recalage gyro                                                                                                                                                                    | Hdg / Gyro align                                                                                                                      |
| `point3`          | Axe / Altitude                                                                                                                                                                         | Track / Altitude                                                                                                                      |
| `point4`          | Météo / Moteur                                                                                                                                                                         | Weather / Engine                                                                                                                      |
| `point5`          | Estimée / Essence                                                                                                                                                                      | ETA / Fuel                                                                                                                            |
| `point6`          | Radio / Radio nav.                                                                                                                                                                     | Radio / Nav                                                                                                                           |
| `fuelTrip`        | Trip:                                                                                                                                                                                  | Trip:                                                                                                                                 |
| `fuelCont`        | Cont.:                                                                                                                                                                                 | Cont.:                                                                                                                                |
| `fuelAlt`         | Alt:                                                                                                                                                                                   | Alt:                                                                                                                                  |
| `fuelReserve`     | Reserv:                                                                                                                                                                                | Reserv:                                                                                                                               |
| `fuelExtra`       | Extra:                                                                                                                                                                                 | Extra:                                                                                                                                |
| `fuelNext`        | Next:                                                                                                                                                                                  | Next:                                                                                                                                 |
| `fuelSum`         | Sum=                                                                                                                                                                                   | Sum=                                                                                                                                  |
| `departure`       | Départ                                                                                                                                                                                 | Departure                                                                                                                             |
| `legName`         | Branche {n}                                                                                                                                                                            | Leg {n}                                                                                                                               |
| `ariaZvol`        | {name} : Z vol (ft)                                                                                                                                                                    | {name}: altitude (ft)                                                                                                                 |
| `ariaDist`        | {name} : distance (Nm)                                                                                                                                                                 | {name}: distance (Nm)                                                                                                                 |
| `ariaRm`          | {name} : RM, route magnétique (°)                                                                                                                                                      | {name}: MT, magnetic track (°)                                                                                                        |
| `ariaZsecu`       | {name} : Z sécu (ft)                                                                                                                                                                   | {name}: MSA (ft)                                                                                                                      |
| `ariaTsv`         | {name} : TSV                                                                                                                                                                           | {name}: TAS time                                                                                                                      |
| `ariaReportDep`   | Départ : report (nom, fréquences)                                                                                                                                                      | Departure: report (name, frequencies)                                                                                                 |
| `ariaReportArr`   | Branche {n} : report d'arrivée (nom, fréquences)                                                                                                                                       | Leg {n}: arrival report (name, frequencies)                                                                                           |
| `ariaObsDep`      | Départ : observations                                                                                                                                                                  | Departure: observations                                                                                                               |
| `ariaObsArr`      | Branche {n} : observations                                                                                                                                                             | Leg {n}: observations                                                                                                                 |
| `hintReport`      | Nom, fréquences…                                                                                                                                                                       | Name, frequencies…                                                                                                                    |
| `hintObs`         | Observations…                                                                                                                                                                          | Observations…                                                                                                                         |
| `ad`              | AD                                                                                                                                                                                     | AD                                                                                                                                    |
| `adTitle`         | Aérodrome                                                                                                                                                                              | Aerodrome                                                                                                                             |
| `ariaAd`          | {name} : aérodrome                                                                                                                                                                     | {name}: aerodrome                                                                                                                     |
| `ctr`             | CTR                                                                                                                                                                                    | CTR                                                                                                                                   |
| `ctrTitle`        | Espace aérien contrôlé                                                                                                                                                                 | Controlled airspace                                                                                                                   |
| `ariaCtr`         | {name} : espace aérien contrôlé                                                                                                                                                        | {name}: controlled airspace                                                                                                           |
| `reportActions`   | Actions du report                                                                                                                                                                      | Report actions                                                                                                                        |
| `moreActions`     | Plus d'actions                                                                                                                                                                         | More actions                                                                                                                          |
| `windDir`         | Vent : direction (°)                                                                                                                                                                   | Wind: direction (°)                                                                                                                   |
| `windSpeed`       | Vent : vitesse (kt)                                                                                                                                                                    | Wind: speed (kt)                                                                                                                      |
| `blocOut`         | Bloc : départ                                                                                                                                                                          | Block: off                                                                                                                            |
| `blocIn`          | Bloc : arrivée                                                                                                                                                                         | Block: on                                                                                                                             |
| `ariaComments`    | Commentaires                                                                                                                                                                           | Comments                                                                                                                              |
| `hintComments`    | Commentaires…                                                                                                                                                                          | Comments…                                                                                                                             |
| `fuelMinutes`     | Carburant : {label} (minutes)                                                                                                                                                          | Fuel: {label} (minutes)                                                                                                               |
| `insertAfter`     | Insérer une branche après la branche {n}                                                                                                                                               | Insert a leg after leg {n}                                                                                                            |
| `removeLeg`       | Supprimer la branche {n}                                                                                                                                                               | Delete leg {n}                                                                                                                        |
| `addLeg`          | + Ajouter une branche ({n}/{max})                                                                                                                                                      | + Add a leg ({n}/{max})                                                                                                               |
| `warnTas`         | TAS manquante ou invalide.                                                                                                                                                             | TAS missing or invalid.                                                                                                               |
| `warnWindSpeed`   | Vitesse du vent négative.                                                                                                                                                              | Negative wind speed.                                                                                                                  |
| `warnWindDir`     | Direction du vent manquante (vent ignoré).                                                                                                                                             | Wind direction missing (wind ignored).                                                                                                |
| `warnDist`        | Branche {n} : distance invalide.                                                                                                                                                       | Leg {n}: invalid distance.                                                                                                            |
| `warnRm`          | Branche {n} : RM manquante (cap et TE non calculés).                                                                                                                                   | Leg {n}: MT missing (heading and ETE not computed).                                                                                   |
| `warnRmRange`     | Branche {n} : RM supérieur à 360 (cap et TE non calculés).                                                                                                                             | Leg {n}: MT above 360 (heading and ETE not computed).                                                                                 |
| `warnCross`       | Branche {n} : vent travers ≥ TAS, route impossible.                                                                                                                                    | Leg {n}: crosswind ≥ TAS, route impossible.                                                                                           |
| `warnGs`          | Branche {n} : vitesse sol ≤ 0, route impossible.                                                                                                                                       | Leg {n}: groundspeed ≤ 0, route impossible.                                                                                           |
| `warnFlow`        | Consommation manquante ou invalide.                                                                                                                                                    | Fuel flow missing or invalid.                                                                                                         |
| `warnContingency` | Contingence invalide (0–100) : le calcul utilise 0 %.                                                                                                                                  | Contingency invalid (0–100); the calculation uses 0%.                                                                                 |

`{name}` is `departure` for the top block and `legName` for a leg. The fuel minute label strips `:` and `=` from the row label before substituting `{label}`.

## Keyboard

Tab and Shift+Tab walk this order. Stops that are not on screen (an inactive TSV, or a report toolbar that is closed) are skipped. Sidebar buttons, the flags, `×`, `+`, and the add-leg button are mouse-only (`tabIndex = -1`). The open report toolbar is in the order: AD, then CTR, then `…` when that button is shown.

1. TAS, TAS unit, fuel flow, fuel unit, contingency.
2. Each leg: Z vol, Z sécu, Dist., RM. Then the next leg.
3. Each TSV (read-only).
4. Each report, departure first, then each leg's arrival. An open toolbar's AD, CTR, and `…` follow that report.
5. Each observations cell, in that same order.
6. Block off, block on, wind direction, wind speed.
7. Fuel Alt, Reserv, Extra, Next.
8. Commentaires.

Enter on a single-line editor moves the same way (Shift+Enter backward) and then blurs into the next stop. Enter on a multi-line cell inserts a line. Ctrl+Enter or Cmd+Enter leaves it. Escape blurs the editor and closes the report toolbar. Escape on a toolbar button does the same: one Escape, and the cell is left. Escape while the route plot is open also closes that dialog. A focused TSV cell does not handle Enter; Tab leaves it. Space or Enter on a focused AD or CTR toggle flips it.

Focus paints the cell `#fff4b3` at 75% opacity with a 2px `#1f5fae` outline. A number cell selects its text on focus. A multi-line cell puts the caret at the end. An empty multi-line cell shows its hint on hover.

| Shortcut        | Effect                                                              |
| --------------- | ------------------------------------------------------------------- |
| Ctrl+Z or Cmd+Z | Undo one flight step, when focus is not in a text field or textarea |
| Ctrl+Y or Cmd+Y | Redo. Shift+Z is not redo                                           |
| Ctrl+P or Cmd+P | The browser's print                                                 |

Alt or Shift on Z or Y is ignored. A focused `<input type="text">` or `<textarea>` keeps the browser's own undo for that field. A step is recorded on blur, one per field edit, only if the value changed. Number fields store the sanitised text. The unit dropdowns, the AD and CTR toggles, row buttons, **Nouveau vol**, and import record immediately. Undo and redo restore both flags with the flight. A new step clears the redo stack. The past and the future each keep at most 15 snapshots. Reload clears both.

## Import and export

Both use the version-2 wrapper, pretty-printed with two spaces. A bare flight object is also accepted. Legs beyond 20 are dropped. A non-object is rejected.

**Importer** opens `accept="application/json,.json"`. On a flight that still equals a new flight, it replaces without asking. Otherwise it asks `confirmReplace`. Failure sets the status to `importError` and does not change the flight. Success sets `imported` with the file name. The file input is cleared afterwards.

**Exporter** downloads without asking. The status becomes `exported`. The file name is `navlog.json`, or `navlog-{from}-{to}.json` when the first line of the departure or of the last arrival is non-empty. Each of those lines is trimmed and every run of characters outside `[A-Za-z0-9_]` and `-` becomes `_`. LFPN to LFPT is `navlog-LFPN-LFPT.json`.

## Version and release

The drawn version is `package.json` `version`, injected at build time. It is `0.1.0` in this tree.

A release:

1. Bump the version in `package.json` and `package-lock.json`. Update `CHANGELOG.md` (Keep a Changelog).
2. Open a pull request from `develop` into `main`. The Admin merges it with **Create a merge commit**, never a squash.
3. Tag `vX.Y.Z` on `main`.
4. Publish a GitHub Release whose notes are that changelog section.

The merge to `main` publishes `dist/` to the `gh-pages` root and does not delete `develop/`. A feature pull request into `develop` may be squashed. Syncs between `develop` and `main`, in either direction, use a merge commit.

Any behaviour or layout change updates this file in the same pull request.

## Tests and verification

Before a task is done: `make test`, `make lint`, `npm run typecheck`, and `npm run build`.

CI (`ci`) on a pull request to `develop` or `main`, and on a push to `develop`: `npm ci`, `make lint`, `npm run typecheck`, `make test`, `npm run build`, Node 22.

The browser harness is `.cursor/skills/verify-vfr-nav-log/verify.mjs`:

```
node .cursor/skills/verify-vfr-nav-log/verify.mjs launch
node .cursor/skills/verify-vfr-nav-log/verify.mjs doctor
node .cursor/skills/verify-vfr-nav-log/verify.mjs drive import-export
node .cursor/skills/verify-vfr-nav-log/verify.mjs cleanup
```

`launch` serves a fresh dev server. A new page is French, titled `Log de nav VFR`, with six blank legs and no `LFPN`. `drive import-export` imports the sample through **Importer**, reloads, exports, and screenshots screen and print. There is no scripted `drive route-plot`. The route-plot checks are `tests/track.test.ts` and `.cursor/skills/verify-vfr-nav-log/features/route-plot.md`.

## Known gaps

None. Where two requests disagreed, the rule in this file is the later one: wind is knots only; Xmax is `#dbe5f1`; print is always two-up; there is no sample-flight button and no Déroutement column; fuel keeps a trailing zero; a new flight has 6 legs; undo has no buttons and redo is Ctrl+Y or Cmd+Y.

# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
This release is **v1.0.0.0**.

## [Unreleased]

### Fixed

- A contingency outside 0–100 warns, instead of silently counting as 0%. The fuel sum still uses 0%.
- When headwind makes ground speed zero or negative, the heading cell stays blank and the ground-speed warning is shown. Estimated time stays empty.
- A magnetic track above 360 warns and is not used for heading or estimated time.

### Changed

- Fuel litres in the docs match the sheet: one decimal, trailing zero dropped.

## [1.0.0.0] - 2026-12-02

### Added

#### Printed sheet layout

- A4 landscape log, laid out like the Excel form.
- Columns: Z vol / Z sécu, Dist. / Nm Rest., RM, TSV, TE, HE, HR, Report, Observations.
- Chevrons between TE and the waypoint row. The first row of every page is hatched, including the HE cell.
- A Total row under the last leg: total distance, still-air time, and estimated time. Bloc, Vw, and Xmax sit in the bar below.
- Lower boxes: Point tournant, Fuel, and Commentaires.
- Frequency lines in green. The first Report line of an airfield is red. In Observations, only frequency lines are bold.

#### Calculations

- Wind correction, heading, and ground speed from TAS, wind, and magnetic track.
- Still-air time (TSV) and wind-corrected time (TE).
- Nautical miles remaining at the start of each leg.
- Fuel Trip, Cont., Alt, Reserv, Extra, Next, and Sum, in minutes and litres.
- Editable contingency percentage (default 10). TAS in knots or km/h. Wind speed in knots.

#### Editing

- The sheet itself is the editor.
- Add a leg under a row, remove a leg, or append one.
- Tab and Enter walk the top strip, then each leg's Z vol, Z sécu, Dist., and RM, then every TSV, Report, and Observations cell, then Bloc, wind, fuel, and Commentaires.
- An AD checkbox on each Report cell, used with the mouse, marks an airfield.

#### Printing

- Legs continue on further pages. Each page repeats the column header and the footer, and repeats the previous page's last band as its hatched first row.
- Print is always two-up: page 1 beside page 2, page 3 beside page 4. A one-page log, or an odd last page, has a blank form on the right.

#### Toolbar

- Nouveau vol clears the legs and keeps the aircraft and fuel settings.
- Importer and Exporter read and write the flight as JSON.
- French and English, switched with flags. French is the default, the choice is remembered, and entered text is not translated.
- The header and the planning-aid note are centered on the sheet width.

#### Persistence

- The current flight is saved in the browser and restored on the next visit.

#### Logo

- Favicon, PNG icons, an Apple touch icon, and a web app manifest.

#### Development

- `make install`, `make test`, and `make lint`.
- ESLint, Prettier, and Vitest.

### Notes

Planning aid only. Not a certified navigation tool.

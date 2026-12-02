# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
This release is **v0.1.0**.

## [0.1.0] - 2026-12-02

### Added

#### Printed sheet layout

- A4 landscape log, laid out like the Excel form.
- Columns: Z vol / Z sécu, Dist. / Nm Rest., RM, TSV, TE, HE, HR, Report, Observations.
- Chevrons between TE and the waypoint row. The first row of every page is hatched, including the HE cell.
- The sheet's outer border is rounded.
- A Total row under the last leg: total distance, still-air time, and estimated time. Bloc, Vw, and Xmax sit in the bar below.
- Lower boxes: Point tournant, Fuel, and Commentaires.
- Frequency lines in green. The first Report line of an airfield is red. In Observations, only frequency lines are bold.
- Report cells are top-aligned, with the same top padding as Observations.

#### Calculations

- Wind correction, heading, and ground speed from TAS, wind, and magnetic track.
- Still-air time (TSV) and wind-corrected time (TE).
- Nautical miles remaining at the start of each leg.
- Fuel Trip, Cont., Alt, Reserv, Extra, Next, and Sum, in minutes and in the selected unit. Each figure prints to 1 decimal, including a trailing zero (7 prints as 7.0).
- Fuel flow can be US gallons per hour. L/h stays the default. With G/h selected, every fuel quantity prints in gallons.
- Editable contingency percentage (default 10). A value outside 0–100 warns and counts as 0%. TAS in knots or km/h. Wind speed in knots.
- A magnetic track above 360 warns and is not used for heading or estimated time.
- When headwind makes ground speed zero or negative, the heading cell stays blank, estimated time stays empty, and a warning is shown.

#### Editing

- The sheet itself is the editor.
- TAS and its unit dropdown share one sidebar row. Fuel flow, its L/h or G/h unit, and contingency line up with it, and the unit type is smaller than the values.
- An empty flight starts with 6 legs.
- Add a leg directly under the clicked leg's Report name, so that name stays with the leg and the blank row comes next. The button under the sheet follows the same rule for the focused leg, and appends when no leg is current. (#22, #23, #24)
- Remove a leg, down to one.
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
- Admin's inputs are logged in `docs/INPUTS.md`.
- GitHub Pages deploy from `main`: [https://vibedb.github.io/vfr_nav_log/](https://vibedb.github.io/vfr_nav_log/).
- The version is read from `package.json` and shown in the sidebar footer, and in print as a small light mark in the page corner.

### Notes

Planning aid only. Not a certified navigation tool.

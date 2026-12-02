# Language and warnings

The flag switch changes the interface language. Invalid contingency, a track above 360, and a headwind that stops the leg each show a warning on the page.

## Sub-features

- `lang-en` switches labels to English and sets `html lang` to `en`.
- `warn-contingency` warns when contingency is outside 0–100.
- `warn-rm` warns when the track is above 360 and does not show a heading.
- `warn-gs` warns when headwind makes ground speed zero or negative and leaves the heading blank.

## How to get to it (user POV)

- Choose **EN** or **FR** at the bottom of the sidebar.
- Type in **Cont.**, or in a leg's RM cell.

## Driving it with verify.mjs

Preconditions:

- `doctor` is healthy and the context is fresh (French). There is no scripted `drive language-warnings` yet.

- **English.** Click `button` name `EN`. `document.documentElement.lang` is `en`. The heading is `VFR nav log` and **Importer** is now `Import`. Reload: `localStorage` key `vfr_nav_log:lang` is `en`.
- **French again.** Click `FR`. The heading is `Log de nav VFR`.
- **Contingency.** Fill the textbox named `Contingence (%)` with `150` and leave it. `ul.warnings` contains `Contingence invalide`. Trip still calculates; the warning says the calculation uses 0 %.
- **Track.** Import the sample, then set `Branche 1 : RM, route magnétique (°)` to `400`. The warning contains `RM supérieur à 360`. The red heading cell for that leg is empty.
- **Headwind.** Set TAS to `100`, wind direction `90`, wind speed `120`, and leg 1 RM to `90`. The warning contains `vitesse sol`. The heading cell is empty.
- **Proof.** Screenshot the warning list and the heading cell, and record `lang` from `localStorage` after reload.

## Gotchas

- Wind speed is knots. The unit dropdown is TAS only (`Unité de la TAS`).
- Contingency `10` and an empty contingency do not warn. Do not treat a missing warning as a failure for those values.
- The English TSV header is `TAS time`. Do not require a different English label.

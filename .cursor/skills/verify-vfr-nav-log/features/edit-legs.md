# Edit legs and calculations

Editing a leg's distance or track updates the heading, the estimated time, the remaining distance, and the fuel minutes on the sheet.

## Sub-features

- `edit-dist` changes a leg distance and the totals that depend on it.
- `edit-rm` changes the magnetic track and the red heading.
- `edit-fuel-inputs` changes Alt, Reserv, Extra, or Next minutes.

## How to get to it (user POV)

- Click the distance, track, altitude, or fuel cell on the sheet and type.
- Tab from the top strip (TAS, unit, fuel flow, contingency) into Z vol, Z sécu, Dist., and RM. That order is not a separate entry point for saving a value; the value changes when the cell input changes.

## Driving it with verify.mjs

Preconditions:

- `doctor` is healthy and the sample flight is on the sheet via the import journey. No scripted `drive edit-legs` exists yet. Follow these steps in a fresh context after import. Do not write `localStorage` yourself.
- With no wind, leg 1 of the sample shows distance `11 Nm`, track `250 °`, and heading `250 °`.

- **Change distance.** Click the textbox named `Branche 1 : distance (Nm)`, replace `11` with `20`, and leave the field. The distance cell shows `20 Nm`. The total distance is no longer `47 Nm`. Reload: `localStorage` stores `"dist": "20"` on the first leg.
- **Change track.** Click `Branche 1 : RM, route magnétique (°)` and set `90`. The red heading under that leg is no longer `250 °`.
- **Proof.** Screenshot `.screen-sheet` before and after the edit, and save the reloaded `vfr_nav_log:flight:v1` value next to the screenshots.

## Gotchas

- Number cells keep digits and one separator. A letter is dropped, so the stored value may not be what was typed.
- Displayed times are whole minutes. A one-tenth change can round to the same printed minute; compare `localStorage` or the unrounded fuel minutes if the sheet text does not move.
- The sample has no wind, so heading equals the track until wind or the track changes.

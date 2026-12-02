# Route plot

The user can open a sketch of the planned route. It is dead reckoning from each leg's track, ground speed, and time, not a map.

## Sub-features

- `route-plot-open` is the **Tracé de route** button in the Navlog section.
- `route-plot-draw` shows waypoint names, heading and time at midpoints, a north arrow, and an Nm scale.
- `route-plot-print` prints that sketch on its own page. **Imprimer** still prints the nav log.

## How to get to it (user POV)

- Choose **Tracé de route** under **Navlog**.
- Choose **Fermer**, or press Esc, to leave it.
- Choose **Imprimer** inside the popup to print the sketch.

## Driving it with verify.mjs

Preconditions:

- `doctor` is healthy. Import the sample first so the route has several legs. There is no scripted `drive route-plot` yet.

- **Open.** Click `Tracé de route`. A dialog shows the route sketch.
- **Print.** Click `Imprimer` inside the dialog. Under print media with `body.print-plot`, the sidebar is hidden and the sketch is the page. Without that class, **Imprimer** in the sidebar still prints the nav log and the dialog is hidden.

## Gotchas

- A leg is drawn only when both the distance and the RM are filled. Blank rows at the start or the end are left out.
- A blank row between two drawn legs shows an error and no plot. Imprimer in the popup stays disabled.
- A very short leg has a heading label and no time label.
- There is no zoom, pan, or map background.

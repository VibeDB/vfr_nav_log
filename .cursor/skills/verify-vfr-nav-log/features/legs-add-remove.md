# Add and remove legs

The user can insert a leg under an existing one, or delete a leg. The sheet grows. Past one page, print repeats the last band on the next page.

## Sub-features

- `leg-insert` inserts a blank leg after a chosen leg and focuses that new row.
- `leg-append` uses the button under the sheet. It inserts below the focused leg, or adds at the end when no leg is current, up to 20. Focus moves to the new row.
- `leg-remove` deletes a leg when more than one remains.

## How to get to it (user POV)

- Choose **+** beside a leg (accessible name `Insérer une branche après la branche N`).
- Choose **×** beside a leg (`Supprimer la branche N`).
- Choose **+ Ajouter une branche (n/20)** under the sheet.

## Driving it with verify.mjs

Preconditions:

- `doctor` is healthy. Import the sample first through the file input so the sheet shows four legs and the button reads `+ Ajouter une branche (4/20)`. There is no scripted `drive legs-add-remove` yet.

- **Append.** With no leg cell focused, click `button` whose name matches `Ajouter une branche`. The label becomes `(5/20)` and the new empty leg is last. Reload: `localStorage` has five legs.
- **Insert.** Click `Insérer une branche après la branche 1`, the + on the leg that ends at `Etangs HOL`. A blank report appears directly under `Etangs HOL`. `PT SW` stays on the next leg. The new distance cell is empty, and focus is on the new row. The button under the sheet does the same when that leg is focused.
- **Remove.** Click `Supprimer la branche 1`. `Etangs HOL` is gone and the count in the append button drops by one.
- **Proof.** Screenshot the sheet after each action and save the reloaded flight JSON. A longer flight (enough legs to pass one page) is a separate check: under print media, `.print-pages .sheet` count is greater than two.

## Gotchas

- **×** is disabled when only one leg remains. The journey fails if it tries to delete that last leg.
- The append button is disabled at 20 legs. Do not treat a disabled button as a successful add.
- **Nouveau vol** asks `Effacer le vol en cours (avion et carburant conservés) ?` and is not an add/remove path.
- Insert and append are mouse-only. They are not in the Tab order.

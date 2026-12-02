# Undo and redo

The user can undo and redo changes to the nav log and the aircraft values from the keyboard. There are no undo or redo buttons. History is the last 15 steps and is forgotten on reload.

## Sub-features

- `undo-shortcut` is Ctrl+Z or Cmd+Z. Redo is Ctrl+Shift+Z or Cmd+Shift+Z.
- `undo-field` is one step per field, taken when the field is left, not per keystroke. While the field is focused, Ctrl/Cmd+Z stays with the browser.
- `undo-structure` covers adding, inserting, deleting, and reordering legs, plus New flight, Import, and the aircraft values.

## How to get to it (user POV)

- With no text field focused, press Ctrl+Z or Cmd+Z to undo, and Ctrl+Shift+Z or Cmd+Shift+Z to redo.
- The Navlog section has Print only.

## Driving it with verify.mjs

Preconditions:

- `doctor` is healthy and the context is fresh. There is no scripted `drive undo-redo` yet.

- **Shortcut.** Edit a distance and leave the cell. Click the sheet background so no text field is focused. Press Ctrl+Z. The distance is back. Press Ctrl+Shift+Z. The distance returns.
- **No buttons.** The sidebar has no Annuler or Rétablir control. Under print media the sidebar is not shown.

## Gotchas

- Typing inside a cell is not an undo step until the cell is left. Ctrl+Z while typing undoes text in that cell only.
- Reload clears the history. The saved flight stays.
- There is no undo button to click.

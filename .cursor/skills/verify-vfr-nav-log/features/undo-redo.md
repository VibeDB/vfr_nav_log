# Undo and redo

The user can undo and redo changes to the nav log and the aircraft values. History is the last 15 steps and is forgotten on reload.

## Sub-features

- `undo-button` and `redo-button` sit in the Navlog section, next to Print. They are greyed out when there is nothing to undo or redo.
- `undo-shortcut` is Ctrl+Z or Cmd+Z. Redo is Ctrl+Shift+Z, Cmd+Shift+Z, or Ctrl+Y.
- `undo-field` is one step per field, taken when the field is left, not per keystroke. While the field is focused, Ctrl/Cmd+Z stays with the browser.
- `undo-structure` covers adding, inserting, deleting, and reordering legs, plus New flight, Import, and the aircraft values.

## How to get to it (user POV)

- Choose **Annuler** or **Rétablir** under **Navlog**, next to **Imprimer**.
- Or use the shortcuts when focus is not in a text field.

## Driving it with verify.mjs

Preconditions:

- `doctor` is healthy and the context is fresh. There is no scripted `drive undo-redo` yet.

- **Buttons.** On a fresh flight both buttons are disabled. Edit a distance and leave the cell. **Annuler** becomes enabled. Click it: the distance is back. Click **Rétablir**: the distance returns.
- **Shortcut.** With no text field focused, press Ctrl+Z. The last committed change is undone.
- **Print.** Under print media the sidebar, including both buttons, is not shown.

## Gotchas

- Typing inside a cell is not an undo step until the cell is left. Ctrl+Z while typing undoes text in that cell only.
- Reload clears the history. The saved flight stays.
- The buttons are in the sidebar, which print CSS hides. They are not on the sheet.

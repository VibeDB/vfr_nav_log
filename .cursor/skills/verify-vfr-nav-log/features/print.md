# Print two-up

Printing always places two sheets on each landscape page: the log on the left and the next page, or a blank form, on the right.

## Sub-features

- `print-one-page` shows the sample on the left and a blank form on the right.
- `print-multi-page` pairs later pages and repeats the previous page's last band as the hatched first row.
- `print-screen-hidden` keeps the sidebar and the other screen controls off the printed page.

## How to get to it (user POV)

- Choose **Imprimer**, or use the browser print command. There is no side-by-side checkbox.

## Driving it with verify.mjs

Preconditions:

- `doctor` is healthy. Import the sample through the file input first. Do not call `window.print()`; that opens the browser dialog and is not the proof. There is no scripted `drive print` yet.

- **Show print.** `page.emulateMedia({ media: 'print' })`. `.screen-sheet` is not visible. `.print-pages .sheet` has two nodes for the sample: the left one contains `LFPN`, the right one does not.
- **Record.** `page.pdf({ format: 'A4', landscape: true, printBackground: true })` writes a PDF. A screenshot of the print media is the image proof.
- **Long flight.** Only if the imported file has enough legs to paginate. Otherwise report the journey failed because the sample fixture is one page, and do not invent extra legs inside this feature's proof unless they were added through **+ Ajouter une branche**.

## Gotchas

- `.print-pages` is `display: none` on screen. A screenshot taken without print media does not prove printing.
- The blank right half still has column titles. Absence of `LFPN` on that half is the check, not an empty document.
- **Imprimer** calls `window.print()`. Dismissing the dialog is not evidence that the two-up layout is correct.

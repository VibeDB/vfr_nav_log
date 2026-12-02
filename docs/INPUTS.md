# Inputs log — VFR Nav Log App

**Purpose.** This file keeps track of Admin's inputs (requests, decisions, corrections, answers and questions) for the VFR nav log web app (https://github.com/VibeDB/vfr_nav_log, branch `develop`), version by version.

**How it is maintained.** One section is added per version, **appended at the bottom in chronological order** (oldest version first). Existing sections are not rewritten, except to add a "Superseded by" note when a later input replaces an earlier one. Entry numbers (#n) are global and keep counting across versions.

**Conventions.**
- Each numbered entry is Admin's typed message, **verbatim**, in its original language (French or English). Spelling is the Admin's.
- The timestamp is the message time in Europe/Paris, as `YYYY-MM-DD HH:MM`.
- `→ Result:` says what was done. Commit hashes are short hashes on `develop`. "Superseded by" marks an entry later replaced. If a result cannot be tied to a commit, that is stated.
- Text in square brackets is a factual note added when writing this log, not Admin's words.

**Source.** The typed messages come from the full chat history of this app's conversation (extracted with their timestamps). Results come from the assistant replies in that history and, where a truncated reply omitted a hash, from the matching commit on `origin/develop` after `git fetch`.

## v1.0.0.0 — 2026-12-01 19:51 to 2026-12-02 00:21

Version declared by the Admin on 2026-12-02 00:15 (changelog `ed0a16e`). 72 typed entries are listed below, in thematic groups, numbered in chronological order.

### Scope & product decisions

7. 2026-12-01 20:11 — "you can check the layout and the excel I want to convert in the "dev" branch, in docs"  
   → Result: The Excel file and the print-layout screenshot in `docs` on `dev` were used as the layout and calculation reference. A first version was pushed to `develop` by 20:31 (commits `8e87179`, `448ca7e`, `83de86f` in the git history; the assistant report of that push does not itself name the hashes). It included the calculations, a printable A4 landscape sheet, browser persistence, and JSON import/export.

### Stack, repo & process

1. 2026-12-01 19:51 — "can you link to a git repo on my computer ?"  
   → Result: The bot explained it can read and run commands on the computer, each action needing approval, and recommended a hosted repo instead. No local repo was linked.
2. 2026-12-01 19:51 — "already have a repo"  
   → Result: The bot asked whether it was already hosted and requested the URL.
3. 2026-12-01 19:52 — "https://github.com/mxdbld/vfr_nav_log"  
   → Result: The repo was cloned; it was empty, with default branch `develop`. Later moved (see the 21:16 entry).
4. 2026-12-01 20:06 — "check, and redo cli"  
   → Result: GitHub CLI sign-in was retried (the previous attempt had been denied).
5. 2026-12-01 20:08 — "try again"  
   → Result: The same device code was still valid; the authorize page was reopened. No new code.
6. 2026-12-01 20:09 — "redo"  
   → Result: Sign-in was restarted with a new device code. Completed shortly afterwards: the box was signed in to GitHub as mxdbld and could push to `vfr_nav_log`. (The following acknowledgement "done" is listed under skipped messages.)
8. 2026-12-01 20:17 — "do you have access to cursor ?"  
   → Result: The bot first said it could not drive the Cursor editor or cloud agents, then corrected itself at 20:22: cloud agents had become available. No code change.
10. 2026-12-01 20:37 — "[Slack invite link redacted]"  
   → Result: The invite was received; Slack was already being connected. The bot asked what to do there.
11. 2026-12-01 20:37 — "nothing for now, just connect"  
   → Result: Slack was connected and confirmed working. The bot would not post there unless asked.
16. 2026-12-01 21:00 — "switch to cursor agents for the rest of the dev"  
   → Result: Further development was switched to a Cursor cloud agent on `develop`. In-flight work (dynamic rows, units) was finished first (`e2f411b`). The first agent run started after the 21:17 UI-card confirmation.
17. 2026-12-01 21:14 — "commit first"  
   → Result: Confirmed already committed and pushed: `origin/develop` was at `e2f411b`, with no pending local changes. The GitHub Pages deploy commit was still unpushed, as deferred earlier.
18. 2026-12-01 21:16 — "repo has been moved to : https://github.com/VibeDB/vfr_nav_log"  
   → Result: The working copy was pointed at `VibeDB/vfr_nav_log`; `develop` was at `e2f411b`, with push access. Later work stayed on this URL.

### Sheet layout

12. 2026-12-01 20:46 — "have, for each cell, on the side, the option to check if it is an airfield. If yes, it switch to bold red on the first line, then green for the frequencies on the lines under in the cell"  
   → Result: An AD checkbox was added beside each Report cell (screen only): first line bold red when checked, following lines green (`249554f`). Frequency colouring was later generalised (see the 21:27 entry, `43544f4`). Hash taken from the git history at the 20:50 push.
20. 2026-12-01 21:27 — "in the "report" or "observation" columns, whenever you have a frequency, 3 numbers followed by a dot followed by one to three numbers, the line should be green. black otherwise (airfield not included)"  
   → Result: Each Report and Observations line that contains a frequency (`ddd.d` to `ddd.ddd`) is green; other lines are black. An AD-checked airfield name stays bold red (`43544f4`).
24. 2026-12-01 21:59 — "fix the artifact in the first row. Their is a vertical line that should not be there :"  
   The assistant described a vertical line descending under the hatched triangle of the first leg, in the HE column. The message ends with a colon; a screenshot is implied there.  
   → Result: The stray vertical line under the hatched triangle in the first band's HE column was removed. The fix landed in `4fbff81` (commit message: the TE rule stops at the hatched chevron), in the same push as the Fuel split and the Next colour.
46. 2026-12-01 23:11 — "put Xmax background cell in green"  
   → Result: The Xmax value cell was filled `#92D050` (`4771d6c`). Superseded by #48 and #49 (pale band colour `#dbe5f1`).
47. 2026-12-01 23:12 — "use the blank space under the last row to put : "Total" in the first Cell, the total distance in the second, the time in the fourth and estimated in the fifth"  
   → Result: A Total row was added under the last leg: "Total" in Z vol, total distance in Dist, total TSV in TSV, total TE in TE; last page only (`4c0e25a`).
48. 2026-12-01 23:12 — "the green is too bright, make it like the background"  
   → Result: Interpreted at first as applying to Trip, Cont., Sum and Xmax; immediately limited by the next message.
49. 2026-12-01 23:12 — "just for the xmax"  
   → Result: Only Xmax was changed, to the pale band colour `#dbe5f1`; Trip, Cont. and Sum stay `#92D050` (`4c0e25a`).
50. 2026-12-01 23:16 — "you can remove the total and calculated distance and time below then, to avoid duplicates. You can center in height bloc, vw and xmax cells"  
   → Result: The bottom bar no longer repeats Total, distance and time; Bloc, Vw and Xmax are centred in height (`52de0f4`).
51. 2026-12-01 23:16 — "fix this"  
   The assistant described a screenshot of the TE chevron lines crossing the Total row's "20'" cell.  
   → Result: The last chevron was stopped above the Total row; the TE total sits in a plain rectangular cell (`52de0f4`).
52. 2026-12-01 23:26 — "You should have kept the full height for the HE / HR and following cells"  
   → Result: The Total row is limited to the columns through TE. HE, HR, Report and Observations of the last leg keep full height down to the Bloc bar (`8dedc21`).
53. 2026-12-01 23:28 — "you can make this part vertical"  
   The assistant treated the attached screenshot as referring to the lower diagonal of the last chevron.  
   → Result: A vertical line was drawn on the TE/HE boundary, from the chevron point down to the Total row (`1b15502`). The lower diagonal was still present after this commit and was removed by the next entry.
54. 2026-12-01 23:34 — "remove it"  
   → Result: The lower diagonal under the last arrow was removed (`042db01`). A stray slash then remained across the red 5' (next entry).
55. 2026-12-01 23:38 — "remove the bar above the 5'"  
   → Result: The stray slash above the last leg's 5' TE value was removed (`4dd8628`).
56. 2026-12-01 23:39 — "move the triangle to the left so its right part aligns with the left of the HE column"  
   The assistant treated the attached screenshot as the hatched header triangle.  
   → Result: The hatched header triangle was shifted so its right edge sits on the TE/HE line (`15749b4`, with the next entry).
57. 2026-12-01 23:39 — "and put stripes in the HE cell, first row"  
   → Result: The HE cell of the first row is hatched, including on continuation pages (`15749b4`).
58. 2026-12-01 23:47 — "be careful, the the upper parts should be identical"  
   The assistant treated the attached screenshot as showing that the last leg's TE cell had lost its upper diagonal.  
   → Result: The last leg's upper TE diagonal and arrow point were restored to match the leg above. Below the point, the edge runs straight down the TE/HE line to the Total row (`93e58eb`).
65. 2026-12-01 23:57 — "Have the same font and size between the "observations lines" and the second+ lines of "report""  
   → Result: Observations text uses the same font and size as the Report lines under the waypoint name (`1473711`).
68. 2026-12-02 00:01 — "make the footer recommandation the same width"  
   → Result: The on-screen disclaimer under the sheet ("Aide à la préparation uniquement…") matches the sheet width; it is still not printed (`629e67e`).
69. 2026-12-02 00:05 — "in the "observations" row, only frequency lines should be bold"  
   → Result: In Observations, only the green frequency lines are bold; other lines use the same font and size at normal weight (`0a76622`).

### Columns & labels

14. 2026-12-01 20:52 — "inverse les colonnes RM et Dist"  
   → Result: Dist (with Nm Rest. under it) was placed before RM, including in the Tab order (`20c6dc3`).
42. 2026-12-01 23:00 — "remove the "Déroutement" column"  
   → Result: The Déroutement column was removed from the lower boxes (`76b565f`).

### Calculations

15. 2026-12-01 20:53 — "les vitesse entrées peuvent-etre en kt ou en km/h, rajoute une dropdown box, et supporte la conversion"  
   → Result: A kt/km/h selector was added for entered speeds, with conversion of existing values (`e2f411b`). At that point it applied to TAS and wind. Superseded in part by #19 (wind locked to knots).
19. 2026-12-01 21:21 — "wind should stay in knots, only the plane speed has different units"  
   → Result: The unit selector applies to TAS only; Vw always shows knots; a saved km/h wind is converted back to knots on load (`20c6dc3`, same commit as the Dist/RM swap).

### Fuel

21. 2026-12-01 21:55 — "add an input text for the contingency, default 10%"  
   → Result: An editable contingency percentage was added, default 10 (`9dcaf9b`). Placement was then corrected by the next entry.
22. 2026-12-01 21:55 — "no, keep the lower presentation as is, just make it a formula with an input text above"  
   → Result: The lower Fuel/Commentaires presentation was left unchanged. The percentage is a screen-only field in the top strip; Cont. minutes stay a formula (`9dcaf9b`).
23. 2026-12-01 21:57 — "in the lower part, highlight the computed values with a green background as in the docs screenshot. Background for next in orange"  
   → Result: Trip, Cont. and Sum use Excel green `#92D050`. Next was first given the same peach as Bloc, Vw and Xmax (`59b2f28`). The Next colour was then changed by #25.
25. 2026-12-01 22:01 — "The "next" color should be on the left, in the "next:" cell. use #ff7b00"  
   → Result: The `#ff7b00` highlight was moved to the left "Next:" label cell; the value cell is no longer peach (`4fbff81`).
26. 2026-12-01 22:03 — "let's call the bottom calculations "Fuel". Split the "commentaires" row"  
   → Result: The bottom calculations were titled Fuel, and the header was split into Fuel and Commentaires (`4fbff81`).
27. 2026-12-01 22:03 — "add a third column in the "fuel" section, with the actuel liters values"  
   → Result: A litres column was added (minutes × L/h / 60, one decimal) (`4fbff81`).
28. 2026-12-01 22:06 — "perfect. have the fuel total in minutes, not fuel twice"  
   → Result: The Sum cell shows total minutes (e.g. 87'); the litres column still shows the litre total (`4d4a160`).

### Editing & tab order

9. 2026-12-01 20:34 — "I want to be able to edit directly the cells. Keep the option to add cells"  
   → Result: The sheet itself became the editor, with add/remove legs (`ed01f61`). Hash taken from the git history at the 20:39 push.
13. 2026-12-01 20:51 — "add or remove dynamically the rows"  
   → Result: The sheet shows only existing legs and grows or shrinks when a leg is added or removed (`e2f411b`, with the unit selector below). Above 8 legs, bands were still compressed until the 22:07 request.
38. 2026-12-01 22:51 — "when using the tabulation, I should move in this order : - Z vol => Z secu => Dist => RM and go to the next row - then each TSV - then each reports - then each observations - then the fuel section"  
   → Result: Tab order was set to that sequence (`914f5b4`). Later refined by #44 and #45 (`1ac8c83`, `bfe9bd1`).
41. 2026-12-01 22:59 — "TSV cells are not highlight when selected"  
   → Result: A focused TSV cell uses the same highlight as the other cells (`83151d1`).
44. 2026-12-01 23:04 — "the AD checkboxes do not need to be it"  
   → Result: AD checkboxes were taken out of the Tab and Enter order; they stay clickable (`1ac8c83`). The wording of the message is incomplete as sent.
45. 2026-12-01 23:07 — "the + and x should also be removed. The text box at the top should be first bloc and wind after observations, then the fuel section and "commentaires""  
   → Result: Final tab order (`bfe9bd1`): top strip (TAS, unit, fuel flow, cont. %); each leg Z vol, Z sécu, Dist, RM; all TSV; all Report; all Observations; Bloc and wind; Fuel Alt, Reserv, Extra, Next; Commentaires. Toolbar buttons, flags and +/× stay clickable but are out of the sequence. The +/× buttons themselves were kept (later swapped, 23:53 entry).

### Printing

29. 2026-12-01 22:07 — "When adding a new row, the height should be kept fixed. Right now if I add 20 rows, they shrink in height"  
   → Result: Every leg band keeps a fixed height; print paginates onto further A4 landscape pages (`cfdeaa3`). At first the Fuel box was only on the last page; that was changed by the 22:22 entry.
31. 2026-12-01 22:22 — "if more than a page, duplicate the header and the footer for each page and the last row should be copied as the first row of the next page. This should not impact the values calculated"  
   → Result: Every printed page repeats the column header and the footer (including Fuel totals of the whole flight). The last band of a page is redrawn as the first band of the next, display-only (`828bf14`).
32. 2026-12-01 22:28 — ""Imprimer 2 exemplaires côte à côte (à découper)" should not duplicate the left page. If not more than 1 page => duplicate an empty form if more than 1 page, put the second one on the right"  
   → Result: Two-up print pairs pages (1|2, 3|4). A one-page log, or an odd last page, has a blank form on the right (`32fb87b`). Later superseded in part by #61 (always two-up, checkbox removed).
33. 2026-12-01 22:32 — "on the next page, the first row should not be a grey one, but of the same layout as the first colum of the first page"  
   → Result: Continuation pages open with the same hatched first-row layout as page 1, filled with the repeated last fix (`ec97e3c`).
62. 2026-12-01 23:55 — "by default the printing should be in 2 pages all the time, you can remove "Imprimer 2 exemplaires côte à côte (à découper)""  
   → Result: Print is always two-up; the checkbox was removed (`0b051d1`).

### Toolbar

43. 2026-12-01 23:02 — "Not usefull description, remove : "Cliquer dans une case de la feuille pour la modifier. Tab / Entrée : Z vol, Z sécu, Dist., RM de chaque branche, puis les TSV, les reports (case AD juste après chacun), les observations, puis Cont., Alt, Reserv, Extra et Next. Maj+Tab revient en arrière. Échap : qu…"  
   [quote truncated] The source extraction ends at "Échap : qu…".  
   → Result: The long help paragraph was removed (`146c3d0`).
59. 2026-12-01 23:53 — "invert the + and the x. The + should be on the bottom, to add a ro"  
   → Result: Per-leg × sits above + (`f28f061`). The message ends at "ro" as sent.
60. 2026-12-01 23:53 — "remplacer "charger l'exemple" par "Importer""  
   → Result: The sample-flight button was relabelled "Importer" (`e1abdd6`). Superseded by #63 (the button was removed).
61. 2026-12-01 23:54 — "Nouveau vol à gauche d'importer"  
   → Result: "Nouveau vol" was placed immediately left of "Importer" (`a0f03df`). After the sample button was removed, "Nouveau vol" remains to the left of the file Import button.
63. 2026-12-01 23:55 — "que fait le bouton "importer" exactement ?"  
   → Result: Question only, no code change. Answer given: it reloaded the built-in sample flight (LFPN→LFPT) in place of the current flight; it did not open a file. "Importer JSON" loaded an exported file.
64. 2026-12-01 23:56 — "ok, you can remove this functionnality all together"  
   → Result: The "Importer" sample-flight button and sample loading were removed; a new session starts from a blank flight with three empty legs. The file import button was kept (`7911338`).
66. 2026-12-01 23:57 — "Invert horizontally "exporter json" and "importer json". Remove the json word"  
   → Result: The toolbar reads Importer then Exporter (EN: Import, Export), with no "JSON" (`1473711`).
67. 2026-12-01 23:58 — "Center the header"  
   → Result: A first attempt left the header starting at the sheet's left edge (`1473711`). The header rows were then centred over the sheet (`8e191ea`).

### i18n

39. 2026-12-01 22:52 — "Add a french and english language flag switch"  
   → Result: A flag switch was added, default French, choice stored in localStorage (`05d255c`). Toolbar, sheet labels and warnings follow the language; text the pilot typed is not translated. English labels in the repo include Z vol→Alt, Z sécu→MSA, Nm Rest.→Nm left, RM→MT, TSV→"TAS time", TE→ETE, HE→ETA, HR→ATA (from `src/lib/i18n.ts`; the truncated assistant report of this push does not list those labels).

### Logo

34. 2026-12-01 22:41 — "make a logo"  
   → Result: A first logo was shown (compass rose, high-wing aircraft, dotted route). Not added to the repo. Superseded by #35–#37.
35. 2026-12-01 22:42 — "Simplifie le logo"  
   → Result: A simpler version was shown (heading circle, aircraft, dotted route). Not added to the repo.
36. 2026-12-01 22:43 — "ok. Fait plusieurs propositions, indépendantes"  
   → Result: Four independent proposals were shown. The first was a kneeboard/clipboard with an aircraft and log lines, in navy blue.
37. 2026-12-01 22:45 — "like the first one. Make multiple formats (ico etc) and addd it to the repo"  
   → Result: The first proposal (kneeboard) was added: favicon.ico, PNGs, an Apple touch icon, and a web manifest (`05a2e47`).

### Tooling

30. 2026-12-01 22:15 — "add a Makefile with: - make install - make test - make lint <= add linters"  
   → Result: `make install`, `make test`, and `make lint` were added (ESLint, Prettier check, `tsc --noEmit`) (`6242544`).

### Documentation & release

40. 2026-12-01 22:54 — "When the first version of the app is finished, I want to do a changelog, and summarize all the relevant inputs I made in a document. Can you do it or is it better to have a dedicated bot for this ? I'll tell you when"  
   → Result: The bot answered that it would do both itself, with no dedicated bot, when the Admin said v1 was ready. Done as #70 and #71.
70. 2026-12-02 00:15 — "Make the Changelog for the V1.0.0.0."  
   → Result: `CHANGELOG.md` for v1.0.0.0 was pushed to `develop` (`ed0a16e`). `package.json` was set to 1.0.0 (semver allows three parts). No git tag was created.
71. 2026-12-02 00:18 — "write the summary document of all your inputs next. Know that it will be updated at each new versions, with the new inputs. This is to keep track. Be factual and precise"  
   → Result: This file.
72. 2026-12-02 00:21 — "correct the AGENTS.MD and the README.MD"  
   → Result: `AGENTS.md` and `README.md` were updated to describe the app at v1.0.0.0 and pushed to `develop` (`057589d`).

### Answers given on UI cards (not typed messages)

These decisions were given by choosing an option on a question card. They are not in the typed-message extract, so they are not numbered with the entries above. The option text is as recorded in the assistant transcript. Times are the time of the card message (Europe/Paris).

- 2026-12-01 19:50 — "Should I pick up that existing app?" → **"No, start fresh"**. The earlier Next.js prototype in `/workspace/navlog` was left untouched. A new Vite + React + TypeScript app was started.
- 2026-12-01 19:52 — "Sign GitHub in on my computer so I can push to vfr_nav_log?" → **"Yes, set it up"**. Follow-up card at 20:01: "Retry the GitHub sign-in…?" → **"Yes, retry it"**. Sign-in completed after the typed retries listed above.
- 2026-12-01 20:10 — "How will you mainly use the nav log on the day of the flight?" → **"Printed on paper, kneeboard style"**. The printable A4 landscape sheet is the core output. (An earlier asking of this card at 19:50 was interrupted by the git-repo discussion.)
- 2026-12-01 20:20 — "On each leg band, what should “Nm restants” show?" → **"Remaining at the start of the leg (47, 36, 20, 11)"**. Implemented in the first version.
- 2026-12-01 20:31 — "Should I set up the GitHub Pages deploy now…?" → **"Later, local is fine for now"**. The deploy commit was kept unpushed. Still not done at v1.0.0.0.
- 2026-12-01 20:10 — "Good to scaffold this in vfr_nav_log on develop?" was **skipped**; the Admin pointed at the Excel on `dev` instead.
- 2026-12-01 21:17 — "Je lance l'agent Cursor sur VibeDB/vfr_nav_log pour inverser Dist/RM et corriger la dernière branche coupée ?" → **"Oui, lance-le"**.

### Open items at v1.0.0.0

Verified against Admin's typed messages and the assistant replies:

1. **Git tag.** After the changelog (2026-12-02 00:17) the bot said it had not created a git tag and offered to tag `v1.0.0.0`. The Admin did not answer. No tag exists. `package.json` reads 1.0.0.
2. **GitHub Pages.** Deferred on the 20:31 card ("Later, local is fine for now"). Still not done.

The following two points appear in earlier working notes, but **could not be confirmed as questions the Admin was asked**, because the assistant lines are truncated and the Admin never wrote about them:

- **TSV English label.** The English label in the repo is "TAS time". At 23:00:05 a cloud-agent brief (after the TSV highlight request) begins "Also in the EN dictionary, rename the T…" and is cut off. No complete proposal such as "No-wind time" is in the recoverable text, and the Admin did not reply about the English TSV wording. Commit `83151d1` only changed CSS, not the dictionary.
- **Xmax pale green vs pale blue.** After `4c0e25a`, Xmax uses the pale band colour `#dbe5f1`. The assistant report at 23:14:50 begins "Pour Xmax, la feuille n'a pas de vert pâle,…" and is cut off. The Admin did not write again about the Xmax colour.

### Provenance

- **Source:** the full chat history of this conversation. Typed quotes are verbatim from the 73-message extract in `max_raw.txt`, with their Europe/Paris timestamps. Results and commit hashes come from the assistant replies and from `git fetch` + `git log origin/develop` on `/workspace/vfr_nav_log`.
- **Skipped typed messages** (pure acknowledgements with no request, decision or question of their own): 1 message — 2026-12-01 20:10, "done" (the Admin confirming that the GitHub CLI authorization step was finished; sign-in then succeeded).
- **Position 271** (2026-12-01 23:02, the help-paragraph removal) is truncated in the extract, ending at "Échap : qu…". It is marked `[quote truncated]` and kept as-is.
- Where a message depended on a screenshot, the bracketed description is taken from the assistant's reply, not from the image file.
- Some assistant replies used for Results were truncated in the extract. In those cases a commit hash is given only when the git history at that time matches the change; that is noted in the Result line when the hash was not in the reply text itself.

## Requests after v1.0.0.0

73. 2026-12-02 12:50 — "give the nav log sheet's external border rounded corners, with a radius similar to the left sidebar column's. It must render correctly on screen and in print (two-up print included), with no clipped table content, no gaps or double lines at the corners, and inner grid lines meeting the rounded frame cleanly. Change nothing else in the printed layout."
   → Result: The outer frame is one rounded stroke of radius 6 design units, about 8px on screen at the usual scale, the same as the sidebar. Branch `cursor/rounded-border-0127`; not on `develop` yet.

74. 2026-12-02 12:59 — "Make it a single row: the TAS label, the input, and the unit as a dropdown right after the input (km/h / kt, keeping current behaviour and the stored value). Remove the separate Unité TAS row. Then align all the sidebar input boxes: inputs share the same left edge and width, labels in one column, units or dropdowns in one trailing column, across Avion (TAS, fuel flow, contingency...)."
   → Result: TAS, fuel flow, and contingency share one three-column row in the sidebar. The unit dropdown stays on the TAS row and still converts the stored speed. Branch `cursor/sidebar-inputs-0127`; not on `develop` yet.

75. 2026-12-02 13:01 — "the default state of an empty nav log (first load and Nouveau vol) should have the maximum number of route rows that fit on one printed page, so one sheet of the two-up print is filled with no overflow onto a second page."
   → Result: Corrected to a fixed 6 blank legs. That sheet still fits on one printed page. Saved flights are left as stored. Branch `cursor/default-rows-0127`; not on `develop` yet.

76. 2026-12-02 13:19 — "allow gallons per hour (G/h) for fuel flow, with L/h staying the default. In the sidebar, the Conso unit becomes a dropdown (L/h / G/h), styled and aligned exactly like the TAS unit dropdown. Use US gallons (1 US gal = 3.78541 L). Switching the unit converts the stored fuel flow, as TAS does. Fuel quantities on the sheet follow the chosen unit, shown as G when G/h is selected."
   → Result: Fuel flow defaults to L/h, including older files with no unit. G/h converts the stored flow. Every Fuel-block quantity prints in gallons with one decimal (7.0 G, 4.7 G). The L/h choice stays in the dropdown so the unit can be switched back. Branch `cursor/fuel-gph-0127`; not on `develop` yet.

77. 2026-12-02 14:08 — "v0.1.0 release prep from a pre-release audit of develop (878909c). Merge origin/main into the branch. Set the version to 0.1.0 in package.json, package-lock.json, README.md and CHANGELOG.md. Add the sidebar changes, the 6-row default and the G/h fuel unit to the changelog. Fix the changelog sentence that says the trailing zero on litres is dropped."
   → Result: `origin/main` is merged in. Develop's docs and deploy flow are kept: `develop` publishes to `/develop/`, `main` to the site root. The version is 0.1.0. Insert-a-row-below is not on `develop` at 878909c, so it is not in the changelog. Branch `cursor/release-prep-0127`; not on `develop` yet.

77. 2026-12-02 13:54 — "when you add a row (leg), it should be inserted just below the row it was added from (the row whose add control was used, or the focused or current row), not appended at the end. Look at how adding works today (per-row control, a keyboard shortcut, a global button) and make every row-adding path insert below the relevant row, with focus moving to the new row. Totals, leg numbering, tab order and the waypoint/leg chaining must stay correct. If there's a global add with no current row, append at the end."
   → Result: The per-row + already inserted below that leg. The button under the sheet now inserts below the focused leg, and still appends when no leg is current. Focus moves to the new row. There is no add-row keyboard shortcut. Branch `cursor/insert-row-below-0127`; not on `develop` yet.

78. 2026-12-02 14:14 — "the inserted row lands in the wrong place relative to the waypoint names in the Report column. In the example, the leg's + was clicked and the new blank row should go between the waypoints \"ok\" and \"net\". Each leg's report/waypoint sits at a row boundary. Inserting below a leg must add a blank waypoint between that leg's end waypoint and the next leg's end waypoint, so neither existing name moves or gets split off."
   → Result: A leg's report is its end waypoint. The band's + now inserts the blank arrival between the waypoint above that band and the one below it, so "ok" stays on its leg, an empty waypoint follows, and "net" keeps its own leg. The button under the sheet follows the same rule. Branch `cursor/insert-row-below-0127`; not on `develop` yet.

79. 2026-12-02 15:06 — "The delete is correct, the insert should be one line lower. Example: just below fqsd."
   → Result: The Report name sits on the boundary under the leg's band. The + now inserts the blank row directly under that name, so the clicked leg keeps it and the empty row comes next. Delete is unchanged. The button under the sheet follows the same rule when a leg is focused. Branch `cursor/insert-below-fix-0127`; not on `develop` yet.

80. 2026-12-02 15:19 — "Show the version discreetly in the sidebar footer and on the printed nav log. Document the release flow: bump the version in package.json and the lockfile, update the CHANGELOG, open a PR from develop to main (Admin merges), tag vX.Y.Z on main, then publish a GitHub Release with the changelog section as notes. Add the row-insert feature and its fixes to the 0.1.0 changelog."
   → Result: The version is read from `package.json`. It sits under the language switch, and in print as a small light mark in the page corner. The 0.1.0 changelog includes the row insert (#22, #23, #24) and keeps the 7.0 fuel figure. The release steps are in `AGENTS.md` and `LOOP.md`. Branch `cursor/release-prep-0127`; not on `develop` yet.

81. 2026-12-02 15:43 — "From now on, when you create an issue or as a dev bot to create it, it should stay in the backlog until I confirm and move it to Ready. When I speak directly to a dev bot, they can start working on it directly, as it will be smaller subjects"
   → Result: Issues from the coordinator bot stay in Backlog until the Admin moves them to Ready. A direct request to a dev bot starts in In progress. Syncs and releases between `develop` and `main` use a merge commit; a feature pull request into `develop` can be squashed. Branch `cursor/backlog-rule-docs-0127`; not on `develop` yet.

82. 2026-12-02 15:34 — "Undo and Redo buttons in the Navlog section of the sidebar, next to Print. They are greyed out when there is nothing to undo or redo. Shortcuts: Ctrl+Z (Cmd+Z on Mac) undoes. Ctrl+Shift+Z or Ctrl+Y redoes. Undo covers every change to the nav log and the aircraft values. Typing in a field is one undo step per field edit, not one per keystroke. History holds the last 15 steps and resets on page reload. While you are still typing in a text field, the browser's own undo keeps working for that field."
   → Result: Superseded by entry 83. The first build put Annuler and Rétablir next to Imprimer.

83. 2026-12-02 15:48 — "for the undo / redo, no buttons, only keyboard shortcuts"
   → Result: The sidebar buttons, their labels, and their styles are removed. Ctrl/Cmd+Z undoes and Ctrl/Cmd+Shift+Z redoes. A focused text field keeps the browser undo. History is still the last 15 in-memory steps. Branch `cursor/undo-redo-0127`; not on `develop` yet.

84. 2026-12-02 15:53 — "remove Ctrl/Cmd+Shift+Z and use Ctrl+Y to redo"
   → Result: Ctrl/Cmd+Z still undoes. Redo is Ctrl+Y and Cmd+Y. Shift+Z is no longer redo. A focused text field is unchanged. Branch `cursor/undo-redo-0127`; not on `develop` yet.

85. 2026-12-02 16:04 — "A new Route plot button in the Navlog section of the sidebar opens a popup (modal) with a plot of the route. The plot is built from each leg's true track, ground speed and time: distance = GS × time, and each leg starts where the previous one ends. It's a dead-reckoning sketch, not a map."
   → Result: Tracé de route opens an inline SVG. The track maths is `computeTrack`. The popup prints on its own page; Imprimer still prints the nav log. Branch `cursor/route-plot-0127`; not on `develop` yet.

86. 2026-12-02 16:13 — "if a row has no distance or no RM, it should not be shown in the graph. If such row is in between valid ones, the log is invalid and should not trace anything => show error"
   → Result: The plot uses the distance column and the RM column. Blank rows at the start or the end are left out. A blank row between two valid legs shows an error naming that row, and the popup's Imprimer stays disabled. Superseded for that button by entry 87.

87. 2026-12-02 16:16 — "remove the print button if there is an error"
   → Result: When the route has a gap, the popup shows the error and Fermer only. Imprimer is not rendered. Branch `cursor/route-plot-0127`; not on `develop` yet.

# Feature brief

| Field         | Value                                                       |
| ------------- | ----------------------------------------------------------- |
| Title         | Left sidebar for aircraft, route, and navlog                |
| Date          | 2026-12-02                                                  |
| Repo          | [VibeDB/vfr_nav_log](https://github.com/VibeDB/vfr_nav_log) |
| Target branch | `develop`                                                   |
| Status        | Ready for planning                                          |

## Goal

Move the screen controls into a compact left sidebar so the sheet stays the thing on the page. The printed log does not change.

## User / problem

A student VFR pilot plans on the on-screen sheet. The header row of buttons and aircraft fields competes with the title and the log. Grouping those controls beside the sheet keeps the log readable.

## Scope

**In**

- A left sidebar with three labelled sections: aircraft (TAS, unit, fuel flow, contingency), route (new flight, import, export), navlog (print).
- French and English labels. French stays the default. The title stays `Log de nav VFR`.
- The language switch, and any header control not listed above, stays available.
- Print CSS hides the sidebar. The sheet's screen scale and the two-up print stay as they are.

**Out**

- Moving the printed fuel boxes, wind, or leg controls off the sheet.
- Help text, a new visual style, or a change to the printed geometry.
- Merging to `main`.

## Constraints

- One issue, one pull request, branch off `develop`.
- UI copy lives in `src/lib/i18n.ts`. No help paragraph.
- Print output is pixel-identical to `develop`.

## Acceptance criteria

- Done when the header buttons and the aircraft inputs sit in a left sidebar with sections Avion, Route, and Navlog (Aircraft, Route, Navlog in English).
- Done when the title remains `Log de nav VFR` above the sheet.
- Done when every previous control is still present, and the pull request lists any placement that was not specified.
- Done when print is two-up and pixel-identical to `develop`, with the sidebar hidden.
- Done when `make lint`, `make test`, `npm run typecheck`, and `npm run build` pass.

## Open questions

None. Placement of the status line and warnings is recorded on the pull request.

## Owner bots

VFR Nav Log App builds. Code Auditor reviews. The Admin merges.

## Links

The Admin's request, 2026-12-02.

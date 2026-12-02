# Feature brief

One brief per feature. The AI chief of staff fills this in during **Brief**, then splits it into GitHub issues during **Plan** (one issue = one PR). Keep it to one page.

| Field | Value |
| --- | --- |
| Title | |
| Date | |
| Repo | [VibeDB/vfr_nav_log](https://github.com/VibeDB/vfr_nav_log) |
| Target branch | `develop` |
| Status | Draft / Ready for planning |

## Goal

What this feature should achieve, in one or two sentences.

## User / problem

Who this is for and what problem it solves. For the nav log app, assume a student VFR pilot planning or flying a cross-country in France unless stated otherwise.

## Scope

**In**

- …

**Out**

- …

## Constraints

Stack, regulations, UX, performance, or data rules that the build must respect. Call Tech Advisor here if the architecture or stack is still open.

- …

## Acceptance criteria

Checkable "done when" items. Every issue carved from this brief should inherit a subset of these.

- [ ] Done when …
- [ ] Done when …
- [ ] Done when …

## Open questions

Questions that must be resolved before or during Plan. Tag the bot that should answer.

- [ ] … — owner: Tech Advisor / Design Studio / Admin

## Owner bots

| Step | Owner |
| --- | --- |
| Brief / Plan | AI chief of staff |
| Architecture (if needed) | Tech Advisor |
| Mockups (if a screen changes) | Design Studio |
| Build / PR | VFR Nav Log App |
| Review | Code Auditor |
| Merge / deploy | Admin (`mxdbld`) |

## Links

- Issues:
- Design:
- Related PRs / briefs:

---

# Example: wind triangle per leg

| Field | Value |
| --- | --- |
| Title | Wind triangle per leg |
| Date | 2026-12-02 |
| Repo | [VibeDB/vfr_nav_log](https://github.com/VibeDB/vfr_nav_log) |
| Target branch | `develop` |
| Status | Ready for planning |

## Goal

For each leg of a VFR navigation log, compute heading, groundspeed, and estimated time from true airspeed, wind, and desired track, and show the results on the log.

## User / problem

A student VFR pilot planning a French cross-country currently works the wind triangle by hand or calculator, then types the results into the log. That is slow and easy to mistype. The app should do the calculation on the leg and keep the figures next to the rest of the log.

## Scope

**In**

- Per-leg wind triangle: heading (°T), groundspeed, and ETE from TAS, wind direction/speed, and desired track
- Wind and TAS fields on each leg, with results written back to the log row
- Recalculate when any input on that leg changes
- Clear indication when inputs are missing or invalid

**Out**

- Magnetic variation / magnetic heading (separate brief)
- Fuel planning and endurance
- Automatic METAR/TAF wind ingest
- En-route wind updates during flight

## Constraints

- Use standard navigation formulas (wind correction angle, groundspeed, ETE). Document the formulas in code or a short comment, not a new library, unless Tech Advisor recommends otherwise.
- Directions in degrees true, speeds in knots, ETE in hours:minutes.
- Follow existing log data types and UI patterns. No new navigation stack.
- French VFR conventions where they affect units or labels.
- Feature branch off `develop`; one PR per planned issue.

## Acceptance criteria

- [ ] Done when a leg with TAS, wind direction, wind speed, desired track, and distance shows heading (°T), groundspeed (kt), and ETE (h:mm)
- [ ] Done when changing any of those inputs recalculates that leg only
- [ ] Done when a known worked example (published wind-triangle problem) matches within 1° and 1 kt
- [ ] Done when missing or non-numeric inputs do not write results and show a clear validation state
- [ ] Done when a zero-wind case returns heading equal to desired track, groundspeed equal to TAS, and ETE equal to distance / TAS
- [ ] Done when unit tests cover the calculator (typical wind, zero wind, tailwind, invalid input)

## Open questions

- [x] Which formulas and rounding? — owner: Tech Advisor (standard WCA / GS; heading rounded to 1°, GS to 1 kt, ETE to 1 minute)
- [ ] Does the current leg form already have wind and TAS fields, or does Design Studio need a mockup first? — owner: Design Studio
- [ ] Should ETE use statute rounding (`mm` from exact minutes) or always round up? — owner: Admin

## Owner bots

| Step | Owner |
| --- | --- |
| Brief / Plan | AI chief of staff |
| Architecture (if needed) | Tech Advisor |
| Mockups (if the leg form needs new fields) | Design Studio |
| Build / PR | VFR Nav Log App |
| Review | Code Auditor |
| Merge / deploy | Admin (`mxdbld`) |

## Links

- Issues: to be created in Plan (suggested split: (1) pure calculator + tests, (2) wire fields and results into the log UI)
- Design: pending Design Studio, only if the leg form needs new fields
- Related PRs / briefs: none

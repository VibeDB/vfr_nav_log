# Report cell toolbar — design spec

Popup toolbar for a selected Report cell in the VFR nav log
([VibeDB/vfr_nav_log](https://github.com/VibeDB/vfr_nav_log), `develop` @ `1317c88`).
First two actions: **AD** (aerodrome) and **CTR** (controlled airspace).

This toolbar **replaces** the always-visible `.ad-flag` checkbox in the right
gutter (`Sheet.tsx` ~793–819, `styles.css` ~634–662). Do not show both.

---

## 1. Repo tokens used

From `src/styles.css` and `src/components/Sheet.tsx` on `develop`:

| Token                           | Value                                                                                                                                                                    | Where                                                                   |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| `--ink`                         | `#1b1f24`                                                                                                                                                                | `:root`                                                                 |
| `--muted`                       | `#6a737d`                                                                                                                                                                | `:root`                                                                 |
| `--line`                        | `#d0d7de`                                                                                                                                                                | `:root`                                                                 |
| `--accent`                      | `#1f5fae`                                                                                                                                                                | `:root`                                                                 |
| Page background                 | `#f3f5f8`                                                                                                                                                                | `body`                                                                  |
| Sidebar / cards                 | `#fff`, `1px solid var(--line)`, **`border-radius: 8px`**, padding `8px`                                                                                                 | `.sidebar`                                                              |
| Sidebar inputs                  | `border-radius: 5px`                                                                                                                                                     | `.sidebar input`, `.sidebar select`                                     |
| Buttons                         | `border-radius: 6px`, hover `border-color: var(--accent)`                                                                                                                | `button`                                                                |
| Pressed toggle (lang switch)    | `background: var(--accent)`, `color: #fff`, `aria-pressed`                                                                                                               | `.lang-switch button[aria-pressed='true']`                              |
| Focus ring                      | `outline: 2px solid var(--accent); outline-offset: 2px`                                                                                                                  | `.x-link:focus-visible`                                                 |
| Invalid / AD-checked UI red     | `#d92d20`                                                                                                                                                                | `.sidebar input.invalid`, `.ad-flag:has(input:checked)`, `accent-color` |
| Warning text                    | `#b42318`                                                                                                                                                                | `.warnings`                                                             |
| Sheet airfield / cap / TE red   | `#ff0000`                                                                                                                                                                | `.wp-name.airfield`, `.cap`, `.time.te`, `.mk-airfield`                 |
| Sheet frequency green (current) | `#00b050`                                                                                                                                                                | `.wp-name.freq`, `.wp-sub.freq`, `.obs-line.freq`, `.mk-freq`           |
| Sheet text                      | `#000`, `'Times New Roman', 'Liberation Serif', Times, serif`                                                                                                            | `.sheet`                                                                |
| UI font                         | `system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`                                                                                                               | `:root`                                                                 |
| Sheet outer radius              | `calc(var(--unit) * 6)` ≈ **8px** at `--unit: 1.3px` (comment in `Sheet.tsx` 47–51: intended to match the sidebar)                                                       | `.sheet`                                                                |
| Sheet shadow                    | `0 1px 6px rgba(0, 0, 0, 0.25)`                                                                                                                                          | `.sheet`                                                                |
| Report cell                     | `padding-top: calc(var(--unit) * 4)` (~5px), column gap `1` unit; first line `.wp-name` **bold** `19.9` units (~26px), further lines `.wp-sub` bold `14.3` units (~19px) | `.sheet .c.report`, `.wp-name`, `.wp-sub`                               |
| Selected / editing cell         | `background: rgba(255, 244, 179, 0.75)`, `outline: 2px solid var(--accent)`, `outline-offset: -2px`, `z-index: 2`                                                        | `.sheet .c.edit`, `.sheet .c.tabstop:focus`                             |
| Hover dash                      | `outline: 1px dashed rgba(31, 95, 174, 0.7)`                                                                                                                             | `.sheet .c.editable:hover`                                              |
| Gutter                          | `--gutter: 38px`                                                                                                                                                         | `.app`                                                                  |
| Current AD flag                 | 11px / 600, muted, checked `#d92d20`, `z-index: 3`, 5px past the sheet edge, vertically centred, height 22px                                                             | `.ad-flag`                                                              |
| Route-plot overlay              | `z-index: 30`                                                                                                                                                            | `.route-plot`                                                           |
| Print                           | `print-color-adjust: exact` already on `*`; `.screen-only` and `.ad-flag` already `display: none !important`                                                             | `@media print`                                                          |
| Icons today                     | Inline SVG only. **No Lucide (or other icon pack) in `package.json`.**                                                                                                   | `.x-link svg` in `App.tsx`                                              |

Existing i18n (`src/lib/i18n.ts`): `ad: 'AD'`, `adTitle: 'Aérodrome'` / `'Aerodrome'`, `ariaAd: '{name} : aérodrome'` / `'{name}: aerodrome'`.

Data already on the waypoint: `isAirfield`. CTR needs a new boolean, e.g. `isControlled`.

---

## 2. Toolbar chrome

A compact horizontal popup. Same radius and border as the sidebar.

| Property            | Value                                                                                                       |
| ------------------- | ----------------------------------------------------------------------------------------------------------- |
| Shape               | Horizontal bar, `display: inline-flex; align-items: center;`                                                |
| Height              | **36px** (4px padding + 28px buttons)                                                                       |
| Padding             | **4px**                                                                                                     |
| Gap between actions | **4px**                                                                                                     |
| Background          | `#ffffff`                                                                                                   |
| Border              | `1px solid #d0d7de` (`var(--line)`)                                                                         |
| Radius              | **8px** (sidebar / sheet)                                                                                   |
| Shadow              | `0 2px 8px rgba(0, 0, 0, 0.12)` — softer than the sheet shadow so it reads as a popover, not a second sheet |
| Font                | UI stack (not Times), **11px**, **font-weight: 600** (same as `.ad-flag`)                                   |
| `role`              | `toolbar`                                                                                                   |
| `aria-label`        | EN `Report actions` / FR `Actions du report`                                                                |
| Class               | `report-toolbar screen-only`                                                                                |

Button size: **28px tall**, horizontal padding **8px**, icon **16×16**, icon-to-label gap **4px**, `border-radius: 6px` (same as `button`). Icon-only actions (future) are **28×28**, padding 0.

---

## 3. The two toggles

Both are `<button type="button">` with `aria-pressed="true|false"`. Same anatomy, same states.

### Labels

Do **not** put the word “Airport” on the button. The app is bilingual and already uses the aviation abbreviation **AD**.

|                     | Visible label | Tooltip (`title`)                                      | `aria-label`                                                            |
| ------------------- | ------------- | ------------------------------------------------------ | ----------------------------------------------------------------------- |
| Aerodrome           | **AD**        | EN `Aerodrome` / FR `Aérodrome` (existing `adTitle`)   | existing `ariaAd`                                                       |
| Controlled airspace | **CTR**       | EN `Controlled airspace` / FR `Espace aérien contrôlé` | EN `{name}: controlled airspace` / FR `{name} : espace aérien contrôlé` |

**CTR** is the ICAO term and works in both languages, the same way **AD** already does.

### Icons (inline SVG, 16px, `currentColor`, no new dependency)

- **AD** — a small **control tower** (cab, shaft, short base). This reads as an aerodrome at 16px. If the project later adds Lucide, `plane-landing` is a reasonable substitute (Lucide has no `tower-control`).
- **CTR** — a small **shield**. “Controlled / protected airspace.” Lucide equivalent: `shield`. A `hexagon` (chart airspace boundary) also works, but is weaker at 16px. Avoid `radio` / `radio-tower` — those collide with “this line is a frequency.”

### States (both toggles)

| State                      | Background                                                             | Border              | Icon + label                   |
| -------------------------- | ---------------------------------------------------------------------- | ------------------- | ------------------------------ |
| Unchecked                  | `#ffffff`                                                              | `1px solid #d0d7de` | `#6a737d` (`--muted`)          |
| Hover / active (unchecked) | `#f3f5f8`                                                              | `1px solid #1f5fae` | `#1b1f24` (`--ink`)            |
| **AD checked**             | `#d92d20`                                                              | `1px solid #d92d20` | `#ffffff` (4.83:1 on the fill) |
| **CTR checked**            | `#1f5fae`                                                              | `1px solid #1f5fae` | `#ffffff` (6.35:1 on the fill) |
| Hover (checked)            | 8% darker fill, same white glyph                                       | same                | `#ffffff`                      |
| Disabled                   | existing `button:disabled` — `opacity: 0.4`                            |                     |                                |
| `:focus-visible`           | `outline: 2px solid #1f5fae; outline-offset: 2px;` (same as `.x-link`) |                     |                                |

Checked fills follow the lang-switch pattern (`aria-pressed` → solid fill, inverted label) but use **semantic** colours so AD and CTR stay distinguishable at a glance: UI red `#d92d20` (already the checked `.ad-flag` / invalid colour) vs accent blue `#1f5fae`.

---

## 4. Sheet colours

### Airfield first line — keep `#ff0000`

Reuse the existing sheet token (`.wp-name.airfield`, `.cap`, `.time.te`, `.mk-airfield`). Do not introduce a second red on the same row as a red TE.

- Hex: **`#ff0000`**, print-safe (pure red, `print-color-adjust: exact` is already set).
- Contrast on white: **4.00:1**.
- On screen the first line is ~26px / ~19.4pt **bold**, so WCAG “large text” applies and **4.00:1 meets AA (3:1)**.
- In print (`--unit: 199mm / 1023`) that line is ~11pt bold, so it is just short of AA 4.5:1.
- **Do not add more weight** — `.wp-name` is already `font-weight: bold`.
- If a later pass wants strict AA in print, darken the _shared_ red token (airfield + cap + TE together) to `#e00000` (5.04:1). Do not darken only the name.

On the selected-cell yellow (`rgba(255, 244, 179, 0.75)` over white ≈ `#fff7c6`), `#ff0000` is 3.69:1 — still OK for large bold text, and the highlight goes away for print.

### Default frequencies — do not keep `#00b050` as-is

Existing `#00b050` (`.wp-name.freq`, `.wp-sub.freq`, `.obs-line.freq`, `.mk-freq`) is **2.87:1** on white. That fails AA for normal _and_ large text (3:1). It is also the Excel-heritage green.

**Proposed token: `#007a38`** (`--freq` / `.freq`).

- Same hue as `#00b050` (148° vs 147°), just dark enough to pass.
- Contrast on white: **5.47:1** (AA).
- Print-safe solid hex; still clearly “nav-log green.”
- Apply to **all** frequency lines (Report and Observations, edit mirror included), not only when CTR exists. The current green is not readable enough to keep.

### Controlled-airspace frequencies — `#1f5fae`

When CTR is checked, frequency lines **in that Report cell** use **`#1f5fae`** (`var(--accent)`).

- Contrast on white: **6.35:1** (AA).
- Print-safe. Already a `:root` token, so no third blue.
- Scope: **Report cell only** in this pass. Observations (e.g. `ATIS 127.480`) stay `--freq` green unless you later decide the flag applies to the whole waypoint.

Also add a **non-colour cue** (see below): `text-decoration: underline; text-underline-offset: 2px;` on controlled frequency lines, in `currentColor`. Keep the existing bold — Report lines are already all bold, so weight cannot carry this state.

### Colour-blindness

| Vision       | Red `#ff0000`      | Green `#007a38` | Blue `#1f5fae`           |
| ------------ | ------------------ | --------------- | ------------------------ |
| Typical      | red                | green           | blue                     |
| Protanopia   | dark olive / brown | olive           | stays blue               |
| Deuteranopia | gold / brown       | olive           | stays blue               |
| Tritanopia   | red                | teal            | teal (similar lightness) |

- **Red vs blue** stays clear for protanopia and deuteranopia — AD + CTR both on is the most separable state.
- **Red vs green** is weak for red-green deficiency (both go olive/brown). Mitigation already in the sheet: the first line is **larger** (19.9 vs 14.3 units), and frequencies are identifiable by the `nnn.n` pattern (`classifyLine` in `src/lib/lines.ts`). The checked AD button is a further non-colour cue.
- **Green vs blue** collapses under tritanopia (both become teal). Hence the **underline on CTR frequencies**, plus the checked CTR button.
- Do not encode the state with colour alone. Do not add a “CTR” prefix in the cell — it would spoil print layout and the Excel-faithful log.

---

## 5. Placement and dismissal

- **Anchor:** right edge of the selected Report cell (not the sheet edge, unlike today’s `.ad-flag`).
- **Horizontal offset:** **6px** to the right of the cell border box. The edit outline is inset (`outline-offset: -2px`), so 6px clears it without a gap that looks detached.
- **Vertical:** **top-aligned**, **4px** below the cell’s top edge, so the bar sits next to the first line (the name the AD toggle colours) rather than floating in the middle of a ~104px-tall waypoint block.
- **Flip:** if the bar would overflow the viewport or the `.print-root` scrollport, place it **6px to the left** of the cell’s left edge, still top-aligned +4px.
- **`z-index: 10`** — above `.c.edit` (2) and `.ad-flag` (3), well below `.route-plot` (30).
- **Position:** `position: absolute` (or a small portal) relative to `.sheet-frame` / the cell, so it scrolls with the sheet.
- It will overlay Observations while the cell is selected. That is intended, same as a spreadsheet cell toolbar. It must not shift the grid.

**Open** when the Report cell is focused or being edited (today, focus already swaps in the textarea).

**Close** when:

1. The cell blurs (click outside, or focus moves to another cell).
2. **Escape** — also leaves the cell, matching `EditCell` today. One Escape, not two.
3. The pointer is down outside the cell _and_ outside the toolbar.

**Hit-testing:** `mousedown` on the toolbar must `preventDefault()` so the textarea does not blur before the toggle click registers.

When the toolbar closes because the cell blurred, the AD/CTR flags that were set stay on the waypoint — only the chrome goes away.

---

## 6. Keyboard

- Tab order today already skips the AD checkbox (`tabIndex={-1}`, `data-tab-after` the report stop). Put the toolbar **in the tab order between that Report cell and the next stop** (usually that waypoint’s Observations).
- **Tab** from the Report editor moves to AD, then CTR, then the next sheet stop. **Shift+Tab** reverses.
- **Escape** from a toolbar button (or from the editor) closes the toolbar and blurs the cell.
- **Space** / **Enter** flips `aria-pressed` on the focused toggle.
- Arrow keys inside `role="toolbar"` may move between AD and CTR (optional, WAI-ARIA toolbar pattern); Tab must still work if arrows are not implemented.
- Do not trap focus.

---

## 7. Growing the toolbar

1. The first two actions stay **icon + short label** (AD, CTR). They are state flags, not obvious from a glyph alone.
2. Further actions are **28×28 icon-only** buttons with a tooltip on hover and `:focus-visible` (`title` is enough to start; a styled tooltip can come later).
3. Group with a **1×16px** divider, colour `#d0d7de`, horizontal margin **2px**. Classification flags (AD, CTR) stay in the first group; later commands (copy, insert, etc.) go after the divider.
4. After **5** visible actions, further ones collapse behind a **28×28 “…”** button (`aria-haspopup="menu"`, tooltip “More actions” / “Plus d’actions”). The menu reuses the same chrome (white, `#d0d7de`, 8px radius, same shadow) and opens downward.
5. One toolbar per selected cell. Never stack two.

---

## 8. Print

```css
@media print {
  .report-toolbar {
    display: none !important;
  }
}
```

Also keep the existing `.screen-only { display: none !important; }` by putting `screen-only` on the toolbar.

The red name, green (or blue) frequencies, and the CTR underline all live in the static print copy (`EditCell` already renders a static `display` tree for print). `print-color-adjust: exact` is already on `*` in `@media print`, so the inks will print on colour printers. The underline and the larger first line remain if a printer falls back to greyscale.

---

## 9. CSS sketch

```css
:root {
  /* existing */
  --ink: #1b1f24;
  --muted: #6a737d;
  --line: #d0d7de;
  --accent: #1f5fae;
  /* new / updated sheet inks */
  --freq: #007a38; /* was #00b050; 5.47:1 on white */
  --airfield: #ff0000; /* existing token; 4.00:1 on white */
  --ad-ui: #d92d20; /* existing invalid / AD chrome red */
}

.wp-name.airfield,
.mk-airfield {
  color: var(--airfield);
}

.wp-name.freq,
.wp-sub.freq,
.obs-line.freq,
.mk-freq {
  color: var(--freq);
}

.wp-name.freq.controlled,
.wp-sub.freq.controlled,
.mk-freq.controlled {
  color: var(--accent);
  text-decoration: underline;
  text-underline-offset: 2px;
}

.report-toolbar {
  position: absolute;
  z-index: 10;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 36px;
  padding: 4px;
  background: #fff;
  border: 1px solid var(--line);
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12);
  font-family:
    system-ui,
    -apple-system,
    'Segoe UI',
    Roboto,
    sans-serif;
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
}

.report-toolbar button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 28px;
  padding: 0 8px;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: #fff;
  color: var(--muted);
}

.report-toolbar button svg {
  width: 16px;
  height: 16px;
  flex: none;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.report-toolbar button:hover:not(:disabled) {
  background: #f3f5f8;
  border-color: var(--accent);
  color: var(--ink);
}

.report-toolbar button:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.report-toolbar button[aria-pressed='true'][data-action='ad'] {
  background: var(--ad-ui);
  border-color: var(--ad-ui);
  color: #fff;
}

.report-toolbar button[aria-pressed='true'][data-action='ctr'] {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}

.report-toolbar .tb-divider {
  width: 1px;
  height: 16px;
  margin: 0 2px;
  background: var(--line);
}

.report-toolbar button.icon-only {
  width: 28px;
  padding: 0;
}

@media print {
  .report-toolbar {
    display: none !important;
  }
}
```

---

## 10. Design calls

- **AD, not “Airport.”** Matches existing i18n and French VFR usage; “airport” would be wrong for many aerodromes in the log.
- **Filled semantic checked states**, same idea as the language switch, so AD (red fill) and CTR (blue fill) stay distinct.
- **Darken frequency green to `#007a38`** rather than reuse `#00b050` (2.87:1). Keep airfield **`#ff0000`** so the sheet has one red.
- **Underline** on CTR frequencies, because green and blue are not reliably distinct for tritanopia, and Report lines are already all bold.
- **Top-aligned 4px / offset 6px / z-index 10 / flip left**, and this bar **retires `.ad-flag`**.

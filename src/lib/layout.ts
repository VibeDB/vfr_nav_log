/**
 * Dynamic sheet geometry.
 *
 * The Excel form used 8 bands of 94 design units plus a fixed header and
 * footer, totalling 1023 units (the height of one A4-landscape sheet at the
 * usual scale). Waypoint blocks are centred on the band boundaries and hang
 * `half` units below the line. The header already leaves that room above the
 * departure; the footer must leave the same room below the last arrival, or
 * the Report / Observations block is covered by the totals bar.
 *
 * For 1..7 legs the band stays at the Excel height and the sheet is shorter
 * than a page. From 8 legs the bands (and that trailing half-block) are
 * compressed so header + bands + last-block tail + footer still equal 1023
 * units: one printed page, no second sheet.
 */

/** Right edge of each column. Dist (52) is before RM (46); TSV still starts at 157. */
export const COL_RIGHT = {
  z: 59,
  dist: 111,
  rm: 157,
  tsv: 196,
  te: 236,
  he: 254,
  hr: 287,
  rep: 463,
} as const
export const PAGE_H = 1023
export const SHEET_W = 609
export const Y0 = 62
export const BAND0 = 94
export const STRIP0 = 19
export const HALF0 = 40
export const FOOT_H = 55
/** Gap between the totals bar and the checklist titles (Excel: 882 − 870). */
export const FOOT_GAP = 12
export const BOX_TITLE_H = 20
export const BOX_H = 121
export const FOOTER_BLOCK = FOOT_H + FOOT_GAP + BOX_TITLE_H + BOX_H // 208

/** How many bands still fit at the original Excel height. */
export const FULL_BANDS = 8

export interface SheetLayout {
  n: number
  /** 1 for n ≤ 7, otherwise < 1 so everything fits on one page. */
  scale: number
  /** Font scale: follows `scale` but never below 0.55, so 20 legs stay readable. */
  fontScale: number
  band: number
  strip: number
  half: number
  y0: number
  footY: number
  footH: number
  /** Peach input boxes, offset from footY (Excel: 830 − 815). */
  peachY: number
  peachH: number
  boxTitleY: number
  boxY: number
  boxH: number
  sheetH: number
}

export function sheetLayout(nLegs: number): SheetLayout {
  const n = Math.max(1, nLegs)
  const available = PAGE_H - Y0 - FOOTER_BLOCK // 753
  // Bands, plus the half-block that hangs below the last boundary.
  const natural = n * BAND0 + HALF0
  const scale = natural > available ? available / natural : 1
  const band = BAND0 * scale
  const strip = STRIP0 * scale
  const half = HALF0 * scale
  // Footer starts where the last waypoint block ends, so the block is full height.
  const footY = Y0 + n * band + half
  const boxTitleY = footY + FOOT_H + FOOT_GAP
  const boxY = boxTitleY + BOX_TITLE_H
  const sheetH = boxY + BOX_H
  return {
    n,
    scale,
    fontScale: scale < 1 ? Math.max(scale, 0.55) : 1,
    band,
    strip,
    half,
    y0: Y0,
    footY,
    footH: FOOT_H,
    peachY: 15,
    peachH: 38,
    boxTitleY,
    boxY,
    boxH: BOX_H,
    sheetH,
  }
}

export const yk = (L: SheetLayout, k: number) => L.y0 + L.band * k

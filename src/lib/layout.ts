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
 * Every band keeps that Excel height. A page holds the header, as many whole
 * bands as fit, and the half-block under the last band so its arrival
 * waypoint is not clipped. The Fuel box rides on the last page. Past that,
 * print continues on another A4 landscape page with the column header repeated.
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
} as const;
export const PAGE_H = 1023;
export const SHEET_W = 609;
export const Y0 = 62;
export const BAND0 = 94;
export const STRIP0 = 19;
export const HALF0 = 40;
export const FOOT_H = 55;
/** Gap between the totals bar and the checklist titles (Excel: 882 − 870). */
export const FOOT_GAP = 12;
export const BOX_TITLE_H = 20;
export const BOX_H = 121;
export const FOOTER_BLOCK = FOOT_H + FOOT_GAP + BOX_TITLE_H + BOX_H; // 208

/** Bands on a page that also carries the footer. */
export const BANDS_WITH_FOOTER = Math.floor(
  (PAGE_H - Y0 - FOOTER_BLOCK - HALF0) / BAND0,
);
/** Bands on a continuation page (header + tail, no footer). */
export const BANDS_PER_PAGE = Math.floor((PAGE_H - Y0 - HALF0) / BAND0);

export interface SheetPage {
  /** Index of the first leg on this page. */
  start: number;
  count: number;
  /** Totals bar and Fuel / Commentaires — last page only. */
  footer: boolean;
}

export interface SheetLayout {
  n: number;
  /** Always 1: bands are never compressed to fit a page. */
  scale: number;
  /** Always 1, matching the fixed band height. */
  fontScale: number;
  band: number;
  strip: number;
  half: number;
  y0: number;
  footY: number;
  footH: number;
  /** Peach input boxes, offset from footY (Excel: 830 − 815). */
  peachY: number;
  peachH: number;
  boxTitleY: number;
  boxY: number;
  boxH: number;
  sheetH: number;
}

export function sheetLayout(
  nLegs: number,
  opts?: { footer?: boolean },
): SheetLayout {
  const footer = opts?.footer !== false;
  const n = Math.max(0, nLegs);
  const band = BAND0;
  const half = HALF0;
  // Footer (or the page bottom) starts where the last waypoint block ends.
  const footY = Y0 + n * band + (n > 0 ? half : 0);
  const boxTitleY = footY + FOOT_H + FOOT_GAP;
  const boxY = boxTitleY + BOX_TITLE_H;
  const sheetH = footer ? boxY + BOX_H : footY;
  return {
    n,
    scale: 1,
    fontScale: 1,
    band,
    strip: STRIP0,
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
  };
}

/** Split legs into pages. Bands stay whole; the footer is only on the last page. */
export function paginateLegs(nLegs: number): SheetPage[] {
  const n = Math.max(1, nLegs);
  const fits = (count: number, withFooter: boolean) =>
    sheetLayout(count, { footer: withFooter }).sheetH <= PAGE_H;
  if (fits(n, true)) return [{ start: 0, count: n, footer: true }];

  const pages: SheetPage[] = [];
  let start = 0;
  while (start < n) {
    const remaining = n - start;
    if (fits(remaining, true)) {
      pages.push({ start, count: remaining, footer: true });
      break;
    }
    const count = Math.min(BANDS_PER_PAGE, remaining - 1);
    pages.push({ start, count, footer: false });
    start += count;
  }
  return pages;
}

export const yk = (L: SheetLayout, k: number) => L.y0 + L.band * k;

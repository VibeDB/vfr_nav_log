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
 * Every band keeps that Excel height. Each printed page repeats the column
 * header and the footer (totals + Fuel). The last band of a page is drawn
 * again as the first row of the next page, in the same hatched layout as the
 * departure row. That copy is display-only.
 */

/** Right edge of each column. Dist (52) is before RM (46); TSV still starts at 157. */
export const COL_RIGHT = {
  z: 59,
  dist: 111,
  rm: 157,
  tsv: 196,
  te: 236,
  he: 269, // 33 wide, same as HR
  hr: 302, // 33 wide
  rep: 470, // Report 168; Observations 139. The 15 came from those two.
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
export interface SheetPage {
  /** Index of the first real (not repeated) leg on this page. */
  start: number;
  /** Real legs on this page. The repeated band is not included. */
  count: number;
  /**
   * Last leg of the previous page, drawn again as this page's first row
   * (the hatched departure layout). Null on the first page. Display-only:
   * it is not a new leg.
   */
  carry: number | null;
  /** Totals bar and Fuel / Commentaires, on every page. */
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
    // Value boxes sit in the vertical middle of the totals bar.
    peachY: (FOOT_H - 38) / 2,
    peachH: 38,
    boxTitleY,
    boxY,
    boxH: BOX_H,
    sheetH,
  };
}

/**
 * Real leg indexes in order. The carried band is not included, so summing
 * these is the flight itself and not the print duplicates.
 */
export function paginatedLegIndexes(pages: SheetPage[]): number[] {
  return pages.flatMap((p) =>
    Array.from({ length: p.count }, (_, i) => p.start + i),
  );
}

/** Bands drawn on a page, including the repeated first band when there is one. */
export function pageBandCount(page: SheetPage): number {
  return page.count + (page.carry == null ? 0 : 1);
}

export type TwoUpSide =
  { kind: 'log'; page: SheetPage } | { kind: 'blank'; bands: number };

/** One physical sheet when printing two halves side by side. */
export interface TwoUpSheet {
  left: TwoUpSide;
  right: TwoUpSide;
}

/**
 * Pair log pages for the side-by-side print.
 * One page: the log on the left, a blank form on the right.
 * Several pages: page 1 beside page 2, page 3 beside page 4, and so on.
 * An odd last page gets the blank form on the right.
 */
export function twoUpSheets(pages: SheetPage[]): TwoUpSheet[] {
  if (pages.length === 0) return [];
  if (pages.length === 1) {
    return [
      {
        left: { kind: 'log', page: pages[0] },
        right: { kind: 'blank', bands: pageBandCount(pages[0]) },
      },
    ];
  }
  const sheets: TwoUpSheet[] = [];
  for (let i = 0; i < pages.length; i += 2) {
    const left = pages[i];
    const right = pages[i + 1];
    sheets.push({
      left: { kind: 'log', page: left },
      right: right
        ? { kind: 'log', page: right }
        : { kind: 'blank', bands: pageBandCount(left) },
    });
  }
  return sheets;
}

/**
 * The flight-total strip under the last band belongs on the screen sheet and
 * on the last printed page. Earlier pages keep that strip blank.
 */
export function showsLegTotalRow(
  nLegs: number,
  slice?: { start: number; count: number } | null,
): boolean {
  if (!slice) return true;
  return slice.start + slice.count >= Math.max(1, nLegs);
}

/** Split legs into pages. Every page has the header, the footer, and whole bands. */
export function paginateLegs(nLegs: number): SheetPage[] {
  const n = Math.max(1, nLegs);
  const slots = BANDS_WITH_FOOTER;
  if (n <= slots) {
    return [{ start: 0, count: n, carry: null, footer: true }];
  }

  const pages: SheetPage[] = [];
  let start = 0;
  let carry: number | null = null;
  while (start < n) {
    const room = carry == null ? slots : slots - 1;
    const count = Math.min(room, n - start);
    pages.push({ start, count, carry, footer: true });
    carry = start + count - 1;
    start += count;
  }
  return pages;
}

export const yk = (L: SheetLayout, k: number) => L.y0 + L.band * k;

import { describe, expect, it } from 'vitest';
import { newFlight } from '../src/lib/flight';
import {
  BAND0,
  BANDS_WITH_FOOTER,
  PAGE_H,
  paginateLegs,
  sheetLayout,
} from '../src/lib/layout';

/** Largest leg count whose sheet, footer included, is still within one page. */
function maxLegsOnOnePage(): number {
  let n = 1;
  while (sheetLayout(n + 1).sheetH <= PAGE_H) n += 1;
  return n;
}

describe('default empty flight', () => {
  it('fills one printed page and does not start a second', () => {
    const n = maxLegsOnOnePage();
    expect(sheetLayout(n).sheetH).toBeLessThanOrEqual(PAGE_H);
    expect(sheetLayout(n).sheetH + BAND0).toBeGreaterThan(PAGE_H);
    expect(sheetLayout(n + 1).sheetH).toBeGreaterThan(PAGE_H);
    expect(n).toBe(BANDS_WITH_FOOTER);
    expect(paginateLegs(n)).toHaveLength(1);
    expect(paginateLegs(n + 1).length).toBeGreaterThan(1);
    expect(newFlight().legs).toHaveLength(n);
    expect(
      newFlight().legs.every((leg) => leg.dist === '' && leg.rm === ''),
    ).toBe(true);
  });
});

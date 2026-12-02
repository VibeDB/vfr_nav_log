import { describe, expect, it } from 'vitest';
import { newFlight } from '../src/lib/flight';
import { PAGE_H, paginateLegs, sheetLayout } from '../src/lib/layout';

describe('default empty flight', () => {
  it('starts with 6 blank legs on one printed page', () => {
    const flight = newFlight();
    expect(flight.legs).toHaveLength(6);
    expect(flight.legs.every((leg) => leg.dist === '' && leg.rm === '')).toBe(
      true,
    );
    expect(sheetLayout(6).sheetH).toBeLessThanOrEqual(PAGE_H);
    expect(paginateLegs(6)).toHaveLength(1);
  });
});

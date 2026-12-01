import { describe, expect, it } from 'vitest';
import { adjacentStop, editTabOrder, presentStops } from '../src/lib/tabOrder';

const sheetStops = (n: number) =>
  editTabOrder(n).filter(
    (key) =>
      !key.startsWith('chrome:') &&
      !key.startsWith('wind:') &&
      !key.startsWith('row:'),
  );

describe('edit tab order', () => {
  it('walks each leg, then TSV, reports, observations, then fuel', () => {
    expect(sheetStops(2)).toEqual([
      'leg:0:zVol',
      'leg:0:zSecu',
      'leg:0:dist',
      'leg:0:rm',
      'leg:1:zVol',
      'leg:1:zSecu',
      'leg:1:dist',
      'leg:1:rm',
      'leg:0:tsv',
      'leg:1:tsv',
      'wp:start:report',
      'wp:0:report',
      'wp:1:report',
      'wp:start:obs',
      'wp:0:obs',
      'wp:1:obs',
      'fuel:contingency',
      'fuel:alt',
      'fuel:reserve',
      'fuel:extra',
      'fuel:next',
    ]);
  });

  it('keeps a new leg inside each group when rows are added or removed', () => {
    const one = editTabOrder(1);
    const two = editTabOrder(2);
    expect(one.filter((key) => key.startsWith('leg:'))).toEqual([
      'leg:0:zVol',
      'leg:0:zSecu',
      'leg:0:dist',
      'leg:0:rm',
      'leg:0:tsv',
    ]);
    expect(two.indexOf('leg:1:rm')).toBeLessThan(two.indexOf('leg:0:tsv'));
    expect(two.indexOf('leg:1:tsv')).toBeLessThan(
      two.indexOf('wp:start:report'),
    );
    expect(two.filter((key) => key.endsWith(':ad'))).toEqual([]);
    expect(two.indexOf('wp:1:report') + 1).toBe(two.indexOf('wp:start:obs'));
    expect(two.indexOf('wp:1:obs')).toBeGreaterThan(two.indexOf('wp:1:report'));
    expect(one).not.toContain('leg:1:zVol');
  });

  it('puts the toolbar before the legs and the row buttons after the fuel', () => {
    const order = editTabOrder(1);
    expect(order[0]).toBe('chrome:print');
    expect(order.indexOf('chrome:lang-en')).toBeLessThan(
      order.indexOf('chrome:tas'),
    );
    expect(order.indexOf('chrome:twoup')).toBeLessThan(
      order.indexOf('leg:0:zVol'),
    );
    expect(order.indexOf('fuel:next')).toBeLessThan(order.indexOf('wind:dir'));
    expect(order.indexOf('wind:speed')).toBeLessThan(
      order.indexOf('row:0:insert'),
    );
    expect(order.at(-1)).toBe('row:append');
  });

  it('steps backward and stops at the ends', () => {
    const order = editTabOrder(1);
    expect(adjacentStop(order, 'leg:0:dist', -1)).toBe('leg:0:zSecu');
    expect(adjacentStop(order, 'leg:0:zVol', -1)).toBe('chrome:twoup');
    expect(adjacentStop(order, 'chrome:print', -1)).toBeNull();
    expect(adjacentStop(order, 'row:append', 1)).toBeNull();
  });

  it('skips a TSV or the add button when that control is absent', () => {
    const order = editTabOrder(2);
    const present = new Set(
      order.filter((key) => key !== 'leg:1:tsv' && key !== 'row:append'),
    );
    const shown = presentStops(order, present);
    expect(shown).not.toContain('leg:1:tsv');
    expect(shown).not.toContain('row:append');
    expect(shown.indexOf('leg:0:tsv')).toBeLessThan(
      shown.indexOf('wp:start:report'),
    );
  });
});

import { describe, expect, it } from 'vitest';
import {
  adjacentStop,
  editTabOrder,
  insertIndexFromStop,
  legIndexFromStop,
  presentStops,
} from '../src/lib/tabOrder';

const legs = (n: number) =>
  Array.from({ length: n }, (_, i) =>
    (['zVol', 'zSecu', 'dist', 'rm'] as const).map(
      (field) => `leg:${i}:${field}`,
    ),
  ).flat();

describe('edit tab order', () => {
  it('starts at the top strip, then the sheet, and ends at Commentaires', () => {
    expect(editTabOrder(2)).toEqual([
      'top:tas',
      'top:unit',
      'top:flow',
      'top:flowUnit',
      'top:contingency',
      ...legs(2),
      'leg:0:tsv',
      'leg:1:tsv',
      'wp:start:report',
      'wp:start:ad',
      'wp:start:ctr',
      'wp:start:more',
      'wp:0:report',
      'wp:0:ad',
      'wp:0:ctr',
      'wp:0:more',
      'wp:1:report',
      'wp:1:ad',
      'wp:1:ctr',
      'wp:1:more',
      'wp:start:obs',
      'wp:0:obs',
      'wp:1:obs',
      'bloc:out',
      'bloc:in',
      'wind:dir',
      'wind:speed',
      'fuel:alt',
      'fuel:reserve',
      'fuel:extra',
      'fuel:next',
      'comments',
    ]);
  });

  it('keeps a new leg inside each group and leaves the buttons out', () => {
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
    expect(two.filter((key) => key.startsWith('row:'))).toEqual([]);
    expect(two.filter((key) => key.startsWith('chrome:'))).toEqual([]);
    expect(two.indexOf('wp:1:report') + 1).toBe(two.indexOf('wp:1:ad'));
    expect(two.indexOf('wp:1:ad') + 1).toBe(two.indexOf('wp:1:ctr'));
    expect(two.indexOf('wp:1:ctr') + 1).toBe(two.indexOf('wp:1:more'));
    expect(two.indexOf('wp:1:more') + 1).toBe(two.indexOf('wp:start:obs'));
    expect(one).not.toContain('leg:1:zVol');
  });

  it('puts contingency with the top strip and fuel minutes after the wind', () => {
    const order = editTabOrder(1);
    expect(order[0]).toBe('top:tas');
    expect(order.indexOf('top:contingency')).toBeLessThan(
      order.indexOf('leg:0:zVol'),
    );
    expect(order.indexOf('wp:0:obs')).toBeLessThan(order.indexOf('bloc:out'));
    expect(order.indexOf('bloc:in') + 1).toBe(order.indexOf('wind:dir'));
    expect(order.indexOf('wind:speed')).toBeLessThan(order.indexOf('fuel:alt'));
    expect(order.at(-1)).toBe('comments');
  });

  it('inserts under the Report name of the focused leg', () => {
    expect(insertIndexFromStop('leg:1:dist')).toBe(1);
    expect(insertIndexFromStop('wp:1:report')).toBe(1);
    expect(insertIndexFromStop('wp:start:obs')).toBeNull();
    expect(insertIndexFromStop('top:tas')).toBeNull();
    expect(insertIndexFromStop(undefined)).toBeNull();
  });

  it('reads the current leg from a leg or arrival stop, not from the chrome', () => {
    expect(legIndexFromStop('leg:2:dist')).toBe(2);
    expect(legIndexFromStop('wp:0:report')).toBe(0);
    expect(legIndexFromStop('wp:start:report')).toBeNull();
    expect(legIndexFromStop('top:tas')).toBeNull();
    expect(legIndexFromStop('fuel:alt')).toBeNull();
    expect(legIndexFromStop('comments')).toBeNull();
    expect(legIndexFromStop(undefined)).toBeNull();
  });

  it('steps backward and stops at the ends', () => {
    const order = editTabOrder(1);
    expect(adjacentStop(order, 'leg:0:dist', -1)).toBe('leg:0:zSecu');
    expect(adjacentStop(order, 'leg:0:zVol', -1)).toBe('top:contingency');
    expect(adjacentStop(order, 'top:tas', -1)).toBeNull();
    expect(adjacentStop(order, 'comments', 1)).toBeNull();
  });

  it('skips a TSV when that cell is not on the sheet', () => {
    const order = editTabOrder(2);
    const present = new Set(order.filter((key) => key !== 'leg:1:tsv'));
    const shown = presentStops(order, present);
    expect(shown).not.toContain('leg:1:tsv');
    expect(shown.indexOf('leg:0:tsv')).toBeLessThan(
      shown.indexOf('wp:start:report'),
    );
  });
});

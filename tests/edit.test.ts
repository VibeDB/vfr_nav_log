import { describe, expect, it } from 'vitest';
import { computeFlight, totalStillAirMin } from '../src/lib/calc';
import { editTabOrder } from '../src/lib/tabOrder';
import { exampleFlight } from '../src/lib/example';
import {
  addLegBelow,
  appendLeg,
  blankForm,
  insertLegAfter,
  newFlight,
  normalizeFlight,
  patchLeg,
  patchStart,
  removeLegAt,
} from '../src/lib/flight';
import { overMax, sanitizeNumber } from '../src/lib/input';
import {
  emptyHistory,
  record,
  redo,
  sameFlight,
  undo,
} from '../src/lib/history';
import { parseFileContent, toFileContent } from '../src/lib/storage';
import { exampleFlightWithLegs } from '../src/lib/example';
import {
  COL_RIGHT,
  PAGE_H,
  pageBandCount,
  paginateLegs,
  paginatedLegIndexes,
  sheetLayout,
  showsLegTotalRow,
  twoUpSheets,
} from '../src/lib/layout';
import { MAX_LEGS, type Flight } from '../src/lib/types';
import {
  convertSpeed,
  formatSpeed,
  KMH_PER_KT,
  parseSpeedUnit,
  setSpeedUnit,
  toKnots,
} from '../src/lib/units';

describe('sanitizeNumber', () => {
  it('keeps digits and one separator', () => {
    expect(sanitizeNumber('12a3')).toBe('123');
    expect(sanitizeNumber('11,5')).toBe('11,5');
    expect(sanitizeNumber('11.5.2')).toBe('11.52');
    expect(sanitizeNumber('-20')).toBe('20');
    expect(sanitizeNumber('1 4 4')).toBe('144');
    expect(sanitizeNumber('abc')).toBe('');
  });
  it('flags out-of-range values', () => {
    expect(overMax('361', 360)).toBe(true);
    expect(overMax('360', 360)).toBe(false);
    expect(overMax('', 360)).toBe(false);
  });
});

describe('edit operations', () => {
  it('patchLeg / patchStart are immutable and targeted', () => {
    const f = exampleFlight();
    const g = patchLeg(f, 1, { dist: '20' });
    expect(g.legs[1].dist).toBe('20');
    expect(f.legs[1].dist).toBe('16'); // original untouched
    expect(g.legs[0]).toBe(f.legs[0]);
    expect(patchLeg(f, 99, { dist: '1' })).toBe(f);
    expect(patchStart(f, { obs: 'x' }).start).toEqual({ ...f.start, obs: 'x' });
  });

  it('editing a cell updates the computed values', () => {
    const g = patchLeg(exampleFlight(), 1, { dist: '20' });
    const r = computeFlight(g);
    expect(r.totalDist).toBe(51);
    expect(r.legs.map((l) => l.nmRemaining)).toEqual([51, 40, 20, 11]);
  });

  it('append / insert / remove respect 1..MAX_LEGS legs (cap 20)', () => {
    let f = newFlight();
    const start = f.legs.length;
    f = appendLeg(f);
    expect(f.legs).toHaveLength(start + 1);
    while (f.legs.length < MAX_LEGS) f = appendLeg(f);
    expect(appendLeg(f)).toBe(f);
    expect(insertLegAfter(f, 0)).toBe(f);

    let g = newFlight();
    while (g.legs.length > 1) g = removeLegAt(g, 0);
    expect(g.legs).toHaveLength(1);
    expect(removeLegAt(g, 0)).toBe(g);
  });

  it('insertLegAfter puts a blank leg in the middle and shifts the rest', () => {
    const f = exampleFlight(); // legs: Etangs, PT SW, PT W, LFPT
    const g = insertLegAfter(f, 1);
    expect(g.legs).toHaveLength(5);
    expect(g.legs.map((l) => l.report.split('\n')[0])).toEqual([
      'Etangs HOL',
      'PT SW',
      '',
      'PT W',
      'LFPT',
    ]);
    expect(g.legs[2].dist).toBe('');
    // totals unchanged until the new leg gets a distance
    expect(computeFlight(g).totalDist).toBe(47);
  });

  it('inserts the blank row directly under the clicked leg’s Report name', () => {
    const leg = (report: string, dist: string, zVol: string, rm: string) => ({
      ...exampleFlight().legs[0],
      report,
      obs: '',
      dist,
      zVol,
      rm,
      isAirfield: false,
    });
    const f = {
      ...exampleFlight(),
      start: { ...exampleFlight().start, report: 'A', obs: '' },
      legs: [
        leg('fqsd', '12', 'fqsdf', '12'),
        leg('next', '20', '2000', '30'),
        leg('B', '30', '1500', '40'),
      ],
    };
    const before = computeFlight(f);
    // Band 0 shows fqsdf / 12 Nm / 12°. "fqsd" is the name on the boundary under it.
    const mid = addLegBelow(f, 0);
    expect(mid.index).toBe(1);
    expect([
      mid.flight.start.report,
      ...mid.flight.legs.map((l) => l.report),
    ]).toEqual(['A', 'fqsd', '', 'next', 'B']);
    expect(mid.flight.legs[0]).toMatchObject({
      report: 'fqsd',
      dist: '12',
      zVol: 'fqsdf',
      rm: '12',
    });
    expect(mid.flight.legs[1]).toMatchObject({ report: '', dist: '' });
    expect(mid.flight.legs[2]).toMatchObject({ report: 'next', dist: '20' });
    const after = computeFlight(mid.flight);
    expect(after.totalDist).toBe(before.totalDist);
    expect(after.totalTe).toBe(before.totalTe);
    expect(after.fuel).toEqual(before.fuel);
    expect(totalStillAirMin(after.legs)).toBe(totalStillAirMin(before.legs));
    expect(after.legs.map((l) => l.nmRemaining)).toEqual([
      before.legs[0].nmRemaining,
      null,
      before.legs[1].nmRemaining,
      before.legs[2].nmRemaining,
    ]);
    const order = editTabOrder(mid.flight.legs.length);
    expect(order.indexOf('leg:0:rm') + 1).toBe(order.indexOf('leg:1:zVol'));
    expect(order.indexOf('wp:0:report') + 1).toBe(order.indexOf('wp:0:ad'));
    expect(order.indexOf('wp:0:report')).toBeLessThan(
      order.indexOf('wp:1:report'),
    );
    expect(order.indexOf('wp:1:report')).toBeLessThan(
      order.indexOf('wp:2:report'),
    );
    expect(order.indexOf('wp:2:more')).toBeLessThan(
      order.indexOf('wp:start:obs'),
    );
  });

  it('addLegBelow appends only when there is no current row', () => {
    const f = exampleFlight();
    const before = computeFlight(f);
    const end = addLegBelow(f, null);
    expect(end.index).toBe(f.legs.length);
    expect(end.flight.legs.map((l) => l.report.split('\n')[0])).toEqual([
      'Etangs HOL',
      'PT SW',
      'PT W',
      'LFPT',
      '',
    ]);
    expect(computeFlight(end.flight).totalDist).toBe(before.totalDist);
    expect(computeFlight(end.flight).fuel).toEqual(before.fuel);
    const underFirst = addLegBelow(f, 0);
    expect(underFirst.index).toBe(1);
    expect(underFirst.flight.legs[0].report.split('\n')[0]).toBe('Etangs HOL');
    expect(underFirst.flight.legs[0].dist).toBe(f.legs[0].dist);
    expect(underFirst.flight.legs[1].report).toBe('');
    expect(underFirst.flight.legs[2].report.split('\n')[0]).toBe('PT SW');
    const afterLastName = addLegBelow(f, f.legs.length);
    expect(afterLastName.index).toBe(f.legs.length);
    expect(afterLastName.flight.legs.at(-2)?.report.split('\n')[0]).toBe(
      'LFPT',
    );

    let full = f;
    while (full.legs.length < MAX_LEGS) full = appendLeg(full);
    expect(addLegBelow(full, 0)).toEqual({ flight: full, index: null });
    expect(addLegBelow(full, null)).toEqual({ flight: full, index: null });
  });

  it('removeLegAt drops the leg and its arrival waypoint text', () => {
    const g = removeLegAt(exampleFlight(), 1);
    expect(g.legs.map((l) => l.report.split('\n')[0])).toEqual([
      'Etangs HOL',
      'PT W',
      'LFPT',
    ]);
    expect(computeFlight(g).totalDist).toBe(31);
  });
});

describe('isAirfield model and migration', () => {
  it('defaults to false on new flights and blank legs', () => {
    const f = newFlight();
    expect(f.start.isAirfield).toBe(false);
    expect(f.legs.every((l) => l.isAirfield === false)).toBe(true);
    expect(appendLeg(f).legs.at(-1)?.isAirfield).toBe(false);
  });

  it('the example marks only LFPN and LFPT as airfields', () => {
    const f = exampleFlight();
    expect(f.start.isAirfield).toBe(true);
    expect(f.start.report.split('\n')[0]).toBe('LFPN');
    expect(f.legs.map((l) => [l.report.split('\n')[0], l.isAirfield])).toEqual([
      ['Etangs HOL', false],
      ['PT SW', false],
      ['PT W', false],
      ['LFPT', true],
    ]);
  });

  it('old JSON without isAirfield still loads, with the flag defaulting to false', () => {
    const legacy = {
      app: 'vfr_nav_log',
      version: 1,
      flight: {
        start: { report: 'LFPN', obs: 'ATIS' },
        legs: [
          {
            zVol: '1500',
            zSecu: '',
            rm: '250',
            dist: '11',
            report: 'LFPT',
            obs: '',
          },
        ],
        tas: '144',
        fuelFlow: '53',
      },
    };
    const f = normalizeFlight(legacy);
    expect(f.start).toEqual({
      report: 'LFPN',
      obs: 'ATIS',
      isAirfield: false,
      isControlled: false,
    });
    expect(f.legs[0].isAirfield).toBe(false);
    expect(f.legs[0].report).toBe('LFPT');
    expect(f.tas).toBe('144');
  });

  it('preserves an explicit isAirfield and round-trips through JSON export', () => {
    const raw = {
      start: { report: 'LFPN', obs: '', isAirfield: true },
      legs: [
        {
          report: 'PT SW',
          obs: '',
          isAirfield: false,
          zVol: '',
          zSecu: '',
          rm: '',
          dist: '10',
        },
      ],
    };
    const f = normalizeFlight(raw);
    expect(f.start.isAirfield).toBe(true);
    expect(f.legs[0].isAirfield).toBe(false);
    // truthiness only: "true" / 1 must not sneak through
    expect(
      normalizeFlight({
        start: { isAirfield: 'true' },
        legs: [{ isAirfield: 1, dist: '1' }],
      }).start.isAirfield,
    ).toBe(false);
    expect(
      normalizeFlight({
        start: { isAirfield: 'true' },
        legs: [{ isAirfield: 1, dist: '1' }],
      }).legs[0].isAirfield,
    ).toBe(false);

    const back = parseFileContent(toFileContent(exampleFlight()));
    expect(back.start.isAirfield).toBe(true);
    expect(back.legs.map((l) => l.isAirfield)).toEqual([
      false,
      false,
      false,
      true,
    ]);
  });

  it('patchStart / patchLeg toggle the flag without touching the text', () => {
    const f = exampleFlight();
    const g = patchStart(f, { isAirfield: false });
    expect(g.start.isAirfield).toBe(false);
    expect(g.start.report).toBe(f.start.report);
    const h = patchLeg(g, 0, { isAirfield: true });
    expect(h.legs[0].isAirfield).toBe(true);
    expect(h.legs[0].report).toBe('Etangs HOL');
  });
});

describe('isControlled model and migration', () => {
  it('defaults to false on new flights, blank legs, and files that omit it', () => {
    const f = newFlight();
    expect(f.start.isControlled).toBe(false);
    expect(f.legs.every((l) => l.isControlled === false)).toBe(true);
    expect(appendLeg(f).legs.at(-1)?.isControlled).toBe(false);
    const legacy = normalizeFlight({
      start: { report: 'LFPN', obs: 'ATIS', isAirfield: true },
      legs: [{ report: 'LFPT', dist: '11', isAirfield: true }],
    });
    expect(legacy.start.isControlled).toBe(false);
    expect(legacy.start.isAirfield).toBe(true);
    expect(legacy.legs[0].isControlled).toBe(false);
    expect(
      normalizeFlight({
        start: { isControlled: 'true' },
        legs: [{ isControlled: 1 }],
      }).start.isControlled,
    ).toBe(false);
    expect(
      normalizeFlight({
        start: { isControlled: 'true' },
        legs: [{ isControlled: 1 }],
      }).legs[0].isControlled,
    ).toBe(false);
  });

  it('persists both flags through export and import, and through undo', () => {
    const before = exampleFlight();
    const marked = patchLeg(patchStart(before, { isControlled: true }), 3, {
      isControlled: true,
      isAirfield: true,
    });
    const back = parseFileContent(toFileContent(marked));
    expect(back.start.isAirfield).toBe(true);
    expect(back.start.isControlled).toBe(true);
    expect(back.legs.map((l) => [l.isAirfield, l.isControlled])).toEqual([
      [false, false],
      [false, false],
      [false, false],
      [true, true],
    ]);
    expect(back.start.report).toBe(before.start.report);

    const step = record(emptyHistory<Flight>(), before, marked, sameFlight);
    const undone = undo(step, marked);
    expect(undone).not.toBeNull();
    expect(undone!.value.start.isControlled).toBe(false);
    expect(undone!.value.legs[3].isControlled).toBe(false);
    expect(undone!.value.legs[3].isAirfield).toBe(true);
    const redone = redo(undone!.history, undone!.value);
    expect(redone!.value.start.isControlled).toBe(true);
    expect(redone!.value.legs[3].isControlled).toBe(true);
  });
});

describe('sheet layout (dynamic rows)', () => {
  const lastBlock = (n: number) => {
    const L = sheetLayout(n);
    const boundary = L.y0 + n * L.band;
    const top = boundary - L.half;
    const bot = Math.min(boundary + L.half, L.footY);
    return { L, boundary, top, bot, height: bot - top };
  };

  it('keeps the Excel band height for 1..7 legs and leaves the last waypoint full height', () => {
    for (const n of [1, 4, 7]) {
      const { L, boundary, height } = lastBlock(n);
      expect(L.scale).toBe(1);
      expect(L.band).toBe(94);
      expect(L.half).toBe(40);
      expect(L.footY).toBe(boundary + L.half);
      expect(height).toBe(2 * L.half);
      expect(L.sheetH).toBe(L.footY + 208);
      expect(L.sheetH).toBeLessThanOrEqual(PAGE_H);
    }
    expect(sheetLayout(4).footY).toBe(62 + 4 * 94 + 40);
  });

  it('keeps the same band height past 8 legs, so the sheet grows past one page', () => {
    for (const n of [8, 12, 20]) {
      const { L, boundary, height } = lastBlock(n);
      expect(L.scale).toBe(1);
      expect(L.band).toBe(94);
      expect(L.fontScale).toBe(1);
      expect(L.footY).toBe(boundary + L.half);
      expect(height).toBe(2 * L.half);
      expect(L.sheetH).toBe(L.footY + 208);
      expect(L.sheetH).toBeGreaterThan(PAGE_H);
    }
  });
});

describe('leg total row', () => {
  it('shows the strip on the screen sheet and only the last printed page', () => {
    expect(showsLegTotalRow(4)).toBe(true);
    expect(showsLegTotalRow(4, null)).toBe(true);
    expect(showsLegTotalRow(5, paginateLegs(5)[0])).toBe(true);
    const pages = paginateLegs(20);
    pages.forEach((page, i) => {
      expect(showsLegTotalRow(20, page)).toBe(i === pages.length - 1);
    });
    expect(showsLegTotalRow(5, { start: 0, count: 5 })).toBe(true);
  });

  it('sums still-air minutes without changing distance, TE, or fuel', () => {
    const before = computeFlight(exampleFlight());
    const sum = totalStillAirMin(before.legs);
    expect(sum).toBeGreaterThan(0);
    expect(sum).toBe(before.legs.reduce((s, l) => s + (l.tsv ?? 0), 0));
    const after = computeFlight(exampleFlight());
    expect(after.totalDist).toBe(before.totalDist);
    expect(after.totalTe).toBe(before.totalTe);
    expect(after.fuel).toEqual(before.fuel);
    expect(totalStillAirMin(computeFlight(blankForm(5)).legs)).toBe(0);
  });
});

describe('print pagination', () => {
  it('fits 1..7 legs on one page and repeats the last band on the next page', () => {
    for (const n of [1, 4, 7]) {
      expect(paginateLegs(n)).toEqual([
        { start: 0, count: n, carry: null, footer: true },
      ]);
    }

    expect(paginateLegs(8)).toEqual([
      { start: 0, count: 7, carry: null, footer: true },
      { start: 7, count: 1, carry: 6, footer: true },
    ]);

    expect(paginateLegs(20).map((p) => [p.start, p.count, p.carry])).toEqual([
      [0, 7, null],
      [7, 6, 6],
      [13, 6, 12],
      [19, 1, 18],
    ]);
  });

  it('keeps every page within one sheet and does not count the repeated band', () => {
    for (const n of [8, 9, 15, 16, 17, 20]) {
      const pages = paginateLegs(n);
      expect(paginatedLegIndexes(pages)).toEqual(
        Array.from({ length: n }, (_, i) => i),
      );
      expect(pages.every((p) => p.footer)).toBe(true);
      pages.forEach((page, i) => {
        if (i === 0) expect(page.carry).toBeNull();
        else expect(page.carry).toBe(page.start - 1);
        const bands = pageBandCount(page);
        const laid = sheetLayout(bands, { footer: true });
        expect(laid.band).toBe(94);
        expect(laid.sheetH).toBeLessThanOrEqual(PAGE_H);
        expect(laid.footY).toBe(laid.y0 + bands * laid.band + laid.half);
      });
    }
  });

  it('does not change totals when a leg is only repeated for print', () => {
    const f = exampleFlightWithLegs(20);
    const before = computeFlight(f);
    const pages = paginateLegs(f.legs.length);
    // What a mistaken print path would feed the calculator if it appended copies.
    const duplicated = pages.flatMap((p) => [
      ...(p.carry == null ? [] : [f.legs[p.carry]]),
      ...f.legs.slice(p.start, p.start + p.count),
    ]);
    expect(duplicated.length).toBeGreaterThan(f.legs.length);
    expect(f.legs).toHaveLength(20);
    const after = computeFlight(f);
    expect(after.totalDist).toBe(before.totalDist);
    expect(after.totalTe).toBe(before.totalTe);
    expect(after.fuel.totalMin).toBe(before.fuel.totalMin);
    expect(after.fuel.litres).toBe(before.fuel.litres);
    expect(after.legs.map((l) => l.nmRemaining)).toEqual(
      before.legs.map((l) => l.nmRemaining),
    );
    expect(computeFlight({ ...f, legs: duplicated }).totalDist).not.toBe(
      before.totalDist,
    );
  });

  it('places side-by-side halves in order and leaves an odd right side blank', () => {
    const five = twoUpSheets(paginateLegs(5));
    expect(five).toEqual([
      {
        left: { kind: 'log', page: paginateLegs(5)[0] },
        right: { kind: 'blank', bands: 5 },
      },
    ]);

    const twenty = paginateLegs(20);
    const sheets = twoUpSheets(twenty);
    expect(sheets).toHaveLength(2);
    expect(sheets[0]).toEqual({
      left: { kind: 'log', page: twenty[0] },
      right: { kind: 'log', page: twenty[1] },
    });
    expect(sheets[1]).toEqual({
      left: { kind: 'log', page: twenty[2] },
      right: { kind: 'log', page: twenty[3] },
    });

    const odd = paginateLegs(15);
    const oddSheets = twoUpSheets(odd);
    expect(oddSheets).toHaveLength(2);
    expect(oddSheets[1].left).toEqual({ kind: 'log', page: odd[2] });
    expect(oddSheets[1].right).toEqual({
      kind: 'blank',
      bands: pageBandCount(odd[2]),
    });
  });

  it('a blank half and the pairing do not change the flight totals', () => {
    const f = exampleFlightWithLegs(20);
    const before = computeFlight(f);
    twoUpSheets(paginateLegs(f.legs.length));
    const after = computeFlight(f);
    expect(after.totalDist).toBe(before.totalDist);
    expect(after.totalTe).toBe(before.totalTe);
    expect(after.fuel.totalMin).toBe(before.fuel.totalMin);
    expect(after.fuel.litres).toBe(before.fuel.litres);
    expect(after.legs.map((l) => l.nmRemaining)).toEqual(
      before.legs.map((l) => l.nmRemaining),
    );
    const blank = computeFlight(blankForm(7));
    expect(blank.totalDist).toBe(0);
    expect(blank.fuel.litres).toBeNull();
    expect(blank.legs.every((l) => !l.active)).toBe(true);
  });
});

describe('column order', () => {
  it('places Dist before RM and keeps each column’s Excel width', () => {
    expect(COL_RIGHT.dist - COL_RIGHT.z).toBe(52);
    expect(COL_RIGHT.rm - COL_RIGHT.dist).toBe(46);
    expect(COL_RIGHT.z).toBeLessThan(COL_RIGHT.dist);
    expect(COL_RIGHT.dist).toBeLessThan(COL_RIGHT.rm);
    expect(COL_RIGHT.rm).toBe(157);
    expect(COL_RIGHT.tsv - COL_RIGHT.rm).toBe(39);
    expect(COL_RIGHT.he - COL_RIGHT.te).toBe(COL_RIGHT.hr - COL_RIGHT.he);
    expect(COL_RIGHT.he - COL_RIGHT.te).toBe(33);
    expect(COL_RIGHT.rep - COL_RIGHT.hr).toBe(168);
    expect(609 - COL_RIGHT.rep).toBe(139);
    expect(COL_RIGHT.te).toBe(236);
  });
});

describe('contingency percentage', () => {
  it('defaults to 10 and migrates old saves that omit it', () => {
    expect(newFlight().contingencyPct).toBe('10');
    expect(exampleFlight().contingencyPct).toBe('10');
    const legacy = normalizeFlight({
      start: { report: 'LFPN' },
      legs: [{ dist: '11', rm: '250' }],
      tas: '144',
    });
    expect(legacy.contingencyPct).toBe('10');
    expect(
      normalizeFlight({ contingencyPct: '12,5', legs: [{ dist: '1' }] })
        .contingencyPct,
    ).toBe('12,5');
    expect(
      normalizeFlight({ contingencyPct: 15, legs: [{ dist: '1' }] })
        .contingencyPct,
    ).toBe('15');

    const back = parseFileContent(
      toFileContent({ ...exampleFlight(), contingencyPct: '12,5' }),
    );
    expect(back.contingencyPct).toBe('12,5');
  });
});

describe('speed units', () => {
  it('converts kt ↔ km/h with 1 kt = 1.852 km/h and sensible rounding', () => {
    expect(KMH_PER_KT).toBe(1.852);
    expect(toKnots(266.688, 'kmh')).toBeCloseTo(144, 10);
    expect(toKnots(144, 'kt')).toBe(144);
    expect(convertSpeed('144', 'kt', 'kmh')).toBe('266.7');
    expect(convertSpeed('20', 'kt', 'kmh')).toBe('37'); // 37.04 → 37.0 → 37
    expect(convertSpeed('266.7', 'kmh', 'kt')).toBe('144'); // 143.95… rounds to 144.0
    expect(convertSpeed('', 'kt', 'kmh')).toBe('');
    expect(convertSpeed('abc', 'kt', 'kmh')).toBe('abc');
    expect(formatSpeed(266.688)).toBe('266.7');
  });

  it('setSpeedUnit converts TAS only; Vw stays in knots', () => {
    const f = exampleFlight();
    f.windSpeed = '20';
    const kmh = setSpeedUnit(f, 'kmh');
    expect(kmh.speedUnit).toBe('kmh');
    expect(kmh.tas).toBe('266.7');
    expect(kmh.windSpeed).toBe('20');
    const back = setSpeedUnit(kmh, 'kt');
    expect(back.tas).toBe('144');
    expect(back.windSpeed).toBe('20');
    expect(setSpeedUnit(kmh, 'kmh')).toBe(kmh); // no-op, same object
  });

  it('loads a legacy km/h flight by converting Vw back to knots, once', () => {
    const legacy = {
      app: 'vfr_nav_log',
      version: 1,
      flight: {
        start: { report: 'LFPN' },
        legs: [{ dist: '11', rm: '250' }],
        tas: '266.7',
        windSpeed: '37',
        speedUnit: 'kmh',
      },
    };
    const f = normalizeFlight(legacy);
    expect(f.speedUnit).toBe('kmh');
    expect(f.tas).toBe('266.7');
    expect(f.windSpeed).toBe('20'); // 37 km/h → 20 kt

    // Bare localStorage (no version) is the same legacy shape.
    expect(normalizeFlight({ ...legacy.flight }).windSpeed).toBe('20');
    // Empty or non-numeric wind is left alone.
    expect(normalizeFlight({ ...legacy.flight, windSpeed: '' }).windSpeed).toBe(
      '',
    );
    expect(
      normalizeFlight({ ...legacy.flight, windSpeed: 'abc' }).windSpeed,
    ).toBe('abc');
    // Knots were never stored in km/h.
    expect(
      normalizeFlight({ ...legacy.flight, speedUnit: 'kt', windSpeed: '20' })
        .windSpeed,
    ).toBe('20');

    const again = parseFileContent(toFileContent(f));
    expect(JSON.parse(toFileContent(f)).version).toBe(2);
    expect(again.windSpeed).toBe('20');
    expect(again.tas).toBe('266.7');
    expect(again.speedUnit).toBe('kmh');
  });

  it('old JSON without speedUnit migrates to kt and is not converted', () => {
    expect(parseSpeedUnit(undefined)).toBe('kt');
    expect(parseSpeedUnit('kmh')).toBe('kmh');
    expect(parseSpeedUnit('mph')).toBe('kt');
    const f = normalizeFlight({
      start: { report: 'LFPN' },
      legs: [{ dist: '11', rm: '250' }],
      tas: '144',
      windSpeed: '20',
    });
    expect(f.speedUnit).toBe('kt');
    expect(f.tas).toBe('144');
    expect(f.windSpeed).toBe('20');
  });

  it('calculations in km/h match the knot figures; Vw stays in knots', () => {
    const base = { ...exampleFlight(), windDir: '240', windSpeed: '20' };
    const kt = computeFlight(base);
    const f = {
      ...base,
      speedUnit: 'kmh' as const,
      tas: String(144 * KMH_PER_KT),
    };
    const kmh = computeFlight(f);
    expect(kmh.legs.map((l) => l.tsv)).toEqual(kt.legs.map((l) => l.tsv));
    expect(kmh.legs.map((l) => l.te)).toEqual(kt.legs.map((l) => l.te));
    expect(kmh.legs.map((l) => l.heading)).toEqual(
      kt.legs.map((l) => l.heading),
    );
    expect(kmh.totalTe).toBeCloseTo(kt.totalTe, 9);
    expect(kt.xmax).not.toBeNull();
    expect(kmh.xmax).toBeCloseTo(kt.xmax ?? 0, 9);
  });

  it('exampleFlightWithLegs builds a 12-leg flight for the long-sheet demo', () => {
    const f = exampleFlightWithLegs(12);
    expect(f.legs).toHaveLength(12);
    expect(computeFlight(f).totalDist).toBeGreaterThan(47);
    expect(exampleFlightWithLegs(2).legs).toHaveLength(2);
  });
});

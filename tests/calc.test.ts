import { describe, expect, it } from 'vitest';
import {
  computeFlight,
  contingencyPercent,
  fuelLineLitres,
  parseNum,
  roundHalfAway,
} from '../src/lib/calc';
import { exampleFlight } from '../src/lib/example';
import { newFlight, normalizeFlight } from '../src/lib/flight';
import { fmtAlt, fmtFuelLitres, fmtLitres, fmtMin } from '../src/lib/format';
import { parseFileContent, toFileContent } from '../src/lib/storage';
import { MAX_LEGS, type Flight } from '../src/lib/types';

/** One-leg flight helper. */
function oneLeg(
  rm: string,
  dist: string,
  windDir = '',
  windSpeed = '',
): Flight {
  const f = newFlight();
  f.legs = [
    {
      zVol: '',
      zSecu: '',
      rm,
      dist,
      report: '',
      obs: '',
      isAirfield: false,
      isControlled: false,
    },
  ];
  f.windDir = windDir;
  f.windSpeed = windSpeed;
  return f;
}

describe('helpers', () => {
  it('rounds half away from zero like Excel', () => {
    expect(roundHalfAway(3.75, 1)).toBe(3.8); // 9 Nm * 60/144, Excel shows 3.8
    expect(roundHalfAway(2.5, 0)).toBe(3);
    expect(roundHalfAway(-7.5, 0)).toBe(-8);
    expect(roundHalfAway(4.5833333, 1)).toBe(4.6);
  });
  it('parses user numbers', () => {
    expect(parseNum('118,8')).toBe(118.8);
    expect(parseNum(' 20 ')).toBe(20);
    expect(parseNum('')).toBeNull();
    expect(parseNum('abc')).toBeNull();
  });
});

describe('Excel sample LFPN → LFPT, no wind (docs/Log.xlsx)', () => {
  const r = computeFlight(exampleFlight());

  it('per-leg TSV = TE = Dist·60/TAS, heading = RM, GS = TAS', () => {
    expect(r.legs.map((l) => l.tsv)).toEqual([4.6, 6.7, 3.8, 4.6]);
    expect(r.legs.map((l) => l.te)).toEqual([4.6, 6.7, 3.8, 4.6]);
    expect(r.legs.map((l) => l.heading)).toEqual([250, 345, 20, 76]);
    expect(r.legs.map((l) => l.gs)).toEqual([144, 144, 144, 144]);
    expect(r.legs.map((l) => l.wca)).toEqual([0, 0, 0, 0]);
  });

  it('totals: 47 Nm, 19.7 min', () => {
    expect(r.totalDist).toBe(47);
    expect(r.totalTe).toBeCloseTo(19.7, 9);
  });

  it('Nm restants = remaining at the START of each leg (47, 36, 20, 11)', () => {
    expect(r.legs.map((l) => l.nmRemaining)).toEqual([47, 36, 20, 11]);
  });

  it('Xmax = 0 with no wind', () => {
    expect(r.xmax).toBe(0);
  });

  it("fuel: 19.7 + 10% + 20 + 30 + 15 = 86.67 min, printed as 87' like the other minute cells", () => {
    expect(r.fuel.tripMin).toBeCloseTo(19.7, 9);
    expect(r.fuel.contMin).toBeCloseTo(1.97, 9);
    expect(r.fuel.totalMin).toBeCloseTo(86.67, 9);
    expect(r.fuel.litres).toBeCloseTo(76.5585, 4);
    expect(fmtMin(r.fuel.totalMin)).toBe("87'");
    expect(fmtMin(r.fuel.tripMin)).toBe("20'");
  });

  it('Cont. minutes = trip time × pct/100, with comma decimals and a 0–100 range', () => {
    expect(contingencyPercent('10')).toBe(10);
    expect(contingencyPercent('12,5')).toBe(12.5);
    expect(contingencyPercent('0')).toBe(0);
    expect(contingencyPercent('100')).toBe(100);
    expect(contingencyPercent('')).toBeNull();
    expect(contingencyPercent('abc')).toBeNull();
    expect(contingencyPercent('100,1')).toBeNull();
    expect(contingencyPercent('-5')).toBeNull();

    const at = (pct: string) =>
      computeFlight({ ...exampleFlight(), contingencyPct: pct }).fuel;
    expect(at('0').contMin).toBe(0);
    expect(at('0').totalMin).toBeCloseTo(84.7, 9);
    expect(at('20').contMin).toBeCloseTo(3.94, 9);
    expect(at('12,5').contMin).toBeCloseTo(19.7 * 0.125, 9);
    expect(at('150').contMin).toBe(0);
    expect(at('').contMin).toBe(0);
  });

  it('each fuel line in litres is minutes × L/h / 60, shown to 1 decimal', () => {
    expect(fuelLineLitres(0, 53)).toBeNull();
    expect(fuelLineLitres(20, 0)).toBeNull();
    expect(fuelLineLitres(20, null)).toBeNull();
    expect(fuelLineLitres(60, 53)).toBe(53);
    const flow = 53;
    const fuel = r.fuel;
    expect(fuelLineLitres(fuel.tripMin, flow)).toBeCloseTo((19.7 * 53) / 60, 8);
    expect(fuelLineLitres(fuel.contMin, flow)).toBeCloseTo((1.97 * 53) / 60, 8);
    expect(fuelLineLitres(fuel.altMin, flow)).toBeCloseTo((20 * 53) / 60, 8);
    expect(fuelLineLitres(fuel.reserveMin, flow)).toBeCloseTo(26.5, 8);
    expect(fuelLineLitres(fuel.extraMin, flow)).toBeCloseTo(13.25, 8);
    expect(fuelLineLitres(fuel.nextMin, flow)).toBeNull();
    expect(fuelLineLitres(fuel.totalMin, flow)).toBeCloseTo(
      fuel.litres ?? 0,
      8,
    );
    // 1 decimal, half away from zero; 13.25 → 13.3, 17.4016… → 17.4
    expect(fmtFuelLitres(fuelLineLitres(fuel.tripMin, flow))).toBe('17.4 L');
    expect(fmtFuelLitres(fuelLineLitres(fuel.contMin, flow))).toBe('1.7 L');
    expect(fmtFuelLitres(fuelLineLitres(fuel.altMin, flow))).toBe('17.7 L');
    expect(fmtFuelLitres(fuelLineLitres(fuel.reserveMin, flow))).toBe('26.5 L');
    expect(fmtFuelLitres(fuelLineLitres(fuel.extraMin, flow))).toBe('13.3 L');
    expect(fmtFuelLitres(fuelLineLitres(fuel.nextMin, flow))).toBe('');
    expect(fmtFuelLitres(fuelLineLitres(fuel.totalMin, flow))).toBe('76.6 L');
  });

  it('no warnings', () => {
    expect(r.warnings).toEqual([]);
  });
});

/**
 * Wind triangle, checked by hand (TAS 144, wind FROM wdir at Vw):
 *   θ = wdir − RM,  cross = Vw·sinθ,  head = Vw·cosθ (+ = headwind)
 *   WCA = round(asin(cross/TAS)),  GS = round(√(TAS² − cross²) − head)
 *   TE = round(dist/GS·60, 0.1)
 */
describe('wind triangle (hand-checked)', () => {
  it('pure headwind: RM 270, wind 270/20 → GS 144−20 = 124, 31 Nm = 15.0 min', () => {
    const l = computeFlight(oneLeg('270', '31', '270', '20')).legs[0];
    expect(l.wca).toBe(0);
    expect(l.heading).toBe(270);
    expect(l.gs).toBe(124);
    expect(l.te).toBe(15);
  });

  it('pure tailwind: RM 270, wind 090/20 → GS 164, 41 Nm = 15.0 min', () => {
    const l = computeFlight(oneLeg('270', '41', '90', '20')).legs[0];
    expect(l.gs).toBe(164);
    expect(l.te).toBe(15);
  });

  it('crosswind from the right: RM 000, wind 090/20 → WCA +8 (asin 0.1389 = 7.98°), GS 143 (√20336 = 142.6), 50 Nm = 21.0 min', () => {
    const l = computeFlight(oneLeg('0', '50', '90', '20')).legs[0];
    expect(l.wca).toBe(8);
    expect(l.heading).toBe(8);
    expect(l.gs).toBe(143);
    expect(l.te).toBe(21); // 50/143*60 = 20.979
  });

  it('crosswind from the left wraps heading: RM 000, wind 270/20 → WCA −8, heading 352', () => {
    const l = computeFlight(oneLeg('0', '50', '270', '20')).legs[0];
    expect(l.wca).toBe(-8);
    expect(l.heading).toBe(352);
  });

  it('Xmax = 60·Vw/TAS = 60·20/144 = 8.33°', () => {
    expect(computeFlight(oneLeg('0', '10', '270', '20')).xmax).toBeCloseTo(
      8.3333,
      4,
    );
  });

  it('sample flight with wind 270/20', () => {
    const f = exampleFlight();
    f.windDir = '270';
    f.windSpeed = '20';
    const r = computeFlight(f);
    // leg 1 RM250 θ=20°:  cross 6.84, head 18.79 → WCA +3, GS 143.84−18.79 = 125.05 → 125, TE 11/125·60 = 5.28
    // leg 2 RM345 θ=−75°: cross −19.32, head 5.18 → WCA −8, GS 142.71−5.18 = 137.5 → 138, TE 6.96
    // leg 3 RM020 θ=250°: cross −18.79, head −6.84 → WCA −7 (−7.499), GS 142.77+6.84 = 149.6 → 150, TE 3.6
    // leg 4 RM076 θ=194°: cross −4.84, head −19.41 → WCA −2, GS 143.92+19.41 = 163.3 → 163, TE 4.05
    expect(r.legs.map((l) => l.wca)).toEqual([3, -8, -7, -2]);
    expect(r.legs.map((l) => l.heading)).toEqual([253, 337, 13, 74]);
    expect(r.legs.map((l) => l.gs)).toEqual([125, 138, 150, 163]);
    expect(r.legs.map((l) => l.te)).toEqual([5.3, 7, 3.6, 4]);
    // TSV does not depend on wind
    expect(r.legs.map((l) => l.tsv)).toEqual([4.6, 6.7, 3.8, 4.6]);
    expect(r.totalTe).toBeCloseTo(19.9, 9);
    // (19.9 + 1.99 + 20 + 30 + 15) · 53/60 = 86.89 · 53/60 = 76.75 L
    expect(r.fuel.litres).toBeCloseTo(76.7528, 3);
    expect(fmtLitres(r.fuel.litres)).toBe('77 L');
  });
});

describe('edge cases', () => {
  it('unused legs are blank and excluded from totals (hidden-copy bug fixed)', () => {
    const f = exampleFlight();
    f.legs.push(
      {
        zVol: '',
        zSecu: '',
        rm: '',
        dist: '',
        report: '',
        obs: '',
        isAirfield: false,
        isControlled: false,
      },
      {
        zVol: '',
        zSecu: '',
        rm: '',
        dist: '',
        report: '',
        obs: '',
        isAirfield: false,
        isControlled: false,
      },
    );
    const r = computeFlight(f);
    expect(r.totalDist).toBe(47);
    expect(r.legs[4]).toMatchObject({
      active: false,
      heading: null,
      te: null,
      nmRemaining: null,
    });
  });

  it('wind speed without direction is ignored (calm) with a warning', () => {
    const r = computeFlight(oneLeg('90', '20', '', '15'));
    expect(r.legs[0].gs).toBe(144);
    expect(r.xmax).toBe(0);
    expect(r.warnings).toContainEqual({ code: 'windDir' });
  });

  it('crosswind ≥ TAS does not throw', () => {
    const r = computeFlight(oneLeg('0', '10', '90', '200'));
    expect(r.legs[0].te).toBeNull();
    expect(r.warnings.length).toBeGreaterThan(0);
  });

  it('missing RM on a real leg: no heading/TE, warning', () => {
    const r = computeFlight(oneLeg('', '10'));
    expect(r.legs[0].heading).toBeNull();
    expect(r.legs[0].tsv).toBe(4.2);
    expect(r.warnings).toContainEqual({ code: 'rm', leg: 1 });
  });

  it('RM above 360 warns and is not used for heading or TE', () => {
    const r = computeFlight(oneLeg('400', '10'));
    expect(r.legs[0].rm).toBe(400);
    expect(r.legs[0].heading).toBeNull();
    expect(r.legs[0].te).toBeNull();
    expect(r.legs[0].tsv).toBe(4.2);
    expect(r.warnings).toContainEqual({ code: 'rmRange', leg: 1 });
  });

  it('headwind at or above TAS leaves TE and heading blank and warns', () => {
    const f = oneLeg('90', '10', '90', '120');
    f.tas = '100';
    const r = computeFlight(f);
    expect(r.legs[0].te).toBeNull();
    expect(r.legs[0].heading).toBeNull();
    expect(r.legs[0].gs).toBeNull();
    expect(r.warnings).toContainEqual({ code: 'gs', leg: 1 });
  });

  it('an out-of-range contingency warns and counts as 0%', () => {
    const f = oneLeg('90', '10');
    f.contingencyPct = '150';
    const bad = computeFlight(f);
    expect(bad.fuel.contMin).toBe(0);
    expect(bad.warnings).toContainEqual({ code: 'contingency' });
    f.contingencyPct = '';
    expect(computeFlight(f).warnings).not.toContainEqual({
      code: 'contingency',
    });
  });

  it('Next minutes are added to the fuel plan', () => {
    const f = exampleFlight();
    f.nextMin = '10';
    expect(computeFlight(f).fuel.totalMin).toBeCloseTo(96.67, 9);
  });

  it('invalid TAS yields warnings, not crashes', () => {
    const f = exampleFlight();
    f.tas = '';
    const r = computeFlight(f);
    expect(r.xmax).toBeNull();
    expect(r.legs[0].te).toBeNull();
  });
});

describe('formatting', () => {
  it('minutes print as whole minutes, hidden when 0', () => {
    expect(fmtMin(4.6)).toBe("5'");
    expect(fmtMin(0)).toBe('');
    expect(fmtMin(null)).toBe('');
  });
  it('altitudes', () => {
    expect(fmtAlt('1500')).toBe('1500 ft');
    expect(fmtAlt('1300+ (1500)')).toBe('1300+ (1500)');
    expect(fmtAlt('')).toBe('');
  });
});

describe('persistence format', () => {
  it('JSON export → import round-trips', () => {
    const f = exampleFlight();
    expect(parseFileContent(toFileContent(f))).toEqual(f);
  });
  it('import fills defaults, clamps to MAX_LEGS, rejects non-objects', () => {
    const many = {
      legs: Array.from({ length: MAX_LEGS + 5 }, () => ({ dist: '5' })),
    };
    const f = normalizeFlight(many);
    expect(f.legs).toHaveLength(MAX_LEGS);
    expect(f.tas).toBe('144');
    expect(normalizeFlight({}).legs).toHaveLength(1);
    expect(() => normalizeFlight('nope')).toThrow();
    expect(() => normalizeFlight(null)).toThrow();
  });
});

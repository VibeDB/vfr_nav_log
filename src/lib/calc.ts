/**
 * Nav-log calculations, ported from docs/Log.xlsx, except where noted:
 *  - Nm restants = distance remaining at the START of each leg (the Excel's
 *    formula was inconsistent).
 *  - Totals only use the real legs (the Excel also summed a hidden copy).
 *
 * Rounding follows the sheet: GS and WCA to whole units, TSV/TE to 0.1 min,
 * Excel-style (half away from zero). Fuel is NOT rounded here.
 */
import type { Flight } from './types';
import { parseSpeedUnit, toKnots } from './units';

/** Excel ROUND(): half away from zero, tolerant of binary float noise (3.75 → 3.8). */
export function roundHalfAway(x: number, digits = 0): number {
  const f = 10 ** digits;
  return (Math.sign(x) * Math.round(Math.abs(x) * f + 1e-9)) / f || 0; // `|| 0` drops -0
}

/**
 * Contingency percentage in [0, 100]. Empty, unparseable, or out of range → null.
 * computeFlight then uses 0 and, when the field is not empty, warns. Comma decimals
 * are accepted.
 */
export function contingencyPercent(
  raw: string | undefined | null,
): number | null {
  const n = parseNum(raw);
  if (n === null || n < 0 || n > 100) return null;
  return n;
}

/**
 * Litres for one fuel line: minutes × L/h / 60.
 * Null when the minutes or the consumption are not a positive amount.
 */
export function fuelLineLitres(
  minutes: number,
  litresPerHour: number | null | undefined,
): number | null {
  if (litresPerHour == null || !(litresPerHour > 0) || !(minutes > 0))
    return null;
  return (minutes * litresPerHour) / 60;
}

/** Parse a user-typed number ("118,8" ok). Empty / invalid → null. */
export function parseNum(s: string | undefined | null): number | null {
  if (s == null) return null;
  const t = s.trim().replace(',', '.');
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
const mod360 = (d: number) => ((d % 360) + 360) % 360;

export interface LegResult {
  /** True when the leg has a positive distance (otherwise it prints blank). */
  active: boolean;
  dist: number | null;
  rm: number | null;
  /** Wind correction angle, degrees (+ = steer right). */
  wca: number | null;
  /** Magnetic heading = (RM + WCA) mod 360. */
  heading: number | null;
  /** Ground speed, kt (whole knots, as in the sheet). */
  gs: number | null;
  /** Still-air time, minutes (0.1). */
  tsv: number | null;
  /** Wind-corrected time, minutes (0.1). */
  te: number | null;
  /** Distance remaining at the start of this leg (Nm). */
  nmRemaining: number | null;
}

export interface FuelPlan {
  tripMin: number;
  contMin: number;
  altMin: number;
  reserveMin: number;
  extraMin: number;
  nextMin: number;
  totalMin: number;
  /** null when fuel flow is missing/invalid. Unrounded. */
  litres: number | null;
}

export interface FlightResult {
  legs: LegResult[];
  totalDist: number;
  /** Sum of the per-leg TE values (minutes). */
  totalTe: number;
  /** Max drift 60·Vw/TAS in degrees; null when TAS is invalid. */
  xmax: number | null;
  fuel: FuelPlan;
  /** Problems found in the inputs. The UI translates `code`. */
  warnings: FlightWarning[];
}

export type FlightWarning =
  | { code: 'tas' }
  | { code: 'windSpeed' }
  | { code: 'windDir' }
  | { code: 'flow' }
  | { code: 'dist'; leg: number }
  | { code: 'rm'; leg: number }
  | { code: 'rmRange'; leg: number }
  | { code: 'crosswind'; leg: number }
  | { code: 'gs'; leg: number }
  | { code: 'contingency' };

/** Sum of the per-leg still-air times. Display only; fuel and TE are unchanged. */
export function totalStillAirMin(legs: { tsv: number | null }[]): number {
  return legs.reduce((s, l) => s + (l.tsv != null && l.tsv > 0 ? l.tsv : 0), 0);
}

const emptyLegResult = (): LegResult => ({
  active: false,
  dist: null,
  rm: null,
  wca: null,
  heading: null,
  gs: null,
  tsv: null,
  te: null,
  nmRemaining: null,
});

export function computeFlight(f: Flight): FlightResult {
  const warnings: FlightWarning[] = [];

  const unit = parseSpeedUnit(f.speedUnit);
  const tasRaw = parseNum(f.tas);
  const tas = tasRaw !== null && tasRaw > 0 ? toKnots(tasRaw, unit) : null;
  const tasOk = tas !== null && tas > 0;
  if (!tasOk) warnings.push({ code: 'tas' });

  const vwIn = parseNum(f.windSpeed);
  const wdirIn = parseNum(f.windDir);
  if (vwIn !== null && vwIn < 0) warnings.push({ code: 'windSpeed' });
  // Vw is always knots, whatever unit TAS is displayed in.
  const vw = vwIn !== null && vwIn > 0 ? vwIn : 0;
  if (vw > 0 && wdirIn === null) warnings.push({ code: 'windDir' });
  // No direction → treat as calm rather than guess.
  const windSpeed = vw > 0 && wdirIn !== null ? vw : 0;
  const wdir = wdirIn ?? 0;

  // Pass 1: which legs are real, and total distance.
  const dists = f.legs.map((l) => parseNum(l.dist));
  const active = dists.map((d) => d !== null && d > 0);
  const totalDist = dists.reduce<number>(
    (s, d, i) => (active[i] ? s + (d as number) : s),
    0,
  );

  // Pass 2: per-leg results.
  let flown = 0;
  let totalTe = 0;
  const legs: LegResult[] = f.legs.map((leg, i) => {
    const r = emptyLegResult();
    if (!active[i]) {
      if (leg.rm.trim() !== '' && leg.dist.trim() !== '') {
        warnings.push({ code: 'dist', leg: i + 1 });
      }
      return r;
    }
    const dist = dists[i] as number;
    r.active = true;
    r.dist = dist;
    r.nmRemaining = totalDist - flown;
    flown += dist;

    const rm = parseNum(leg.rm);
    r.rm = rm;
    if (tasOk) r.tsv = roundHalfAway(dist * (60 / (tas as number)), 1);
    if (rm === null) {
      warnings.push({ code: 'rm', leg: i + 1 });
      return r;
    }
    if (rm > 360) {
      warnings.push({ code: 'rmRange', leg: i + 1 });
      return r;
    }
    if (!tasOk) return r;

    const t = tas as number;
    const theta = rad(wdir - rm);
    const cross = windSpeed * Math.sin(theta);
    const head = windSpeed * Math.cos(theta); // > 0 = headwind
    if (Math.abs(cross) >= t) {
      warnings.push({ code: 'crosswind', leg: i + 1 });
      return r;
    }
    const wca = roundHalfAway(deg(Math.asin(cross / t)), 0);
    const gs = roundHalfAway(Math.sqrt(t * t - cross * cross) - head, 0);
    if (gs <= 0) {
      warnings.push({ code: 'gs', leg: i + 1 });
      return r;
    }
    r.wca = wca;
    r.heading = mod360(rm + wca);
    r.gs = gs;
    r.te = roundHalfAway((dist / gs) * 60, 1);
    totalTe += r.te;
    return r;
  });

  const xmax = tasOk ? (60 / (tas as number)) * windSpeed : null;

  const min = (s: string) => {
    const n = parseNum(s);
    return n !== null && n > 0 ? n : 0;
  };
  const tripMin = totalTe;
  const contPct = contingencyPercent(f.contingencyPct);
  if (contPct === null && (f.contingencyPct ?? '').trim() !== '') {
    warnings.push({ code: 'contingency' });
  }
  const contMin = ((contPct ?? 0) / 100) * tripMin;
  const altMin = min(f.altMin);
  const reserveMin = min(f.reserveMin);
  const extraMin = min(f.extraMin);
  const nextMin = min(f.nextMin);
  const totalMin = tripMin + contMin + altMin + reserveMin + extraMin + nextMin;
  const ff = parseNum(f.fuelFlow);
  const litres = ff !== null && ff > 0 ? (totalMin * ff) / 60 : null;
  if (litres === null) warnings.push({ code: 'flow' });

  return {
    legs,
    totalDist,
    totalTe,
    xmax,
    fuel: {
      tripMin,
      contMin,
      altMin,
      reserveMin,
      extraMin,
      nextMin,
      totalMin,
      litres,
    },
    warnings,
  };
}

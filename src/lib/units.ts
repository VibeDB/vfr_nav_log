import type { Flight, FuelUnit, SpeedUnit } from './types';

/** ICAO / standard: 1 nautical mile per hour. */
export const KMH_PER_KT = 1.852;

export const speedUnitLabel = (u: SpeedUnit): string =>
  u === 'kmh' ? 'km/h' : 'kt';

export const parseSpeedUnit = (v: unknown): SpeedUnit =>
  v === 'kmh' ? 'kmh' : 'kt';

export function toKnots(value: number, unit: SpeedUnit): number {
  return unit === 'kmh' ? value / KMH_PER_KT : value;
}

export function fromKnots(kt: number, unit: SpeedUnit): number {
  return unit === 'kmh' ? kt * KMH_PER_KT : kt;
}

/** One decimal, trailing `.0` dropped (144, 20, 266.7, 37). */
export function formatSpeed(n: number): string {
  const r = (Math.sign(n) * Math.round(Math.abs(n) * 10 + 1e-9)) / 10 || 0;
  return Number.isInteger(r) ? String(r) : String(r);
}

function parseNum(s: string): number | null {
  const t = s.trim().replace(',', '.');
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

/**
 * Convert a user-typed speed from one unit to the other.
 * Empty / invalid strings are left untouched (they are not reinterpreted).
 */
export function convertSpeed(
  value: string,
  from: SpeedUnit,
  to: SpeedUnit,
): string {
  if (from === to) return value;
  const n = parseNum(value);
  if (n === null) return value;
  return formatSpeed(fromKnots(toKnots(n, from), to));
}

/** US gallon, used for G/h and printed fuel quantities. */
export const LITRES_PER_US_GALLON = 3.78541;

export const parseFuelUnit = (v: unknown): FuelUnit =>
  v === 'gph' ? 'gph' : 'lh';

export function toLitresPerHour(value: number, unit: FuelUnit): number {
  return unit === 'gph' ? value * LITRES_PER_US_GALLON : value;
}

export function fromLitresPerHour(lh: number, unit: FuelUnit): number {
  return unit === 'gph' ? lh / LITRES_PER_US_GALLON : lh;
}

/** Convert a typed fuel flow. Empty or invalid text is left as typed. */
export function convertFuelFlow(
  value: string,
  from: FuelUnit,
  to: FuelUnit,
): string {
  if (from === to) return value;
  const n = parseNum(value);
  if (n === null) return value;
  return formatSpeed(fromLitresPerHour(toLitresPerHour(n, from), to));
}

/** Switch the fuel unit and convert the stored flow. */
export function setFuelUnit(f: Flight, to: FuelUnit): Flight {
  if (f.fuelUnit === to) return f;
  return {
    ...f,
    fuelUnit: to,
    fuelFlow: convertFuelFlow(f.fuelFlow, f.fuelUnit, to),
  };
}

/** Switch the TAS unit and convert the TAS value. Wind speed stays in knots. */
export function setSpeedUnit(f: Flight, to: SpeedUnit): Flight {
  if (f.speedUnit === to) return f;
  return {
    ...f,
    speedUnit: to,
    tas: convertSpeed(f.tas, f.speedUnit, to),
  };
}

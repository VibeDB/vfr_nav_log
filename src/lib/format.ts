/** Print/display formatting, mirroring the Excel number formats. */
import { roundHalfAway } from './calc';

/** Excel `[>0]0 '` : whole minutes, hidden when null/≤0. */
export function fmtMin(x: number | null | undefined): string {
  if (x == null || !(x > 0)) return '';
  return `${roundHalfAway(x, 0)}'`;
}

/** Distances: up to 1 decimal, no trailing zero. */
export function fmtNum(x: number | null | undefined, maxDecimals = 1): string {
  if (x == null || !Number.isFinite(x)) return '';
  const r = roundHalfAway(x, maxDecimals);
  return String(r);
}

export const fmtNm = (x: number | null | undefined): string =>
  x == null ? '' : `${fmtNum(x)} Nm`;

export const fmtDeg = (x: number | null | undefined): string =>
  x == null ? '' : `${roundHalfAway(x, 0)} °`;

export const fmtLitres = (x: number | null | undefined): string =>
  x == null ? '' : `${roundHalfAway(x, 0)} L`;

/** Per-line fuel: always 1 decimal (7.0 G, 4.7 G, 17.7 L). */
export function fmtFuelAmount(
  x: number | null | undefined,
  unit: 'lh' | 'gph' = 'lh',
): string {
  if (x == null || !(x > 0)) return '';
  return `${roundHalfAway(x, 1).toFixed(1)} ${unit === 'gph' ? 'G' : 'L'}`;
}

export const fmtFuelLitres = (x: number | null | undefined): string =>
  fmtFuelAmount(x, 'lh');

/** Altitude cell: numbers get " ft", free text (e.g. "1300+ (1500)") is kept. */
export function fmtAlt(s: string): string {
  const t = s.trim();
  if (t === '') return '';
  return /^\d+([.,]\d+)?$/.test(t) ? `${t} ft` : t;
}

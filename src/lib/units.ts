import type { Flight, SpeedUnit } from './types'

/** ICAO / standard: 1 nautical mile per hour. */
export const KMH_PER_KT = 1.852

export const speedUnitLabel = (u: SpeedUnit): string => (u === 'kmh' ? 'km/h' : 'kt')

export const parseSpeedUnit = (v: unknown): SpeedUnit => (v === 'kmh' ? 'kmh' : 'kt')

export function toKnots(value: number, unit: SpeedUnit): number {
  return unit === 'kmh' ? value / KMH_PER_KT : value
}

export function fromKnots(kt: number, unit: SpeedUnit): number {
  return unit === 'kmh' ? kt * KMH_PER_KT : kt
}

/** One decimal, trailing `.0` dropped (144, 20, 266.7, 37). */
export function formatSpeed(n: number): string {
  const r = (Math.sign(n) * Math.round(Math.abs(n) * 10 + 1e-9)) / 10 || 0
  return Number.isInteger(r) ? String(r) : String(r)
}

function parseNum(s: string): number | null {
  const t = s.trim().replace(',', '.')
  if (t === '') return null
  const n = Number(t)
  return Number.isFinite(n) ? n : null
}

/**
 * Convert a user-typed speed from one unit to the other.
 * Empty / invalid strings are left untouched (they are not reinterpreted).
 */
export function convertSpeed(value: string, from: SpeedUnit, to: SpeedUnit): string {
  if (from === to) return value
  const n = parseNum(value)
  if (n === null) return value
  return formatSpeed(fromKnots(toKnots(n, from), to))
}

/** Switch the flight's speed unit and convert TAS and wind speed in place. */
export function setSpeedUnit(f: Flight, to: SpeedUnit): Flight {
  if (f.speedUnit === to) return f
  return {
    ...f,
    speedUnit: to,
    tas: convertSpeed(f.tas, f.speedUnit, to),
    windSpeed: convertSpeed(f.windSpeed, f.speedUnit, to),
  }
}

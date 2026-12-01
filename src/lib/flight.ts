import { MAX_LEGS, type Flight, type Leg, type Waypoint } from './types'

export const emptyWaypoint = (): Waypoint => ({ report: '', obs: '' })

export const emptyLeg = (): Leg => ({
  report: '',
  obs: '',
  zVol: '',
  zSecu: '',
  rm: '',
  dist: '',
})

/** Defaults taken from the Excel (Data sheet + fuel block). */
export const DEFAULT_PROFILE = {
  tas: '144',
  fuelFlow: '53',
  altMin: '20',
  reserveMin: '30',
  extraMin: '15',
  nextMin: '',
} as const

export const newFlight = (): Flight => ({
  start: emptyWaypoint(),
  legs: [emptyLeg(), emptyLeg(), emptyLeg()],
  windDir: '',
  windSpeed: '',
  ...DEFAULT_PROFILE,
})

const str = (v: unknown, fallback = ''): string =>
  typeof v === 'string' ? v : typeof v === 'number' && Number.isFinite(v) ? String(v) : fallback

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

/**
 * Turn untrusted JSON (localStorage / imported file) into a valid Flight.
 * Missing fields fall back to defaults; legs are clamped to 1..MAX_LEGS.
 * Throws if the input is not an object.
 */
export function normalizeFlight(input: unknown): Flight {
  // Accept the export wrapper { app, version, flight } or a bare flight.
  const raw = isObj(input) && isObj(input.flight) ? input.flight : input
  if (!isObj(raw)) throw new Error('Format de fichier invalide')

  const wp = (v: unknown): Waypoint =>
    isObj(v) ? { report: str(v.report), obs: str(v.obs) } : emptyWaypoint()

  const legsIn = Array.isArray(raw.legs) ? raw.legs.slice(0, MAX_LEGS) : []
  const legs: Leg[] = legsIn.map((l) =>
    isObj(l)
      ? {
          ...wp(l),
          zVol: str(l.zVol),
          zSecu: str(l.zSecu),
          rm: str(l.rm),
          dist: str(l.dist),
        }
      : emptyLeg(),
  )
  if (legs.length === 0) legs.push(emptyLeg())

  return {
    start: wp(raw.start),
    legs,
    windDir: str(raw.windDir),
    windSpeed: str(raw.windSpeed),
    tas: str(raw.tas, DEFAULT_PROFILE.tas),
    fuelFlow: str(raw.fuelFlow, DEFAULT_PROFILE.fuelFlow),
    altMin: str(raw.altMin, DEFAULT_PROFILE.altMin),
    reserveMin: str(raw.reserveMin, DEFAULT_PROFILE.reserveMin),
    extraMin: str(raw.extraMin, DEFAULT_PROFILE.extraMin),
    nextMin: str(raw.nextMin, DEFAULT_PROFILE.nextMin),
  }
}

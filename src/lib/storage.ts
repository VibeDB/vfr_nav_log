import { normalizeFlight } from './flight'
import type { Flight } from './types'

const KEY = 'vfr_nav_log:flight:v1'

export function loadFlight(): Flight | null {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? normalizeFlight(JSON.parse(raw)) : null
  } catch {
    return null
  }
}

export function saveFlight(f: Flight): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(f))
  } catch {
    /* storage full / disabled: the app keeps working without persistence */
  }
}

export interface FlightFile {
  app: 'vfr_nav_log'
  version: 1
  flight: Flight
}

export const toFileContent = (flight: Flight): string =>
  JSON.stringify({ app: 'vfr_nav_log', version: 1, flight } satisfies FlightFile, null, 2)

export const parseFileContent = (text: string): Flight => normalizeFlight(JSON.parse(text))

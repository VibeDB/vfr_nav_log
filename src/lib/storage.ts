import { normalizeFlight } from './flight';
import type { Flight } from './types';

const KEY = 'vfr_nav_log:flight:v1';

export function loadFlight(): Flight | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? normalizeFlight(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function saveFlight(f: Flight): void {
  try {
    // Same wrapper as an export, so a reload can tell a migrated flight (v2, Vw in kt)
    // from a legacy bare object that still has Vw in km/h.
    localStorage.setItem(
      KEY,
      JSON.stringify({
        app: 'vfr_nav_log',
        version: 2,
        flight: f,
      } satisfies FlightFile),
    );
  } catch {
    /* storage full / disabled: the app keeps working without persistence */
  }
}

export interface FlightFile {
  app: 'vfr_nav_log';
  /** 1 = legacy, Vw stored in `speedUnit`. 2 = Vw always in knots. */
  version: 1 | 2;
  flight: Flight;
}

export const toFileContent = (flight: Flight): string =>
  JSON.stringify(
    { app: 'vfr_nav_log', version: 2, flight } satisfies FlightFile,
    null,
    2,
  );

export const parseFileContent = (text: string): Flight =>
  normalizeFlight(JSON.parse(text));

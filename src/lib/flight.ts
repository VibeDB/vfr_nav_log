import { convertSpeed, parseFuelUnit, parseSpeedUnit } from './units';
import { MAX_LEGS, type Flight, type Leg, type Waypoint } from './types';

export const emptyWaypoint = (): Waypoint => ({
  report: '',
  obs: '',
  isAirfield: false,
  isControlled: false,
});

export const emptyLeg = (): Leg => ({
  ...emptyWaypoint(),
  zVol: '',
  zSecu: '',
  rm: '',
  dist: '',
});

/** Defaults taken from the Excel (Data sheet + fuel block). */
export const DEFAULT_PROFILE = {
  tas: '144',
  fuelFlow: '53',
  contingencyPct: '10',
  speedUnit: 'kt' as const,
  fuelUnit: 'lh' as const,
  altMin: '20',
  reserveMin: '30',
  extraMin: '15',
  nextMin: '',
} as const;

/** Empty printable form: the frame and labels, with no leg data and no figures. */
export function blankForm(bands: number): Flight {
  const n = Math.max(1, bands);
  return {
    start: emptyWaypoint(),
    legs: Array.from({ length: n }, emptyLeg),
    windDir: '',
    windSpeed: '',
    blockOut: '',
    blockIn: '',
    comments: '',
    tas: '',
    fuelFlow: '',
    contingencyPct: '',
    speedUnit: 'kt',
    fuelUnit: 'lh',
    altMin: '',
    reserveMin: '',
    extraMin: '',
    nextMin: '',
  };
}

export const newFlight = (): Flight => ({
  start: emptyWaypoint(),
  legs: Array.from({ length: 6 }, emptyLeg),
  windDir: '',
  windSpeed: '',
  blockOut: '',
  blockIn: '',
  comments: '',
  ...DEFAULT_PROFILE,
});

const str = (v: unknown, fallback = ''): string =>
  typeof v === 'string'
    ? v
    : typeof v === 'number' && Number.isFinite(v)
      ? String(v)
      : fallback;

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Turn untrusted JSON (localStorage / imported file) into a valid Flight.
 * Missing fields fall back to defaults; legs are clamped to 1..MAX_LEGS.
 * Throws if the input is not an object.
 */
export function normalizeFlight(input: unknown): Flight {
  // Accept the export wrapper { app, version, flight } or a bare flight.
  // Version ≥ 2 stores Vw in knots. Older wrappers and bare localStorage
  // stored Vw in `speedUnit`, so a km/h file is converted back to knots once.
  const wrapped = isObj(input) && isObj(input.flight);
  const raw = wrapped ? input.flight : input;
  if (!isObj(raw)) throw new Error('Format de fichier invalide');
  const fileVersion =
    wrapped &&
    typeof input.version === 'number' &&
    Number.isFinite(input.version)
      ? input.version
      : 0;

  const wp = (v: unknown): Waypoint =>
    isObj(v)
      ? {
          report: str(v.report),
          obs: str(v.obs),
          isAirfield: v.isAirfield === true,
          isControlled: v.isControlled === true,
        }
      : emptyWaypoint();

  const legsIn = Array.isArray(raw.legs) ? raw.legs.slice(0, MAX_LEGS) : [];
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
  );
  if (legs.length === 0) legs.push(emptyLeg());

  const speedUnit = parseSpeedUnit(raw.speedUnit);
  const windRaw = str(raw.windSpeed);
  const windSpeed =
    fileVersion < 2 && speedUnit === 'kmh'
      ? convertSpeed(windRaw, 'kmh', 'kt')
      : windRaw;

  return {
    start: wp(raw.start),
    legs,
    windDir: str(raw.windDir),
    windSpeed,
    blockOut: str(raw.blockOut),
    blockIn: str(raw.blockIn),
    comments: str(raw.comments),
    tas: str(raw.tas, DEFAULT_PROFILE.tas),
    fuelFlow: str(raw.fuelFlow, DEFAULT_PROFILE.fuelFlow),
    fuelUnit: parseFuelUnit(raw.fuelUnit),
    contingencyPct: str(raw.contingencyPct, DEFAULT_PROFILE.contingencyPct),
    speedUnit,
    altMin: str(raw.altMin, DEFAULT_PROFILE.altMin),
    reserveMin: str(raw.reserveMin, DEFAULT_PROFILE.reserveMin),
    extraMin: str(raw.extraMin, DEFAULT_PROFILE.extraMin),
    nextMin: str(raw.nextMin, DEFAULT_PROFILE.nextMin),
  };
}

/* ───────── pure edit operations (used by the editable sheet) ───────── */

export const patchStart = (f: Flight, p: Partial<Waypoint>): Flight => ({
  ...f,
  start: { ...f.start, ...p },
});

export const patchLeg = (f: Flight, i: number, p: Partial<Leg>): Flight =>
  i < 0 || i >= f.legs.length
    ? f
    : { ...f, legs: f.legs.map((l, j) => (j === i ? { ...l, ...p } : l)) };

/** Add a blank leg at the end (no-op at MAX_LEGS). */
export const appendLeg = (f: Flight): Flight =>
  f.legs.length >= MAX_LEGS ? f : { ...f, legs: [...f.legs, emptyLeg()] };

/**
 * Insert a blank leg after leg `i` (no-op at MAX_LEGS). The new leg's
 * arrival waypoint is blank; the old following legs shift down one band.
 */
export const insertLegAfter = (f: Flight, i: number): Flight => {
  if (f.legs.length >= MAX_LEGS || i < 0 || i >= f.legs.length) return f;
  const legs = [...f.legs];
  legs.splice(i + 1, 0, emptyLeg());
  return { ...f, legs };
};

/**
 * Insert a blank leg directly under leg `at`.
 *
 * The Report name is that leg's end waypoint, drawn on the boundary under
 * its band. The blank row follows that name, so the clicked leg keeps it.
 * `null`, or an index that is not a leg, appends. No-op at MAX_LEGS.
 * `index` is the new leg, for moving focus.
 */
export function addLegBelow(
  f: Flight,
  at: number | null,
): { flight: Flight; index: number | null } {
  if (f.legs.length >= MAX_LEGS) return { flight: f, index: null };
  if (at == null || at < 0 || at >= f.legs.length) {
    return { flight: appendLeg(f), index: f.legs.length };
  }
  return { flight: insertLegAfter(f, at), index: at + 1 };
}

/** Move leg `from` to index `to`. The leg keeps its end waypoint. */
export function reorderLeg(f: Flight, from: number, to: number): Flight {
  const n = f.legs.length;
  if (from === to || from < 0 || to < 0 || from >= n || to >= n) return f;
  const legs = [...f.legs];
  const [moved] = legs.splice(from, 1);
  legs.splice(to, 0, moved);
  return { ...f, legs };
}

/** Remove leg `i` with its arrival waypoint text (no-op when only one leg is left). */
export const removeLegAt = (f: Flight, i: number): Flight =>
  f.legs.length <= 1 || i < 0 || i >= f.legs.length
    ? f
    : { ...f, legs: f.legs.filter((_, j) => j !== i) };

/** A waypoint's free-text blocks as printed in the Report / Observations columns. */
export interface Waypoint {
  /** Multi-line. First line = name (big), next lines = frequencies / navaids. */
  report: string;
  /** Multi-line free text. */
  obs: string;
  /** When true, the first Report line is the airfield name (bold red). */
  isAirfield: boolean;
  /** When true, frequency lines in this Report are controlled airspace. */
  isControlled: boolean;
}

/** One leg. `report` / `obs` describe the ARRIVAL waypoint of the leg. */
export interface Leg extends Waypoint {
  zVol: string;
  zSecu: string;
  /** Magnetic track (route magnétique), degrees. */
  rm: string;
  /** Leg distance, Nm. */
  dist: string;
}

/**
 * Everything the user types. All numeric fields are kept as strings so inputs
 * stay editable (empty, "118,8", ...). Parsing happens in calc.ts.
 */
export interface Flight {
  /** Departure waypoint (top block of the Report/Observations columns). */
  start: Waypoint;
  /** 1..MAX_LEGS legs (the sheet grows and shrinks with this list). */
  legs: Leg[];
  /** Wind direction (FROM), same reference as RM (magnetic). Empty = calm. */
  windDir: string;
  /** Wind speed, always in knots. Empty = calm. */
  windSpeed: string;
  /** Block time, left peach box then right peach box. Free text, not calculated. */
  blockOut: string;
  blockIn: string;
  /** Notes in the Commentaires box. Free text, not calculated. */
  comments: string;
  /** True airspeed, in `speedUnit`. */
  tas: string;
  /**
   * Unit for TAS only. Wind speed is always knots. Calculations convert TAS
   * to knots first (1 kt = 1.852 km/h). Default `kt`.
   */
  speedUnit: SpeedUnit;
  /** Fuel flow, in `fuelUnit`. Default L/h. */
  fuelFlow: string;
  /**
   * Unit for fuel flow and the printed fuel quantities.
   * `lh` = litres / hour, `gph` = US gallons / hour (1 US gal = 3.78541 L).
   * Missing on old files means `lh`.
   */
  fuelUnit: FuelUnit;
  /**
   * Contingency as a percentage of trip time (0–100). Stored as typed
   * ("10", "12,5"). Missing values in old files migrate to "10".
   */
  contingencyPct: string;
  /** Fuel plan minutes (Excel: Alt 20, Reserv 30, Extra 15, Next optional). */
  altMin: string;
  reserveMin: string;
  extraMin: string;
  nextMin: string;
}

export type SpeedUnit = 'kt' | 'kmh';

/** Fuel flow and the Fuel-block quantities. Default `lh`. */
export type FuelUnit = 'lh' | 'gph';

/** Soft cap: enough for a long VFR route, still printable on one page. */
export const MAX_LEGS = 20;

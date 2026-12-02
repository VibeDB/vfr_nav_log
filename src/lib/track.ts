/**
 * Dead-reckoning sketch of a route. Not a map.
 * Distance is GS (kt) × time (h). 0° is north, 90° is east.
 * Each leg starts where the previous one ended.
 */

export interface TrackLeg {
  /** True track, degrees. Missing → the leg does not move. */
  track: number | null;
  /** Ground speed, knots. */
  gs: number | null;
  /** Leg time, minutes. */
  minutes: number | null;
  /** Arrival waypoint name. */
  name: string;
}

export interface TrackPoint {
  /** East, nautical miles. */
  x: number;
  /** North, nautical miles. */
  y: number;
  name: string;
}

/** NM = kt × hours. Zero or missing speed or time → 0. */
export function legDistanceNm(
  gs: number | null | undefined,
  minutes: number | null | undefined,
): number {
  if (gs == null || minutes == null || !(gs > 0) || !(minutes > 0)) return 0;
  return (gs * minutes) / 60;
}

/** Waypoints, including the departure at (0, 0). One point per leg after that. */
export function computeTrack(legs: TrackLeg[], startName = ''): TrackPoint[] {
  const points: TrackPoint[] = [{ x: 0, y: 0, name: startName }];
  let x = 0;
  let y = 0;
  for (const leg of legs) {
    const dist = legDistanceNm(leg.gs, leg.minutes);
    if (dist > 0 && leg.track != null && Number.isFinite(leg.track)) {
      const r = (leg.track * Math.PI) / 180;
      x += dist * Math.sin(r);
      y += dist * Math.cos(r);
    }
    points.push({ x, y, name: leg.name });
  }
  return points;
}

/** Larger side of the route, in Nm. A single point is 0. */
export function routeSpanNm(points: TrackPoint[]): number {
  if (points.length === 0) return 0;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y);
    maxY = Math.max(maxY, p.y);
  }
  return Math.max(maxX - minX, maxY - minY);
}

/** Time labels collide on a very short leg, so those stay off the line. */
export function showLegTime(distanceNm: number, spanNm: number): boolean {
  if (!(distanceNm > 0)) return false;
  return distanceNm >= Math.max(spanNm * 0.08, 0.5);
}

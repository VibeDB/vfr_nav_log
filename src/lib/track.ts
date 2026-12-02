/**
 * Dead-reckoning sketch of a route. Not a map.
 * A leg is drawn only when both the distance column and the RM column
 * are filled. 0° is north, 90° is east. Each kept leg starts where the
 * previous one ended.
 */

export interface TrackLeg {
  /** Route magnétique, degrees. Missing → the leg is not drawn. */
  rm: number | null;
  /** Distance column, nautical miles. */
  dist: number | null;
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

export interface TrackResult {
  /** Empty when `gapRows` is not, so nothing is traced. */
  points: TrackPoint[];
  /** 1-based leg numbers that sit between two drawable legs. */
  gapRows: number[];
}

export function legDrawable(leg: TrackLeg): boolean {
  return (
    leg.dist != null &&
    leg.dist > 0 &&
    leg.rm != null &&
    Number.isFinite(leg.rm)
  );
}

/**
 * Waypoints for the drawable legs. Leading and trailing legs with no
 * distance or no RM are left out. A gap between two drawable legs is an
 * error: `points` is empty and `gapRows` names those rows.
 */
export function computeTrack(legs: TrackLeg[], startName = ''): TrackResult {
  const drawable = legs.map(legDrawable);
  const first = drawable.indexOf(true);
  if (first < 0)
    return { points: [{ x: 0, y: 0, name: startName }], gapRows: [] };
  let last = first;
  for (let i = drawable.length - 1; i >= first; i -= 1) {
    if (drawable[i]) {
      last = i;
      break;
    }
  }
  const gapRows: number[] = [];
  for (let i = first; i <= last; i += 1) {
    if (!drawable[i]) gapRows.push(i + 1);
  }
  if (gapRows.length > 0) return { points: [], gapRows };

  const points: TrackPoint[] = [{ x: 0, y: 0, name: startName }];
  let x = 0;
  let y = 0;
  for (let i = first; i <= last; i += 1) {
    const leg = legs[i];
    const dist = leg.dist as number;
    const rm = (((leg.rm as number) % 360) + 360) % 360;
    const r = (rm * Math.PI) / 180;
    x += dist * Math.sin(r);
    y += dist * Math.cos(r);
    points.push({ x, y, name: leg.name });
  }
  return { points, gapRows: [] };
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

/**
 * Unit vector perpendicular to the leg, pointing away from `inside`
 * (the outside of the route). The leg points themselves are not moved.
 */
export function labelOffset(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  insideX: number,
  insideY: number,
): { x: number; y: number } {
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  let px = -dy / len;
  let py = dx / len;
  const mx = (ax + bx) / 2;
  const my = (ay + by) / 2;
  if ((mx - insideX) * px + (my - insideY) * py < 0) {
    px = -px;
    py = -py;
  }
  return { x: px, y: py };
}

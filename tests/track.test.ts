import { describe, expect, it } from 'vitest';
import {
  computeTrack,
  legDistanceNm,
  routeSpanNm,
  showLegTime,
  type TrackLeg,
} from '../src/lib/track';

const leg = (
  track: number | null,
  gs: number | null,
  minutes: number | null,
  name: string,
): TrackLeg => ({ track, gs, minutes, name });

describe('computeTrack', () => {
  it('steps north, east, south, and west by GS × time', () => {
    const north = computeTrack([leg(0, 120, 30, 'N')], 'A');
    expect(north[1].x).toBeCloseTo(0, 8);
    expect(north[1].y).toBeCloseTo(60, 8);

    const east = computeTrack([leg(90, 120, 30, 'E')], 'A');
    expect(east[1].x).toBeCloseTo(60, 8);
    expect(east[1].y).toBeCloseTo(0, 8);

    const south = computeTrack([leg(180, 120, 30, 'S')], 'A');
    expect(south[1].x).toBeCloseTo(0, 8);
    expect(south[1].y).toBeCloseTo(-60, 8);

    const west = computeTrack([leg(270, 120, 30, 'W')], 'A');
    expect(west[1].x).toBeCloseTo(-60, 8);
    expect(west[1].y).toBeCloseTo(0, 8);
  });

  it('closes a square when the four legs are chained', () => {
    const points = computeTrack(
      [
        leg(0, 60, 10, 'N'),
        leg(90, 60, 10, 'E'),
        leg(180, 60, 10, 'S'),
        leg(270, 60, 10, 'W'),
      ],
      'A',
    );
    expect(points.map((p) => p.name)).toEqual(['A', 'N', 'E', 'S', 'W']);
    expect(points[1]).toMatchObject({
      x: expect.closeTo(0, 6),
      y: expect.closeTo(10, 6),
    });
    expect(points[2]).toMatchObject({
      x: expect.closeTo(10, 6),
      y: expect.closeTo(10, 6),
    });
    expect(points[3]).toMatchObject({
      x: expect.closeTo(10, 6),
      y: expect.closeTo(0, 6),
    });
    expect(points[4].x).toBeCloseTo(0, 6);
    expect(points[4].y).toBeCloseTo(0, 6);
    expect(routeSpanNm(points)).toBeCloseTo(10, 6);
  });

  it('does not move on zero or missing speed, time, or track', () => {
    expect(legDistanceNm(0, 30)).toBe(0);
    expect(legDistanceNm(100, 0)).toBe(0);
    expect(legDistanceNm(null, 30)).toBe(0);
    expect(legDistanceNm(100, null)).toBe(0);
    expect(legDistanceNm(-5, 30)).toBe(0);

    const points = computeTrack(
      [
        leg(null, 120, 30, 'no-track'),
        leg(90, 0, 30, 'no-gs'),
        leg(90, 120, null, 'no-time'),
      ],
      'A',
    );
    expect(points).toHaveLength(4);
    for (const p of points) {
      expect(p.x).toBe(0);
      expect(p.y).toBe(0);
    }
  });

  it('hides the time label only on a very short leg', () => {
    expect(showLegTime(0, 10)).toBe(false);
    expect(showLegTime(0.2, 10)).toBe(false);
    expect(showLegTime(10, 10)).toBe(true);
  });
});

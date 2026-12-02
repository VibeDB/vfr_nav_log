import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LanguageProvider } from '../src/components/I18n';
import { RoutePlot } from '../src/components/RoutePlot';
import { computeFlight } from '../src/lib/calc';
import { exampleFlight } from '../src/lib/example';
import {
  computeTrack,
  labelOffset,
  routeSpanNm,
  showLegTime,
  type TrackLeg,
} from '../src/lib/track';

const leg = (
  rm: number | null,
  dist: number | null,
  name: string,
): TrackLeg => ({ rm, dist, name });

const blank = (name = ''): TrackLeg => leg(null, null, name);

describe('computeTrack', () => {
  it('steps north, east, south, and west by the distance column and RM', () => {
    const north = computeTrack([leg(0, 60, 'N')], 'A');
    expect(north.gapRows).toEqual([]);
    expect(north.points[1].x).toBeCloseTo(0, 8);
    expect(north.points[1].y).toBeCloseTo(60, 8);

    const east = computeTrack([leg(90, 60, 'E')], 'A');
    expect(east.points[1].x).toBeCloseTo(60, 8);
    expect(east.points[1].y).toBeCloseTo(0, 8);

    const south = computeTrack([leg(180, 60, 'S')], 'A');
    expect(south.points[1].x).toBeCloseTo(0, 8);
    expect(south.points[1].y).toBeCloseTo(-60, 8);

    const west = computeTrack([leg(270, 60, 'W')], 'A');
    expect(west.points[1].x).toBeCloseTo(-60, 8);
    expect(west.points[1].y).toBeCloseTo(0, 8);
  });

  it('closes a square when the four legs are chained', () => {
    const { points, gapRows } = computeTrack(
      [leg(0, 10, 'N'), leg(90, 10, 'E'), leg(180, 10, 'S'), leg(270, 10, 'W')],
      'A',
    );
    expect(gapRows).toEqual([]);
    expect(points.map((p) => p.name)).toEqual(['A', 'N', 'E', 'S', 'W']);
    expect(points[4].x).toBeCloseTo(0, 6);
    expect(points[4].y).toBeCloseTo(0, 6);
    expect(routeSpanNm(points)).toBeCloseTo(10, 6);
  });

  it('skips invalid rows at the start and at the end', () => {
    const { points, gapRows } = computeTrack(
      [blank('skip'), leg(0, 10, 'N'), leg(90, 10, 'E'), blank('tail')],
      'A',
    );
    expect(gapRows).toEqual([]);
    expect(points.map((p) => p.name)).toEqual(['A', 'N', 'E']);
    expect(points[2].x).toBeCloseTo(10, 6);
    expect(points[2].y).toBeCloseTo(10, 6);
  });

  it('returns an error and no points when an invalid row sits between valid ones', () => {
    const broken = computeTrack(
      [leg(0, 10, 'N'), blank('gap'), leg(90, 10, 'E')],
      'A',
    );
    expect(broken.points).toEqual([]);
    expect(broken.gapRows).toEqual([2]);

    const two = computeTrack(
      [
        leg(0, 10, 'N'),
        blank(),
        leg(90, 10, 'E'),
        leg(null, 0, 'x'),
        leg(180, 5, 'S'),
      ],
      'A',
    );
    expect(two.points).toEqual([]);
    expect(two.gapRows).toEqual([2, 4]);
  });

  it('does not move the points when a label offset is applied beside them', () => {
    const { points } = computeTrack([leg(0, 10, 'N'), leg(90, 10, 'E')], 'A');
    const before = points.map((p) => ({ ...p }));
    const off = labelOffset(0, 0, 0, 10, 5, 5);
    expect(off.x * 0 + off.y * 10).toBeCloseTo(0, 8);
    expect(points).toEqual(before);
  });

  it('omits Imprimer when a gap makes the route invalid', () => {
    const flight = exampleFlight();
    flight.legs[1].dist = '';
    flight.legs[1].rm = '';
    const html = renderToStaticMarkup(
      createElement(LanguageProvider, {
        lang: 'fr',
        children: createElement(RoutePlot, {
          flight,
          result: computeFlight(flight),
          onClose: () => undefined,
        }),
      }),
    );
    expect(html).toContain('Fermer');
    expect(html).toContain('Branche 2');
    expect(html).not.toContain('Imprimer');
  });

  it('hides the time label only on a very short leg', () => {
    expect(showLegTime(0, 10)).toBe(false);
    expect(showLegTime(0.2, 10)).toBe(false);
    expect(showLegTime(10, 10)).toBe(true);
  });
});

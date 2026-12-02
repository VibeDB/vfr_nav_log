import { useEffect } from 'react';
import { type FlightResult, parseNum } from '../lib/calc';
import { fmtMin } from '../lib/format';
import { formatMsg } from '../lib/i18n';
import { useMessages } from '../lib/i18n-context';
import {
  computeTrack,
  labelOffset,
  routeSpanNm,
  showLegTime,
  type TrackPoint,
} from '../lib/track';
import type { Flight } from '../lib/types';

const firstLine = (text: string) => text.split('\n')[0].trim();

function hdgLabel(track: number): string {
  const n = Math.round(((track % 360) + 360) % 360) % 360;
  return `${String(n).padStart(3, '0')}°`;
}

function niceNm(span: number): number {
  const target = Math.max(span * 0.28, 1);
  const steps = [1, 2, 5, 10, 20, 50, 100, 200];
  let best = steps[0];
  for (const step of steps) if (step <= target) best = step;
  return best;
}

function Box({ points }: { points: TrackPoint[] }) {
  let minX = 0;
  let maxX = 0;
  let minY = 0;
  let maxY = 0;
  for (const p of points) {
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y);
    maxY = Math.max(maxY, p.y);
  }
  const span = Math.max(routeSpanNm(points), 1);
  const pad = span * 0.18;
  return {
    minX: minX - pad,
    maxX: maxX + pad,
    minY: minY - pad,
    maxY: maxY + pad * 1.7,
    span,
  };
}

export function RoutePlot({
  flight,
  result,
  onClose,
}: {
  flight: Flight;
  result: FlightResult;
  onClose: () => void;
}) {
  const m = useMessages();
  const legs = flight.legs.map((leg, i) => ({
    rm: parseNum(leg.rm),
    dist: parseNum(leg.dist),
    minutes: result.legs[i]?.te ?? null,
    name: firstLine(leg.report) || m.legName.replace('{n}', String(i + 1)),
  }));
  const track = computeTrack(
    legs,
    firstLine(flight.start.report) || m.departure,
  );
  const points = track.points;
  const gap = track.gapRows.length > 0;
  const box = Box({
    points: points.length > 0 ? points : [{ x: 0, y: 0, name: '' }],
  });
  const width = box.maxX - box.minX;
  const height = box.maxY - box.minY;
  const font = box.span * 0.045;
  const Y = (north: number) => -north;
  const scaleNm = Math.min(niceNm(box.span), width * 0.45);
  const showTime = (nm: number) => showLegTime(nm, routeSpanNm(points));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const printPlot = () => {
    document.body.classList.add('print-plot');
    const done = () => {
      document.body.classList.remove('print-plot');
      window.removeEventListener('afterprint', done);
    };
    window.addEventListener('afterprint', done);
    window.print();
  };

  const northX = box.maxX - font * 2.2;
  const northY = box.maxY - font * 2.4;
  const barX = box.minX + font;
  const barY = box.minY + font * 1.3;

  return (
    <div
      className="route-plot"
      role="dialog"
      aria-modal="true"
      aria-labelledby="route-plot-title"
    >
      <div className="route-plot-card">
        <div className="route-plot-bar">
          <h2 id="route-plot-title">{m.routePlot}</h2>
          <div className="route-plot-actions">
            <button
              type="button"
              className="primary"
              onClick={printPlot}
              disabled={gap}
            >
              {m.print}
            </button>
            <button type="button" onClick={onClose}>
              {m.close}
            </button>
          </div>
        </div>
        {gap ? (
          <p className="route-plot-error" role="alert">
            {formatMsg(track.gapRows.length > 1 ? m.plotGaps : m.plotGap, {
              rows: track.gapRows.join(', '),
            })}
          </p>
        ) : (
          <svg
            viewBox={`${box.minX} ${Y(box.maxY)} ${width} ${height}`}
            role="img"
            aria-label={m.routePlot}
          >
            <line
              x1={barX}
              y1={Y(barY)}
              x2={barX + scaleNm}
              y2={Y(barY)}
              stroke="#0f172a"
              strokeWidth={box.span * 0.008}
              strokeLinecap="square"
            />
            <text
              x={barX + scaleNm / 2}
              y={Y(barY) + font * 1.15}
              textAnchor="middle"
              fontSize={font * 0.85}
              fill="#334155"
            >
              {`${scaleNm} Nm`}
            </text>
            <polygon
              points={`${northX},${Y(northY) - font * 1.7} ${northX - font * 0.42},${Y(northY)} ${northX + font * 0.42},${Y(northY)}`}
              fill="#0f172a"
            />
            <text
              x={northX}
              y={Y(northY) + font * 1.15}
              textAnchor="middle"
              fontSize={font}
              fontWeight="700"
              fill="#0f172a"
            >
              N
            </text>
            {points.slice(1).map((p, i) => {
              const a = points[i];
              return (
                <line
                  key={`leg-${i}`}
                  x1={a.x}
                  y1={Y(a.y)}
                  x2={p.x}
                  y2={Y(p.y)}
                  stroke="#1d4ed8"
                  strokeWidth={box.span * 0.007}
                  strokeLinejoin="round"
                />
              );
            })}
            {points.slice(1).map((p, i) => {
              const a = points[i];
              const dist = Math.hypot(p.x - a.x, p.y - a.y);
              if (!(dist > 0)) return null;
              const drawn = legs.filter(
                (leg) => leg.dist != null && leg.dist > 0 && leg.rm != null,
              );
              const leg = drawn[i];
              if (!leg || leg.rm == null) return null;
              const cx = points.reduce((s, q) => s + q.x, 0) / points.length;
              const cy = points.reduce((s, q) => s + q.y, 0) / points.length;
              const off = labelOffset(a.x, a.y, p.x, p.y, cx, cy);
              const pad = font * 1.7;
              const mx = (a.x + p.x) / 2 + off.x * pad;
              const my = (a.y + p.y) / 2 + off.y * pad;
              return (
                <g key={`lbl-${i}`}>
                  <text
                    x={mx}
                    y={Y(my)}
                    textAnchor="middle"
                    fontSize={font * 0.8}
                    fill="#1e3a8a"
                  >
                    {hdgLabel(leg.rm)}
                  </text>
                  {showTime(dist) && leg.minutes != null && (
                    <text
                      x={mx}
                      y={Y(my) + font * 0.95}
                      textAnchor="middle"
                      fontSize={font * 0.75}
                      fill="#475569"
                    >
                      {fmtMin(leg.minutes)}
                    </text>
                  )}
                </g>
              );
            })}
            {points.map((p, i) => (
              <g key={`wp-${i}`}>
                <circle cx={p.x} cy={Y(p.y)} r={font * 0.28} fill="#0f172a" />
                {p.name && (
                  <text
                    x={p.x}
                    y={Y(p.y) - font * 0.7}
                    textAnchor="middle"
                    fontSize={font}
                    fontWeight="650"
                    fill="#0f172a"
                  >
                    {p.name}
                  </text>
                )}
              </g>
            ))}
          </svg>
        )}
      </div>
    </div>
  );
}

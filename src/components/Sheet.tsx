/**
 * The printable nav-log page, replicating the Excel layout (docs/Log.xlsx and
 * the screenshot next to it).
 *
 * Positions use a 609-wide design grid. Every band is 94 units tall. The
 * footer starts half a waypoint block below the last band, so the arrival
 * Report / Observations stay fully visible. A printed page repeats the
 * column header and the footer, and holds only whole bands. A continuation
 * page draws the repeated leg as its first row, with the same hatched
 * Report / Observations block as the departure.
 * CSS var `--unit` is one design unit (on print, 199mm / 1023).
 *
 * Left columns (Z vol/Z sécu, Dist/Nm rest., RM/cap, TSV, TE) belong to the
 * leg; the right columns (HE, HR, Report, Observations) belong to the
 * waypoint: a white block centred on the waypoint line, a grey bar at mid-leg,
 * and a "<" chevron at the band boundary.
 */
import {
  Fragment,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import type { FlightResult } from '../lib/calc';
import { fuelLineLitres, parseNum, totalStillAirMin } from '../lib/calc';
import { formatMsg, type Messages } from '../lib/i18n';
import { useMessages } from '../lib/i18n-context';
import {
  fmtAlt,
  fmtDeg,
  fmtFuelAmount,
  fmtMin,
  fmtNm,
  fmtNum,
} from '../lib/format';
import { overMax } from '../lib/input';
import { classifyLine, reportLineClass } from '../lib/lines';
import {
  COL_RIGHT,
  sheetLayout,
  showsLegTotalRow,
  yk,
  SHEET_W,
  type SheetPage,
} from '../lib/layout';
import { legStop, wpStop, wpToolStop } from '../lib/tabOrder';
import { MAX_LEGS, type Flight, type Leg, type Waypoint } from '../lib/types';
import { EditCell } from './EditCell';
import {
  ReportToolbar,
  ShieldIcon,
  TowerIcon,
  type ReportAction,
} from './ReportToolbar';
import { pos, u } from './pos';

const W = SHEET_W;
/**
 * Outer corner radius in design units. At the usual 1.3px screen scale this
 * is about 8px, the same as the sidebar's border-radius.
 */
const OUTER_R = 6;
const X = COL_RIGHT;
const TIP = 207; // x of the chevron tip
/** First-row hatch: same shape as before, shifted so its right edge is the TE/HE line. */
const HATCH_TIP = X.te - 14 - (X.he - X.te);
const HDR_RIGHT = 22; // right-hand header height (first block starts here)
const ROW_H = 17;
/** Turning point keeps its width. Fuel sits beside it. Commentaires takes the rest. */
const POINT_W = 156;
const FUEL_X = POINT_W;
const FUEL_LABEL_X = FUEL_X + 3;
const FUEL_LABEL_W = 46;
const FUEL_MIN_X = FUEL_X + 50;
const FUEL_MIN_W = 40;
const FUEL_L_X = FUEL_MIN_X + FUEL_MIN_W;
const FUEL_L_W = 50;
const FUEL_R = FUEL_L_X + FUEL_L_W;

const COL_HDR = '#b8cce4';
const COL_LIGHT = '#dbe5f1';
const COL_GREY = '#d9d9d9';
const COL_PEACH = '#fbd4b4';
/** Excel NavLog!J48 / J49: computed Trip and Cont. values. */
const COL_GREEN = '#92d050';
/** Next: label only. */
const COL_NEXT = '#ff7b00';

function Cell(p: {
  x: number;
  y: number;
  w: number;
  h: number;
  cls?: string;
  style?: CSSProperties;
  children?: ReactNode;
  /** Focus stop for a calculated cell (TSV). Omitted on the printed copy. */
  tabKey?: string;
  ariaLabel?: string;
}) {
  return (
    <div
      className={`c ${p.cls ?? ''} ${p.tabKey ? 'tabstop' : ''}`}
      style={{ ...pos(p.x, p.y, p.w, p.h), ...p.style }}
      data-tab={p.tabKey}
      tabIndex={p.tabKey ? 0 : undefined}
      role={p.tabKey ? 'textbox' : undefined}
      aria-readonly={p.tabKey ? true : undefined}
      aria-label={p.ariaLabel}
    >
      {p.children}
    </div>
  );
}

function ReportText({
  text,
  isAirfield,
  isControlled,
}: {
  text: string;
  isAirfield: boolean;
  isControlled: boolean;
}) {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  return (
    <>
      {lines.map((l, i) => (
        <div
          key={i}
          className={reportLineClass(l, i, { isAirfield, isControlled })}
        >
          {l}
        </div>
      ))}
    </>
  );
}

function ObsText({ text }: { text: string }) {
  if (!text) return null;
  return (
    <>
      {text.split('\n').map((l, i) => (
        <div
          key={i}
          className={classifyLine(l) === 'freq' ? 'obs-line freq' : 'obs-line'}
        >
          {l || '\u00a0'}
        </div>
      ))}
    </>
  );
}

function waypointAt(flight: Flight, id: number | 'start'): Waypoint | null {
  if (id === 'start') return flight.start;
  return flight.legs[id] ?? null;
}

function reportActions(
  m: Messages,
  act: SheetActions,
  wp: Waypoint,
  id: number | 'start',
  name: string,
): ReportAction[] {
  const patch = (p: Partial<Waypoint>) =>
    id === 'start' ? act.patchStart(p) : act.patchLeg(id, p);
  return [
    {
      kind: 'toggle',
      id: 'ad',
      label: m.ad,
      title: m.adTitle,
      ariaLabel: formatMsg(m.ariaAd, { name }),
      pressed: wp.isAirfield,
      tabKey: wpToolStop(id, 'ad'),
      icon: <TowerIcon />,
      onPress: () => patch({ isAirfield: !wp.isAirfield }),
    },
    {
      kind: 'toggle',
      id: 'ctr',
      label: m.ctr,
      title: m.ctrTitle,
      ariaLabel: formatMsg(m.ariaCtr, { name }),
      pressed: wp.isControlled,
      tabKey: wpToolStop(id, 'ctr'),
      icon: <ShieldIcon />,
      onPress: () => patch({ isControlled: !wp.isControlled }),
    },
  ];
}

export interface SheetActions {
  patchStart: (p: Partial<Waypoint>) => void;
  patchLeg: (i: number, p: Partial<Leg>) => void;
  patchFlight: (p: Partial<Flight>) => void;
  insertAfter: (i: number) => void;
  remove: (i: number) => void;
  append: () => void;
}

/** With `actions` the sheet is editable in place; without, it is the static print copy. */
export function Sheet({
  flight,
  result,
  actions,
  slice,
}: {
  flight: Flight;
  result: FlightResult;
  actions?: SheetActions;
  /** Print one page of legs. Omit to draw the whole flight (the screen sheet). */
  slice?: SheetPage;
}) {
  const ro = !actions;
  const m = useMessages();
  const frameRef = useRef<HTMLDivElement>(null);
  const [openId, setOpenId] = useState<number | 'start' | null>(null);
  useEffect(() => {
    if (ro) return;
    const frame = frameRef.current;
    if (!frame) return;
    const reportId = (el: Element | null) => {
      const key = el?.closest<HTMLElement>('[data-tab]')?.dataset.tab ?? '';
      const match = /^wp:(start|\d+):report$/.exec(key);
      if (!match) return null;
      return match[1] === 'start' ? 'start' : Number(match[1]);
    };
    const onFocusIn = (e: FocusEvent) => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      const id = reportId(t);
      if (id != null) {
        setOpenId(id);
        return;
      }
      if (t.closest('.report-toolbar')) return;
      if (frame.contains(t)) setOpenId(null);
    };
    const onFocusOut = (e: FocusEvent) => {
      if (e.relatedTarget instanceof Element) return;
      window.setTimeout(() => {
        const active = document.activeElement;
        if (!(active instanceof Element)) {
          setOpenId(null);
          return;
        }
        if (active.closest('.report-toolbar')) return;
        if (reportId(active) != null) return;
        setOpenId(null);
      }, 0);
    };
    const onPointerDown = (e: PointerEvent) => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      if (t.closest('.report-toolbar')) return;
      if (t.closest('[data-tab$=":report"]')) return;
      setOpenId(null);
    };
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [ro]);
  const turningPoint = [
    m.point1,
    m.point2,
    m.point3,
    m.point4,
    m.point5,
    m.point6,
  ];
  const act = actions as SheetActions; // only dereferenced when !ro
  const hatchId = 'hatch' + useId().replace(/:/g, '');
  const cornerId = 'corner' + hatchId;

  const nLegs = Math.max(1, flight.legs.length);
  const start = slice?.start ?? 0;
  const count = slice?.count ?? nLegs;
  const carry = slice?.carry ?? null;
  const lead = carry == null ? 0 : 1;
  const bandCount = count + lead;
  const showFooter = slice?.footer ?? true;
  const continuation = carry != null;
  const L = sheetLayout(bandCount, { footer: showFooter });
  const Y = (k: number) => yk(L, k);
  const bands = Array.from({ length: bandCount }, (_, k) => k);
  // Every page opens with the hatched top row (departure, or the repeated leg).
  const wps = Array.from({ length: bandCount + 1 }, (_, k) => k);
  /** Global leg index for a local band. The carried band repeats an existing leg. */
  const legAt = (local: number) =>
    carry != null && local === 0 ? carry : start + local - lead;

  // The hatched top row is the departure, or — on a later page — the repeated
  // fix. The row under it is the leg that leaves that fix, so the same name
  // starts that next leg.
  const waypoint = (k: number): Waypoint | null => {
    if (k === 0)
      return continuation ? (flight.legs[carry] ?? null) : flight.start;
    return flight.legs[legAt(k - 1)] ?? null;
  };

  const f = result.fuel;
  const hasTrip = result.totalDist > 0;
  const showLegTotals = showsLegTotalRow(nLegs, slice);
  const stillAirMin = totalStillAirMin(result.legs);
  const min = (v: number) => (v > 0 ? `${Math.round(v)}'` : '');
  const windDir = parseNum(flight.windDir);
  const windSpeed = parseNum(flight.windSpeed);

  const blockTop = (k: number) => (k === 0 ? HDR_RIGHT : Y(k) - L.half);
  const blockBot = (k: number) => Math.min(Y(k) + L.half, L.footY);
  const headerRightH = HDR_RIGHT;

  return (
    <div className="sheet-frame" ref={frameRef}>
      <div
        className="sheet"
        style={{
          height: u(L.sheetH),
          ['--band-scale' as string]: String(L.fontScale),
        }}
      >
        {/* ───────── graphics ───────── */}
        <svg
          className="sheet-bg"
          viewBox={`0 0 ${W} ${L.sheetH}`}
          preserveAspectRatio="none"
          aria-hidden
        >
          <defs>
            <pattern
              id={hatchId}
              width="5"
              height="5"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect width="5" height="5" fill="#fff" />
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="5"
                stroke="#000"
                strokeWidth="1.6"
              />
            </pattern>
            <clipPath id={cornerId}>
              <rect
                x="1"
                y="1"
                width={W - 2}
                height={L.sheetH - 2}
                rx={OUTER_R - 1}
                ry={OUTER_R - 1}
              />
            </clipPath>
          </defs>

          <g clipPath={`url(#${cornerId})`}>
            {/* header */}
            <rect x="0" y="0" width={W} height={L.y0} fill={COL_HDR} />
            <rect
              x={X.te}
              y="0"
              width={W - X.te}
              height={headerRightH}
              fill={COL_HDR}
            />

            {/* left bands */}
            {showLegTotals && (
              <rect
                x="0"
                y={Y(bandCount)}
                width={X.te}
                height={L.half}
                fill={COL_LIGHT}
              />
            )}
            {bands.map((k) => (
              <g key={k}>
                <rect
                  x="0"
                  y={Y(k)}
                  width={X.rm}
                  height={L.band}
                  fill={legAt(k) % 2 === 0 ? COL_LIGHT : COL_GREY}
                />
                <rect
                  x={X.rm}
                  y={Y(k)}
                  width={X.tsv - X.rm}
                  height={L.band}
                  fill={COL_GREY}
                />
                <rect
                  x={X.tsv}
                  y={Y(k)}
                  width={X.te - X.tsv}
                  height={L.band}
                  fill={COL_LIGHT}
                />
              </g>
            ))}

            {/* right: waypoint blocks and mid-leg grey bars */}
            {bands.map((k) => (
              <rect
                key={`bar${k}`}
                x={X.te}
                y={Y(k) + L.half}
                width={W - X.te}
                height={Math.max(0, L.band - 2 * L.half)}
                fill={COL_GREY}
              />
            ))}
            {wps.map((k) => (
              <rect
                key={`blk${k}`}
                x={X.te}
                y={blockTop(k)}
                width={W - X.te}
                height={blockBot(k) - blockTop(k)}
                fill="#fff"
              />
            ))}

            {/* white chevrons "<" cutting into the TE column (k ≥ 1).
              The last one stops above the Total row: no white wedge in that cell. */}
            {wps
              .slice(1)
              .map((k) =>
                showLegTotals && k === bandCount ? null : (
                  <polygon
                    key={`chev${k}`}
                    points={`${X.te},${Y(k) - L.half} ${TIP},${Y(k)} ${X.te},${blockBot(k)}`}
                    fill="#fff"
                  />
                ),
              )}
            {/* First-row HE cell, same hatching as the arrow. */}
            <rect
              x={X.te}
              y={Y(0) - L.half}
              width={X.he - X.te}
              height={L.half * 2}
              fill={`url(#${hatchId})`}
            />
            {/* Hatched arrow, right edge on the TE/HE boundary. */}
            <polygon
              points={`${X.te},${Y(0) - L.half} ${HATCH_TIP},${Y(0)} ${X.te},${Y(0) + L.half}`}
              fill={`url(#${hatchId})`}
              stroke="#000"
              strokeWidth="1.5"
            />

            <g stroke="#000" fill="none" strokeWidth="1">
              {/* column rules, left */}
              {[X.z, X.rm, X.dist, X.tsv].map((x) => (
                <line key={x} x1={x} y1={0} x2={x} y2={L.footY} />
              ))}
              {/* header sub-row: Z sécu / Nm Rest. */}
              <line x1="0" y1="42" x2={X.z} y2="42" />
              <line x1={X.z} y1="42" x2={X.dist} y2="42" />
              <line x1="0" y1="0" x2="0" y2={L.footY} />
              {/* Stop where the hatched chevron starts. */}
              <line x1={X.te} y1="0" x2={X.te} y2={Y(0) - L.half} />
              <line x1={X.te} y1="0" x2={W - 0.5} y2="0" />
              {/* header right dividers */}
              {[X.he, X.hr, X.rep].map((x) => (
                <line key={x} x1={x} y1={0} x2={x} y2={headerRightH} />
              ))}
              <line x1={W - 0.5} y1="0" x2={W - 0.5} y2={L.footY} />
              {showLegTotals && bandCount > 0 && (
                <line
                  x1={X.te}
                  y1={Y(bandCount - 1) + L.half}
                  x2={X.te}
                  y2={L.footY}
                />
              )}

              {/* bands: thin strip line + thick boundary + chevron edges */}
              {bands.map((k) => (
                <line
                  key={`s${k}`}
                  x1="0"
                  y1={Y(k) + L.band - L.strip}
                  x2={X.rm}
                  y2={Y(k) + L.band - L.strip}
                />
              ))}
              {wps.map((k) => (
                <g key={`b${k}`} strokeWidth="1.8">
                  <line
                    x1="0"
                    y1={Y(k)}
                    x2={
                      k === 0
                        ? HATCH_TIP
                        : showLegTotals && k === bandCount
                          ? X.te
                          : TIP
                    }
                    y2={Y(k)}
                  />
                  {k > 0 && !(showLegTotals && k === bandCount) && (
                    <polyline
                      strokeWidth="1"
                      points={`${X.te},${Y(k) - L.half} ${TIP},${Y(k)} ${X.te},${blockBot(k)}`}
                    />
                  )}
                </g>
              ))}

              {/* blocks: top/bottom rules and inner column rules */}
              {wps.map((k) => (
                <g key={`r${k}`}>
                  <line x1={X.te} y1={blockTop(k)} x2={W} y2={blockTop(k)} />
                  {blockBot(k) < L.footY - 0.5 && (
                    <line x1={X.te} y1={blockBot(k)} x2={W} y2={blockBot(k)} />
                  )}
                  {[X.he, X.hr, X.rep].map((x) => (
                    <line
                      key={x}
                      x1={x}
                      y1={blockTop(k)}
                      x2={x}
                      y2={blockBot(k)}
                    />
                  ))}
                </g>
              ))}
            </g>

            {/* footer + checklists (last page only) */}
            {showFooter && (
              <g>
                <rect
                  x="0"
                  y={L.footY}
                  width={W}
                  height={L.footH}
                  fill={COL_LIGHT}
                  stroke="#000"
                  strokeWidth="1"
                />
                <g fill={COL_PEACH} stroke="#000" strokeWidth="2">
                  <rect
                    x="287"
                    y={L.footY + L.peachY}
                    width="44"
                    height={L.peachH}
                  />
                  <rect
                    x="331"
                    y={L.footY + L.peachY}
                    width="51"
                    height={L.peachH}
                  />
                  <rect
                    x="421"
                    y={L.footY + L.peachY}
                    width="42"
                    height={L.peachH}
                  />
                  <rect
                    x="463"
                    y={L.footY + L.peachY}
                    width="44"
                    height={L.peachH}
                  />
                </g>
                {/* Xmax uses the pale band blue, not the fuel green. */}
                <rect
                  x="570"
                  y={L.footY + L.peachY}
                  width="38"
                  height={L.peachH}
                  fill={COL_LIGHT}
                  stroke="#000"
                  strokeWidth="2"
                />

                {[
                  [0, POINT_W],
                  [FUEL_X, FUEL_R - FUEL_X],
                  [FUEL_R, W - FUEL_R],
                ].map(([x, w], i) => (
                  <g key={i}>
                    <rect
                      x={x}
                      y={L.boxTitleY}
                      width={w}
                      height="20"
                      fill={COL_HDR}
                      stroke="#000"
                      strokeWidth="1"
                    />
                    <rect
                      x={x + 0.5}
                      y={L.boxY}
                      width={w - 1}
                      height={L.boxH - 0.5}
                      fill="#fff"
                      stroke="#000"
                      strokeWidth="1"
                    />
                  </g>
                ))}
                {/* Trip / Cont. / Sum values, and the Next: label. */}
                <g>
                  {[0, 1, 6].map((i) => (
                    <rect
                      key={i}
                      x={FUEL_MIN_X}
                      y={L.boxY + i * ROW_H}
                      width={FUEL_MIN_W}
                      height={ROW_H}
                      fill={COL_GREEN}
                    />
                  ))}
                  <rect
                    x={FUEL_LABEL_X}
                    y={L.boxY + 5 * ROW_H}
                    width={FUEL_LABEL_W + 1}
                    height={ROW_H}
                    fill={COL_NEXT}
                  />
                </g>
                <g stroke="#9a9a9a" strokeWidth="0.7">
                  {Array.from({ length: 7 }, (_, i) => (
                    <g key={i}>
                      {i > 0 && (
                        <line
                          x1="1"
                          y1={L.boxY + i * ROW_H}
                          x2={POINT_W - 1}
                          y2={L.boxY + i * ROW_H}
                        />
                      )}
                      {i > 0 && (
                        <line
                          x1={FUEL_X + 1}
                          y1={L.boxY + i * ROW_H}
                          x2={FUEL_R}
                          y2={L.boxY + i * ROW_H}
                        />
                      )}
                    </g>
                  ))}
                </g>
                <g stroke="#000" strokeWidth="1">
                  <line
                    x1={FUEL_MIN_X}
                    y1={L.boxY}
                    x2={FUEL_MIN_X}
                    y2={L.sheetH}
                  />
                  <line x1={FUEL_L_X} y1={L.boxY} x2={FUEL_L_X} y2={L.sheetH} />
                </g>
              </g>
            )}
          </g>
          <rect
            x="0.5"
            y="0.5"
            width={W - 1}
            height={L.sheetH - 1}
            rx={OUTER_R - 0.5}
            ry={OUTER_R - 0.5}
            fill="none"
            stroke="#000"
            strokeWidth="1"
          />
        </svg>

        {/* ───────── header labels ───────── */}
        <Cell x={0} y={0} w={X.z} h={42} cls="hdr">
          {m.zVol}
        </Cell>
        <Cell x={0} y={42} w={X.z} h={20} cls="hdr">
          {m.zSecu}
        </Cell>
        <Cell x={X.z} y={0} w={X.dist - X.z} h={42} cls="hdr big">
          {m.dist}
        </Cell>
        <Cell x={X.z} y={42} w={X.dist - X.z} h={20} cls="hdr small">
          {m.nmRest}
        </Cell>
        <Cell x={X.dist} y={0} w={X.rm - X.dist} h={L.y0} cls="hdr">
          {m.rm}
        </Cell>
        <Cell x={X.rm} y={0} w={X.tsv - X.rm} h={L.y0} cls="hdr big">
          {m.tsv}
        </Cell>
        <Cell x={X.tsv} y={0} w={X.te - X.tsv} h={L.y0} cls="hdr big">
          {m.te}
        </Cell>
        <Cell x={X.te} y={0} w={X.he - X.te} h={headerRightH} cls="hdr micro">
          {m.he}
        </Cell>
        <Cell x={X.he} y={0} w={X.hr - X.he} h={headerRightH} cls="hdr micro">
          {m.hr}
        </Cell>
        <Cell x={X.hr} y={0} w={X.rep - X.hr} h={headerRightH} cls="hdr tiny">
          {m.report}
        </Cell>
        <Cell x={X.rep} y={0} w={W - X.rep} h={headerRightH} cls="hdr tiny">
          {m.obs}
        </Cell>

        {/* ───────── cells, in reading order: departure, then (leg, arrival waypoint)… ───────── */}
        {wps.map((k) => {
          const b = k === 0 ? -1 : legAt(k - 1);
          const leg = b >= 0 ? flight.legs[b] : undefined;
          const r = b >= 0 ? result.legs[b] : undefined;
          const wp = waypoint(k);
          const y = Y(k - 1);
          const body = L.band - L.strip;
          const top = blockTop(k);
          const h = blockBot(k) - top;
          // Top row of a continuation page is the repeated leg, not the departure.
          const wpLeg = k === 0 ? (carry ?? -1) : b;
          const wpName =
            wpLeg < 0 ? m.departure : formatMsg(m.legName, { n: wpLeg + 1 });
          const wpId = wpLeg < 0 ? 'start' : wpLeg;
          return (
            <Fragment key={k}>
              {leg && (
                <>
                  <EditCell
                    readOnly={ro}
                    tabKey={legStop(b, 'zVol')}
                    x={0}
                    y={y}
                    w={X.z}
                    h={body}
                    cls="zvol"
                    label={formatMsg(m.ariaZvol, { name: wpName })}
                    value={leg.zVol}
                    display={fmtAlt(leg.zVol)}
                    onChange={(v) => act.patchLeg(b, { zVol: v })}
                  />
                  <EditCell
                    readOnly={ro}
                    tabKey={legStop(b, 'dist')}
                    x={X.z}
                    y={y}
                    w={X.dist - X.z}
                    h={body}
                    cls="dist"
                    kind="num"
                    label={formatMsg(m.ariaDist, { name: wpName })}
                    value={leg.dist}
                    display={
                      parseNum(leg.dist) != null
                        ? fmtNm(parseNum(leg.dist))
                        : ''
                    }
                    onChange={(v) => act.patchLeg(b, { dist: v })}
                  />
                  <EditCell
                    readOnly={ro}
                    tabKey={legStop(b, 'rm')}
                    x={X.dist}
                    y={y}
                    w={X.rm - X.dist}
                    h={body}
                    cls="rm"
                    kind="num"
                    label={formatMsg(m.ariaRm, { name: wpName })}
                    value={leg.rm}
                    invalid={overMax(leg.rm, 360)}
                    display={
                      parseNum(leg.rm) != null
                        ? `${fmtNum(parseNum(leg.rm))} °`
                        : ''
                    }
                    onChange={(v) => act.patchLeg(b, { rm: v })}
                  />
                  <EditCell
                    readOnly={ro}
                    tabKey={legStop(b, 'zSecu')}
                    x={0}
                    y={y + body}
                    w={X.z}
                    h={L.strip}
                    cls="zsecu"
                    label={formatMsg(m.ariaZsecu, { name: wpName })}
                    value={leg.zSecu}
                    display={fmtAlt(leg.zSecu)}
                    onChange={(v) => act.patchLeg(b, { zSecu: v })}
                  />
                  {r?.active && (
                    <>
                      <Cell
                        x={X.z}
                        y={y + body}
                        w={X.dist - X.z}
                        h={L.strip}
                        cls="nmrest"
                      >
                        {fmtNm(r.nmRemaining)}
                      </Cell>
                      <Cell
                        x={X.dist}
                        y={y + body}
                        w={X.rm - X.dist}
                        h={L.strip}
                        cls="cap"
                      >
                        {fmtDeg(r.heading)}
                      </Cell>
                      <Cell
                        x={X.rm}
                        y={y}
                        w={X.tsv - X.rm}
                        h={L.band}
                        cls="time"
                        tabKey={ro ? undefined : legStop(b, 'tsv')}
                        ariaLabel={formatMsg(m.ariaTsv, { name: wpName })}
                      >
                        {fmtMin(r.tsv)}
                      </Cell>
                      <Cell
                        x={X.tsv}
                        y={y}
                        w={X.te - X.tsv}
                        h={L.band}
                        cls="time te"
                      >
                        {fmtMin(r.te)}
                      </Cell>
                    </>
                  )}
                </>
              )}
              {wp && (
                <>
                  <EditCell
                    readOnly={ro}
                    tabKey={wpStop(wpId, 'report')}
                    x={X.hr + 2}
                    y={top}
                    w={X.rep - X.hr - 4}
                    h={h}
                    cls="report"
                    editCls="report-edit"
                    kind="multi"
                    hint={m.hintReport}
                    label={
                      wpLeg < 0
                        ? m.ariaReportDep
                        : formatMsg(m.ariaReportArr, { n: wpLeg + 1 })
                    }
                    lineKind={(line, i) =>
                      classifyLine(line, {
                        isAirfield: wp.isAirfield,
                        isFirstReportLine: i === 0,
                      })
                    }
                    markControlled={wp.isControlled}
                    value={wp.report}
                    display={
                      <ReportText
                        text={wp.report}
                        isAirfield={wp.isAirfield}
                        isControlled={wp.isControlled}
                      />
                    }
                    onChange={(v) =>
                      wpLeg < 0
                        ? act.patchStart({ report: v })
                        : act.patchLeg(wpLeg, { report: v })
                    }
                  />
                  <EditCell
                    readOnly={ro}
                    tabKey={wpStop(wpId, 'obs')}
                    x={X.rep + 3}
                    y={top}
                    w={W - X.rep - 6}
                    h={h}
                    cls="obs"
                    kind="multi"
                    hint={m.hintObs}
                    label={
                      wpLeg < 0
                        ? m.ariaObsDep
                        : formatMsg(m.ariaObsArr, { n: wpLeg + 1 })
                    }
                    lineKind={(line) => classifyLine(line)}
                    value={wp.obs}
                    display={<ObsText text={wp.obs} />}
                    onChange={(v) =>
                      wpLeg < 0
                        ? act.patchStart({ obs: v })
                        : act.patchLeg(wpLeg, { obs: v })
                    }
                  />
                </>
              )}
            </Fragment>
          );
        })}

        {/* Flight totals in the blank strip under the last band. Last page only. */}
        {showLegTotals && (
          <>
            <Cell x={0} y={Y(bandCount)} w={X.z} h={L.half} cls="zvol">
              {m.total}
            </Cell>
            <Cell
              x={X.z}
              y={Y(bandCount)}
              w={X.dist - X.z}
              h={L.half}
              cls="dist"
            >
              {hasTrip ? fmtNm(result.totalDist) : ''}
            </Cell>
            <Cell
              x={X.rm}
              y={Y(bandCount)}
              w={X.tsv - X.rm}
              h={L.half}
              cls="time"
            >
              {fmtMin(stillAirMin)}
            </Cell>
            <Cell
              x={X.tsv}
              y={Y(bandCount)}
              w={X.te - X.tsv}
              h={L.half}
              cls="time te"
            >
              {fmtMin(result.totalTe)}
            </Cell>
          </>
        )}

        {/* ───────── footer bar: Bloc, wind, Xmax ───────── */}
        {showFooter && (
          <>
            <Cell x={236} y={L.footY} w={51} h={L.footH} cls="foot-lbl right">
              {m.block}
            </Cell>
            <EditCell
              readOnly={ro}
              tabKey="bloc:out"
              x={287}
              y={L.footY + L.peachY}
              w={44}
              h={L.peachH}
              cls="foot-val"
              label={m.blocOut}
              value={flight.blockOut}
              display={flight.blockOut}
              onChange={(v) => act.patchFlight({ blockOut: v })}
            />
            <EditCell
              readOnly={ro}
              tabKey="bloc:in"
              x={331}
              y={L.footY + L.peachY}
              w={51}
              h={L.peachH}
              cls="foot-val"
              label={m.blocIn}
              value={flight.blockIn}
              display={flight.blockIn}
              onChange={(v) => act.patchFlight({ blockIn: v })}
            />
            <Cell x={382} y={L.footY} w={39} h={L.footH} cls="foot-lbl">
              {m.wind}
            </Cell>
            <EditCell
              readOnly={ro}
              tabKey="wind:dir"
              x={421}
              y={L.footY + L.peachY}
              w={42}
              h={L.peachH}
              cls="foot-val"
              kind="num"
              label={m.windDir}
              value={flight.windDir}
              invalid={overMax(flight.windDir, 360)}
              display={windDir != null ? `${fmtNum(windDir, 0)}°` : ''}
              onChange={(v) => act.patchFlight({ windDir: v })}
            />
            <EditCell
              readOnly={ro}
              tabKey="wind:speed"
              x={463}
              y={L.footY + L.peachY}
              w={44}
              h={L.peachH}
              cls="foot-val vw-speed"
              kind="num"
              label={m.windSpeed}
              value={flight.windSpeed}
              display={
                <>
                  {windSpeed != null && windSpeed > 0 ? fmtNum(windSpeed) : ''}
                  <span className="speed-unit-inline">kt</span>
                </>
              }
              onChange={(v) => act.patchFlight({ windSpeed: v })}
            />
            <Cell x={510} y={L.footY} w={60} h={L.footH} cls="foot-lbl right">
              {m.xmax}
            </Cell>
            <Cell
              x={570}
              y={L.footY + L.peachY}
              w={38}
              h={L.peachH}
              cls="foot-val"
            >
              {result.xmax != null ? fmtDeg(result.xmax) : ''}
            </Cell>

            {/* ───────── bottom boxes ───────── */}
            <Cell x={0} y={L.boxTitleY} w={POINT_W} h={20} cls="box-title">
              {m.turningPoint}
            </Cell>
            <Cell
              x={FUEL_X}
              y={L.boxTitleY}
              w={FUEL_R - FUEL_X}
              h={20}
              cls="box-title"
            >
              {m.fuel}
            </Cell>
            <Cell
              x={FUEL_R}
              y={L.boxTitleY}
              w={W - FUEL_R}
              h={20}
              cls="box-title"
            >
              {m.comments}
            </Cell>
            <EditCell
              readOnly={ro}
              tabKey="comments"
              x={FUEL_R + 4}
              y={L.boxY + 2}
              w={W - FUEL_R - 8}
              h={L.boxH - 6}
              cls="comments"
              kind="multi"
              label={m.ariaComments}
              hint={m.hintComments}
              value={flight.comments}
              display={flight.comments}
              onChange={(v) => act.patchFlight({ comments: v })}
            />

            {turningPoint.map((t, i) => (
              <Cell
                key={t}
                x={4}
                y={L.boxY + i * ROW_H}
                w={150}
                h={ROW_H}
                cls="box-row left"
              >
                {t}
              </Cell>
            ))}
            {(
              [
                {
                  label: m.fuelTrip,
                  minutes: hasTrip ? f.tripMin : 0,
                  val: hasTrip ? min(f.tripMin) : '',
                },
                {
                  label: m.fuelCont,
                  minutes: hasTrip ? f.contMin : 0,
                  val: hasTrip ? min(f.contMin) : '',
                },
                {
                  label: m.fuelAlt,
                  minutes: f.altMin,
                  val: min(f.altMin),
                  key: 'altMin',
                },
                {
                  label: m.fuelReserve,
                  minutes: f.reserveMin,
                  val: min(f.reserveMin),
                  key: 'reserveMin',
                },
                {
                  label: m.fuelExtra,
                  minutes: f.extraMin,
                  val: min(f.extraMin),
                  key: 'extraMin',
                },
                {
                  label: m.fuelNext,
                  minutes: f.nextMin,
                  val: min(f.nextMin),
                  key: 'nextMin',
                },
                {
                  label: m.fuelSum,
                  minutes: f.totalMin,
                  val: min(f.totalMin),
                  sum: true,
                },
              ] as {
                label: string;
                minutes: number;
                val: string;
                key?: 'altMin' | 'reserveMin' | 'extraMin' | 'nextMin';
                sum?: boolean;
              }[]
            ).map(({ label, minutes, val, key, sum }, i) => (
              <Fragment key={label}>
                <Cell
                  x={FUEL_LABEL_X}
                  y={L.boxY + i * ROW_H}
                  w={FUEL_LABEL_W}
                  h={ROW_H}
                  cls="box-row left"
                >
                  {label}
                </Cell>
                {key ? (
                  <EditCell
                    readOnly={ro}
                    tabKey={
                      key === 'altMin'
                        ? 'fuel:alt'
                        : key === 'reserveMin'
                          ? 'fuel:reserve'
                          : key === 'extraMin'
                            ? 'fuel:extra'
                            : 'fuel:next'
                    }
                    x={FUEL_MIN_X}
                    y={L.boxY + i * ROW_H}
                    w={FUEL_MIN_W}
                    h={ROW_H}
                    cls="box-row val"
                    kind="num"
                    label={formatMsg(m.fuelMinutes, {
                      label: label.replace(/[:=]/g, ''),
                    })}
                    value={flight[key]}
                    display={val}
                    onChange={(v) => act.patchFlight({ [key]: v })}
                  />
                ) : (
                  <Cell
                    x={FUEL_MIN_X}
                    y={L.boxY + i * ROW_H}
                    w={FUEL_MIN_W}
                    h={ROW_H}
                    cls={`box-row val ${sum ? 'sum' : ''}`}
                  >
                    {val}
                  </Cell>
                )}
                <Cell
                  x={FUEL_L_X}
                  y={L.boxY + i * ROW_H}
                  w={FUEL_L_W}
                  h={ROW_H}
                  cls="box-row val"
                >
                  {fmtFuelAmount(
                    fuelLineLitres(minutes, parseNum(flight.fuelFlow)),
                    flight.fuelUnit,
                  )}
                </Cell>
              </Fragment>
            ))}
          </>
        )}
      </div>

      {/* ───────── on-screen controls (never printed) ───────── */}
      {!ro && openId != null && waypointAt(flight, openId) && (
        <ReportToolbar
          tabKey={wpStop(openId, 'report')}
          label={m.reportActions}
          moreLabel={m.moreActions}
          moreTabKey={wpToolStop(openId, 'more')}
          actions={reportActions(
            m,
            act,
            waypointAt(flight, openId) as Waypoint,
            openId,
            openId === 'start'
              ? m.departure
              : formatMsg(m.legName, { n: openId + 1 }),
          )}
          onClose={() => setOpenId(null)}
        />
      )}
      {!ro && (
        <div className="band-controls screen-only" style={{ top: 0 }}>
          {bands.map((k) => (
            <div
              key={k}
              className="band-ctl"
              style={{ top: u(Y(k)), height: u(L.band) }}
            >
              <button
                type="button"
                className="del"
                tabIndex={-1}
                data-tab-after={legStop(start + k, 'rm')}
                title={formatMsg(m.removeLeg, { n: start + k + 1 })}
                aria-label={formatMsg(m.removeLeg, { n: start + k + 1 })}
                disabled={nLegs <= 1}
                onClick={() => act.remove(start + k)}
              >
                ×
              </button>
              <button
                type="button"
                tabIndex={-1}
                data-tab-after={legStop(start + k, 'rm')}
                title={formatMsg(m.insertAfter, { n: start + k + 1 })}
                aria-label={formatMsg(m.insertAfter, { n: start + k + 1 })}
                disabled={nLegs >= MAX_LEGS}
                onClick={() => act.insertAfter(start + k)}
              >
                +
              </button>
            </div>
          ))}
        </div>
      )}
      {!ro && nLegs < MAX_LEGS && (
        <div className="add-band-wrap screen-only">
          <button
            type="button"
            className="add-band"
            tabIndex={-1}
            data-tab-after="comments"
            onClick={() => act.append()}
          >
            {formatMsg(m.addLeg, { n: nLegs, max: MAX_LEGS })}
          </button>
        </div>
      )}
    </div>
  );
}

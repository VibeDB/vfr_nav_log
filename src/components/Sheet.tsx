/**
 * The printable nav-log page, replicating the Excel layout (docs/Log.xlsx and
 * the screenshot next to it).
 *
 * Positions use a 609-wide design grid. The height depends on the number of
 * legs (see `sheetLayout`): for 1..7 legs each band is 94 units and the sheet
 * is shorter than a page; from 8 the bands shrink so the footer still sits
 * on the same A4-landscape page. The footer starts half a waypoint block
 * below the last band, so the arrival Report / Observations stay fully
 * visible. CSS var `--unit` is one design unit (on print, 199mm / 1023).
 *
 * Left columns (Z vol/Z sécu, Dist/Nm rest., RM/cap, TSV, TE) belong to the
 * leg; the right columns (HE, HR, Report, Observations) belong to the
 * waypoint: a white block centred on the waypoint line, a grey bar at mid-leg,
 * and a "<" chevron at the band boundary.
 */
import { Fragment, useId, type CSSProperties, type ReactNode } from 'react'
import type { FlightResult } from '../lib/calc'
import { fuelLineLitres, parseNum } from '../lib/calc'
import { fmtAlt, fmtDeg, fmtFuelLitres, fmtLitres, fmtMin, fmtNm, fmtNum } from '../lib/format'
import { overMax } from '../lib/input'
import { classifyLine, type LineKind } from '../lib/lines'
import { COL_RIGHT, sheetLayout, yk, SHEET_W } from '../lib/layout'
import { MAX_LEGS, type Flight, type Leg, type Waypoint } from '../lib/types'
import { EditCell, pos, u } from './EditCell'

const W = SHEET_W
const X = COL_RIGHT
const TIP = 207 // x of the chevron tip
const HDR_RIGHT = 22 // right-hand header height (first block starts here)
const ROW_H = 17
/** Fuel box: label | minutes | litres, then the Commentaires notes. */
const FUEL_X = 331
const FUEL_MIN_X = 381
const FUEL_MIN_W = 40
const FUEL_L_X = 421
const FUEL_L_W = 50
const FUEL_R = FUEL_L_X + FUEL_L_W

const COL_HDR = '#b8cce4'
const COL_LIGHT = '#dbe5f1'
const COL_GREY = '#d9d9d9'
const COL_PEACH = '#fbd4b4'
/** Excel NavLog!J48 / J49: computed Trip and Cont. values. */
const COL_GREEN = '#92d050'
/** Next: label only. */
const COL_NEXT = '#ff7b00'

function Cell(p: {
  x: number
  y: number
  w: number
  h: number
  cls?: string
  style?: CSSProperties
  children?: ReactNode
}) {
  return (
    <div className={`c ${p.cls ?? ''}`} style={{ ...pos(p.x, p.y, p.w, p.h), ...p.style }}>
      {p.children}
    </div>
  )
}

function reportLineClass(kind: LineKind, first: boolean): string {
  if (first) {
    if (kind === 'airfield') return 'wp-name airfield'
    if (kind === 'freq') return 'wp-name freq'
    return 'wp-name'
  }
  return kind === 'freq' ? 'wp-sub freq' : 'wp-sub'
}

function ReportText({ text, isAirfield }: { text: string; isAirfield: boolean }) {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
  return (
    <>
      {lines.map((l, i) => (
        <div key={i} className={reportLineClass(classifyLine(l, { isAirfield, isFirstReportLine: i === 0 }), i === 0)}>
          {l}
        </div>
      ))}
    </>
  )
}

function ObsText({ text }: { text: string }) {
  if (!text) return null
  return (
    <>
      {text.split('\n').map((l, i) => (
        <div key={i} className={classifyLine(l) === 'freq' ? 'obs-line freq' : 'obs-line'}>
          {l || '\u00a0'}
        </div>
      ))}
    </>
  )
}

const POINT_TOURNANT = [
  'Top',
  'Cap / Recalage gyro',
  'Axe / Altitude',
  'Météo / Moteur',
  'Estimée / Essence',
  'Radio / Radio nav.',
]
const DEROUTEMENT = [
  'Top / Position',
  'Cap approximatif / Vent',
  'Axe',
  'Altitude (MTO, zone, relief)',
  'Radio / Radio nav.',
  'Estimée / Essence / CS',
  'VAC terrain, FPL',
]

export interface SheetActions {
  patchStart: (p: Partial<Waypoint>) => void
  patchLeg: (i: number, p: Partial<Leg>) => void
  patchFlight: (p: Partial<Flight>) => void
  insertAfter: (i: number) => void
  remove: (i: number) => void
  append: () => void
}

/** With `actions` the sheet is editable in place; without, it is the static print copy. */
export function Sheet({
  flight,
  result,
  actions,
}: {
  flight: Flight
  result: FlightResult
  actions?: SheetActions
}) {
  const ro = !actions
  const act = actions as SheetActions // only dereferenced when !ro
  const hatchId = 'hatch' + useId().replace(/:/g, '')

  const nLegs = Math.max(1, flight.legs.length)
  const L = sheetLayout(nLegs)
  const Y = (k: number) => yk(L, k)
  const bands = Array.from({ length: nLegs }, (_, k) => k)
  const wps = Array.from({ length: nLegs + 1 }, (_, k) => k)

  const waypoint = (k: number): Waypoint | null =>
    k === 0 ? flight.start : (flight.legs[k - 1] ?? null)

  const f = result.fuel
  const hasTrip = result.totalDist > 0
  const min = (v: number) => (v > 0 ? `${Math.round(v)}'` : '')
  const windDir = parseNum(flight.windDir)
  const windSpeed = parseNum(flight.windSpeed)

  const blockTop = (k: number) => (k === 0 ? HDR_RIGHT : Y(k) - L.half)
  const blockBot = (k: number) => Math.min(Y(k) + L.half, L.footY)

  return (
    <div className="sheet-frame">
    <div
      className="sheet"
      style={{
        height: u(L.sheetH),
        ['--band-scale' as string]: String(L.fontScale),
      }}
    >
      {/* ───────── graphics ───────── */}
      <svg className="sheet-bg" viewBox={`0 0 ${W} ${L.sheetH}`} preserveAspectRatio="none" aria-hidden>
        <defs>
          <pattern
            id={hatchId}
            width="5"
            height="5"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="5" height="5" fill="#fff" />
            <line x1="0" y1="0" x2="0" y2="5" stroke="#000" strokeWidth="1.6" />
          </pattern>
        </defs>

        {/* header */}
        <rect x="0" y="0" width={W} height={L.y0} fill={COL_HDR} />
        <rect x={X.te} y="0" width={W - X.te} height={HDR_RIGHT} fill={COL_HDR} />

        {/* left bands */}
        {bands.map((k) => (
          <g key={k}>
            <rect
              x="0"
              y={Y(k)}
              width={X.rm}
              height={L.band}
              fill={k % 2 === 0 ? COL_LIGHT : COL_GREY}
            />
            <rect x={X.rm} y={Y(k)} width={X.tsv - X.rm} height={L.band} fill={COL_GREY} />
            <rect x={X.tsv} y={Y(k)} width={X.te - X.tsv} height={L.band} fill={COL_LIGHT} />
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

        {/* white chevrons "<" cutting into the TE column (k ≥ 1) */}
        {wps.slice(1).map((k) => (
          <polygon
            key={`chev${k}`}
            points={`${X.te},${Y(k) - L.half} ${TIP},${Y(k)} ${X.te},${Math.min(Y(k) + L.half, L.footY)}`}
            fill="#fff"
          />
        ))}
        {/* departure: hatched chevron */}
        <polygon
          points={`${X.he},${Y(0) - L.half} ${X.te - 14},${Y(0)} ${X.he},${Y(0) + L.half}`}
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
          {/* Ends where the hatched chevron starts, so it does not cut through the hatch. */}
          <line x1={X.te} y1="0" x2={X.te} y2={Y(0) - L.half} />
          <line x1={X.te} y1="0" x2={W - 0.5} y2="0" />
          {/* header right dividers */}
          {[X.he, X.hr, X.rep].map((x) => (
            <line key={x} x1={x} y1={0} x2={x} y2={HDR_RIGHT} />
          ))}
          <line x1={W - 0.5} y1="0" x2={W - 0.5} y2={L.footY} />

          {/* bands: thin strip line + thick boundary + chevron edges */}
          {bands.map((k) => (
            <line key={`s${k}`} x1="0" y1={Y(k) + L.band - L.strip} x2={X.rm} y2={Y(k) + L.band - L.strip} />
          ))}
          {wps.map((k) => (
            <g key={`b${k}`} strokeWidth="1.8">
              <line x1="0" y1={Y(k)} x2={k === 0 ? X.te - 14 : TIP} y2={Y(k)} />
              {k > 0 && (
                <polyline
                  strokeWidth="1"
                  points={`${X.te},${Y(k) - L.half} ${TIP},${Y(k)} ${X.te},${Math.min(Y(k) + L.half, L.footY)}`}
                />
              )}
            </g>
          ))}

          {/* blocks: top/bottom rules and inner column rules */}
          {wps.map((k) => (
            <g key={`r${k}`}>
              <line x1={X.te} y1={blockTop(k)} x2={W} y2={blockTop(k)} />
              {k < nLegs && <line x1={X.te} y1={blockBot(k)} x2={W} y2={blockBot(k)} />}
              {[X.he, X.hr, X.rep].map((x) => (
                <line key={x} x1={x} y1={blockTop(k)} x2={x} y2={blockBot(k)} />
              ))}
            </g>
          ))}
        </g>

        {/* footer + checklists */}
        <g>
          <rect x="0" y={L.footY} width={W} height={L.footH} fill={COL_LIGHT} stroke="#000" strokeWidth="1" />
          <g fill={COL_PEACH} stroke="#000" strokeWidth="2">
            <rect x="287" y={L.footY + L.peachY} width="44" height={L.peachH} />
            <rect x="331" y={L.footY + L.peachY} width="51" height={L.peachH} />
            <rect x="421" y={L.footY + L.peachY} width="42" height={L.peachH} />
            <rect x="463" y={L.footY + L.peachY} width="44" height={L.peachH} />
            <rect x="570" y={L.footY + L.peachY} width="38" height={L.peachH} />
          </g>

          {[
            [0, 156],
            [156, 175],
            [FUEL_X, FUEL_R - FUEL_X],
            [FUEL_R, W - FUEL_R],
          ].map(([x, w], i) => (
            <g key={i}>
              <rect x={x} y={L.boxTitleY} width={w} height="20" fill={COL_HDR} stroke="#000" strokeWidth="1" />
              <rect x={x + 0.5} y={L.boxY} width={w - 1} height={L.boxH - 0.5} fill="#fff" stroke="#000" strokeWidth="1" />
            </g>
          ))}
          {/* Trip / Cont. / Sum values, and the Next: label. */}
          <g>
            {[0, 1, 6].map((i) => (
              <rect key={i} x={381} y={L.boxY + i * ROW_H} width={40} height={ROW_H} fill={COL_GREEN} />
            ))}
            <rect x={334} y={L.boxY + 5 * ROW_H} width={47} height={ROW_H} fill={COL_NEXT} />
          </g>
          <g stroke="#9a9a9a" strokeWidth="0.7">
            {Array.from({ length: 7 }, (_, i) => (
              <g key={i}>
                {i > 0 && <line x1="1" y1={L.boxY + i * ROW_H} x2="155" y2={L.boxY + i * ROW_H} />}
                {i > 0 && <line x1="157" y1={L.boxY + i * ROW_H} x2="330" y2={L.boxY + i * ROW_H} />}
                {i > 0 && <line x1="332" y1={L.boxY + i * ROW_H} x2={FUEL_R} y2={L.boxY + i * ROW_H} />}
              </g>
            ))}
          </g>
          <g stroke="#000" strokeWidth="1">
            <line x1={FUEL_MIN_X} y1={L.boxY} x2={FUEL_MIN_X} y2={L.sheetH} />
            <line x1={FUEL_L_X} y1={L.boxY} x2={FUEL_L_X} y2={L.sheetH} />
          </g>
        </g>
      </svg>

      {/* ───────── header labels ───────── */}
      <Cell x={0} y={0} w={X.z} h={42} cls="hdr">Z vol</Cell>
      <Cell x={0} y={42} w={X.z} h={20} cls="hdr">Z sécu</Cell>
      <Cell x={X.z} y={0} w={X.dist - X.z} h={42} cls="hdr big">Dist.</Cell>
      <Cell x={X.z} y={42} w={X.dist - X.z} h={20} cls="hdr small">Nm Rest.</Cell>
      <Cell x={X.dist} y={0} w={X.rm - X.dist} h={L.y0} cls="hdr">RM</Cell>
      <Cell x={X.rm} y={0} w={X.tsv - X.rm} h={L.y0} cls="hdr big">TSV</Cell>
      <Cell x={X.tsv} y={0} w={X.te - X.tsv} h={L.y0} cls="hdr big">TE</Cell>
      <Cell x={X.te} y={0} w={X.he - X.te} h={HDR_RIGHT} cls="hdr tiny">HE</Cell>
      <Cell x={X.he} y={0} w={X.hr - X.he} h={HDR_RIGHT} cls="hdr tiny">HR</Cell>
      <Cell x={X.hr} y={0} w={X.rep - X.hr} h={HDR_RIGHT} cls="hdr tiny">Report</Cell>
      <Cell x={X.rep} y={0} w={W - X.rep} h={HDR_RIGHT} cls="hdr tiny">Observations</Cell>

      {/* ───────── cells, in reading order: departure, then (leg, arrival waypoint)… ───────── */}
      {wps.map((k) => {
        const b = k - 1
        const leg = b >= 0 ? flight.legs[b] : undefined
        const r = b >= 0 ? result.legs[b] : undefined
        const wp = waypoint(k)
        const y = Y(b)
        const body = L.band - L.strip
        const top = blockTop(k)
        const h = blockBot(k) - top
        const wpName = k === 0 ? 'Départ' : `Branche ${k}`
        return (
          <Fragment key={k}>
            {leg && (
              <>
                <EditCell readOnly={ro} x={0} y={y} w={X.z} h={body} cls="zvol"
                  label={`${wpName} : Z vol (ft)`} value={leg.zVol} display={fmtAlt(leg.zVol)}
                  onChange={(v) => act.patchLeg(b, { zVol: v })} />
                <EditCell readOnly={ro} x={X.z} y={y} w={X.dist - X.z} h={body} cls="dist" kind="num"
                  label={`${wpName} : distance (Nm)`} value={leg.dist}
                  display={parseNum(leg.dist) != null ? fmtNm(parseNum(leg.dist)) : ''}
                  onChange={(v) => act.patchLeg(b, { dist: v })} />
                <EditCell readOnly={ro} x={X.dist} y={y} w={X.rm - X.dist} h={body} cls="rm" kind="num"
                  label={`${wpName} : RM, route magnétique (°)`} value={leg.rm} invalid={overMax(leg.rm, 360)}
                  display={parseNum(leg.rm) != null ? `${fmtNum(parseNum(leg.rm))} °` : ''}
                  onChange={(v) => act.patchLeg(b, { rm: v })} />
                <EditCell readOnly={ro} x={0} y={y + body} w={X.z} h={L.strip} cls="zsecu"
                  label={`${wpName} : Z sécu (ft)`} value={leg.zSecu} display={fmtAlt(leg.zSecu)}
                  onChange={(v) => act.patchLeg(b, { zSecu: v })} />
                {r?.active && (
                  <>
                    <Cell x={X.z} y={y + body} w={X.dist - X.z} h={L.strip} cls="nmrest">{fmtNm(r.nmRemaining)}</Cell>
                    <Cell x={X.dist} y={y + body} w={X.rm - X.dist} h={L.strip} cls="cap">{fmtDeg(r.heading)}</Cell>
                    <Cell x={X.rm} y={y} w={X.tsv - X.rm} h={L.band} cls="time">{fmtMin(r.tsv)}</Cell>
                    <Cell x={X.tsv} y={y} w={X.te - X.tsv} h={L.band} cls="time te">{fmtMin(r.te)}</Cell>
                  </>
                )}
              </>
            )}
            {wp && (
              <>
                <EditCell readOnly={ro} x={X.hr + 2} y={top} w={X.rep - X.hr - 4} h={h}
                  cls="report" editCls="report-edit" kind="multi" hint="Nom, fréquences…"
                  label={k === 0 ? 'Départ : report (nom, fréquences)' : `Branche ${k} : report d'arrivée (nom, fréquences)`}
                  lineKind={(line, i) => classifyLine(line, { isAirfield: wp.isAirfield, isFirstReportLine: i === 0 })}
                  value={wp.report} display={<ReportText text={wp.report} isAirfield={wp.isAirfield} />}
                  onChange={(v) => (k === 0 ? act.patchStart({ report: v }) : act.patchLeg(b, { report: v }))} />
                {!ro && (
                  <label
                    className="ad-flag"
                    style={{ left: u(W + 4), top: u((top + top + h) / 2 - 11), height: u(22) }}
                    title="Aérodrome"
                  >
                    <input
                      type="checkbox"
                      checked={wp.isAirfield}
                      aria-label={`${wpName} : aérodrome`}
                      onChange={(e) =>
                        k === 0
                          ? act.patchStart({ isAirfield: e.target.checked })
                          : act.patchLeg(b, { isAirfield: e.target.checked })
                      }
                    />
                    <span>AD</span>
                  </label>
                )}
                <EditCell readOnly={ro} x={X.rep + 3} y={top} w={W - X.rep - 6} h={h}
                  cls="obs" kind="multi" hint="Observations…"
                  label={k === 0 ? 'Départ : observations' : `Branche ${k} : observations`}
                  lineKind={(line) => classifyLine(line)}
                  value={wp.obs} display={<ObsText text={wp.obs} />}
                  onChange={(v) => (k === 0 ? act.patchStart({ obs: v }) : act.patchLeg(b, { obs: v }))} />
              </>
            )}
          </Fragment>
        )
      })}

      {/* ───────── footer bar ───────── */}
      <Cell x={0} y={L.footY} w={X.z} h={L.footH} cls="foot-total">Total</Cell>
      <Cell x={X.z} y={L.footY} w={X.rm - X.z} h={L.footH} cls="foot-dist">{hasTrip ? fmtNm(result.totalDist) : ''}</Cell>
      <Cell x={X.rm} y={L.footY} w={X.te - X.rm} h={L.footH} cls="foot-te">{fmtMin(result.totalTe)}</Cell>
      <Cell x={236} y={L.footY} w={51} h={L.footH} cls="foot-lbl right">Bloc</Cell>
      <Cell x={382} y={L.footY} w={39} h={L.footH} cls="foot-lbl">Vw</Cell>
      <EditCell readOnly={ro} x={421} y={L.footY + L.peachY} w={42} h={L.peachH} cls="foot-val" kind="num"
        label="Vent : direction (°)" value={flight.windDir} invalid={overMax(flight.windDir, 360)}
        display={windDir != null ? `${fmtNum(windDir, 0)}°` : ''}
        onChange={(v) => act.patchFlight({ windDir: v })} />
      <EditCell readOnly={ro} x={463} y={L.footY + L.peachY} w={44} h={L.peachH} cls="foot-val vw-speed" kind="num"
        label="Vent : vitesse (kt)" value={flight.windSpeed}
        display={<>
          {windSpeed != null && windSpeed > 0 ? fmtNum(windSpeed) : ''}
          <span className="speed-unit-inline">kt</span>
        </>}
        onChange={(v) => act.patchFlight({ windSpeed: v })} />
      <Cell x={510} y={L.footY} w={60} h={L.footH} cls="foot-lbl right">Xmax</Cell>
      <Cell x={570} y={L.footY + L.peachY} w={38} h={L.peachH} cls="foot-val">{result.xmax != null ? fmtDeg(result.xmax) : ''}</Cell>

      {/* ───────── bottom boxes ───────── */}
      <Cell x={0} y={L.boxTitleY} w={156} h={20} cls="box-title">Point tournant</Cell>
      <Cell x={156} y={L.boxTitleY} w={175} h={20} cls="box-title">Déroutement</Cell>
      <Cell x={FUEL_X} y={L.boxTitleY} w={FUEL_R - FUEL_X} h={20} cls="box-title">Fuel</Cell>
      <Cell x={FUEL_R} y={L.boxTitleY} w={W - FUEL_R} h={20} cls="box-title">Commentaires</Cell>

      {POINT_TOURNANT.map((t, i) => (
        <Cell key={t} x={4} y={L.boxY + i * ROW_H} w={150} h={ROW_H} cls="box-row left">{t}</Cell>
      ))}
      {DEROUTEMENT.map((t, i) => (
        <Cell key={t} x={160} y={L.boxY + i * ROW_H} w={170} h={ROW_H} cls="box-row left">{t}</Cell>
      ))}
      {(
        [
          { label: 'Trip:', minutes: hasTrip ? f.tripMin : 0, val: hasTrip ? min(f.tripMin) : '' },
          { label: 'Cont.:', minutes: hasTrip ? f.contMin : 0, val: hasTrip ? min(f.contMin) : '' },
          { label: 'Alt:', minutes: f.altMin, val: min(f.altMin), key: 'altMin' },
          { label: 'Reserv:', minutes: f.reserveMin, val: min(f.reserveMin), key: 'reserveMin' },
          { label: 'Extra:', minutes: f.extraMin, val: min(f.extraMin), key: 'extraMin' },
          { label: 'Next:', minutes: f.nextMin, val: min(f.nextMin), key: 'nextMin' },
          { label: 'Sum=', minutes: hasTrip ? f.totalMin : 0, val: hasTrip ? fmtLitres(f.litres) : '', sum: true },
        ] as { label: string; minutes: number; val: string; key?: 'altMin' | 'reserveMin' | 'extraMin' | 'nextMin'; sum?: boolean }[]
      ).map(({ label, minutes, val, key, sum }, i) => (
        <Fragment key={label}>
          <Cell x={334} y={L.boxY + i * ROW_H} w={46} h={ROW_H} cls="box-row left">{label}</Cell>
          {key ? (
            <EditCell readOnly={ro} x={FUEL_MIN_X} y={L.boxY + i * ROW_H} w={FUEL_MIN_W} h={ROW_H} cls="box-row val" kind="num"
              label={`Carburant : ${label.replace(':', '')} (minutes)`} value={flight[key]} display={val}
              onChange={(v) => act.patchFlight({ [key]: v })} />
          ) : (
            <Cell x={FUEL_MIN_X} y={L.boxY + i * ROW_H} w={FUEL_MIN_W} h={ROW_H} cls={`box-row val ${sum ? 'sum' : ''}`}>{val}</Cell>
          )}
          <Cell x={FUEL_L_X} y={L.boxY + i * ROW_H} w={FUEL_L_W} h={ROW_H} cls="box-row val">
            {fmtFuelLitres(fuelLineLitres(minutes, parseNum(flight.fuelFlow)))}
          </Cell>
        </Fragment>
      ))}
    </div>

      {/* ───────── on-screen controls (never printed) ───────── */}
      {!ro && (
        <div className="band-controls screen-only" style={{ top: 0 }}>
          {bands.map((k) => (
            <div key={k} className="band-ctl" style={{ top: u(Y(k)), height: u(L.band) }}>
              <button type="button" title={`Insérer une branche après la branche ${k + 1}`}
                aria-label={`Insérer une branche après la branche ${k + 1}`}
                disabled={nLegs >= MAX_LEGS} onClick={() => act.insertAfter(k)}>+</button>
              <button type="button" className="del" title={`Supprimer la branche ${k + 1}`}
                aria-label={`Supprimer la branche ${k + 1}`}
                disabled={nLegs <= 1} onClick={() => act.remove(k)}>×</button>
            </div>
          ))}
        </div>
      )}
      {!ro && nLegs < MAX_LEGS && (
        <div className="add-band-wrap screen-only">
          <button type="button" className="add-band" onClick={() => act.append()}>
            + Ajouter une branche ({nLegs}/{MAX_LEGS})
          </button>
        </div>
      )}
    </div>
  )
}

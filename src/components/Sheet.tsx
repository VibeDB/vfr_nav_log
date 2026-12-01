/**
 * The printable nav-log page, replicating the Excel layout (docs/Log.xlsx and
 * the screenshot next to it).
 *
 * Everything is positioned in a 609 × 1023 design grid (the proportions of the
 * Excel print). CSS var `--unit` is the size of one grid unit: 1px on screen,
 * 199mm/1023 in print, so the sheet scales exactly with no reflow.
 *
 * Geometry recap (design units):
 *  - 8 leg bands of BAND=94 starting at Y0=62. Waypoint k sits on the line
 *    y = Y0 + k·BAND (k = 0 departure … 8 last arrival).
 *  - Left columns (Z vol/Z sécu, RM/cap, Dist/Nm rest., TSV, TE) belong to the
 *    leg; the right columns (HE, HR, Report, Observations) belong to the
 *    waypoint: a white block centred on the waypoint line, separated by a grey
 *    bar at mid-leg, with a "<" chevron pointing at the band boundary.
 */
import { Fragment, useId, type CSSProperties, type ReactNode } from 'react'
import type { FlightResult } from '../lib/calc'
import { parseNum } from '../lib/calc'
import { fmtAlt, fmtDeg, fmtLitres, fmtMin, fmtNm, fmtNum } from '../lib/format'
import { overMax } from '../lib/input'
import { MAX_LEGS, type Flight, type Leg, type Waypoint } from '../lib/types'
import { EditCell, pos, u } from './EditCell'

const W = 609
const H = 1023
const X = { z: 59, rm: 105, dist: 157, tsv: 196, te: 236, he: 254, hr: 287, rep: 463 }
const Y0 = 62
const BAND = 94
const STRIP = 19 // bottom strip of a band: Z sécu / cap / Nm rest.
const HALF = 40 // half-height of a waypoint block
const TIP = 207 // x of the chevron tip
const HDR_RIGHT = 22 // right-hand header height (first block starts here)
const FOOT_Y = 815
const FOOT_H = 55
const BOX_TITLE_Y = 882
const BOX_Y = 902
const ROW_H = 17

const COL_HDR = '#b8cce4'
const COL_LIGHT = '#dbe5f1'
const COL_GREY = '#d9d9d9'
const COL_PEACH = '#fbd4b4'

const yk = (k: number) => Y0 + BAND * k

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

function ReportText({ text, isAirfield }: { text: string; isAirfield: boolean }) {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
  return (
    <>
      {lines.map((l, i) =>
        i === 0 ? (
          <div key={i} className={`wp-name ${isAirfield ? 'airfield' : ''}`}>
            {l}
          </div>
        ) : (
          <div key={i} className="wp-freq">
            {l}
          </div>
        ),
      )}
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
  const bands = Array.from({ length: MAX_LEGS }, (_, k) => k)
  const wps = Array.from({ length: MAX_LEGS + 1 }, (_, k) => k)

  const waypoint = (k: number): Waypoint | null =>
    k === 0 ? flight.start : (flight.legs[k - 1] ?? null)

  const f = result.fuel
  const hasTrip = result.totalDist > 0
  const min = (v: number) => (v > 0 ? `${Math.round(v)}'` : '')
  const windDir = parseNum(flight.windDir)
  const windSpeed = parseNum(flight.windSpeed)

  // Right-hand block extents for waypoint k (last one is clipped by the footer).
  const blockTop = (k: number) => (k === 0 ? HDR_RIGHT : yk(k) - HALF)
  const blockBot = (k: number) => Math.min(yk(k) + HALF, yk(MAX_LEGS))

  const nLegs = flight.legs.length

  return (
    <div className="sheet-frame">
    <div className="sheet">
      {/* ───────── graphics ───────── */}
      <svg className="sheet-bg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden>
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
        <rect x="0" y="0" width={W} height={Y0} fill={COL_HDR} />
        <rect x={X.te} y="0" width={W - X.te} height={HDR_RIGHT} fill={COL_HDR} />

        {/* left bands */}
        {bands.map((k) => (
          <g key={k}>
            <rect
              x="0"
              y={yk(k)}
              width={X.dist}
              height={BAND}
              fill={k % 2 === 0 ? COL_LIGHT : COL_GREY}
            />
            <rect x={X.dist} y={yk(k)} width={X.tsv - X.dist} height={BAND} fill={COL_GREY} />
            <rect x={X.tsv} y={yk(k)} width={X.te - X.tsv} height={BAND} fill={COL_LIGHT} />
          </g>
        ))}

        {/* right: waypoint blocks and mid-leg grey bars */}
        {bands.map((k) => (
          <rect
            key={`bar${k}`}
            x={X.te}
            y={yk(k) + HALF}
            width={W - X.te}
            height={BAND - 2 * HALF}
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
            points={`${X.te},${yk(k) - HALF} ${TIP},${yk(k)} ${X.te},${yk(k) + HALF}`}
            fill="#fff"
          />
        ))}
        {/* departure: hatched chevron */}
        <polygon
          points={`${X.he},${yk(0) - HALF} ${X.te - 14},${yk(0)} ${X.he},${yk(0) + HALF}`}
          fill={`url(#${hatchId})`}
          stroke="#000"
          strokeWidth="1.5"
        />

        <g stroke="#000" fill="none" strokeWidth="1">
          {/* column rules, left */}
          {[X.z, X.rm, X.dist, X.tsv].map((x) => (
            <line key={x} x1={x} y1={0} x2={x} y2={yk(MAX_LEGS)} />
          ))}
          {/* header sub-row: Z sécu / Nm Rest. */}
          <line x1="0" y1="42" x2={X.z} y2="42" />
          <line x1={X.rm} y1="42" x2={X.dist} y2="42" />
          <line x1="0" y1="0" x2="0" y2={yk(MAX_LEGS)} />
          <line x1={X.te} y1="0" x2={X.te} y2={Y0} />
          <line x1={X.te} y1="0" x2={W - 0.5} y2="0" />
          {/* header right dividers */}
          {[X.he, X.hr, X.rep].map((x) => (
            <line key={x} x1={x} y1={0} x2={x} y2={HDR_RIGHT} />
          ))}
          <line x1={W - 0.5} y1="0" x2={W - 0.5} y2={yk(MAX_LEGS)} />

          {/* bands: thin strip line + thick boundary + chevron edges */}
          {bands.map((k) => (
            <line key={`s${k}`} x1="0" y1={yk(k) + BAND - STRIP} x2={X.dist} y2={yk(k) + BAND - STRIP} />
          ))}
          {wps.map((k) => (
            <g key={`b${k}`} strokeWidth="1.8">
              <line x1="0" y1={yk(k)} x2={k === 0 ? X.te - 14 : TIP} y2={yk(k)} />
              {k > 0 && (
                <polyline
                  strokeWidth="1"
                  points={`${X.te},${yk(k) - HALF} ${TIP},${yk(k)} ${X.te},${Math.min(
                    yk(k) + HALF,
                    yk(MAX_LEGS),
                  )}`}
                />
              )}
            </g>
          ))}

          {/* blocks: top/bottom rules and inner column rules */}
          {wps.map((k) => (
            <g key={`r${k}`}>
              <line x1={X.te} y1={blockTop(k)} x2={W} y2={blockTop(k)} />
              {k < MAX_LEGS && <line x1={X.te} y1={blockBot(k)} x2={W} y2={blockBot(k)} />}
              {[X.he, X.hr, X.rep].map((x) => (
                <line key={x} x1={x} y1={blockTop(k)} x2={x} y2={blockBot(k)} />
              ))}
            </g>
          ))}
        </g>

        {/* footer bar */}
        <rect x="0" y={FOOT_Y} width={W} height={FOOT_H} fill={COL_LIGHT} stroke="#000" strokeWidth="1" />
        <g fill={COL_PEACH} stroke="#000" strokeWidth="2">
          <rect x="287" y="830" width="44" height="38" />
          <rect x="331" y="830" width="51" height="38" />
          <rect x="421" y="830" width="42" height="38" />
          <rect x="463" y="830" width="26" height="38" />
          <rect x="570" y="830" width="38" height="38" />
        </g>

        {/* bottom boxes */}
        {[
          [0, 156],
          [156, 175],
          [331, W - 331],
        ].map(([x, w], i) => (
          <g key={i}>
            <rect x={x} y={BOX_TITLE_Y} width={w} height="20" fill={COL_HDR} stroke="#000" strokeWidth="1" />
            <rect x={x + 0.5} y={BOX_Y} width={w - 1} height={H - BOX_Y - 0.5} fill="#fff" stroke="#000" strokeWidth="1" />
          </g>
        ))}
        <g stroke="#9a9a9a" strokeWidth="0.7">
          {Array.from({ length: 7 }, (_, i) => (
            <g key={i}>
              {i > 0 && <line x1="1" y1={BOX_Y + i * ROW_H} x2="155" y2={BOX_Y + i * ROW_H} />}
              {i > 0 && <line x1="157" y1={BOX_Y + i * ROW_H} x2="330" y2={BOX_Y + i * ROW_H} />}
              {i > 0 && <line x1="332" y1={BOX_Y + i * ROW_H} x2="421" y2={BOX_Y + i * ROW_H} />}
            </g>
          ))}
        </g>
        <g stroke="#000" strokeWidth="1">
          <line x1="381" y1={BOX_Y} x2="381" y2={H} />
          <line x1="421" y1={BOX_Y} x2="421" y2={H} />
        </g>
      </svg>

      {/* ───────── header labels ───────── */}
      <Cell x={0} y={0} w={X.z} h={42} cls="hdr">Z vol</Cell>
      <Cell x={0} y={42} w={X.z} h={20} cls="hdr">Z sécu</Cell>
      <Cell x={X.z} y={0} w={X.rm - X.z} h={Y0} cls="hdr">RM</Cell>
      <Cell x={X.rm} y={0} w={X.dist - X.rm} h={42} cls="hdr big">Dist.</Cell>
      <Cell x={X.rm} y={42} w={X.dist - X.rm} h={20} cls="hdr small">Nm Rest.</Cell>
      <Cell x={X.dist} y={0} w={X.tsv - X.dist} h={Y0} cls="hdr big">TSV</Cell>
      <Cell x={X.tsv} y={0} w={X.te - X.tsv} h={Y0} cls="hdr big">TE</Cell>
      <Cell x={X.te} y={0} w={X.he - X.te} h={HDR_RIGHT} cls="hdr tiny">HE</Cell>
      <Cell x={X.he} y={0} w={X.hr - X.he} h={HDR_RIGHT} cls="hdr tiny">HR</Cell>
      <Cell x={X.hr} y={0} w={X.rep - X.hr} h={HDR_RIGHT} cls="hdr tiny">Report</Cell>
      <Cell x={X.rep} y={0} w={W - X.rep} h={HDR_RIGHT} cls="hdr tiny">Observations</Cell>

      {/* ───────── cells, in reading order: departure, then (leg, arrival waypoint)… ───────── */}
      {wps.map((k) => {
        const b = k - 1 // leg index whose arrival is waypoint k
        const leg = b >= 0 ? flight.legs[b] : undefined
        const r = b >= 0 ? result.legs[b] : undefined
        const wp = waypoint(k)
        const y = yk(b)
        const body = BAND - STRIP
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
                <EditCell readOnly={ro} x={X.z} y={y} w={X.rm - X.z} h={body} cls="rm" kind="num"
                  label={`${wpName} : RM, route magnétique (°)`} value={leg.rm} invalid={overMax(leg.rm, 360)}
                  display={parseNum(leg.rm) != null ? `${fmtNum(parseNum(leg.rm))} °` : ''}
                  onChange={(v) => act.patchLeg(b, { rm: v })} />
                <EditCell readOnly={ro} x={X.rm} y={y} w={X.dist - X.rm} h={body} cls="dist" kind="num"
                  label={`${wpName} : distance (Nm)`} value={leg.dist}
                  display={parseNum(leg.dist) != null ? fmtNm(parseNum(leg.dist)) : ''}
                  onChange={(v) => act.patchLeg(b, { dist: v })} />
                <EditCell readOnly={ro} x={0} y={y + body} w={X.z} h={STRIP} cls="zsecu"
                  label={`${wpName} : Z sécu (ft)`} value={leg.zSecu} display={fmtAlt(leg.zSecu)}
                  onChange={(v) => act.patchLeg(b, { zSecu: v })} />
                {r?.active && (
                  <>
                    <Cell x={X.z} y={y + body} w={X.rm - X.z} h={STRIP} cls="cap">{fmtDeg(r.heading)}</Cell>
                    <Cell x={X.rm} y={y + body} w={X.dist - X.rm} h={STRIP} cls="nmrest">{fmtNm(r.nmRemaining)}</Cell>
                    <Cell x={X.dist} y={y} w={X.tsv - X.dist} h={BAND} cls="time">{fmtMin(r.tsv)}</Cell>
                    <Cell x={X.tsv} y={y} w={X.te - X.tsv} h={BAND} cls="time te">{fmtMin(r.te)}</Cell>
                  </>
                )}
              </>
            )}
            {wp && (
              <>
                <EditCell readOnly={ro} x={X.hr + 2} y={top} w={X.rep - X.hr - 4} h={h}
                  cls="report" editCls={`report-edit${wp.isAirfield ? ' airfield' : ''}`} kind="multi" hint="Nom, fréquences…"
                  label={k === 0 ? 'Départ : report (nom, fréquences)' : `Branche ${k} : report d'arrivée (nom, fréquences)`}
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
                  value={wp.obs} display={wp.obs}
                  onChange={(v) => (k === 0 ? act.patchStart({ obs: v }) : act.patchLeg(b, { obs: v }))} />
              </>
            )}
          </Fragment>
        )
      })}

      {/* ───────── footer bar ───────── */}
      <Cell x={0} y={FOOT_Y} w={X.z} h={FOOT_H} cls="foot-total">Total</Cell>
      <Cell x={X.z} y={FOOT_Y} w={X.dist - X.z} h={FOOT_H} cls="foot-dist">{hasTrip ? fmtNm(result.totalDist) : ''}</Cell>
      <Cell x={X.dist} y={FOOT_Y} w={X.te - X.dist} h={FOOT_H} cls="foot-te">{fmtMin(result.totalTe)}</Cell>
      <Cell x={236} y={FOOT_Y} w={51} h={FOOT_H} cls="foot-lbl right">Bloc</Cell>
      <Cell x={382} y={FOOT_Y} w={39} h={FOOT_H} cls="foot-lbl">Vw</Cell>
      <EditCell readOnly={ro} x={421} y={830} w={42} h={38} cls="foot-val" kind="num"
        label="Vent : direction (°)" value={flight.windDir} invalid={overMax(flight.windDir, 360)}
        display={windDir != null ? `${fmtNum(windDir, 0)}°` : ''}
        onChange={(v) => act.patchFlight({ windDir: v })} />
      <EditCell readOnly={ro} x={463} y={830} w={26} h={38} cls="foot-val" kind="num"
        label="Vent : vitesse (kt)" value={flight.windSpeed}
        display={windSpeed != null && windSpeed > 0 ? fmtNum(windSpeed) : ''}
        onChange={(v) => act.patchFlight({ windSpeed: v })} />
      <Cell x={489} y={FOOT_Y} w={81} h={FOOT_H} cls="foot-lbl right">Xmax</Cell>
      <Cell x={570} y={830} w={38} h={38} cls="foot-val">{result.xmax != null ? fmtDeg(result.xmax) : ''}</Cell>

      {/* ───────── bottom boxes ───────── */}
      <Cell x={0} y={BOX_TITLE_Y} w={156} h={20} cls="box-title">Point tournant</Cell>
      <Cell x={156} y={BOX_TITLE_Y} w={175} h={20} cls="box-title">Déroutement</Cell>
      <Cell x={331} y={BOX_TITLE_Y} w={W - 331} h={20} cls="box-title">Commentaires</Cell>

      {POINT_TOURNANT.map((t, i) => (
        <Cell key={t} x={4} y={BOX_Y + i * ROW_H} w={150} h={ROW_H} cls="box-row left">{t}</Cell>
      ))}
      {DEROUTEMENT.map((t, i) => (
        <Cell key={t} x={160} y={BOX_Y + i * ROW_H} w={170} h={ROW_H} cls="box-row left">{t}</Cell>
      ))}
      {(
        [
          { label: 'Trip:', val: hasTrip ? min(f.tripMin) : '' },
          { label: 'Cont.:', val: hasTrip ? min(f.contMin) : '' },
          { label: 'Alt:', val: min(f.altMin), key: 'altMin' },
          { label: 'Reserv:', val: min(f.reserveMin), key: 'reserveMin' },
          { label: 'Extra:', val: min(f.extraMin), key: 'extraMin' },
          { label: 'Next:', val: min(f.nextMin), key: 'nextMin' },
          { label: 'Sum=', val: hasTrip ? fmtLitres(f.litres) : '', sum: true },
        ] as { label: string; val: string; key?: 'altMin' | 'reserveMin' | 'extraMin' | 'nextMin'; sum?: boolean }[]
      ).map(({ label, val, key, sum }, i) => (
        <Fragment key={label}>
          <Cell x={334} y={BOX_Y + i * ROW_H} w={46} h={ROW_H} cls="box-row left">{label}</Cell>
          {key ? (
            <EditCell readOnly={ro} x={381} y={BOX_Y + i * ROW_H} w={40} h={ROW_H} cls="box-row val" kind="num"
              label={`Carburant : ${label.replace(':', '')} (minutes)`} value={flight[key]} display={val}
              onChange={(v) => act.patchFlight({ [key]: v })} />
          ) : (
            <Cell x={381} y={BOX_Y + i * ROW_H} w={40} h={ROW_H} cls={`box-row val ${sum ? 'sum' : ''}`}>{val}</Cell>
          )}
        </Fragment>
      ))}
    </div>

      {/* ───────── on-screen controls (never printed) ───────── */}
      {!ro && (
        <div className="band-controls screen-only" style={{ top: 0 }}>
          {bands.map((k) => {
            const top = u(yk(k))
            if (k < nLegs)
              return (
                <div key={k} className="band-ctl" style={{ top, height: u(BAND) }}>
                  <button type="button" title={`Insérer une branche après la branche ${k + 1}`}
                    aria-label={`Insérer une branche après la branche ${k + 1}`}
                    disabled={nLegs >= MAX_LEGS} onClick={() => act.insertAfter(k)}>+</button>
                  <button type="button" className="del" title={`Supprimer la branche ${k + 1}`}
                    aria-label={`Supprimer la branche ${k + 1}`}
                    disabled={nLegs <= 1} onClick={() => act.remove(k)}>×</button>
                </div>
              )
            return null
          })}
          {nLegs < MAX_LEGS && (
            <button type="button" className="add-band" style={{ top: u(yk(nLegs) + BAND / 2 - 14), left: `calc(var(--gutter) + ${u(10)})`, width: u(X.te - 20) }}
              onClick={() => act.append()}>
              + Ajouter une branche ({nLegs}/{MAX_LEGS})
            </button>
          )}
        </div>
      )}
    </div>
  )
}

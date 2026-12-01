import type { ReactNode } from 'react'
import type { FlightResult, LegResult } from '../lib/calc'
import { fmtNum } from '../lib/format'
import { emptyLeg } from '../lib/flight'
import { MAX_LEGS, type Flight, type Leg } from '../lib/types'

interface Props {
  flight: Flight
  result: FlightResult
  onChange: (f: Flight) => void
}

function Field(p: {
  label: string
  value: string
  onChange: (v: string) => void
  unit?: string
  hint?: string
  wide?: boolean
  numeric?: boolean
}) {
  return (
    <label className={`field ${p.wide ? 'wide' : ''}`} title={p.hint}>
      <span className="lbl">{p.label}</span>
      <span className="inp">
        <input
          type="text"
          inputMode={p.numeric === false ? 'text' : 'decimal'}
          value={p.value}
          onChange={(e) => p.onChange(e.target.value)}
        />
        {p.unit && <span className="unit">{p.unit}</span>}
      </span>
    </label>
  )
}

function Area(p: { label: string; value: string; onChange: (v: string) => void; rows?: number; placeholder?: string }) {
  return (
    <label className="field area">
      <span className="lbl">{p.label}</span>
      <textarea
        rows={p.rows ?? 3}
        value={p.value}
        placeholder={p.placeholder}
        onChange={(e) => p.onChange(e.target.value)}
      />
    </label>
  )
}

function Card(p: { title: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="card">
      <header>
        <h2>{p.title}</h2>
        {p.actions}
      </header>
      {p.children}
    </section>
  )
}

function Readout({ r }: { r: LegResult | undefined }) {
  if (!r || !r.active) return <div className="readout muted">Renseigner RM et Dist.</div>
  const v = (x: number | null, unit = '') => (x == null ? '—' : `${fmtNum(x)}${unit}`)
  return (
    <div className="readout">
      <span>Cap <b>{v(r.heading, '°')}</b></span>
      <span>WCA <b>{r.wca == null ? '—' : `${r.wca > 0 ? '+' : ''}${r.wca}°`}</b></span>
      <span>GS <b>{v(r.gs, ' kt')}</b></span>
      <span>TSV <b>{v(r.tsv, "'")}</b></span>
      <span>TE <b>{v(r.te, "'")}</b></span>
      <span>Nm rest. <b>{v(r.nmRemaining)}</b></span>
    </div>
  )
}

export function FlightForm({ flight, result, onChange }: Props) {
  const set = <K extends keyof Flight>(k: K, v: Flight[K]) => onChange({ ...flight, [k]: v })
  const setLeg = (i: number, patch: Partial<Leg>) =>
    set(
      'legs',
      flight.legs.map((l, j) => (j === i ? { ...l, ...patch } : l)),
    )
  const addLeg = () => flight.legs.length < MAX_LEGS && set('legs', [...flight.legs, emptyLeg()])
  const removeLeg = (i: number) =>
    flight.legs.length > 1 &&
    set(
      'legs',
      flight.legs.filter((_, j) => j !== i),
    )

  const f = result.fuel
  const litres = f.litres == null ? '—' : `${Math.round(f.litres)} L`

  return (
    <>
      <Card title="Avion et carburant">
        <div className="grid">
          <Field label="TAS" unit="kt" value={flight.tas} onChange={(v) => set('tas', v)} />
          <Field label="Conso" unit="L/h" value={flight.fuelFlow} onChange={(v) => set('fuelFlow', v)} />
          <Field label="Alternative" unit="min" value={flight.altMin} onChange={(v) => set('altMin', v)} />
          <Field label="Réserve" unit="min" value={flight.reserveMin} onChange={(v) => set('reserveMin', v)} />
          <Field label="Extra" unit="min" value={flight.extraMin} onChange={(v) => set('extraMin', v)} />
          <Field label="Next" unit="min" value={flight.nextMin} onChange={(v) => set('nextMin', v)} />
        </div>
        <p className="note">+10 % sur le temps de trajet (Cont.), comme dans le tableur.</p>
      </Card>

      <Card title="Vent">
        <div className="grid">
          <Field
            label="Direction"
            unit="°"
            hint="D'où vient le vent, même référence que la RM (magnétique)."
            value={flight.windDir}
            onChange={(v) => set('windDir', v)}
          />
          <Field label="Vitesse" unit="kt" value={flight.windSpeed} onChange={(v) => set('windSpeed', v)} />
        </div>
        <p className="note">
          Direction d'où vient le vent, dans la même référence que la RM (magnétique). Vide = pas de vent.
          Un seul vent pour tout le vol.
        </p>
      </Card>

      <Card title="Départ">
        <div className="grid two">
          <Area
            label="Report"
            placeholder={'LFPN\n120.755'}
            value={flight.start.report}
            onChange={(v) => set('start', { ...flight.start, report: v })}
          />
          <Area
            label="Observations"
            value={flight.start.obs}
            onChange={(v) => set('start', { ...flight.start, obs: v })}
          />
        </div>
      </Card>

      {flight.legs.map((leg, i) => (
        <Card
          key={i}
          title={`Branche ${i + 1}`}
          actions={
            <button
              type="button"
              className="ghost"
              onClick={() => removeLeg(i)}
              disabled={flight.legs.length <= 1}
              title="Supprimer cette branche"
            >
              Supprimer
            </button>
          }
        >
          <div className="grid four">
            <Field label="Z vol" unit="ft" numeric={false} value={leg.zVol} onChange={(v) => setLeg(i, { zVol: v })} />
            <Field label="Z sécu" unit="ft" numeric={false} value={leg.zSecu} onChange={(v) => setLeg(i, { zSecu: v })} />
            <Field label="RM" unit="°" hint="Route magnétique" value={leg.rm} onChange={(v) => setLeg(i, { rm: v })} />
            <Field label="Dist." unit="Nm" value={leg.dist} onChange={(v) => setLeg(i, { dist: v })} />
          </div>
          <div className="grid two">
            <Area
              label={`Report (arrivée)`}
              placeholder={'Nom\n119.305'}
              value={leg.report}
              onChange={(v) => setLeg(i, { report: v })}
            />
            <Area label="Observations" value={leg.obs} onChange={(v) => setLeg(i, { obs: v })} />
          </div>
          <Readout r={result.legs[i]} />
        </Card>
      ))}

      <div className="add-row">
        <button type="button" onClick={addLeg} disabled={flight.legs.length >= MAX_LEGS}>
          + Ajouter une branche ({flight.legs.length}/{MAX_LEGS})
        </button>
      </div>

      <Card title="Résultats">
        <dl className="results">
          <dt>Distance totale</dt>
          <dd>{fmtNum(result.totalDist)} Nm</dd>
          <dt>Temps estimé (TE)</dt>
          <dd>{fmtNum(result.totalTe)} min</dd>
          <dt>Xmax</dt>
          <dd>{result.xmax == null ? '—' : `${fmtNum(result.xmax)}°`}</dd>
          <dt>Carburant</dt>
          <dd>
            <b>{litres}</b> ({fmtNum(f.totalMin)} min)
          </dd>
        </dl>
        <p className="note">
          Trip {fmtNum(f.tripMin)}' + Cont. {fmtNum(f.contMin, 2)}' + Alt {fmtNum(f.altMin)}' + Réserve{' '}
          {fmtNum(f.reserveMin)}' + Extra {fmtNum(f.extraMin)}' + Next {fmtNum(f.nextMin)}'
        </p>
        {result.warnings.length > 0 && (
          <ul className="warnings">
            {result.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        )}
      </Card>
    </>
  )
}

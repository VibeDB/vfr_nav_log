import { useEffect, useMemo, useRef, useState } from 'react'
import { FlightForm } from './components/FlightForm'
import { Sheet } from './components/Sheet'
import { computeFlight } from './lib/calc'
import { exampleFlight } from './lib/example'
import { newFlight } from './lib/flight'
import { loadFlight, parseFileContent, saveFlight, toFileContent } from './lib/storage'
import type { Flight } from './lib/types'

const isPristine = (f: Flight) => JSON.stringify(f) === JSON.stringify(newFlight())

function exportName(f: Flight): string {
  const first = (t: string) => t.split('\n')[0].trim().replace(/[^\w-]+/g, '_')
  const from = first(f.start.report)
  const to = first(f.legs[f.legs.length - 1]?.report ?? '')
  const base = [from, to].filter(Boolean).join('-')
  return `navlog${base ? '-' + base : ''}.json`
}

export default function App() {
  const [flight, setFlight] = useState<Flight>(() => loadFlight() ?? newFlight())
  const [twoUp, setTwoUp] = useState(false)
  const [status, setStatus] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const result = useMemo(() => computeFlight(flight), [flight])

  useEffect(() => saveFlight(flight), [flight])

  const confirmReplace = () =>
    isPristine(flight) || window.confirm('Remplacer le vol en cours ?')

  const onExample = () => {
    if (confirmReplace()) setFlight(exampleFlight())
  }
  const onNew = () => {
    if (!window.confirm('Effacer le vol en cours (avion et carburant conservés) ?')) return
    const n = newFlight()
    setFlight({
      ...n,
      tas: flight.tas,
      fuelFlow: flight.fuelFlow,
      altMin: flight.altMin,
      reserveMin: flight.reserveMin,
      extraMin: flight.extraMin,
      nextMin: flight.nextMin,
    })
  }
  const onExport = () => {
    const url = URL.createObjectURL(new Blob([toFileContent(flight)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = exportName(flight)
    a.click()
    URL.revokeObjectURL(url)
    setStatus('Vol exporté.')
  }
  const onImport = async (file: File | undefined) => {
    if (!file) return
    try {
      const f = parseFileContent(await file.text())
      if (confirmReplace()) {
        setFlight(f)
        setStatus(`Importé : ${file.name}`)
      }
    } catch {
      setStatus('Import impossible : fichier JSON invalide.')
    } finally {
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div className={`app ${twoUp ? 'two-up' : ''}`}>
      <div className="form-col screen-only">
        <header className="topbar">
          <h1>Log de nav VFR</h1>
          <div className="actions">
            <button type="button" className="primary" onClick={() => window.print()}>
              Imprimer
            </button>
            <button type="button" onClick={onExample}>Charger l'exemple</button>
            <button type="button" onClick={onNew}>Nouveau vol</button>
            <button type="button" onClick={onExport}>Exporter JSON</button>
            <button type="button" onClick={() => fileRef.current?.click()}>Importer JSON</button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => onImport(e.target.files?.[0])}
            />
          </div>
          <label className="check">
            <input type="checkbox" checked={twoUp} onChange={(e) => setTwoUp(e.target.checked)} />
            Imprimer 2 exemplaires côte à côte (à découper)
          </label>
          <p className="status" role="status">{status}</p>
        </header>

        <FlightForm flight={flight} result={result} onChange={setFlight} />

        <footer className="disclaimer">
          Aide à la préparation uniquement. Recouper systématiquement les valeurs avec l'E6B / la
          navigation à l'estime et valider avec ton instructeur. Les données restent dans ce
          navigateur.
        </footer>
      </div>

      <div className="print-root">
        <Sheet flight={flight} result={result} />
        <div className="copy2">
          <Sheet flight={flight} result={result} />
        </div>
      </div>
    </div>
  )
}

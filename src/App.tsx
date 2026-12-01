import { useEffect, useMemo, useRef, useState } from 'react';
import { Sheet, type SheetActions } from './components/Sheet';
import { paginateLegs, twoUpSheets, type TwoUpSide } from './lib/layout';
import { computeFlight } from './lib/calc';
import { exampleFlight } from './lib/example';
import {
  appendLeg,
  blankForm,
  insertLegAfter,
  newFlight,
  patchLeg,
  patchStart,
  removeLegAt,
} from './lib/flight';
import { overMax, sanitizeNumber } from './lib/input';
import type { SpeedUnit } from './lib/types';
import { setSpeedUnit, speedUnitLabel } from './lib/units';
import {
  loadFlight,
  parseFileContent,
  saveFlight,
  toFileContent,
} from './lib/storage';
import type { Flight } from './lib/types';

const isPristine = (f: Flight) =>
  JSON.stringify(f) === JSON.stringify(newFlight());

function exportName(f: Flight): string {
  const first = (t: string) =>
    t
      .split('\n')[0]
      .trim()
      .replace(/[^\w-]+/g, '_');
  const from = first(f.start.report);
  const to = first(f.legs[f.legs.length - 1]?.report ?? '');
  const base = [from, to].filter(Boolean).join('-');
  return `navlog${base ? '-' + base : ''}.json`;
}

function PrintHalf({
  side,
  flight,
  result,
}: {
  side: TwoUpSide;
  flight: Flight;
  result: ReturnType<typeof computeFlight>;
}) {
  if (side.kind === 'blank') {
    const blank = blankForm(side.bands);
    return (
      <Sheet
        flight={blank}
        result={computeFlight(blank)}
        slice={{ start: 0, count: side.bands, carry: null, footer: true }}
      />
    );
  }
  return <Sheet flight={flight} result={result} slice={side.page} />;
}

export default function App() {
  const [flight, setFlight] = useState<Flight>(
    () => loadFlight() ?? newFlight(),
  );
  const [twoUp, setTwoUp] = useState(false);
  const [status, setStatus] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const result = useMemo(() => computeFlight(flight), [flight]);

  useEffect(() => saveFlight(flight), [flight]);

  const actions = useMemo<SheetActions>(
    () => ({
      patchStart: (p) => setFlight((f) => patchStart(f, p)),
      patchLeg: (i, p) => setFlight((f) => patchLeg(f, i, p)),
      patchFlight: (p) => setFlight((f) => ({ ...f, ...p })),
      insertAfter: (i) => setFlight((f) => insertLegAfter(f, i)),
      remove: (i) => setFlight((f) => removeLegAt(f, i)),
      append: () => setFlight((f) => appendLeg(f)),
    }),
    [],
  );

  const confirmReplace = () =>
    isPristine(flight) || window.confirm('Remplacer le vol en cours ?');

  const onExample = () => {
    if (confirmReplace()) setFlight(exampleFlight());
  };
  const onNew = () => {
    if (
      !window.confirm(
        'Effacer le vol en cours (avion et carburant conservés) ?',
      )
    )
      return;
    setFlight({
      ...newFlight(),
      tas: flight.tas,
      speedUnit: flight.speedUnit,
      fuelFlow: flight.fuelFlow,
      contingencyPct: flight.contingencyPct,
      altMin: flight.altMin,
      reserveMin: flight.reserveMin,
      extraMin: flight.extraMin,
      nextMin: flight.nextMin,
    });
  };
  const onExport = () => {
    const url = URL.createObjectURL(
      new Blob([toFileContent(flight)], { type: 'application/json' }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = exportName(flight);
    a.click();
    URL.revokeObjectURL(url);
    setStatus('Vol exporté.');
  };
  const onImport = async (file: File | undefined) => {
    if (!file) return;
    try {
      const f = parseFileContent(await file.text());
      if (confirmReplace()) {
        setFlight(f);
        setStatus(`Importé : ${file.name}`);
      }
    } catch {
      setStatus('Import impossible : fichier JSON invalide.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className={`app ${twoUp ? 'two-up' : ''}`}>
      <header className="topbar screen-only">
        <div className="bar-row">
          <h1>Log de nav VFR</h1>
          <div className="actions">
            <button
              type="button"
              className="primary"
              onClick={() => window.print()}
            >
              Imprimer
            </button>
            <button type="button" onClick={onExample}>
              Charger l'exemple
            </button>
            <button type="button" onClick={onNew}>
              Nouveau vol
            </button>
            <button type="button" onClick={onExport}>
              Exporter JSON
            </button>
            <button type="button" onClick={() => fileRef.current?.click()}>
              Importer JSON
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => onImport(e.target.files?.[0])}
            />
          </div>
        </div>

        <div className="bar-row settings">
          <label>
            TAS
            <input
              type="text"
              inputMode="decimal"
              value={flight.tas}
              onChange={(e) =>
                setFlight({ ...flight, tas: sanitizeNumber(e.target.value) })
              }
            />
            {speedUnitLabel(flight.speedUnit)}
          </label>
          <label>
            Unité TAS
            <select
              aria-label="Unité de la TAS"
              value={flight.speedUnit}
              onChange={(e) =>
                setFlight(setSpeedUnit(flight, e.target.value as SpeedUnit))
              }
            >
              <option value="kt">kt</option>
              <option value="kmh">km/h</option>
            </select>
          </label>
          <label>
            Conso
            <input
              type="text"
              inputMode="decimal"
              value={flight.fuelFlow}
              onChange={(e) =>
                setFlight({
                  ...flight,
                  fuelFlow: sanitizeNumber(e.target.value),
                })
              }
            />
            L/h
          </label>
          <label>
            Cont.
            <input
              type="text"
              inputMode="decimal"
              aria-label="Contingence (%)"
              value={flight.contingencyPct}
              className={
                overMax(flight.contingencyPct, 100) ? 'invalid' : undefined
              }
              onChange={(e) =>
                setFlight({
                  ...flight,
                  contingencyPct: sanitizeNumber(e.target.value),
                })
              }
            />
            %
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={twoUp}
              onChange={(e) => setTwoUp(e.target.checked)}
            />
            Imprimer 2 exemplaires côte à côte (à découper)
          </label>
        </div>

        <p className="hint">
          Cliquer dans une case de la feuille pour la modifier. Tab / Entrée :
          case suivante · Échap : quitter. Cases calculées (cap, Nm rest., TSV,
          TE, totaux, Xmax, Trip, Cont., Sum) en lecture seule. Vent : direction
          d'où il vient, même référence que la RM (magnétique) ; vitesse
          toujours en kt ; vide = pas de vent. Unité de la TAS : kt ou km/h (1
          kt = 1.852 km/h) ; changer l'unité convertit la TAS déjà saisie, pas
          le vent. Cont. = le pourcentage saisi (0–100, défaut 10) du temps de
          trajet.
        </p>
        <p className="status" role="status">
          {status}
        </p>
        {result.warnings.length > 0 && (
          <ul className="warnings">
            {result.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        )}
      </header>

      <div className="print-root">
        <div className="screen-sheet">
          <Sheet flight={flight} result={result} actions={actions} />
        </div>
        <div className="print-pages">
          {(twoUp
            ? twoUpSheets(paginateLegs(flight.legs.length))
            : paginateLegs(flight.legs.length).map((page) => ({
                left: { kind: 'log' as const, page },
                right: null,
              }))
          ).map((sheet, i, sheets) => (
            <div
              className={`print-page${i === sheets.length - 1 ? ' last' : ''}`}
              key={i}
            >
              <PrintHalf side={sheet.left} flight={flight} result={result} />
              {sheet.right && (
                <PrintHalf side={sheet.right} flight={flight} result={result} />
              )}
            </div>
          ))}
        </div>
      </div>

      <footer className="disclaimer screen-only">
        Aide à la préparation uniquement. Recouper systématiquement les valeurs
        avec l'E6B / la navigation à l'estime et valider avec ton instructeur.
        Les données restent dans ce navigateur.
      </footer>
    </div>
  );
}

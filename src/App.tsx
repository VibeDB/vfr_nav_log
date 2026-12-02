import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type InputHTMLAttributes,
} from 'react';
import { insertIndexFromElement, legStop, moveFocus } from './lib/tabOrder';
import { LanguageProvider, LanguageSwitch } from './components/I18n';
import { RoutePlot } from './components/RoutePlot';
import { Sheet, type SheetActions } from './components/Sheet';
import { paginateLegs, twoUpSheets, type TwoUpSide } from './lib/layout';
import { computeFlight } from './lib/calc';
import {
  emptyHistory,
  editingTextField,
  historyShortcut,
  record,
  redo as redoHistory,
  sameFlight,
  undo as undoHistory,
  type History,
} from './lib/history';
import {
  dictionaries,
  formatMsg,
  formatWarning,
  loadLang,
  saveLang,
  type Lang,
} from './lib/i18n';
import {
  addLegBelow,
  blankForm,
  newFlight,
  patchLeg,
  patchStart,
  removeLegAt,
} from './lib/flight';
import type { Flight } from './lib/types';
import { overMax, sanitizeNumber } from './lib/input';
import type { FuelUnit, SpeedUnit } from './lib/types';
import { setFuelUnit, setSpeedUnit } from './lib/units';
import {
  loadFlight,
  parseFileContent,
  saveFlight,
  toFileContent,
} from './lib/storage';
import { APP_VERSION } from './lib/version';

const isPristine = (f: Flight) =>
  JSON.stringify(f) === JSON.stringify(newFlight());

function CommitText({
  value,
  onCommit,
  ...rest
}: {
  value: string;
  onCommit: (v: string) => void;
} & Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'value' | 'defaultValue' | 'onChange' | 'onBlur'
>) {
  return (
    <input
      {...rest}
      key={value}
      defaultValue={value}
      onBlur={(e) => {
        const next = sanitizeNumber(e.currentTarget.value);
        if (next !== value) onCommit(next);
      }}
    />
  );
}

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

interface Editor {
  flight: Flight;
  history: History<Flight>;
}

export default function App() {
  const [editor, setEditor] = useState<Editor>(() => ({
    flight: loadFlight() ?? newFlight(),
    history: emptyHistory(),
  }));
  const flight = editor.flight;
  const [lang, setLang] = useState<Lang>(loadLang);
  const m = dictionaries[lang];
  const [status, setStatus] = useState('');
  const [plotOpen, setPlotOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const currentLeg = useRef<number | null>(null);
  const pendingFocus = useRef<number | null>(null);
  const tasId = useId();
  const flowId = useId();
  const contId = useId();
  const result = useMemo(() => computeFlight(flight), [flight]);

  useEffect(() => saveFlight(flight), [flight]);
  useEffect(() => {
    saveLang(lang);
    document.documentElement.lang = lang;
    document.title = m.title;
  }, [lang, m.title]);

  useEffect(() => {
    const onFocus = (e: FocusEvent) => {
      const t = e.target;
      if (!(t instanceof HTMLElement) || !t.closest('.app')) return;
      // The button under the sheet takes focus on click. Keep the row it came from.
      if (t.closest('.add-band')) return;
      currentLeg.current = insertIndexFromElement(t);
    };
    document.addEventListener('focusin', onFocus);
    return () => document.removeEventListener('focusin', onFocus);
  }, []);

  useEffect(() => {
    const index = pendingFocus.current;
    if (index == null) return;
    pendingFocus.current = null;
    document
      .querySelector<HTMLElement>(
        `.screen-sheet [data-tab="${legStop(index, 'zVol')}"]`,
      )
      ?.focus();
  }, [flight.legs.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || e.altKey || e.ctrlKey || e.metaKey) return;
      const active = document.activeElement;
      if (!(active instanceof HTMLElement)) return;
      if (!active.closest('.app')) return;
      if (!active.closest('[data-tab]') && !active.dataset.tabAfter) return;
      if (!moveFocus(e.shiftKey ? -1 : 1)) return;
      e.preventDefault();
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, []);

  const commit = useCallback((update: (f: Flight) => Flight) => {
    setEditor((ed) => {
      const after = update(ed.flight);
      const history = record(ed.history, ed.flight, after, sameFlight);
      if (history === ed.history) return ed;
      return { flight: after, history };
    });
  }, []);

  const onUndo = useCallback(() => {
    setEditor((ed) => {
      const step = undoHistory(ed.history, ed.flight);
      if (!step) return ed;
      return { flight: step.value, history: step.history };
    });
  }, []);

  const onRedo = useCallback(() => {
    setEditor((ed) => {
      const step = redoHistory(ed.history, ed.flight);
      if (!step) return ed;
      return { flight: step.value, history: step.history };
    });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const action = historyShortcut(e);
      if (!action) return;
      if (editingTextField(e.target)) return;
      e.preventDefault();
      if (action === 'undo') onUndo();
      else onRedo();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onUndo, onRedo]);

  const placeLeg = useCallback(
    (after: number | null) => {
      commit((f) => {
        const next = addLegBelow(f, after);
        pendingFocus.current = next.index;
        return next.flight;
      });
    },
    [commit],
  );

  const actions = useMemo<SheetActions>(
    () => ({
      patchStart: (p) => commit((f) => patchStart(f, p)),
      patchLeg: (i, p) => commit((f) => patchLeg(f, i, p)),
      patchFlight: (p) => commit((f) => ({ ...f, ...p })),
      insertAfter: (i) => placeLeg(i),
      remove: (i) => commit((f) => removeLegAt(f, i)),
      append: () => placeLeg(currentLeg.current),
    }),
    [commit, placeLeg],
  );

  const confirmReplace = () =>
    isPristine(flight) || window.confirm(m.confirmReplace);

  const onNew = () => {
    if (!window.confirm(m.confirmNew)) return;
    commit((f) => ({
      ...newFlight(),
      tas: f.tas,
      speedUnit: f.speedUnit,
      fuelFlow: f.fuelFlow,
      fuelUnit: f.fuelUnit,
      contingencyPct: f.contingencyPct,
      altMin: f.altMin,
      reserveMin: f.reserveMin,
      extraMin: f.extraMin,
      nextMin: f.nextMin,
    }));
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
    setStatus(m.exported);
  };
  const onImport = async (file: File | undefined) => {
    if (!file) return;
    try {
      const f = parseFileContent(await file.text());
      if (confirmReplace()) {
        commit(() => f);
        setStatus(formatMsg(m.imported, { name: file.name }));
      }
    } catch {
      setStatus(m.importError);
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <LanguageProvider lang={lang}>
      <div className="app">
        <p className="print-version">v{APP_VERSION}</p>
        <div className="workspace">
          <div className="sheet-head screen-only">
            <h1>
              <img
                className="app-logo"
                src={`${import.meta.env.BASE_URL}icons/icon-128.png`}
                alt=""
                width={64}
                height={64}
              />
              {m.title}
            </h1>
            <p className="status" role="status">
              {status}
            </p>
            {result.warnings.length > 0 && (
              <ul className="warnings">
                {result.warnings.map((w, i) => (
                  <li key={i}>{formatWarning(m, w)}</li>
                ))}
              </ul>
            )}
          </div>
          <aside className="sidebar screen-only" aria-label={m.sidebarLabel}>
            <section>
              <h2>{m.sectionAircraft}</h2>
              <div className="side-fields">
                <label htmlFor={tasId}>{m.tas}</label>
                <CommitText
                  id={tasId}
                  inputMode="decimal"
                  data-tab="top:tas"
                  value={flight.tas}
                  onCommit={(tas) => commit((f) => ({ ...f, tas }))}
                />
                <select
                  aria-label={m.tasUnitLabel}
                  data-tab="top:unit"
                  value={flight.speedUnit}
                  onChange={(e) =>
                    commit((f) => setSpeedUnit(f, e.target.value as SpeedUnit))
                  }
                >
                  <option value="kmh">km/h</option>
                  <option value="kt">kt</option>
                </select>
                <label htmlFor={flowId}>{m.flow}</label>
                <CommitText
                  id={flowId}
                  inputMode="decimal"
                  data-tab="top:flow"
                  value={flight.fuelFlow}
                  onCommit={(fuelFlow) => commit((f) => ({ ...f, fuelFlow }))}
                />
                <select
                  aria-label={m.flowUnitLabel}
                  data-tab="top:flowUnit"
                  value={flight.fuelUnit}
                  onChange={(e) =>
                    commit((f) => setFuelUnit(f, e.target.value as FuelUnit))
                  }
                >
                  <option value="lh">L/h</option>
                  <option value="gph">G/h</option>
                </select>
                <label htmlFor={contId}>{m.cont}</label>
                <CommitText
                  id={contId}
                  inputMode="decimal"
                  aria-label={m.contLabel}
                  data-tab="top:contingency"
                  value={flight.contingencyPct}
                  className={
                    overMax(flight.contingencyPct, 100) ? 'invalid' : undefined
                  }
                  onCommit={(contingencyPct) =>
                    commit((f) => ({ ...f, contingencyPct }))
                  }
                />
                <span className="side-unit">%</span>
              </div>
            </section>

            <section>
              <h2>{m.sectionRoute}</h2>
              <button type="button" tabIndex={-1} onClick={onNew}>
                {m.newFlight}
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={() => fileRef.current?.click()}
              >
                {m.importJson}
              </button>
              <button type="button" tabIndex={-1} onClick={onExport}>
                {m.exportJson}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                hidden
                onChange={(e) => onImport(e.target.files?.[0])}
              />
            </section>

            <section>
              <h2>{m.sectionNavlog}</h2>
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setPlotOpen(true)}
              >
                {m.routePlot}
              </button>
              <button
                type="button"
                className="primary"
                tabIndex={-1}
                onClick={() => window.print()}
              >
                {m.print}
              </button>
            </section>

            <div className="sidebar-foot">
              <LanguageSwitch lang={lang} onChange={setLang} />
              <div className="version-row">
                <a
                  className="x-link"
                  href="https://x.com/mx_ld_ld"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={m.xLink}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </a>
                <p className="app-version">v{APP_VERSION}</p>
              </div>
            </div>
          </aside>

          <div className="stage">
            <div className="print-root">
              <div className="screen-sheet">
                <Sheet flight={flight} result={result} actions={actions} />
              </div>
              <div className="print-pages">
                {twoUpSheets(paginateLegs(flight.legs.length)).map(
                  (sheet, i, sheets) => (
                    <div
                      className={`print-page${i === sheets.length - 1 ? ' last' : ''}`}
                      key={i}
                    >
                      <PrintHalf
                        side={sheet.left}
                        flight={flight}
                        result={result}
                      />
                      <PrintHalf
                        side={sheet.right}
                        flight={flight}
                        result={result}
                      />
                    </div>
                  ),
                )}
              </div>
            </div>

            <footer className="disclaimer screen-only">{m.disclaimer}</footer>
          </div>
        </div>
        {plotOpen && (
          <RoutePlot
            flight={flight}
            result={result}
            onClose={() => setPlotOpen(false)}
          />
        )}
      </div>
    </LanguageProvider>
  );
}

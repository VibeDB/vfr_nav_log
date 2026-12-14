/**
 * A cell of the sheet that can be edited in place.
 *
 * At rest it renders exactly what is printed (`display`), in a focusable div.
 * Focusing it (click, Tab, Enter from the previous cell) swaps in an
 * <input>/<textarea> at the same position with the same typography. Because
 * the print output only ever contains the static div, printing is unaffected
 * by the editing UI.
 *
 *  - Tab / Shift+Tab and Enter follow the edit order in `tabOrder.ts`
 *    (multi-line cells: Ctrl/Cmd+Enter; plain Enter = new line)
 *  - Escape: leave the cell
 */
import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { sanitizeNumber } from '../lib/input';
import {
  classifyLine,
  controlledLine,
  reportLineClass,
  type LineKind,
} from '../lib/lines';
import { moveFocus } from '../lib/tabOrder';
import { pos } from './pos';

function stepFocus(dir: 1 | -1, el: HTMLElement) {
  if (!moveFocus(dir)) el.blur();
}

export interface EditCellProps {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Class for the static (= printed) rendering. */
  cls?: string;
  /** Class for the editor; defaults to `cls`. */
  editCls?: string;
  value: string;
  onChange: (v: string) => void;
  /** What is printed when the cell is not being edited. */
  display: ReactNode;
  kind?: 'text' | 'num' | 'multi';
  /** Accessible name + tooltip. */
  label: string;
  /** Shown (screen only) on hover when the multi-line cell is empty. */
  hint?: string;
  /** Colour of each line while a multi-line cell is being edited. */
  lineKind?: (line: string, index: number) => LineKind;
  /** Colour the first line and frequencies blue. Report only, when controlled. */
  markControlled?: boolean;
  invalid?: boolean;
  /** Place in the edit tab order. Omitted on the printed copy. */
  tabKey?: string;
  /** Render the static cell only (second printed copy). */
  readOnly?: boolean;
}

export function EditCell(p: EditCellProps) {
  const [editing, setEditing] = useState(false);
  const style = pos(p.x, p.y, p.w, p.h);
  const kind = p.kind ?? 'text';

  if (p.readOnly) {
    return (
      <div className={`c ${p.cls ?? ''}`} style={style}>
        {p.display}
      </div>
    );
  }

  if (!editing) {
    return (
      <div
        className={`c editable ${p.cls ?? ''} ${p.invalid ? 'invalid' : ''}`}
        style={style}
        data-cell=""
        data-tab={p.tabKey}
        data-hint={p.hint}
        tabIndex={0}
        role="textbox"
        aria-label={p.label}
        title={p.label}
        onFocus={() => setEditing(true)}
      >
        {p.display}
      </div>
    );
  }

  const className = `c edit ${p.editCls ?? p.cls ?? ''} ${p.invalid ? 'invalid' : ''}`;
  const done = () => setEditing(false);
  const commit = (raw: string) => {
    const v = kind === 'num' ? sanitizeNumber(raw) : raw;
    if (v !== p.value) p.onChange(v);
  };

  if (kind === 'multi' && (p.cls === 'report' || p.cls === 'obs')) {
    return (
      <WysiwygEdit
        mode={p.cls}
        className={className}
        style={style}
        tabKey={p.tabKey}
        label={p.label}
        value={p.value}
        isAirfield={p.lineKind?.('X', 0) === 'airfield'}
        isControlled={p.markControlled === true}
        commit={commit}
        done={done}
      />
    );
  }

  if (kind === 'multi') {
    return (
      <MultiEdit
        className={className}
        style={style}
        tabKey={p.tabKey}
        label={p.label}
        value={p.value}
        lineKind={p.lineKind}
        markControlled={p.markControlled}
        commit={commit}
        done={done}
      />
    );
  }

  return (
    <input
      className={className}
      style={style}
      data-cell=""
      data-tab={p.tabKey}
      aria-label={p.label}
      type="text"
      inputMode={kind === 'num' ? 'decimal' : 'text'}
      defaultValue={p.value}
      autoFocus
      autoComplete="off"
      spellCheck={false}
      onFocus={(e) => e.currentTarget.select()}
      onInput={(e) => {
        if (kind !== 'num') return;
        const next = sanitizeNumber(e.currentTarget.value);
        if (next !== e.currentTarget.value) e.currentTarget.value = next;
      }}
      onBlur={(e) => {
        commit(e.currentTarget.value);
        done();
      }}
      onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          stepFocus(e.shiftKey ? -1 : 1, e.currentTarget);
        } else if (e.key === 'Escape') e.currentTarget.blur();
      }}
    />
  );
}

function startingLines(value: string, mode: 'report' | 'obs'): string[] {
  if (mode === 'report') {
    const lines = value
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    return lines.length > 0 ? lines : [''];
  }
  const lines = value.split('\n');
  return lines.length > 0 ? lines : [''];
}

function lineClass(
  text: string,
  index: number,
  mode: 'report' | 'obs',
  isAirfield: boolean,
  isControlled: boolean,
): string {
  if (mode === 'obs') {
    return classifyLine(text) === 'freq' ? 'obs-line freq' : 'obs-line';
  }
  return reportLineClass(text, index, { isAirfield, isControlled });
}

function readLines(root: HTMLElement): string[] {
  const divs = [...root.children].filter(
    (el): el is HTMLElement =>
      el instanceof HTMLElement && el.tagName === 'DIV',
  );
  if (divs.length === 0) {
    const text = (root.innerText ?? '').replace(/\u00a0/g, ' ');
    return text === '' ? [''] : text.split('\n');
  }
  return divs.map((el) => (el.textContent ?? '').replace(/\u00a0/g, ' '));
}

function writeLines(
  root: HTMLElement,
  lines: string[],
  classFor: (text: string, index: number) => string,
) {
  root.replaceChildren(
    ...lines.map((text, i) => {
      const div = document.createElement('div');
      div.className = classFor(text, i);
      if (text === '') div.appendChild(document.createElement('br'));
      else div.textContent = text;
      return div;
    }),
  );
}

function structureOk(root: HTMLElement, lines: string[]): boolean {
  const divs = [...root.children];
  if (divs.length !== lines.length) return false;
  return divs.every((el, i) => {
    if (!(el instanceof HTMLElement) || el.tagName !== 'DIV') return false;
    if ([...el.children].some((child) => child.tagName !== 'BR')) return false;
    return (el.textContent ?? '').replace(/\u00a0/g, ' ') === lines[i];
  });
}

function placeCaretAtEnd(root: HTMLElement) {
  const sel = getSelection();
  if (!sel) return;
  const range = document.createRange();
  range.selectNodeContents(root);
  range.collapse(false);
  sel.removeAllRanges();
  sel.addRange(range);
}

/** Report and Observations editor. Same markup and type as the cell at rest. */
function WysiwygEdit({
  mode,
  className,
  style,
  tabKey,
  label,
  value,
  isAirfield,
  isControlled,
  commit,
  done,
}: {
  mode: 'report' | 'obs';
  className: string;
  style: CSSProperties;
  tabKey?: string;
  label: string;
  value: string;
  isAirfield: boolean;
  isControlled: boolean;
  commit: (raw: string) => void;
  done: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const linesRef = useRef(startingLines(value, mode));
  const opened = useRef(false);
  const classFor = (text: string, index: number) =>
    lineClass(text, index, mode, isAirfield, isControlled);

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const want = linesRef.current;
    if (!structureOk(root, want)) {
      const focused = document.activeElement === root;
      writeLines(root, want, classFor);
      if (!opened.current || focused) {
        opened.current = true;
        root.focus();
        placeCaretAtEnd(root);
      }
    } else {
      [...root.children].forEach((el, i) => {
        if (el instanceof HTMLElement)
          el.className = classFor(want[i] ?? '', i);
      });
    }
  });

  const stored = () => {
    const lines = linesRef.current;
    if (mode === 'report') {
      return lines
        .map((l) => l.trim())
        .filter(Boolean)
        .join('\n');
    }
    return lines.length === 1 && lines[0] === '' ? '' : lines.join('\n');
  };

  return (
    <div
      ref={ref}
      className={className}
      style={style}
      contentEditable
      suppressContentEditableWarning
      role="textbox"
      aria-multiline="true"
      aria-label={label}
      data-cell=""
      data-tab={tabKey}
      spellCheck={false}
      onInput={() => {
        const root = ref.current;
        if (!root) return;
        let lines = readLines(root).flatMap((l) => l.split('\n'));
        if (lines.length === 0) lines = [''];
        linesRef.current = lines;
        if (!structureOk(root, lines)) writeLines(root, lines, classFor);
        else {
          [...root.children].forEach((el, i) => {
            if (el instanceof HTMLElement) {
              el.className = classFor(lines[i] ?? '', i);
            }
          });
        }
      }}
      onBlur={() => {
        commit(stored());
        done();
      }}
      onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
        if (
          (e.ctrlKey || e.metaKey) &&
          ['b', 'i', 'u'].includes(e.key.toLowerCase())
        ) {
          e.preventDefault();
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          e.currentTarget.blur();
        } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
          e.preventDefault();
          stepFocus(e.shiftKey ? -1 : 1, e.currentTarget);
        }
      }}
    />
  );
}

function MultiEdit({
  className,
  style,
  tabKey,
  label,
  value,
  lineKind,
  markControlled,
  commit,
  done,
}: {
  className: string;
  style: CSSProperties;
  tabKey?: string;
  label: string;
  value: string;
  lineKind?: (line: string, index: number) => LineKind;
  markControlled?: boolean;
  commit: (raw: string) => void;
  done: () => void;
}) {
  const [text, setText] = useState(value);
  const lines = text.split('\n');
  return (
    <div className={`${className} edit-stack`} style={style} data-tab={tabKey}>
      <div className="edit-mirror" aria-hidden>
        {lines.map((line, i) => {
          const kind = lineKind?.(line, i) ?? 'text';
          const controlled = controlledLine(kind, i, markControlled === true)
            ? ' controlled'
            : '';
          return (
            <span key={i} className={`mk mk-${kind}${controlled}`}>
              {line}
              {i < lines.length - 1 ? '\n' : null}
            </span>
          );
        })}
      </div>
      <textarea
        className="edit-field"
        data-cell=""
        data-tab={tabKey}
        aria-label={label}
        defaultValue={value}
        autoFocus
        spellCheck={false}
        onFocus={(e) =>
          e.currentTarget.setSelectionRange(value.length, value.length)
        }
        onInput={(e) => setText(e.currentTarget.value)}
        onBlur={(e) => {
          commit(e.currentTarget.value);
          done();
        }}
        onKeyDown={(e: KeyboardEvent<HTMLTextAreaElement>) => {
          if (e.key === 'Escape') e.currentTarget.blur();
          else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            stepFocus(e.shiftKey ? -1 : 1, e.currentTarget);
          }
        }}
      />
    </div>
  );
}

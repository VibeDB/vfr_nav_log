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
import { useState, type KeyboardEvent, type ReactNode } from 'react';
import { sanitizeNumber } from '../lib/input';
import type { LineKind } from '../lib/lines';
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

  if (kind === 'multi') {
    const lines = p.value.split('\n');
    return (
      <div
        className={`${className} edit-stack`}
        style={style}
        data-tab={p.tabKey}
      >
        <div className="edit-mirror" aria-hidden>
          {lines.map((line, i) => (
            <span
              key={i}
              className={`mk mk-${p.lineKind?.(line, i) ?? 'text'}`}
            >
              {line}
              {i < lines.length - 1 ? '\n' : null}
            </span>
          ))}
        </div>
        <textarea
          className="edit-field"
          data-cell=""
          data-tab={p.tabKey}
          aria-label={p.label}
          value={p.value}
          autoFocus
          spellCheck={false}
          onFocus={(e) =>
            e.currentTarget.setSelectionRange(p.value.length, p.value.length)
          }
          onChange={(e) => p.onChange(e.target.value)}
          onBlur={done}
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

  return (
    <input
      className={className}
      style={style}
      data-cell=""
      data-tab={p.tabKey}
      aria-label={p.label}
      type="text"
      inputMode={kind === 'num' ? 'decimal' : 'text'}
      value={p.value}
      autoFocus
      autoComplete="off"
      spellCheck={false}
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) =>
        p.onChange(
          kind === 'num' ? sanitizeNumber(e.target.value) : e.target.value,
        )
      }
      onBlur={done}
      onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          stepFocus(e.shiftKey ? -1 : 1, e.currentTarget);
        } else if (e.key === 'Escape') e.currentTarget.blur();
      }}
    />
  );
}

import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import App from '../src/App';
import { exampleFlight } from '../src/lib/example';
import {
  addLegBelow,
  newFlight,
  removeLegAt,
  reorderLeg,
} from '../src/lib/flight';
import {
  HISTORY_LIMIT,
  editingTextField,
  emptyHistory,
  historyShortcut,
  record,
  redo,
  sameFlight,
  undo,
  type History,
} from '../src/lib/history';
import type { Flight } from '../src/lib/types';

const roundTrip = (before: Flight, after: Flight) => {
  const h = record(emptyHistory<Flight>(), before, after, sameFlight);
  expect(h.past).toHaveLength(1);
  const back = undo(h, after);
  expect(back).not.toBeNull();
  expect(back!.value).toEqual(before);
  const forward = redo(back!.history, back!.value);
  expect(forward).not.toBeNull();
  expect(forward!.value).toEqual(after);
  return h;
};

describe('edit history', () => {
  it('treats a field edit as one step from the value before focus to the blur', () => {
    const before = exampleFlight();
    const committed = { ...before, comments: 'ab' };
    const once = record(emptyHistory<Flight>(), before, committed, sameFlight);
    expect(once.past).toHaveLength(1);
    expect(once.past[0].comments).toBe('');
    expect(record(once, committed, committed, sameFlight)).toBe(once);
    expect(undo(once, committed)!.value.comments).toBe('');
  });

  it('undoes and redoes an inserted leg, an appended leg, and a deleted leg', () => {
    const f = exampleFlight();
    roundTrip(f, addLegBelow(f, 0).flight);
    roundTrip(f, addLegBelow(f, null).flight);
    roundTrip(f, removeLegAt(f, 1));
  });

  it('undoes and redoes a reordered leg', () => {
    const f = exampleFlight();
    const moved = reorderLeg(f, 0, 2);
    expect(moved.legs[2].report).toBe(f.legs[0].report);
    roundTrip(f, moved);
  });

  it('undoes and redoes New flight and Import', () => {
    const f = exampleFlight();
    const fresh = {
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
    };
    roundTrip(f, fresh);
    roundTrip(newFlight(), f);
  });

  it('undoes and redoes an aircraft value', () => {
    const f = exampleFlight();
    roundTrip(f, { ...f, tas: '120' });
    roundTrip(f, { ...f, fuelFlow: '40', fuelUnit: 'gph' });
  });

  it('keeps only the last 15 steps', () => {
    let flight = exampleFlight();
    let h = emptyHistory<Flight>();
    for (let i = 0; i < HISTORY_LIMIT + 1; i += 1) {
      const next = { ...flight, comments: String(i) };
      h = record(h, flight, next, sameFlight);
      flight = next;
    }
    expect(h.past).toHaveLength(HISTORY_LIMIT);
    expect(h.past[0].comments).toBe('0');
    let steps = 0;
    let current: Flight = flight;
    let cursor: History<Flight> | null = h;
    while (cursor && cursor.past.length > 0) {
      const step: { history: History<Flight>; value: Flight } = undo(
        cursor,
        current,
      )!;
      current = step.value;
      cursor = step.history;
      steps += 1;
    }
    expect(steps).toBe(HISTORY_LIMIT);
    expect(current.comments).toBe('0');
  });

  it('clears the redo stack when a new action is recorded', () => {
    const f = exampleFlight();
    const edited = { ...f, tas: '100' };
    const h = record(emptyHistory<Flight>(), f, edited, sameFlight);
    const back = undo(h, edited)!;
    expect(back.history.future).toHaveLength(1);
    const again = record(
      back.history,
      back.value,
      { ...back.value, tas: '90' },
      sameFlight,
    );
    expect(again.future).toEqual([]);
    expect(redo(again, { ...back.value, tas: '90' })).toBeNull();
  });

  it('maps the shortcuts and leaves a focused text field alone', () => {
    expect(
      historyShortcut({
        key: 'z',
        ctrlKey: true,
        metaKey: false,
        shiftKey: false,
        altKey: false,
      }),
    ).toBe('undo');
    expect(
      historyShortcut({
        key: 'z',
        ctrlKey: false,
        metaKey: true,
        shiftKey: true,
        altKey: false,
      }),
    ).toBe('redo');
    expect(
      historyShortcut({
        key: 'y',
        ctrlKey: true,
        metaKey: false,
        shiftKey: false,
        altKey: false,
      }),
    ).toBe('redo');
    expect(
      historyShortcut({
        key: 'y',
        ctrlKey: false,
        metaKey: true,
        shiftKey: false,
        altKey: false,
      }),
    ).toBeNull();
    expect(editingTextField({ tagName: 'textarea', type: '' })).toBe(true);
    expect(editingTextField({ tagName: 'input', type: 'text' })).toBe(true);
    expect(editingTextField({ tagName: 'input', type: 'checkbox' })).toBe(
      false,
    );
    expect(editingTextField({ tagName: 'button', type: 'button' })).toBe(false);
  });

  it('renders Annuler and Rétablir in the screen sidebar, disabled at the start', () => {
    const html = renderToStaticMarkup(createElement(App));
    expect(html).toContain('class="sidebar screen-only"');
    expect(html).toContain('aria-label="Annuler" disabled=""');
    expect(html).toContain('aria-label="Rétablir" disabled=""');
  });
});

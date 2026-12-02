/** In-memory edit history. Not stored; a reload starts empty. */

export const HISTORY_LIMIT = 15;

export interface History<T> {
  past: T[];
  future: T[];
}

export const emptyHistory = <T>(): History<T> => ({ past: [], future: [] });

const clone = <T>(v: T): T => structuredClone(v);

/** Push `before` when `after` differs. A new step clears redo. */
export function record<T>(
  h: History<T>,
  before: T,
  after: T,
  same: (a: T, b: T) => boolean,
): History<T> {
  if (same(before, after)) return h;
  const past = [...h.past, clone(before)].slice(-HISTORY_LIMIT);
  return { past, future: [] };
}

export function undo<T>(
  h: History<T>,
  current: T,
): { history: History<T>; value: T } | null {
  if (h.past.length === 0) return null;
  const value = h.past[h.past.length - 1];
  return {
    value: clone(value),
    history: {
      past: h.past.slice(0, -1),
      future: [clone(current), ...h.future].slice(0, HISTORY_LIMIT),
    },
  };
}

export function redo<T>(
  h: History<T>,
  current: T,
): { history: History<T>; value: T } | null {
  if (h.future.length === 0) return null;
  const value = h.future[0];
  return {
    value: clone(value),
    history: {
      past: [...h.past, clone(current)].slice(-HISTORY_LIMIT),
      future: h.future.slice(1),
    },
  };
}

export function sameFlight(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Ctrl/Cmd+Z undoes. Ctrl/Cmd+Shift+Z and Ctrl+Y redo. */
export function historyShortcut(e: {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}): 'undo' | 'redo' | null {
  if (e.altKey) return null;
  const key = e.key.toLowerCase();
  if (!(e.ctrlKey || e.metaKey)) return null;
  if (key === 'z') return e.shiftKey ? 'redo' : 'undo';
  if (key === 'y' && e.ctrlKey && !e.metaKey && !e.shiftKey) return 'redo';
  return null;
}

/** A text field keeps the browser's own undo while it is focused. */
export function editingTextField(el: unknown): boolean {
  if (!el || typeof el !== 'object') return false;
  const node = el as { tagName?: unknown; type?: unknown };
  if (typeof node.tagName !== 'string') return false;
  const tag = node.tagName.toUpperCase();
  if (tag === 'TEXTAREA') return true;
  if (tag !== 'INPUT') return false;
  const type = typeof node.type === 'string' ? node.type.toLowerCase() : 'text';
  return type === 'text' || type === 'search' || type === '';
}

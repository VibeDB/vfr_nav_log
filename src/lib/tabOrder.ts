/**
 * Keyboard order for the edit view.
 *
 * The aircraft fields come first (TAS, its unit, fuel flow, its unit, contingency).
 * Sidebar buttons, the language flags, AD, and the row
 * + / × / add-leg controls are mouse-only. Then each leg's Z vol, Z sécu, Dist
 * and RM, every TSV, every Report, every Observations cell, the two Bloc
 * boxes, wind direction and speed, the fuel minute inputs, and Commentaires.
 * Shift+Tab walks this list backward. Stops that are not on screen (an
 * inactive TSV) are skipped.
 */

export const TOP_STOPS = [
  'top:tas',
  'top:unit',
  'top:flow',
  'top:flowUnit',
  'top:contingency',
] as const;

const LEG_FIELDS = ['zVol', 'zSecu', 'dist', 'rm'] as const;
const FUEL_STOPS = [
  'fuel:alt',
  'fuel:reserve',
  'fuel:extra',
  'fuel:next',
] as const;

export const legStop = (
  index: number,
  field: (typeof LEG_FIELDS)[number] | 'tsv',
) => `leg:${index}:${field}`;

export const wpStop = (id: number | 'start', field: 'report' | 'obs') =>
  `wp:${id}:${field}`;

/** Leg a tab stop belongs to. Departure and the chrome are not a leg row. */
export function legIndexFromStop(
  key: string | null | undefined,
): number | null {
  if (!key) return null;
  const m = /^(?:leg|wp):(\d+):/.exec(key);
  return m ? Number(m[1]) : null;
}

/**
 * Index at which a focused stop inserts a blank leg.
 * A leg field inserts in that band. An arrival waypoint inserts just after
 * that end waypoint (the next band). The departure inserts under itself.
 */
export function insertIndexFromStop(
  key: string | null | undefined,
): number | null {
  if (!key) return null;
  const leg = /^leg:(\d+):/.exec(key);
  if (leg) return Number(leg[1]);
  const wp = /^wp:(\d+):/.exec(key);
  if (wp) return Number(wp[1]) + 1;
  if (key.startsWith('wp:start:')) return 0;
  return null;
}

/** Insert index of the focused control, from its tab stop or the stop it sits after. */
export function insertIndexFromElement(el: Element | null): number | null {
  if (!(el instanceof HTMLElement)) return null;
  const keyed = el.closest<HTMLElement>('[data-tab], [data-tab-after]');
  if (!keyed) return null;
  return insertIndexFromStop(keyed.dataset.tab ?? keyed.dataset.tabAfter);
}

/** Full sequence for `legCount` legs, including stops the sheet may not render. */
export function editTabOrder(legCount: number): string[] {
  const n = Math.max(0, legCount);
  const legs = Array.from({ length: n }, (_, i) => i);
  const waypoints: Array<number | 'start'> = ['start', ...legs];
  return [
    ...TOP_STOPS,
    ...legs.flatMap((i) => LEG_FIELDS.map((field) => legStop(i, field))),
    ...legs.map((i) => legStop(i, 'tsv')),
    ...waypoints.map((id) => wpStop(id, 'report')),
    ...waypoints.map((id) => wpStop(id, 'obs')),
    'bloc:out',
    'bloc:in',
    'wind:dir',
    'wind:speed',
    ...FUEL_STOPS,
    'comments',
  ];
}

/** The next stop in `dir`, or null at either end. */
export function adjacentStop(
  order: readonly string[],
  current: string,
  dir: 1 | -1,
): string | null {
  const i = order.indexOf(current);
  if (i < 0) return null;
  return order[i + dir] ?? null;
}

/** Drop keys that have no control on screen (disabled, inactive, or at the cap). */
export function presentStops(
  order: readonly string[],
  present: ReadonlySet<string>,
): string[] {
  return order.filter((key) => present.has(key));
}

function isField(el: HTMLElement): boolean {
  return el.matches('input, textarea, select, button');
}

function collectStops(root: ParentNode): HTMLElement[] {
  const chosen = new Map<string, HTMLElement>();
  root.querySelectorAll<HTMLElement>('[data-tab]').forEach((el) => {
    if (el.closest('.print-pages')) return;
    if (el instanceof HTMLButtonElement && el.disabled) return;
    const key = el.dataset.tab;
    if (!key) return;
    const prev = chosen.get(key);
    if (!prev || isField(el)) chosen.set(key, el);
  });
  let n = 0;
  for (const key of chosen.keys()) {
    const match = /^leg:(\d+):zVol$/.exec(key);
    if (match) n = Math.max(n, Number(match[1]) + 1);
  }
  return presentStops(editTabOrder(n), new Set(chosen.keys())).flatMap(
    (key) => {
      const el = chosen.get(key);
      return el ? [el] : [];
    },
  );
}

/** Move focus along the edit order. Returns false at either end. */
export function moveFocus(dir: 1 | -1): boolean {
  const root = document.querySelector('.app');
  if (!root) return false;
  const stops = collectStops(root);
  const active = document.activeElement;
  const i = stops.findIndex(
    (el) => el === active || (active instanceof Node && el.contains(active)),
  );
  // A mouse-focused AD checkbox sits just after its Report in this sequence.
  const after =
    i < 0 && active instanceof HTMLElement
      ? active.dataset.tabAfter
      : undefined;
  const anchor =
    after == null ? -1 : stops.findIndex((el) => el.dataset.tab === after);
  const next =
    i >= 0
      ? stops[i + dir]
      : anchor < 0
        ? undefined
        : dir === 1
          ? stops[anchor + 1]
          : stops[anchor];
  if (!next) return false;
  next.focus();
  return true;
}

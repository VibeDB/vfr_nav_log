/**
 * Keyboard order for the edit view.
 *
 * Toolbar controls come first. Then each leg's Z vol, Z sécu, Dist and RM,
 * then every TSV (focusable, still calculated), then each Report, then every
 * Observations cell, then the fuel inputs. AD checkboxes are mouse-only.
 * Wind and the
 * row buttons follow the fuel section. Shift+Tab walks this list backward.
 * Stops that are not in the DOM (an inactive TSV, the add button at 20 legs)
 * are skipped.
 */

export const CHROME_STOPS = [
  'chrome:print',
  'chrome:example',
  'chrome:new',
  'chrome:export',
  'chrome:import',
  'chrome:lang-fr',
  'chrome:lang-en',
  'chrome:tas',
  'chrome:unit',
  'chrome:flow',
  'chrome:twoup',
] as const;

const LEG_FIELDS = ['zVol', 'zSecu', 'dist', 'rm'] as const;
const FUEL_STOPS = [
  'fuel:contingency',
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

export const rowStop = (index: number, field: 'insert' | 'remove') =>
  `row:${index}:${field}`;

/** Full sequence for `legCount` legs, including stops the sheet may not render. */
export function editTabOrder(legCount: number): string[] {
  const n = Math.max(0, legCount);
  const legs = Array.from({ length: n }, (_, i) => i);
  const waypoints: Array<number | 'start'> = ['start', ...legs];
  return [
    ...CHROME_STOPS,
    ...legs.flatMap((i) => LEG_FIELDS.map((field) => legStop(i, field))),
    ...legs.map((i) => legStop(i, 'tsv')),
    ...waypoints.map((id) => wpStop(id, 'report')),
    ...waypoints.map((id) => wpStop(id, 'obs')),
    ...FUEL_STOPS,
    'wind:dir',
    'wind:speed',
    ...legs.flatMap((i) => [rowStop(i, 'insert'), rowStop(i, 'remove')]),
    'row:append',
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

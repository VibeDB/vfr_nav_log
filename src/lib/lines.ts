/**
 * Colour of one line in Report or Observations.
 * - `airfield`: first Report line of an AD waypoint (bold red). A frequency
 *   in the name does not change that.
 * - `freq`: the line contains a radio frequency.
 * - `text`: black.
 */
export type LineKind = 'airfield' | 'freq' | 'text';

/** 3 digits, a dot, 1–3 digits: 120.755, 118.8, 127.480. */
const FREQ = /\b\d{3}\.\d{1,3}\b/;

export function classifyLine(
  line: string,
  opts?: { isAirfield?: boolean; isFirstReportLine?: boolean },
): LineKind {
  if (opts?.isFirstReportLine && opts.isAirfield) return 'airfield';
  return FREQ.test(line) ? 'freq' : 'text';
}

/**
 * Blue `#1f5fae` line. CTR colours the first line and every frequency.
 * An airfield name stays red, so AD wins on that line.
 */
export function controlledLine(
  kind: LineKind,
  index: number,
  isControlled: boolean,
): boolean {
  if (!isControlled || kind === 'airfield') return false;
  return index === 0 || kind === 'freq';
}

/** Classes for one displayed Report line. Controlled lines are blue, not underlined. */
export function reportLineClass(
  line: string,
  index: number,
  flags: { isAirfield: boolean; isControlled: boolean },
): string {
  const kind = classifyLine(line, {
    isAirfield: flags.isAirfield,
    isFirstReportLine: index === 0,
  });
  const base =
    index === 0
      ? kind === 'airfield'
        ? 'wp-name airfield'
        : kind === 'freq'
          ? 'wp-name freq'
          : 'wp-name'
      : kind === 'freq'
        ? 'wp-sub freq'
        : 'wp-sub';
  return controlledLine(kind, index, flags.isControlled)
    ? `${base} controlled`
    : base;
}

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

/** Classes for one displayed Report line. Controlled frequencies are blue, not underlined. */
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
  return kind === 'freq' && flags.isControlled ? `${base} controlled` : base;
}

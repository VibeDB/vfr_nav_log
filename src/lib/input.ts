/** Input helpers for the editable sheet cells. */

/**
 * Keep only what a number cell can hold: digits and at most one decimal
 * separator ('.' or ','). No sign (none of the cells can be negative).
 */
export function sanitizeNumber(s: string): string {
  let out = '';
  let sep = false;
  for (const ch of s) {
    if (ch >= '0' && ch <= '9') out += ch;
    else if ((ch === '.' || ch === ',') && !sep) {
      out += ch;
      sep = true;
    }
  }
  return out;
}

/** True when a numeric cell holds a value outside [0, max]. */
export function overMax(s: string, max: number): boolean {
  const n = Number(s.trim().replace(',', '.'));
  return s.trim() !== '' && Number.isFinite(n) && n > max;
}

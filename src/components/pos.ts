import type { CSSProperties } from 'react';

/** One design unit, scaled by the sheet's `--unit` custom property. */
export const u = (n: number) => `calc(var(--unit) * ${n})`;

export const pos = (
  x: number,
  y: number,
  w: number,
  h: number,
): CSSProperties => ({
  left: u(x),
  top: u(y),
  width: u(w),
  height: u(h),
});

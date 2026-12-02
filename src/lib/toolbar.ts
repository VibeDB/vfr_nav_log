/** How many actions stay on the bar before the rest collapse behind "…". */
export const TOOLBAR_LIMIT = 5;

export interface ToolbarPlacement {
  side: 'left' | 'right';
  /** Offset from the sheet frame's top-left, in CSS pixels. */
  left: number;
  top: number;
}

/**
 * 6px to the right of the cell, 4px below its top. Flip left when the bar
 * would pass the visible right edge (viewport or scrollport).
 */
export function placeToolbar(
  cell: { left: number; top: number; right: number },
  frame: { left: number; top: number },
  barWidth: number,
  visibleRight: number,
): ToolbarPlacement {
  const gap = 6;
  const side: ToolbarPlacement['side'] =
    cell.right + gap + barWidth > visibleRight ? 'left' : 'right';
  const pageLeft =
    side === 'right' ? cell.right + gap : cell.left - gap - barWidth;
  return {
    side,
    left: pageLeft - frame.left,
    top: cell.top - frame.top + 4,
  };
}

/**
 * Keep up to `limit` actions on the bar. Past that, the last slot is the
 * overflow button, so `limit - 1` actions stay and the rest go in the menu.
 * Dividers are not actions. A divider is dropped when it would lead or trail
 * a group with nothing beside it.
 */
export function splitToolbar<T extends { kind: string }>(
  items: readonly T[],
  limit = TOOLBAR_LIMIT,
): { visible: T[]; overflow: T[] } {
  const actions = items.filter((item) => item.kind !== 'divider').length;
  if (actions <= limit) return { visible: [...items], overflow: [] };
  const keep = limit - 1;
  let seen = 0;
  let cut = items.length;
  for (let i = 0; i < items.length; i++) {
    if (items[i].kind === 'divider') continue;
    seen += 1;
    if (seen === keep) {
      cut = i + 1;
      break;
    }
  }
  const visible = items.slice(0, cut);
  while (visible.length > 0 && visible.at(-1)?.kind === 'divider') {
    visible.pop();
  }
  const overflow = items.slice(cut);
  while (overflow.length > 0 && overflow[0].kind === 'divider') {
    overflow.shift();
  }
  return { visible, overflow };
}

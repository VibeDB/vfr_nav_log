/**
 * Popup for the selected Report cell. AD and CTR are the first actions.
 * Further actions are icon buttons; after five, the rest sit in a menu.
 * Screen only. The inks it sets are drawn by the sheet and do print.
 */
import {
  useLayoutEffect,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { placeToolbar, splitToolbar } from '../lib/toolbar';

export type ReportAction =
  | {
      kind: 'toggle';
      id: string;
      label: string;
      title: string;
      ariaLabel: string;
      pressed: boolean;
      tabKey?: string;
      icon: ReactNode;
      onPress: () => void;
    }
  | {
      kind: 'icon';
      id: string;
      title: string;
      ariaLabel: string;
      tabKey?: string;
      icon: ReactNode;
      onPress: () => void;
    }
  | { kind: 'divider' };

export function TowerIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.5v2.5" />
      <rect x="5" y="5" width="14" height="7" rx="1" />
      <path d="M8 8.5h8" />
      <path d="M10.5 12v6.5M13.5 12v6.5" />
      <path d="M8 18.5h8l1.7 3.2H6.3L8 18.5Z" />
    </svg>
  );
}

export function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  );
}

function MoreIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle className="solid" cx="6" cy="12" r="1.3" />
      <circle className="solid" cx="12" cy="12" r="1.3" />
      <circle className="solid" cx="18" cy="12" r="1.3" />
    </svg>
  );
}

function ActionButton({
  action,
  onPress,
}: {
  action: Exclude<ReportAction, { kind: 'divider' }>;
  onPress: () => void;
}) {
  const iconOnly = action.kind === 'icon';
  return (
    <button
      type="button"
      data-action={action.id}
      data-tab={action.tabKey}
      className={iconOnly ? 'icon-only' : undefined}
      aria-pressed={action.kind === 'toggle' ? action.pressed : undefined}
      aria-label={action.ariaLabel}
      title={action.title}
      onClick={onPress}
    >
      {action.icon}
      {action.kind === 'toggle' ? <span>{action.label}</span> : null}
    </button>
  );
}

function screenFrame(): HTMLElement | null {
  return document.querySelector('.screen-sheet .sheet-frame');
}

export function ReportToolbar({
  tabKey,
  label,
  moreLabel,
  moreTabKey,
  actions,
  onClose,
}: {
  /** `data-tab` of the Report cell this bar belongs to. */
  tabKey: string;
  label: string;
  moreLabel: string;
  moreTabKey?: string;
  actions: ReportAction[];
  onClose: () => void;
}) {
  const { visible, overflow } = splitToolbar(actions);
  const [menu, setMenu] = useState(false);
  const [box, setBox] = useState<{ left: number; top: number } | null>(null);

  useLayoutEffect(() => {
    const place = () => {
      const frame = screenFrame();
      if (!frame) return;
      const cell = frame.querySelector<HTMLElement>(
        `[data-tab="${CSS.escape(tabKey)}"]`,
      );
      const bar = frame.querySelector<HTMLElement>('.report-toolbar');
      if (!cell || !bar) return;
      const port = frame.closest('.print-root');
      const portRight =
        port?.getBoundingClientRect().right ?? window.innerWidth;
      const cellBox = cell.getBoundingClientRect();
      const frameBox = frame.getBoundingClientRect();
      const next = placeToolbar(
        cellBox,
        frameBox,
        bar.offsetWidth,
        Math.min(window.innerWidth, portRight),
      );
      setBox((prev) =>
        prev && prev.left === next.left && prev.top === next.top
          ? prev
          : { left: next.left, top: next.top },
      );
    };
    place();
    const port = screenFrame()?.closest('.print-root');
    window.addEventListener('resize', place);
    port?.addEventListener('scroll', place);
    return () => {
      window.removeEventListener('resize', place);
      port?.removeEventListener('scroll', place);
    };
  }, [tabKey, label, actions]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      const host = screenFrame()?.querySelector<HTMLElement>(
        `[data-tab="${CSS.escape(tabKey)}"]`,
      );
      const field = host?.querySelector<HTMLElement>('textarea') ?? host;
      onClose();
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      field?.blur();
      return;
    }
    const down = e.key === 'ArrowDown' || e.key === 'ArrowRight';
    const up = e.key === 'ArrowUp' || e.key === 'ArrowLeft';
    if (!down && !up) return;
    const buttons = [
      ...e.currentTarget.querySelectorAll<HTMLButtonElement>(':scope > button'),
    ];
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    const next = buttons[i + (down ? 1 : -1)];
    if (!next) return;
    e.preventDefault();
    next.focus();
  };

  return (
    <div
      className="report-toolbar screen-only"
      role="toolbar"
      aria-label={label}
      style={
        box
          ? { left: box.left, top: box.top }
          : { left: 0, top: 0, visibility: 'hidden' }
      }
      onMouseDown={(e) => e.preventDefault()}
      onKeyDown={onKeyDown}
    >
      {visible.map((action, i) =>
        action.kind === 'divider' ? (
          <span key={`d-${i}`} className="tb-divider" role="separator" />
        ) : (
          <ActionButton
            key={action.id}
            action={action}
            onPress={action.onPress}
          />
        ),
      )}
      {overflow.length > 0 && (
        <button
          type="button"
          className="icon-only"
          data-action="more"
          data-tab={moreTabKey}
          aria-haspopup="menu"
          aria-expanded={menu}
          aria-label={moreLabel}
          title={moreLabel}
          onClick={() => setMenu((open) => !open)}
        >
          <MoreIcon />
        </button>
      )}
      {menu && overflow.length > 0 && (
        <div className="report-toolbar-menu" role="menu">
          {overflow.map((action, i) =>
            action.kind === 'divider' ? (
              <span key={`m-${i}`} className="tb-divider" role="separator" />
            ) : (
              <ActionButton
                key={action.id}
                action={{ ...action, tabKey: undefined }}
                onPress={() => {
                  action.onPress();
                  setMenu(false);
                }}
              />
            ),
          )}
        </div>
      )}
    </div>
  );
}

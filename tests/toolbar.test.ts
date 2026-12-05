import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import App from '../src/App';
import { Sheet } from '../src/components/Sheet';
import {
  ReportToolbar,
  type ReportAction,
} from '../src/components/ReportToolbar';
import { computeFlight } from '../src/lib/calc';
import { newFlight } from '../src/lib/flight';
import { placeToolbar, splitToolbar } from '../src/lib/toolbar';

const toggle = (id: string, pressed = false): ReportAction => ({
  kind: 'toggle',
  id,
  label: id.toUpperCase(),
  title: id,
  ariaLabel: id,
  pressed,
  tabKey: `wp:start:${id}`,
  icon: null,
  onPress: () => {},
});

describe('toolbar placement and overflow', () => {
  it('sits 6px to the right and 4px below the cell, and flips left when it would overflow', () => {
    const cell = { left: 400, top: 80, right: 620 };
    const frame = { left: 40, top: 20 };
    const room = placeToolbar(cell, frame, 120, 900);
    expect(room).toEqual({ side: 'right', left: 586, top: 64 });
    const tight = placeToolbar(cell, frame, 120, 700);
    expect(tight.side).toBe('left');
    expect(tight.left).toBe(400 - 6 - 120 - 40);
    expect(tight.top).toBe(64);
  });

  it('keeps five actions on the bar and collapses the rest behind the overflow slot', () => {
    const five = ['a', 'b', 'c', 'd', 'e'].map((id) => ({
      kind: 'action',
      id,
    }));
    expect(splitToolbar(five).overflow).toEqual([]);
    expect(splitToolbar(five).visible).toHaveLength(5);
    const six = [
      { kind: 'action', id: 'ad' },
      { kind: 'action', id: 'ctr' },
      { kind: 'divider' },
      { kind: 'action', id: 'pin' },
      { kind: 'action', id: 'copy' },
      { kind: 'divider' },
      { kind: 'action', id: 'extra' },
      { kind: 'action', id: 'note' },
    ];
    const split = splitToolbar(six);
    expect(
      split.visible.map((item) => item.kind === 'action' && item.id),
    ).toEqual(['ad', 'ctr', false, 'pin', 'copy']);
    expect(
      split.overflow.map((item) => ('id' in item ? item.id : item.kind)),
    ).toEqual(['extra', 'note']);
  });
});

describe('report toolbar markup', () => {
  it('renders AD and CTR as pressed toggles and hides the overflow button', () => {
    const html = renderToStaticMarkup(
      createElement(ReportToolbar, {
        tabKey: 'wp:start:report',
        label: 'Actions du report',
        moreLabel: "Plus d'actions",
        moreTabKey: 'wp:start:more',
        onClose: () => {},
        actions: [toggle('ad', true), toggle('ctr', false)],
      }),
    );
    expect(html).toContain('class="report-toolbar screen-only"');
    expect(html).toContain('role="toolbar"');
    expect(html).toContain('aria-label="Actions du report"');
    expect(html).toContain('data-action="ad"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('data-action="ctr"');
    expect(html).toContain('aria-pressed="false"');
    expect(html).not.toContain('data-action="more"');
    expect(html).toContain('data-tab="wp:start:ad"');
    expect(html).toContain('data-tab="wp:start:ctr"');
  });

  it('offers a menu button once there are more than five actions', () => {
    const html = renderToStaticMarkup(
      createElement(ReportToolbar, {
        tabKey: 'wp:0:report',
        label: 'Report actions',
        moreLabel: 'More actions',
        moreTabKey: 'wp:0:more',
        onClose: () => {},
        actions: ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => toggle(id)),
      }),
    );
    expect(html).toContain('data-action="more"');
    expect(html).toContain('aria-haspopup="menu"');
    expect(html).toContain('data-tab="wp:0:more"');
    expect(html).toContain('aria-label="More actions"');
    expect(html).not.toContain('data-action="f"');
  });
});

describe('sheet flags', () => {
  it('paints a controlled airfield report and does not bring back the AD checkbox', () => {
    const flight = newFlight();
    flight.start = {
      report: 'LFPN\n120.755',
      obs: 'ATIS 127.480',
      isAirfield: true,
      isControlled: true,
    };
    const result = computeFlight(flight);
    const screen = renderToStaticMarkup(
      createElement(Sheet, {
        flight,
        result,
        actions: {
          patchStart: () => {},
          patchLeg: () => {},
          patchFlight: () => {},
          insertAfter: () => {},
          remove: () => {},
          append: () => {},
        },
      }),
    );
    expect(screen).toContain('wp-name airfield');
    expect(screen).toContain('wp-sub freq controlled');
    expect(screen).toContain('obs-line freq');
    expect(screen).not.toContain('obs-line freq controlled');
    expect(screen).not.toContain('ad-flag');
    const printed = renderToStaticMarkup(
      createElement(Sheet, { flight, result }),
    );
    expect(printed).toContain('class="wp-name airfield"');
    expect(printed).not.toContain('wp-name airfield controlled');
    expect(printed).toContain('wp-sub freq controlled');
    expect(printed).not.toContain('report-toolbar');
    expect(printed).not.toContain('ad-flag');
  });

  it('paints a CTR-only first line blue in the screen sheet and the print copy', () => {
    const flight = newFlight();
    flight.legs[0] = {
      ...flight.legs[0],
      report: 'PT SW\nLe Bourget 118.805',
      isAirfield: false,
      isControlled: true,
    };
    const result = computeFlight(flight);
    const printed = renderToStaticMarkup(
      createElement(Sheet, { flight, result }),
    );
    expect(printed).toContain('class="wp-name controlled"');
    expect(printed).toContain('wp-sub freq controlled');
    expect(printed).not.toContain('wp-name airfield');
  });

  it('does not render an AD checkbox on the app', () => {
    const html = renderToStaticMarkup(createElement(App));
    expect(html).not.toContain('ad-flag');
    expect(html).not.toContain('report-toolbar');
  });
});

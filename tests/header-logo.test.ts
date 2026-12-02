import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import App from '../src/App';

describe('header logo', () => {
  it('shows the kneeboard icon in the screen title and not on the printed sheets', () => {
    const html = renderToStaticMarkup(createElement(App));
    const headStart = html.indexOf('class="sheet-head screen-only"');
    const sideStart = html.indexOf('class="sidebar screen-only"');
    const printStart = html.indexOf('class="print-pages"');
    expect(headStart).toBeGreaterThan(-1);
    expect(sideStart).toBeGreaterThan(headStart);
    expect(printStart).toBeGreaterThan(sideStart);

    const head = html.slice(headStart, sideStart);
    expect(head).toContain('class="app-logo"');
    expect(head).toMatch(/src="(?:\.\/|\/)icons\/icon-128\.png"/);
    expect(head).toContain('alt=""');
    expect(head).toContain('width="32"');
    expect(head).toContain('height="32"');
    expect(html.slice(printStart)).not.toContain('app-logo');
    expect(html.slice(printStart)).not.toContain('icon-128.png');
  });
});

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import App from '../src/App';

describe('X link', () => {
  it('is an icon-only link on the version line, inside the screen-only sidebar', () => {
    const html = renderToStaticMarkup(createElement(App));
    const header = html.slice(
      html.indexOf('class="sheet-head screen-only"'),
      html.indexOf('<aside'),
    );
    expect(header).not.toContain('x-link');
    expect(header).not.toContain('x.com/mx_ld_ld');
    const foot = html.slice(html.indexOf('class="sidebar-foot"'));
    const start = foot.indexOf('class="version-row"');
    const row = foot.slice(start, foot.indexOf('</div>', start));
    expect(row).toContain(
      'href="https://x.com/mx_ld_ld" target="_blank" rel="noopener noreferrer" aria-label="X"',
    );
    expect(row).toContain('class="x-link"');
    expect(row).toContain('class="app-version"');
    expect(row).toContain('<svg');
    expect(row).not.toContain('title=');
    const link = row.slice(row.indexOf('<a'), row.indexOf('</a>') + 4);
    expect(link.replace(/<[^>]+>/g, '').trim()).toBe('');
  });
});

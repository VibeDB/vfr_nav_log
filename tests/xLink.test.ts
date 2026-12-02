import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import App from '../src/App';

describe('X link', () => {
  it('is an icon-only header link, inside the screen-only header', () => {
    const html = renderToStaticMarkup(createElement(App));
    const header = html.slice(
      html.indexOf('class="sheet-head screen-only"'),
      html.indexOf('<aside'),
    );
    expect(header).toContain(
      'href="https://x.com/mx_ld_ld" target="_blank" rel="noopener noreferrer" aria-label="X"',
    );
    expect(header).toContain('class="x-link"');
    expect(header).toContain('<svg');
    expect(header).not.toContain('title=');
    const link = header.slice(header.indexOf('<a'), header.indexOf('</a>') + 4);
    expect(link.replace(/<[^>]+>/g, '').trim()).toBe('');
  });
});

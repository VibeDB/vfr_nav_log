import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import pkg from '../package.json' with { type: 'json' };
import App from '../src/App';
import { APP_VERSION } from '../src/lib/version';

const packageVersion = pkg.version;

describe('app version', () => {
  it('is the version from package.json', () => {
    expect(APP_VERSION).toBe(packageVersion);
    expect(packageVersion).toBe('0.1.0');
  });

  it('shows in the sidebar footer and in the print corner', () => {
    const html = renderToStaticMarkup(createElement(App));
    expect(html).toContain(`<p class="app-version">v${APP_VERSION}</p>`);
    expect(html).toContain(`<p class="print-version">v${APP_VERSION}</p>`);
  });
});

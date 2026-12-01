import { describe, expect, it } from 'vitest';
import { en, formatMsg, formatWarning, fr } from '../src/lib/i18n';
import type { FlightWarning } from '../src/lib/calc';

function keys(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, child]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof child === 'object' && child !== null
      ? keys(child, path)
      : [path];
  });
}

describe('dictionaries', () => {
  it('gives French and English the same keys', () => {
    expect(keys(en).sort()).toEqual(keys(fr).sort());
  });

  it('labels file buttons Import then Export, without JSON', () => {
    expect(fr.importJson).toBe('Importer');
    expect(fr.exportJson).toBe('Exporter');
    expect(en.importJson).toBe('Import');
    expect(en.exportJson).toBe('Export');
    expect(
      `${fr.importJson} ${fr.exportJson} ${en.importJson} ${en.exportJson}`,
    ).not.toMatch(/json/i);
  });

  it('drops the sample-flight button', () => {
    expect(fr).not.toHaveProperty('loadExample');
    expect(en).not.toHaveProperty('loadExample');
  });

  it('drops the retired side-by-side checkbox label', () => {
    expect(fr).not.toHaveProperty('twoUp');
    expect(en).not.toHaveProperty('twoUp');
    const copy = [...Object.values(fr), ...Object.values(en)].filter(
      (value) => typeof value === 'string',
    );
    expect(copy.some((text) => /exemplaires|side by side/i.test(text))).toBe(
      false,
    );
  });

  it('fills placeholders without touching the other language', () => {
    expect(formatMsg(en.legName, { n: 3 })).toBe('Leg 3');
    expect(formatMsg(fr.imported, { name: 'vol.json' })).toBe(
      'Importé : vol.json',
    );
  });

  it('translates a leg warning in both languages', () => {
    const warning: FlightWarning = { code: 'rm', leg: 2 };
    expect(formatWarning(fr, warning)).toMatch(/Branche 2/);
    expect(formatWarning(en, warning)).toMatch(/Leg 2/);
    expect(formatWarning(en, warning)).not.toMatch(/Branche/);
    expect(formatWarning(fr, { code: 'rmRange', leg: 1 })).toMatch(/360/);
    expect(formatWarning(en, { code: 'rmRange', leg: 1 })).toMatch(/360/);
    expect(formatWarning(fr, { code: 'contingency' })).toMatch(/0 %/);
    expect(formatWarning(en, { code: 'contingency' })).toMatch(/0%/);
    expect(formatWarning(en, { code: 'gs', leg: 1 })).toMatch(/groundspeed/i);
  });
});

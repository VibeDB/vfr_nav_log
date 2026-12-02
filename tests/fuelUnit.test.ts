import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { computeFlight } from '../src/lib/calc';
import { LanguageProvider } from '../src/components/I18n';
import { Sheet } from '../src/components/Sheet';
import { fmtFuelAmount } from '../src/lib/format';
import { newFlight, normalizeFlight } from '../src/lib/flight';
import { parseFileContent, toFileContent } from '../src/lib/storage';
import {
  LITRES_PER_US_GALLON,
  convertFuelFlow,
  setFuelUnit,
} from '../src/lib/units';

describe('fuel flow unit', () => {
  it('defaults to L/h for a new flight and for old data with no unit', () => {
    expect(newFlight().fuelUnit).toBe('lh');
    expect(newFlight().fuelFlow).toBe('53');
    const old = normalizeFlight({ fuelFlow: '40' });
    expect(old.fuelUnit).toBe('lh');
    expect(old.fuelFlow).toBe('40');
  });

  it('converts the stored flow with US gallons and round-trips', () => {
    expect(LITRES_PER_US_GALLON).toBe(3.78541);
    expect(convertFuelFlow('3.78541', 'lh', 'gph')).toBe('1');
    expect(convertFuelFlow('1', 'gph', 'lh')).toBe('3.8');
    expect(convertFuelFlow('', 'lh', 'gph')).toBe('');
    expect(convertFuelFlow('53', 'lh', 'lh')).toBe('53');

    const gallons = setFuelUnit(newFlight(), 'gph');
    expect(gallons.fuelUnit).toBe('gph');
    expect(gallons.fuelFlow).toBe(convertFuelFlow('53', 'lh', 'gph'));
    const back = setFuelUnit(gallons, 'lh');
    expect(back.fuelUnit).toBe('lh');
    expect(back.fuelFlow).toBe('53');
    expect(setFuelUnit(gallons, 'gph')).toBe(gallons);
  });

  it('round-trips the unit through import and export', () => {
    const gallons = setFuelUnit(newFlight(), 'gph');
    const again = parseFileContent(toFileContent(gallons));
    expect(again.fuelUnit).toBe('gph');
    expect(again.fuelFlow).toBe(gallons.fuelFlow);
    expect(fmtFuelAmount(4.676, 'gph')).toBe('4.7 G');
    expect(fmtFuelAmount(7, 'gph')).toBe('7.0 G');
    expect(fmtFuelAmount(17.7, 'lh')).toBe('17.7 L');
  });

  it('prints every fuel quantity in gallons, with one decimal, and no litre unit', () => {
    const flight = setFuelUnit(newFlight(), 'gph');
    const html = renderToStaticMarkup(
      createElement(LanguageProvider, {
        lang: 'fr',
        children: createElement(Sheet, {
          flight,
          result: computeFlight(flight),
        }),
      }),
    );
    const amounts = [...html.matchAll(/(\d+(?:\.\d+)?) G/g)].map((m) => m[1]);
    expect(amounts.length).toBeGreaterThan(0);
    expect(amounts.every((amount) => /^\d+\.\d$/.test(amount))).toBe(true);
    expect(html).not.toMatch(/\d(?:\.\d+)? L\b/);
    expect(html).not.toMatch(/L\/h/);
  });
});

import { describe, expect, it } from 'vitest';
import { classifyLine, reportLineClass } from '../src/lib/lines';

describe('classifyLine', () => {
  it('treats a radio frequency as green: 3 digits, a dot, 1–3 digits', () => {
    for (const line of [
      '120.755',
      '118.8',
      '127.480',
      '118.80',
      '118.805',
      '111.6',
      'ATIS 124.130',
      'TWR 121.205',
      'Chevreuse 119.305',
      'Le Bourget 118.805',
      'PON 111.6 R253',
      'ATIS 127.480',
      '(120.755)',
      '  118.80  ',
      'ATIS 124.130 / TWR 121.205',
    ]) {
      expect(classifyLine(line), line).toBe('freq');
    }
  });

  it('leaves every other line black', () => {
    for (const line of [
      '',
      'LFPT',
      'LFPN',
      'Etangs HOL',
      'PT SW',
      'PT W',
      "A l'autoroute",
      "- Partir au 043° 3'",
      'Entre les villes',
      '2000 aux étangs',
      '+baillonnette',
      '12.345',
      '120.',
      '120,',
      '120,755',
      '120.7555',
      'x120.755',
      '1000.5',
      '99.100',
    ]) {
      expect(classifyLine(line), line).toBe('text');
    }
  });

  it('keeps an airfield Report name red, even when it contains a frequency', () => {
    expect(
      classifyLine('LFPT', { isAirfield: true, isFirstReportLine: true }),
    ).toBe('airfield');
    expect(
      classifyLine('LFPN 120.755', {
        isAirfield: true,
        isFirstReportLine: true,
      }),
    ).toBe('airfield');
    expect(
      classifyLine('ATIS 124.130', {
        isAirfield: true,
        isFirstReportLine: false,
      }),
    ).toBe('freq');
    expect(classifyLine('parking', { isAirfield: true })).toBe('text');
  });

  it('colours a non-AD Report name only when that line itself has a frequency', () => {
    expect(classifyLine('PT SW', { isFirstReportLine: true })).toBe('text');
    expect(
      classifyLine('VOR 115.5', { isAirfield: false, isFirstReportLine: true }),
    ).toBe('freq');
    expect(
      classifyLine('Tour de piste', {
        isAirfield: false,
        isFirstReportLine: false,
      }),
    ).toBe('text');
  });

  it('matches again on the next call (the frequency test is not sticky)', () => {
    expect(classifyLine('120.755')).toBe('freq');
    expect(classifyLine('120.755')).toBe('freq');
    expect(classifyLine('LFPT')).toBe('text');
  });
});

describe('reportLineClass', () => {
  const off = { isAirfield: false, isControlled: false };
  const ad = { isAirfield: true, isControlled: false };
  const ctr = { isAirfield: false, isControlled: true };
  const both = { isAirfield: true, isControlled: true };

  it('colours a CTR-only first line blue, and lets AD win when both are on', () => {
    expect(reportLineClass('PT SW', 0, ctr)).toBe('wp-name controlled');
    expect(reportLineClass('VOR 115.5', 0, ctr)).toBe(
      'wp-name freq controlled',
    );
    expect(reportLineClass('Le Bourget 118.805', 1, ctr)).toBe(
      'wp-sub freq controlled',
    );
    expect(reportLineClass('parking', 1, ctr)).toBe('wp-sub');
    expect(reportLineClass('LFPN', 0, both)).toBe('wp-name airfield');
    expect(reportLineClass('LFPN 120.755', 0, both)).toBe('wp-name airfield');
    expect(reportLineClass('120.755', 1, both)).toBe('wp-sub freq controlled');
    expect(reportLineClass('Chevreuse 119.305', 2, both)).toBe(
      'wp-sub freq controlled',
    );
    expect(reportLineClass('parking', 3, both)).toBe('wp-sub');
    expect(reportLineClass('LFPN', 0, ad)).toBe('wp-name airfield');
    expect(reportLineClass('120.755', 1, ad)).toBe('wp-sub freq');
    expect(reportLineClass('Le Bourget 118.805', 1, off)).toBe('wp-sub freq');
    expect(reportLineClass('PT SW', 0, off)).toBe('wp-name');
  });
});

import type { Flight, Leg } from './types';

/** The LFPN → LFPT sample flight from docs/Log.xlsx (wind left empty, as in the file). */
export const exampleFlight = (): Flight => ({
  start: {
    report: 'LFPN\n120.755\nChevreuse 119.305',
    obs: 'ATIS 127.480',
    isAirfield: true,
    isControlled: false,
  },
  legs: [
    {
      zVol: '1500',
      zSecu: '',
      rm: '250',
      dist: '11',
      report: 'Etangs HOL',
      obs: '2000 aux étangs',
      isAirfield: false,
      isControlled: false,
    },
    {
      zVol: '2000',
      zSecu: '1300',
      rm: '345',
      dist: '16',
      report: 'PT SW\nLe Bourget 118.805',
      obs: '+baillonnette',
      isAirfield: false,
      isControlled: false,
    },
    {
      zVol: '1500',
      zSecu: '800',
      rm: '20',
      dist: '9',
      report: 'PT W\nPON 111.6 R253',
      obs: '',
      isAirfield: false,
      isControlled: false,
    },
    {
      zVol: '1300+ (1500)',
      zSecu: '800',
      rm: '76',
      dist: '11',
      report: 'LFPT\nATIS 124.130\nTWR 121.205',
      obs: "A l'autoroute\n- Partir au 043° 3'\nEntre les villes",
      isAirfield: true,
      isControlled: false,
    },
  ],
  windDir: '',
  windSpeed: '',
  blockOut: '',
  blockIn: '',
  comments: '',
  tas: '144',
  fuelFlow: '53',
  contingencyPct: '10',
  speedUnit: 'kt',
  fuelUnit: 'lh',
  altMin: '20',
  reserveMin: '30',
  extraMin: '15',
  nextMin: '',
});

/** Extra legs used to exercise a long compressed sheet (print / tests). */
export function demoLegs(count: number, from = 0): Leg[] {
  return Array.from({ length: count }, (_, i) => {
    const n = from + i + 1;
    return {
      zVol: '1500',
      zSecu: '1000',
      rm: String((90 + n * 15) % 360),
      dist: String(8 + (n % 5)),
      report: `Pt ${n}`,
      obs: '',
      isAirfield: false,
      isControlled: false,
    };
  });
}

/** The sample plus extra legs, for a total of `n` (capped by the caller). */
export function exampleFlightWithLegs(n: number): Flight {
  const f = exampleFlight();
  if (n <= f.legs.length)
    return { ...f, legs: f.legs.slice(0, Math.max(1, n)) };
  return {
    ...f,
    legs: [...f.legs, ...demoLegs(n - f.legs.length, f.legs.length)],
  };
}

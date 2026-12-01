import type { Flight } from './types'

/** The LFPN → LFPT sample flight from docs/Log.xlsx (wind left empty, as in the file). */
export const exampleFlight = (): Flight => ({
  start: {
    report: 'LFPN\n120.755\nChevreuse 119.305',
    obs: 'ATIS 127.480',
    isAirfield: true,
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
    },
    {
      zVol: '2000',
      zSecu: '1300',
      rm: '345',
      dist: '16',
      report: 'PT SW\nLe Bourget 118.805',
      obs: '+baillonnette',
      isAirfield: false,
    },
    {
      zVol: '1500',
      zSecu: '800',
      rm: '20',
      dist: '9',
      report: 'PT W\nPON 111.6 R253',
      obs: '',
      isAirfield: false,
    },
    {
      zVol: '1300+ (1500)',
      zSecu: '800',
      rm: '76',
      dist: '11',
      report: 'LFPT\nATIS 124.130\nTWR 121.205',
      obs: "A l'autoroute\n- Partir au 043° 3'\nEntre les villes",
      isAirfield: true,
    },
  ],
  windDir: '',
  windSpeed: '',
  tas: '144',
  fuelFlow: '53',
  altMin: '20',
  reserveMin: '30',
  extraMin: '15',
  nextMin: '',
})

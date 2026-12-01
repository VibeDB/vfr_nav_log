import { describe, expect, it } from 'vitest'
import { computeFlight } from '../src/lib/calc'
import { exampleFlight } from '../src/lib/example'
import {
  appendLeg,
  insertLegAfter,
  newFlight,
  patchLeg,
  patchStart,
  removeLegAt,
} from '../src/lib/flight'
import { overMax, sanitizeNumber } from '../src/lib/input'
import { MAX_LEGS } from '../src/lib/types'

describe('sanitizeNumber', () => {
  it('keeps digits and one separator', () => {
    expect(sanitizeNumber('12a3')).toBe('123')
    expect(sanitizeNumber('11,5')).toBe('11,5')
    expect(sanitizeNumber('11.5.2')).toBe('11.52')
    expect(sanitizeNumber('-20')).toBe('20')
    expect(sanitizeNumber('1 4 4')).toBe('144')
    expect(sanitizeNumber('abc')).toBe('')
  })
  it('flags out-of-range values', () => {
    expect(overMax('361', 360)).toBe(true)
    expect(overMax('360', 360)).toBe(false)
    expect(overMax('', 360)).toBe(false)
  })
})

describe('edit operations', () => {
  it('patchLeg / patchStart are immutable and targeted', () => {
    const f = exampleFlight()
    const g = patchLeg(f, 1, { dist: '20' })
    expect(g.legs[1].dist).toBe('20')
    expect(f.legs[1].dist).toBe('16') // original untouched
    expect(g.legs[0]).toBe(f.legs[0])
    expect(patchLeg(f, 99, { dist: '1' })).toBe(f)
    expect(patchStart(f, { obs: 'x' }).start).toEqual({ ...f.start, obs: 'x' })
  })

  it('editing a cell updates the computed values', () => {
    const g = patchLeg(exampleFlight(), 1, { dist: '20' })
    const r = computeFlight(g)
    expect(r.totalDist).toBe(51)
    expect(r.legs.map((l) => l.nmRemaining)).toEqual([51, 40, 20, 11])
  })

  it('append / insert / remove respect 1..8 legs', () => {
    let f = newFlight() // 3 legs
    f = appendLeg(f)
    expect(f.legs).toHaveLength(4)
    while (f.legs.length < MAX_LEGS) f = appendLeg(f)
    expect(appendLeg(f)).toBe(f)
    expect(insertLegAfter(f, 0)).toBe(f)

    let g = newFlight()
    while (g.legs.length > 1) g = removeLegAt(g, 0)
    expect(g.legs).toHaveLength(1)
    expect(removeLegAt(g, 0)).toBe(g)
  })

  it('insertLegAfter puts a blank leg in the middle and shifts the rest', () => {
    const f = exampleFlight() // legs: Etangs, PT SW, PT W, LFPT
    const g = insertLegAfter(f, 1)
    expect(g.legs).toHaveLength(5)
    expect(g.legs.map((l) => l.report.split('\n')[0])).toEqual([
      'Etangs HOL',
      'PT SW',
      '',
      'PT W',
      'LFPT',
    ])
    expect(g.legs[2].dist).toBe('')
    // totals unchanged until the new leg gets a distance
    expect(computeFlight(g).totalDist).toBe(47)
  })

  it('removeLegAt drops the leg and its arrival waypoint text', () => {
    const g = removeLegAt(exampleFlight(), 1)
    expect(g.legs.map((l) => l.report.split('\n')[0])).toEqual(['Etangs HOL', 'PT W', 'LFPT'])
    expect(computeFlight(g).totalDist).toBe(31)
  })
})

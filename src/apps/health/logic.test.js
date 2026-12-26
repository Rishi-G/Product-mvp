import { expect, test } from 'vitest'
import { check, clock } from './logic.js'
import { claims } from './data.js'
test('bill above approval and a missing implant sticker stop the claim', () => {
  const r = check(claims[0]); expect(r.ready).toBe(false); expect(r.missing).toEqual(['Implant sticker']); expect(r.score).toBe(60)
})
test('warnings alone do not stop a claim', () => { const r = check(claims[2]); expect(r.ready).toBe(true); expect(r.risks).toHaveLength(2) })
test('clock turns late after the limit', () => {
  expect(clock(claims[1], 600)).toEqual({ state: 'late', left: -15 }); expect(clock(claims[3], 600).state).toBe('soon')
  expect(clock(claims[0], 600).state).toBe('not sent')
})

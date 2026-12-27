import { expect, test } from 'vitest'
import { auditShift } from '../apps/parking/logic.js'
import { shifts } from '../apps/parking/data.js'
import { segments as lot, hatch, width } from '../apps/parking/bars.js'
import { rank } from '../apps/hiring/logic.js'
import { role, candidates } from '../apps/hiring/data.js'
import { segments as proof } from '../apps/hiring/bars.js'
import { segments as claim } from '../apps/health/bars.js'
import { segments as due } from '../apps/fintech/bars.js'
import { segments as gateBar } from '../apps/delivery/bars.js'
import { agents } from '../apps/delivery/data.js'
import { ranges, pieces } from '../apps/marketing/logic.js'
import { facts, answers } from '../apps/marketing/data.js'
import { finding } from '../apps/parking/bars.js'

test('LotLedger: the hatched width of a shift equals its leak, at any tariff', () => {
  for (const rates of [undefined, { firstHour: 10, perHour: 5, cap: 50 }, { firstHour: 90, perHour: 45, cap: 400 }, { firstHour: 0, perHour: 0, cap: 0 }])
    for (const s of shifts) expect(hatch(lot(s, rates))).toBeCloseTo(auditShift(s, rates).leak)
})
test('ProofHire: solid is what is proven and hatched is claimed minus proven', () => {
  for (const c of rank(candidates, role)) {
    const segs = proof(c, role), w = width(segs)
    expect(Math.round(segs.reduce((n, s) => n + s.w * s.solid, 0) / w * 100)).toBe(c.proven)
    expect(Math.round(hatch(segs) / w * 100)).toBe(c.claimed - c.proven)
  }
})
test('ClaimReady: time past the limit is hatched beyond the full width', () => {
  expect(claim({ stage: 'preauth', sentAt: 0, docs: [] }, 75)).toEqual([{ w: 1, solid: 1, gap: 0 }, { w: 0.25, solid: 0, gap: 1 }])
  expect(claim({ stage: 'preauth', sentAt: null, docs: ['Policy card'] }, 75).filter(s => s.gap)).toHaveLength(3)
})
test('DueRight: late days are hatched and days left stay open', () => {
  const inv = { accepted: '2026-12-01', agreement: false }
  expect(due(inv, '2026-12-26').map(s => s.w)).toEqual([0, 15, 10])
  expect(due(inv, '2026-12-11')[1].solid).toBeCloseTo(10 / 15)
})
test('AgentGate: more autonomy makes a longer bar', () => expect(agents.map(a => gateBar(a).length)).toEqual([8, 3, 5, 2]))
test('AnswerCheck: marks the right and wrong facts where they stand', () => {
  const of = (t, state) => pieces(facts, t).filter(p => p.state === state).map(p => p.text)
  for (const a of answers) expect(pieces(facts, a.text).map(p => p.text).join('')).toBe(a.text)
  expect(of(answers[1].text, 'wrong')).toEqual(['9 am to 6 pm', '90000 99999'])
  expect(of(answers[1].text, 'right')).toEqual(['Bright Smile Dental'])
  expect(of('Open 10 a.m. to 8 p.m. daily. Call +91 90000 12345.', 'right')).toEqual(['10 a.m. to 8 p.m.', '+91 90000 12345'])
  expect(pieces(facts, '')).toEqual([])
})
test('opening hours are read the same way as before', () => {
  expect(ranges('10 a.m. to 8 p.m., 9:30 - 17:00, 10 to 8 pm, 9am–6pm, 90000-12345')).toEqual(['600-1200', '570-1020', '600-1200', '540-1080'])
})
test('findings are written from the data', () => {
  expect(finding([{ leak: 100 }, { leak: 0 }])).toBe('₹100 missing from 1 of 2 shifts'); expect(finding([{ leak: 0 }])).toBe('Nothing missing in any shift')
})

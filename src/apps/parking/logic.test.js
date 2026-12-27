import { expect, test } from 'vitest'
import { tariff, auditShift, auditAll } from './logic.js'
import { shifts } from './data.js'
test('tariff rounds up by the hour and stops at the cap', () => {
  expect(tariff(0)).toBe(0); expect(tariff(60)).toBe(40); expect(tariff(61)).toBe(60); expect(tariff(5000)).toBe(200)
})
test('a clean shift has no leak', () => expect(auditShift(shifts[0]).leak).toBe(0))
test('each kind of leak is found once', () => {
  const r = auditShift(shifts[1]); const by = t => r.issues.filter(i => i.type === t)
  expect(by('no_ticket')[0].loss).toBe(60); expect(by('short')[0].loss).toBe(60)
  expect(by('plate')).toHaveLength(1); expect(by('cash_gap')[0].loss).toBe(100); expect(r.leak).toBe(220)
})
test('worst shift comes first', () => { const a = auditAll(shifts); expect(a[0].leak).toBeGreaterThanOrEqual(a[1].leak) })
test('paying more than the tariff never lowers the leak', () => expect(auditShift({ id: 'x', cashHanded: 100, exits: [{ plate: 'A', minutes: 30, ticket: null, mode: 'cash', paid: 100 }] }).leak).toBe(0))

import { expect, test } from 'vitest'
import { allowed, dueDate, interest, assess, message } from './logic.js'
import { invoices, TODAY } from './data.js'
test('agreed terms above 45 days are cut to 45, no agreement means 15', () => {
  expect(allowed(invoices[0])).toBe(45); expect(allowed(invoices[2])).toBe(15); expect(dueDate(invoices[2])).toBe('2026-09-25')
})
test('interest compounds monthly and is zero before the due date', () => {
  expect(interest(100000, 0, 6)).toBe(0); expect(interest(100000, 365, 6)).toBeCloseTo(100000 * (1.015 ** 12 - 1), 4)
})
test('step follows the relationship, not only the delay', () => {
  const s = i => assess(invoices[i], TODAY, 6).step
  expect(s(0)).toBe('Offer a payment plan'); expect(s(1)).toBe('Discount on TReDS'); expect(s(2)).toBe('Prepare a Samadhaan case'); expect(s(3)).toBe('Reminder with dates'); expect(s(4)).toBe('Friendly reminder')
})
test('the message asks for the same thing as the step', () => {
  const m = (i, x) => message(assess({ ...invoices[i], ...x }, TODAY, 6.25))
  expect(m(0)).toContain('three equal monthly payments'); expect(m(0)).not.toContain('Interest'); expect(m(1)).toContain('TReDS'); expect(m(2)).toContain('Samadhaan')
  expect(assess({ ...invoices[0], accepted: '2026-06-01' }, TODAY, 6.25).step).toBe('Final date, then formal notice')
})

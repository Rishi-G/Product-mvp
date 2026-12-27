import { expect, test } from 'vitest'
import { audit, fixes } from './logic.js'
import { facts, answers } from './data.js'
const r = answers.map(a => audit(facts, a.text))
test('a full and correct answer scores 100', () => expect(r[0].score).toBe(100))
test('wrong phone and hours are wrong, not absent', () => {
  const s = Object.fromEntries(r[1].rows.map(x => [x.field, x.state])); expect(s).toMatchObject({ name: 'right', phone: 'wrong', hours: 'wrong', area: 'absent' })
})
test('not mentioned scores 0', () => { expect(r[2].seen).toBe(false); expect(r[2].score).toBe(0) })
test('wrong facts are fixed before absent ones', () => expect(['phone', 'hours']).toContain(fixes(r)[0].field))
const st = (f, t, extra) => audit({ ...facts, ...extra }, t).rows.find(x => x.field === f).state
test('the same hours written differently are right', () => {
  for (const t of ['10:00 AM to 8:00 PM', '10 am – 8 pm', '10 a.m. to 8 p.m.', '10 to 8 pm', '10:00 to 20:00']) expect([t, st('hours', `Open ${t} daily`)]).toEqual([t, 'right'])
  expect(st('hours', 'Open 10 am to 9 pm')).toBe('wrong'); expect(st('hours', 'Call 90000-12345')).toBe('absent')
})
test('each phone number is read on its own', () => {
  expect(st('phone', 'Call (900) 001-2345')).toBe('right'); expect(st('phone', 'Call +91-9000012345. 10 am')).toBe('right')
  expect(st('phone', 'Call (900) 001-9999')).toBe('wrong'); expect(st('phone', 'Call 90000.19999')).toBe('wrong'); expect(st('phone', '900 founded 0012345')).toBe('absent')
})
test('empty facts are not checked, and names in Hindi work', () => {
  const none = audit({ name: '', phone: '', area: '', hours: '', service: '' }, answers[0].text)
  expect(none.score).toBe(null); expect(none.seen).toBe(false); expect(fixes([none])).toEqual([])
  expect(st('name', 'आप शर्मा डेंटल जा सकते हैं', { name: 'शर्मा डेंटल' })).toBe('right'); expect(st('name', answers[0].text, { name: 'शर्मा डेंटल' })).toBe('absent')
})

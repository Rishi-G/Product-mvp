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

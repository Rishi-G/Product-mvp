import { expect, test } from 'vitest'
import * as L from './logic.js'
import { audit, fixes } from './logic.js'
import { facts, answers, makeBook } from './data.js'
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

// ---------- Matching, extended ----------
const known = { name: ['Muskan Tree Dental'], area: ['Sector 62 Noida'] }
test('a known wrong area or name is wrong, and an old name still counts as named', () => {
  const r = L.audit(facts, 'Muskan Tree Dental is in Sector 62 Noida.', known), s = Object.fromEntries(r.rows.map(x => [x.field, x.state]))
  expect(s).toMatchObject({ name: 'wrong', area: 'wrong' }); expect(r.seen).toBe(true)
  expect(L.audit(facts, 'Muskaan Tree Dental, Sector 18 Noida, not Sector 62 Noida', known).rows[2].state).toBe('right')
})
test('Sector 1 is not Sector 18, and a word inside a longer word does not count', () => {
  expect(st('area', 'It is in Sector 18', { area: 'Sector 1' })).toBe('absent'); expect(st('area', 'It is in Sector 1.', { area: 'Sector 1' })).toBe('right'); expect(st('service', 'uproot canal works')).toBe('absent')
})
test('Hindi digits, and Hindi letters stored in two ways', () => {
  expect(st('phone', 'फ़ोन ९०००० १२३४५')).toBe('right'); expect(st('hours', 'Open १० am to ८ pm')).toBe('right')
  expect(st('name', 'आप बड\u093cा दाँत जाएँ', { name: 'ब\u095cा दाँत' })).toBe('right')
})
test('the marked pieces always join back to the answer', () => {
  for (const t of [...answers.map(a => a.text), 'Open 10 a.m. to 8 p.m., call ९०००० १२३४५.', 'Muskan Tree Dental, Sector 62 Noida, 9 am to 6 pm']) expect(L.pieces(facts, t, known).map(p => p.text).join('')).toBe(t)
  expect(L.pieces(facts, 'In Sector 62 Noida.', known).find(p => p.state === 'wrong').text).toBe('Sector 62 Noida')
})

// ---------- The product ----------
const run = (s, type, a) => L.reducer(s, { type, ...a }), fresh = () => L.start(makeBook()), shop = s => L.shopOf(s.book)
const newHours = s => run(s, 'facts', { facts: { ...shop(s).facts, hours: '11 am to 7 pm' } })
// Every total on every screen must come out of the same records.
function agree(s) {
  const { book } = s, today = book.today
  for (const x of Object.values(book.shops)) {
    const t = L.answerTally(x), bots = L.byBot(x), l = L.listingTally(x, today), b = L.badges(x, today), m = L.monthReport(x, L.monthsOf(x)[0], today), list = L.issues(x, today)
    expect(bots.reduce((n, y) => n + y.right, 0)).toBe(t.right); expect(bots.reduce((n, y) => n + y.wrong, 0)).toBe(t.wrong); expect(t.right + t.wrong).toBe(t.stated)
    expect([m.right, m.stated, m.named, m.asked]).toEqual([t.right, t.stated, t.named, t.asked]); expect([m.listRight, m.listTotal]).toEqual([l.right, l.total])
    expect(l.right + l.fix).toBe(l.total); expect(b).toEqual({ answers: t.bad, listings: l.need, reviews: L.waiting(x).length })
    expect(list.filter(i => i.kind === 'listing').length).toBe(l.need); expect(list.filter(i => i.kind === 'review').length).toBe(b.reviews)
    expect(L.live(x).reduce((n, y) => n + L.toFix(x, y, today).length, 0)).toBe(l.fix); expect(L.rating(x).count).toBe(x.base.count + x.reviews.length)
    for (const c of x.checks) { const y = L.answerTally(x, c); expect(y.right + y.wrong).toBe(y.stated) }
  }
}
test('sample data agrees in every business', () => { const s = fresh(); agree(s); for (const x of Object.values(s.book.shops)) { expect(L.answerTally(x).wrong).toBeGreaterThan(0); expect(x.reviews.every(r => r.date <= s.book.today)).toBe(true) } })

test('central flow: hours change, listings and answers turn wrong, fix, check, reply, report', () => {
  let s = fresh(); const a0 = L.answerTally(shop(s)), l0 = L.listingTally(shop(s), s.book.today), rows0 = L.reportRows(shop(s), '2026-12', s.book.today).rows
  s = newHours(s); agree(s)
  const a1 = L.answerTally(shop(s)), l1 = L.listingTally(shop(s), s.book.today)
  expect(a1.wrong).toBeGreaterThan(a0.wrong); expect(l1.right).toBeLessThan(l0.right); expect(l1.bad).toBe(5)
  // Older checks keep the facts of their own week.
  expect(L.answerTally(shop(s), shop(s).checks.at(-2))).toEqual(L.answerTally(shop(fresh()), shop(fresh()).checks.at(-2)))
  s = run(s, 'fixAll'); s = run(s, 'merge', { id: 'maps2' }); agree(s)
  expect(L.listingTally(shop(s), s.book.today)).toMatchObject({ fix: 0, need: 0, count: 5 })
  expect(L.answerTally(shop(s)).wrong).toBe(a1.wrong) // answers wait for the next check
  expect(L.issues(shop(s), s.book.today).some(i => i.kind === 'check')).toBe(true)
  s = run(s, 'check'); agree(s)
  expect(L.answerTally(shop(s))).toMatchObject({ wrong: 0, bad: 0, named: 11, asked: 12 }); expect(s.book.today).toBe('2026-12-21')
  const wait = L.waiting(shop(s)).length; s = run(s, 'reply', { id: 'm9', text: L.draftReply(shop(s), shop(s).reviews.find(r => r.id === 'm9')) }); agree(s)
  expect(L.waiting(shop(s)).length).toBe(wait - 1)
  const { now, rows } = L.reportRows(shop(s), '2026-12', s.book.today), row = id => rows.find(r => r.id === id)
  expect(row('facts').now).toBe('100%'); expect(row('listings').now).toBe('100%'); expect(row('named').tone).toBe('good'); expect(row('reply').now).not.toBe(rows0.find(r => r.id === 'reply').now)
  expect(now.done).toMatchObject({ merged: 1, replied: 2 }); expect(L.csv(shop(s), '2026-12', s.book.today)).toContain('100%')
})
test('without fixing, the weekly check stays wrong, and one fix improves only what reads it', () => {
  let s = run(newHours(fresh()), 'check'); expect(L.answerTally(shop(s)).wrong).toBeGreaterThan(0)
  s = run(run(newHours(fresh()), 'fix', { id: 'dirA' }), 'check'); const b = L.byBot(shop(s)); expect(b[1].wrong).toBe(0); expect(b[0].wrong).toBeGreaterThan(0)
})
test('a changed area or name marks the old one wrong everywhere, and changing back restores it', () => {
  for (const [k, v] of [['area', 'Sector 50 Noida'], ['name', 'Muskaan Garden Dental'], ['phone', '90000 77777']]) {
    let s = fresh(); const t = L.answerTally(shop(s)); s = run(s, 'facts', { facts: { ...shop(s).facts, [k]: v } }); agree(s); expect(L.answerTally(shop(s)).wrong).toBeGreaterThan(t.wrong)
    s = run(s, 'facts', { facts: { ...shop(s).facts, [k]: facts[k] } }); expect(L.answerTally(shop(s))).toEqual(t)
  }
})
test('wrong facts point at the listing that shows them, until it is fixed', () => {
  let s = fresh(); const find = () => { const x = shop(s), c = L.latest(x), v = L.read(x, c, c.answers.find(a => a.q === 'q1' && a.bot === 1)); return L.why(x, c, v) }
  expect(find().find(w => w.field === 'phone').on.map(l => l.id)).toEqual(['dirA', 'maps2']); expect(find().find(w => w.field === 'hours').on.map(l => l.id)).toEqual(['dirA'])
  s = run(s, 'fix', { id: 'dirA' }); expect(find().find(w => w.field === 'hours').on).toEqual([])
})
test('fixing one row changes one row, and special days reach every listing', () => {
  let s = fresh(); const n = L.listingTally(shop(s), s.book.today); s = run(s, 'fix', { id: 'dirA', row: 'phone' }); expect(L.listingTally(shop(s), s.book.today).fix).toBe(n.fix - 1)
  s = run(s, 'fix', { id: 'dirA', row: 'special:xmas' }); expect(shop(s).listings.find(l => l.id === 'dirA').special.xmas).toBe('Closed')
  s = run(s, 'special', { name: 'New Year', date: '2027-01-01', hours: '12 pm to 5 pm' }); agree(s); expect(L.listingTally(shop(s), s.book.today).total).toBe(n.total + 5)
  s = run(s, 'dropSpecial', { id: 's2027-01-01' }); expect(L.listingTally(shop(s), s.book.today).total).toBe(n.total)
  s = run(run(s, 'check'), 'check'); expect(s.book.today).toBe('2026-12-28'); expect(L.nextDays(shop(s), s.book.today)).toEqual([]); agree(s)
})
test('a pasted answer and a new question are counted', () => {
  let s = run(fresh(), 'paste', { q: 'q1', bot: 1, text: answers[0].text }); agree(s); expect(L.answerTally(shop(s)).bad).toBe(4)
  s = run(s, 'question', { text: 'Is Muskaan Tree Dental good?' }); expect(L.answerTally(shop(s)).answers).toBe(12); s = run(s, 'check'); agree(s)
  expect(L.answerTally(shop(s))).toMatchObject({ answers: 15, asked: 12 }) // it says the name, so it is not counted as being named
  s = run(s, 'stop', { id: 'q5' }); expect(L.answerTally(shop(s)).answers).toBe(12); agree(s)
  expect(L.refuse(s.book, { type: 'question', text: 'which dentist NEAR sector 18' }).field).toBe('text')
})
test('others named instead are counted, also from a pasted answer', () => {
  const s = run(fresh(), 'paste', { q: 'q1', bot: 0, text: 'Visit Silver Tooth Clinic or Happy Molar Clinic.' }), l = L.namedInstead(shop(s))
  expect(l.find(x => x.name === 'Silver Tooth Clinic').times).toBe(1); expect(l.some(x => x.name.includes('Muskaan'))).toBe(false)
})
test('reviews: drafts fit, rewards and steering are refused, reports need a reason', () => {
  const s = fresh()
  for (const x of Object.values(s.book.shops)) { for (const r of x.reviews) { const d = L.draftReply(x, r); expect(L.unfair(d, 'reply')).toBe(null); expect(L.tooPrivate(x, d)).toBe(null); if (r.stars < 3) expect(d).toMatch(/sorry/) } for (const v of x.visits) expect(L.unfair(L.askText(x, v), 'ask')).toBe(null) }
  for (const t of ['Get 10% off for a review', 'Free cleaning if you review us', 'Please give 5 stars', 'If you liked us, write a review', 'रिव्यू पर छूट']) expect([t, !!L.unfair(t, 'ask')]).toEqual([t, true])
  expect(L.unfair('Feel free to call us. The gift box was packed badly, sorry.', 'reply')).toBe(null); expect(L.unfair('Change your review and get a discount', 'reply')).toBeTruthy()
  expect(L.tooPrivate(shop(s), 'We hope your root canal feels better')).toBeTruthy()
  const by = id => L.doubts(shop(s), shop(s).reviews.find(r => r.id === id)); expect(by('m12').length).toBe(1); expect(by('m9')).toEqual([])
  const k = s.book.shops.seekh; expect(L.doubts(k, k.reviews.find(r => r.id === 's6'))[0]).toMatch(/Amit/)
  expect(L.refuse(s.book, { type: 'flag', id: 'm12' }).field).toBe('reason'); const f = run(s, 'flag', { id: 'm12', reason: 'x' }); agree(f)
  expect(L.waiting(shop(f)).length).toBe(3); expect(L.rating(shop(f))).toEqual(L.rating(shop(s))); expect(L.waiting(shop(run(f, 'unflag', { id: 'm12' }))).length).toBe(4)
})
test('an asked customer may write an honest review at the next check, once', () => {
  let s = fresh(); const v = shop(s).visits[1]; s = run(s, 'asked', { id: v.id, text: L.askText(shop(s), v) }); expect(L.refuse(s.book, { type: 'asked', id: v.id, text: 'x' })).toBeTruthy()
  s = run(s, 'check'); expect(shop(s).reviews.find(r => r.who === v.name).stars).toBe(3); const n = shop(s).reviews.length; s = run(s, 'check'); expect(shop(s).reviews.filter(r => r.who === v.name).length).toBe(1); expect(shop(s).reviews.length).toBe(n + 1); agree(s)
})
test('wrong input is refused with the field, and nothing moves', () => {
  const { book } = fresh(), f = shop({ book }).facts, no = (type, a) => L.refuse(book, { type, ...a })?.field
  expect(no('facts', { facts: { ...f, phone: '123' } })).toBe('phone'); expect(no('facts', { facts: { ...f, hours: '' } })).toBe('hours'); expect(no('facts', { facts: { ...f, hours: '8 pm to 10 am' } })).toBe('hours'); expect(no('facts', { facts: { ...f, name: ' ' } })).toBe('name'); expect(no('facts', { facts: f })).toBe('none')
  expect(no('special', { name: 'Old', date: '2026-12-01', hours: 'Closed' })).toBe('date'); expect(no('special', { name: 'Twice', date: '2026-12-25', hours: 'Closed' })).toBe('date'); expect(no('paste', { q: 'q1', bot: 0, text: '' })).toBe('text')
  expect(book).toEqual(makeBook())
})
test('undo restores every kind of change, also after moving to another business', () => {
  const s = fresh()
  for (const [t, a] of [['fixAll'], ['fix', { id: 'dirB' }], ['merge', { id: 'maps2' }], ['check'], ['reply', { id: 'm11', text: 'Thank you.' }], ['flag', { id: 'm12', reason: 'x' }], ['special', { name: 'New Year', date: '2027-01-01', hours: 'Closed' }], ['question', { text: 'Which dentist treats children?' }]]) {
    const d = run(s, t, a); expect(d.said.undo).toBe(true); expect(d.book).not.toEqual(s.book); expect(run(run(d, 'shop', { id: 'seekh' }), 'undo').book).toEqual(s.book)
  }
})
test('the businesses do not touch each other, and the report crosses into a new month', () => {
  let s = run(fresh(), 'fixAll'); expect(s.book.shops.seekh).toEqual(makeBook().shops.seekh)
  for (let i = 0; i < 3; i++) { s = run(s, 'check'); agree(s) }
  expect(L.monthsOf(shop(s))[0]).toBe('2027-01'); const r = L.reportRows(shop(s), '2027-01', s.book.today); expect(r.prev.month).toBe('2026-12'); expect(r.prev.listRight).toBe(r.prev.listTotal)
  s = run(s, 'shop', { id: 'seekh' }); s = run(s, 'fixAll'); s = run(s, 'check'); agree(s); expect(L.answerTally(shop(s))).toMatchObject({ wrong: 0 })
})
test('CSV is safe to open and holds the same numbers', () => {
  const s = fresh(), out = L.csv(shop(s), '2026-12', s.book.today), t = L.answerTally(shop(s)); expect(out).toContain(`${t.right} of ${t.stated} facts stated`); expect(out.split('\r\n').some(l => /^[=+@-]/.test(l))).toBe(false)
})
test('totals agree after a long random run', () => {
  let s = fresh(), seed = 7; const rnd = n => (seed = (seed * 48271) % 2147483647) % n
  for (let i = 0; i < 100; i++) {
    const x = shop(s), l = x.listings[rnd(x.listings.length)], r = x.reviews[rnd(x.reviews.length)], moves = [['shop', { id: ['muskaan', 'gulmohar', 'seekh'][rnd(3)] }], ['fix', { id: l.id }], ['merge', { id: l.id }], ['check'], ['reply', { id: r.id, text: 'Thank you.' }], ['flag', { id: r.id, reason: 'x' }], ['facts', { facts: { ...x.facts, hours: `${8 + rnd(4)} am to ${5 + rnd(5)} pm`, area: ['Sector 18 Noida', 'Rajpur Road Dehradun', 'Boring Road Patna', 'Lake Road'][rnd(4)] } }], ['paste', { q: 'q1', bot: rnd(3), text: answers[rnd(3)].text }], ['undo'], ['fixAll']]
    const [type, a] = moves[rnd(moves.length)]; if (type !== 'undo' && type !== 'shop' && L.refuse(s.book, { type, ...a })) continue
    s = run(s, type, a); agree(s)
  }
}, 20000)

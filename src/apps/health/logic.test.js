import { expect, test } from 'vitest'
import * as L from './logic.js'
import { makeClaims, NOW, POLICIES } from './data.js'
const seed = L.start(makeClaims(), NOW), sum = (l, f) => l.reduce((s, x) => s + f(x), 0)
const play = (s, ...acts) => acts.reduce(L.reducer, s), get = (s, id) => L.all(s).find(v => v.id === id)
const why = (s, a) => L.refuse(s, a)?.[0]

// Every screen must show the same rupees, whatever was done before.
function agree(s) {
  const l = L.all(s), h = L.heldUp(l), m = L.money(l), g = L.ageing(l, s.now), k = L.causeCost(l), b = L.badges(l)
  expect(h.total).toBe(sum(Object.values(h.by), x => x)); expect(g.total).toBe(h.total); expect(sum(g.rows, r => r.total)).toBe(h.total); expect(sum(k, r => r.open)).toBe(h.by.dispute)
  expect(m.all.approved).toBe(m.all.received + m.all.bank + m.all.dispute + m.all.lost); expect(m.all.bank).toBe(h.by.bank)
  for (const f of ['approved', 'received', 'bank', 'dispute', 'lost']) expect(sum(m.rows, r => r[f])).toBe(m.all[f])
  expect(m.all.received).toBe(sum(l, v => v.paid)); for (const r of k) expect(r.total).toBe(r.open + r.won + r.lost)
  const c = L.clean(l).all; expect(c.n).toBe(c.clean + c.asked + c.refused); expect(sum(L.speed(l).rows, r => r.n)).toBe(L.speed(l).all.n)
  expect(b.admissions + b.claims + b.rejections).toBe(L.needs(l).length); expect(sum(L.STAGES, ([k]) => l.filter(v => v.stage === k).length)).toBe(l.length)
  for (const v of l) { expect(v.sum.ask + v.sum.patient).toBe(v.sum.total); expect(sum(L.grouped(v.lines), x => x.amount)).toBe(v.sum.total); expect(v.log.every((x, i) => !i || x.at >= v.log[i - 1].at), v.id).toBe(true) }
  const last = k => L.CSV[k](l, s.now).split('\r\n').at(-1).split(',').map(Number)
  expect(last('ageing').at(-1)).toBe(h.total); expect(last('money').slice(1, 3)).toEqual([m.all.approved, m.all.received])
}

test('bill above approval and a missing implant sticker stop the claim', () => {
  const v = get(seed, 'C-201'); expect(v.check.ready).toBe(false); expect(v.check.missing).toEqual(['Implant sticker']); expect(v.over).toBe(34000)
  expect(why(seed, { type: 'send', id: 'C-201' })).toContain('Implant sticker')
  const s = play(seed, { type: 'attach', id: 'C-201', doc: 'Implant sticker' }); expect(why(s, { type: 'send', id: 'C-201' })).toContain('₹34,000 above the approval')
})
test('warnings alone do not stop a claim', () => { const r = get(seed, 'C-203').check; expect(r.ready).toBe(true); expect(r.risks).toHaveLength(2) })
test('clock turns late after the limit', () => {
  expect(get(seed, 'C-202').clock).toEqual({ state: 'late', left: -15 }); expect(get(seed, 'C-204').clock).toEqual({ state: 'soon', left: 35 }); expect(get(seed, 'C-201').clock.state).toBe('not sent')
})
test('the insurer clock stops while a question is with us', () => {
  const a = get(seed, 'C-199'), s = play(seed, { type: 'tick', min: 60 }), b = get(s, 'C-199'); expect(a.clock.left).toBe(45); expect(b.clock.left).toBe(45); expect(b.next.key).toBe('query')
  const r = play(s, { type: 'reply', id: 'C-199', text: 'Note attached', paper: true }, { type: 'tick', min: 15 }); expect(get(r, 'C-199').clock.left).toBe(30)
})
test('the family pays what the policy does not cover, and the reasons add up', () => {
  const x = get(seed, 'C-203').sum; expect([x.nopay, x.roomOver, x.copay, x.patient]).toEqual([2100, 4000, 9150, 15250])
})
test('eligibility warns in plain words, and an ended policy cannot be used', () => {
  const at = (n, f) => L.eligibility(POLICIES[n], { treat: 'Knee replacement', rate: 7000, days: 4, estimate: 180000, ...f }, NOW)
  expect(at(0).filter(e => e.level === 'warn').map(e => e.name)).toEqual(['Room above the policy limit', '10% co-pay']); expect(at(1).find(e => e.name === 'In the waiting period').text).toContain('15 Jun 2028'); expect(at(3)[0].level).toBe('stop')
  expect(why(seed, { type: 'register', policy: POLICIES[3], patient: 'Omkar Bhat', treat: 'Fever care', room: 'General ward', days: 2, estimate: 40000 })).toContain('ended on 30 Nov 2026')
})
test('sample data agrees on every screen', () => { agree(seed); expect(seed.claims.length).toBeGreaterThan(20); expect(L.heldUp(L.all(seed)).total).toBe(943730) })

const kavita = { type: 'register', policy: POLICIES[0], patient: 'Kavita Deshmukh', treat: 'Gallbladder operation', room: 'Shared room', days: 2, estimate: 95000 }
test('central flow: admit, approval, bill grows, enhancement, question, final bill, short payment, appeal, money back', () => {
  let s = play(seed, kavita); const id = 'C-207', now = () => get(s, id), go = (...a) => { s = play(s, ...a.map(x => ({ id, ...x }))); agree(s) }, before = L.all(seed)
  expect(now().next.key).toBe('attach'); expect(L.badges(L.all(s)).admissions).toBe(3); expect(why(s, kavita)).toContain('already in use')
  go(...['Photo ID', 'Doctor note', 'Cost estimate'].map(doc => ({ type: 'attach', doc })), { type: 'send' }); expect(now().req.amount).toBe(85500)
  go({ type: 'tick', min: 60 }); expect(now().stage).toBe('admitted'); expect(now().approved).toBe(85500)
  go({ type: 'tick', min: 60 }, { type: 'tick', min: 60 }); expect(now().over).toBeGreaterThan(0); expect(now().next.key).toBe('enhance')
  const need = L.forecast(now()).ask; expect(why(s, { type: 'enhance', id, total: 80000, why: 'Extra procedure' })).toContain('already approved'); expect(why(s, { type: 'enhance', id, total: need })).toBe('Choose a reason.')
  go({ type: 'enhance', total: need, why: 'Extra procedure' }); expect(now().stage).toBe('enhance')
  go({ type: 'tick', min: 15 }); expect(now().question.why).toBe('Why the bill went up'); expect(why(s, { type: 'reply', id, text: 'x' })).toContain("Attach the doctor's note")
  go({ type: 'reply', text: 'Note attached', paper: true }, { type: 'tick', min: 60 }); expect(now().approved).toBe(need)
  go({ type: 'tick', to: L.nextMoment(now(), s.now) }); while (now().next.key === 'ward') go({ type: 'tick', to: L.nextMoment(now(), s.now) })
  expect(now().next.key).toBe('close'); go({ type: 'close' }); expect(now().sum.ask).toBe(need); expect(now().held).toEqual({ part: 'us', amount: need })
  expect(why(s, { type: 'send', id })).toContain('Discharge summary'); go(...now().check.missing.map(doc => ({ type: 'attach', doc })), { type: 'send' }); expect(now().held.part).toBe('answer')
  go({ type: 'tick', min: 180 }); expect(now().next.key).toBe('collect'); go({ type: 'discharge', how: 'UPI' }); expect(now().patientPaid).toBe(now().sum.patient)
  go({ type: 'tick', to: L.nextMoment(now(), s.now) }); const d = now().dispute; expect(d.kind).toBe('short'); expect(now().paid).toBe(need - d.amount); expect(L.where(now())).toEqual(['rejections', id])
  expect(why(s, { type: 'appeal', id, text: 'x', papers: [] })).toContain('Attach'); go({ type: 'appeal', text: L.letter(now(), s.now), papers: [d.paper] })
  go({ type: 'tick', to: L.nextMoment(now(), s.now) }); expect(now().dispute.result.won).toBe(d.amount); expect(now().paid).toBe(need); expect(now().held).toBe(null)
  const after = L.all(s); expect(L.clean(after).all.asked).toBeGreaterThan(L.clean(before).all.asked); expect(L.money(after).all.received).toBeGreaterThan(L.money(before).all.received)
  expect(L.causeCost(after).find(r => r.cause === 'rate').won).toBe(3000 + d.amount); expect(L.speed(after).rows[0].n).toBeGreaterThan(L.speed(before).rows[0].n)
})
test('one hour later: a late insurer answers after a call, payments land, a short payment opens a case', () => {
  const s = play(seed, { type: 'call', id: 'C-202' }, { type: 'tick', min: 60 }); agree(s)
  expect(get(s, 'C-202').stage).toBe('admitted'); expect(get(s, 'C-204').stage).toBe('approved'); expect(get(s, 'C-194').stage).toBe('settled'); expect(get(s, 'C-193').dispute.amount).toBe(14800); expect(s.said.text).toContain('more updates')
  expect(get(play(seed, { type: 'tick', min: 30 }), 'C-202').stage).toBe('preauth')
})
test('sending without the doctor reason brings a question', () => {
  const s = play(seed, { type: 'send', id: 'C-203' }, { type: 'tick', min: 60 }); expect(get(s, 'C-203').question.why).toBe('Diagnosis changed')
  expect(get(play(seed, { type: 'attach', id: 'C-203', doc: L.REASON_NOTE }, { type: 'send', id: 'C-203' }, { type: 'tick', min: 120 }), 'C-203').stage).toBe('approved')
})
test('a refused claim can be won, a weak appeal fails, and a late one is lost', () => {
  const win = play(seed, { type: 'appeal', id: 'C-190', text: 'x', papers: ['Implant invoice'] }, { type: 'tick', min: 1740 }); agree(win); expect(get(win, 'C-190').paid).toBe(109700)
  const weak = play(seed, { type: 'appeal', id: 'C-200', text: 'x', papers: ['Old policy papers'] }, { type: 'tick', min: 120 }); expect(get(weak, 'C-200').dispute.result.why).toContain('refused the appeal')
  const late = play(seed, { type: 'tick', min: 1440 * 20 }); agree(late); expect(get(late, 'C-192').dispute.result.why).toBe('Appeal date passed')
  const off = play(seed, { type: 'accept', id: 'C-192', why: L.LOSE_WHY[0] }); agree(off); expect(L.heldUp(L.all(off)).by.dispute).toBe(118700)
})
test('a payment that lands before discharge still leaves the family part to collect', () => {
  const s = play(seed, { type: 'tick', min: 2880 }), v = get(s, 'C-195'); expect(v.paid).toBe(76050); expect(v.next.key).toBe('collect'); expect(get(play(s, { type: 'discharge', id: 'C-195', how: 'Cash' }), 'C-195').next.word).toBe('Paid')
})
test('undo gives back exactly what was there, until time moves', () => {
  const a = play(seed, { type: 'call', id: 'C-202' }), b = play(a, { type: 'undo' }); expect(b.claims).toBe(seed.claims); expect(play(a, { type: 'tick', min: 15 }).past).toBe(null)
})
test('totals agree through a long run of mixed actions', () => {
  let s = seed, r = 7; const rnd = n => (r = (r * 48271) % 2147483647) % n
  for (let i = 0; i < 260; i++) {
    const l = L.needs(L.all(s)), v = l[rnd(Math.max(1, l.length))]
    const a = !v || rnd(4) === 0 ? { type: 'tick', min: rnd(2) ? 15 : 60 } : { attach: { type: 'attach', doc: v.next.doc }, send: { type: 'send' }, enhance: { type: 'enhance', total: L.forecast(v).ask, why: 'Longer stay' }, query: { type: 'reply', text: 'x', paper: true }, late: { type: 'call' }, chase: { type: 'call' }, close: { type: 'close' }, collect: { type: 'discharge', how: 'Cash' }, refused: rnd(2) ? { type: 'appeal', text: 'x', papers: [v.dispute?.paper] } : { type: 'accept', why: 'The insurer is right' } }[v.next.key]
    s = L.reducer(s, { ...a, id: v?.id }); if (i % 5 === 0) agree(s)
  }
  agree(s)
})
test('moving time says when a bill has just passed its approval', () => {
  let s = play(seed, kavita, ...['Photo ID', 'Doctor note', 'Cost estimate'].map(doc => ({ type: 'attach', id: 'C-207', doc })), { type: 'send', id: 'C-207' }, { type: 'tick', min: 120 })
  s = play(s, { type: 'tick', min: 60, id: 'C-207' }); expect(s.said.text).toContain('Kavita Deshmukh: the bill has passed the approval')
})

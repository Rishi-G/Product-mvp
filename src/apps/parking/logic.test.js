import { describe, expect, test } from 'vitest'
import { auditDay, auditShift, badges, bill, byId, canLeave, feeLines, freeBays, hoursOver, inBay, inFilter, isOpen, laneNow, laneQueue, likely, needs, paidOn, passProblem, quote, reducer, shiftOf, startProblems, statusOf, tariff, ticketTotals } from './logic.js'
import { distance, plateProblem, repair, showPlate, spoil } from './plate.js'
import { EMPTY, seed } from './data.js'

const run = (s, ...actions) => actions.reduce(reducer, s)
const sum = (l, f) => l.reduce((n, x) => n + f(x), 0)
const lot = (t = 600, more = {}) => ({ ...EMPTY, clock: t, ...more })
const start = (plate, hours = 1, vehicle = 'car', bay = 'A1') => ({ type: 'start', plate, vehicle, bay, hours })
const tick = min => ({ type: 'tick', min })
const one = s => s.sessions.at(-1)
const pay = (s, mode, amount, reason) => reducer(s, { type: 'pay', id: one(s).id, mode, amount, reason })

describe('price', () => {
  test('tariff rounds up by the hour and stops at the cap, each day', () => {
    expect(tariff(0)).toBe(0); expect(tariff(60)).toBe(40); expect(tariff(61)).toBe(60); expect(tariff(1440)).toBe(200); expect(tariff(1441)).toBe(240); expect(tariff(5000)).toBe(800)
  })
  test('with a tariff of 12.5 the lines are whole rupees and add up to the fee', () => {
    const rates = { firstHour: 12.5, perHour: 12.5, cap: 200 }
    for (const type of ['car', 'bike']) for (let m = 1; m < 4000; m += 37) { const f = feeLines(m, type, rates); expect(f.lines.every(l => Number.isInteger(l[1]))).toBe(true); expect(sum(f.lines, l => l[1])).toBe(f.total) }
  })
  test('two-wheelers pay half and the overstay charge starts only after the grace', () => {
    let s = run(lot(), start('DL05SK9034', 1, 'bike', 'D3'), tick(60)); expect(bill(s, one(s)).total).toBe(20)
    s = reducer(s, tick(10)); expect(statusOf(s, one(s))).toBe('grace'); expect(bill(s, one(s)).total).toBe(30)
    s = reducer(s, tick(1)); expect(statusOf(s, one(s))).toBe('overstay'); expect(bill(s, one(s)).total).toBe(80)
  })
  test('new prices change open sessions only', () => {
    const a = seed(), b = reducer(a, { type: 'rates', rates: { ...a.rates, firstHour: 100, cap: 400 } })
    for (const x of a.sessions) { const y = byId(b.sessions, x.id); if (isOpen(x)) { if (!x.pass && x.type !== 'bike') expect(bill(b, y).total).toBeGreaterThan(bill(a, x).total) } else expect(bill(b, y)).toEqual(bill(a, x)) }
    expect(auditDay(b).expected).toBe(auditDay(a).expected)
  })
})

describe('plates', () => {
  test('Indian formats are checked, BH series too', () => {
    for (const p of ['DL03CK4821', 'dl 3c ab 1234', 'UP16-BT-8042', '24BH4417CD', 'HR26 DD 4004']) expect(plateProblem(p)).toBe('')
    for (const p of ['', 'DL03CK', 'XX03CK4821', 'DL00CK4821', 'DL03CK0000', '19BH4417CD', '24BH4417IO', '24BH441CD', 'HELLO']) expect(plateProblem(p)).not.toBe('')
    expect(showPlate('24BH4417CD')).toBe('24\u00a0BH\u00a04417\u00a0CD')
  })
  test('look-alike characters are repaired by their place in the format', () => {
    expect(spoil('UP16BT8042', 'confused').raw).toBe('UP168TB042'); expect(repair('UP168TB042')).toBe('UP16BT8042')
    expect(repair('UP16BT8042')).toBe(null); expect(repair('DL03C?4?21')).toBe(null)
  })
  test('a look-alike is closer than a different plate', () => expect(distance('DL08CE5OO5', 'DL08CE5005')).toBeLessThan(distance('DL08CE5115', 'DL08CE5005')))
})

describe('gates', () => {
  test('a clear read opens the barrier and starts a session by itself', () => {
    const a = seed(), clean = reducer(a, { type: 'turnAway', read: laneNow(a, 'entry').id }), s = reducer(clean, { type: 'arrive', lane: 'entry', cond: 'clear' })
    expect(s.gates.entry.open).toBe(true); expect(s.sessions).toHaveLength(a.sessions.length + 1); expect(inBay(one(s))).toBe(true); expect(laneNow(s, 'entry')).toBeUndefined()
  })
  test.each(['dirty', 'confused', 'none'])('a %s plate waits for a person, and the correction keeps old and new', cond => {
    let s = run(lot(), { type: 'arrive', lane: 'entry', cond }); const r = laneNow(s, 'entry')
    expect(s.gates.entry.open).toBe(false); expect(s.sessions).toHaveLength(0); expect(r.stage).toBe('check')
    s = reducer(s, { type: 'confirm', read: r.id, plate: r.actual, why: 'x' })
    expect(one(s).plate).toBe(r.actual); expect(s.gates.entry.open).toBe(true); expect(s.corrections).toEqual([expect.objectContaining({ from: r.raw, to: r.actual, lane: 'entry' })])
  })
  test('an invalid plate changes nothing', () => { const s = run(lot(), { type: 'arrive', lane: 'entry', cond: 'dirty' }); expect(reducer(s, { type: 'confirm', read: laneNow(s, 'entry').id, plate: 'NOPE' })).toBe(s) })
  test('likely matches put the right car first', () => { const s = seed(), x = s.sessions.find(q => q.plate === 'DL08CE5005'), a = reducer(s, { type: 'arrive', lane: 'exit', cond: 'dirty', session: x.id }); expect(likely(a, laneNow(a, 'exit'))[0].session.id).toBe(x.id) })
  test('plate already inside: closed, then the missed exit is closed as unpaid and a new session starts', () => {
    let s = run(lot(), start('DL08CE5005', 2), tick(70), { type: 'arrive', lane: 'entry', cond: 'inside' }); expect(laneNow(s, 'entry').stage).toBe('inside'); expect(s.gates.entry.open).toBe(false)
    s = reducer(s, { type: 'missedExit', read: laneNow(s, 'entry').id, reason: 'Exit camera was down' })
    expect(statusOf(s, s.sessions[0])).toBe('unpaid'); expect(s.sessions).toHaveLength(2); expect(s.sessions.filter(isOpen)).toHaveLength(1)
  })
  test('a blocked vehicle is held, and letting it in needs a decision that is logged', () => {
    let s = run(lot(), { type: 'arrive', lane: 'entry', cond: 'blocked' }); expect(laneNow(s, 'entry').stage).toBe('blocked'); expect(s.sessions).toHaveLength(0)
    s = reducer(s, { type: 'letIn', read: laneNow(s, 'entry').id, reason: 'Emergency' }); expect(s.sessions).toHaveLength(1); expect(one(s).log.at(-1).text).toContain('Emergency')
  })
  test('exit without a session: held, daily cap charged, and flagged if nothing is paid', () => {
    let s = run(lot(), { type: 'arrive', lane: 'exit', cond: 'nomatch' }); expect(laneNow(s, 'exit').stage).toBe('nomatch')
    s = reducer(s, { type: 'chargeCap', read: laneNow(s, 'exit').id }); expect(laneNow(s, 'exit').stage).toBe('pay'); expect(bill(s, one(s)).total).toBe(200)
    s = pay(s, 'cash', 0, 'Refused'); expect(auditShift(s, shiftOf(600)).flags).toEqual([expect.objectContaining({ type: 'no_session', loss: 200 })])
  })
  test('FASTag and pass cars leave by themselves, others wait to pay and get their bay back if they turn round', () => {
    const s = seed()
    for (const x of canLeave(s, 'clear')) { const a = reducer(s, { type: 'arrive', lane: 'exit', cond: 'clear', session: x.id }), y = byId(a.sessions, x.id); expect(statusOf(a, y)).toBe('ended'); expect(a.gates.exit.open).toBe(true); expect(paidOn(a, 'session', x.id)).toBe(bill(s, x).total) }
    for (const x of canLeave(s, 'unpaid')) { const a = reducer(s, { type: 'arrive', lane: 'exit', cond: 'clear', session: x.id }); expect(laneNow(a, 'exit').stage).toBe('pay'); expect(a.gates.exit.open).toBe(false); const b = reducer(a, { type: 'turnAway', read: laneNow(a, 'exit').id }); expect(byId(b.sessions, x.id).bay).toBe(x.bay); expect(bill(b, byId(b.sessions, x.id)).total).toBe(bill(s, x).total) }
  })
  test('vehicles queue behind the one that is waiting', () => {
    let s = run(lot(), { type: 'arrive', lane: 'entry', cond: 'dirty' }, { type: 'arrive', lane: 'entry', cond: 'clear' }); expect(laneQueue(s, 'entry')).toHaveLength(1); expect(s.sessions).toHaveLength(0)
    s = reducer(s, { type: 'turnAway', read: laneNow(s, 'entry').id }); expect(s.sessions).toHaveLength(1); expect(laneQueue(s, 'entry')).toHaveLength(0)
  })
  test('when every bay is taken the barrier stays closed', () => {
    let s = lot(); while (freeBays(s).some(b => b.kind === 'any')) s = reducer(s, { type: 'arrive', lane: 'entry', cond: 'clear', vehicle: { actual: `DL09CA${1000 + s.seq}`, type: 'car', paint: 0, plateKind: 'private', tag: null } })
    s = reducer(s, { type: 'arrive', lane: 'entry', cond: 'clear', vehicle: { actual: 'HR26CA7777', type: 'car', paint: 0, plateKind: 'private', tag: null } }); expect(laneNow(s, 'entry').stage).toBe('full'); expect(s.gates.entry.open).toBe(false)
  })
})

describe('sessions and tickets', () => {
  test('starting by hand is checked', () => {
    const s = seed(), ok = { plate: 'DL03CA1111', type: 'car', bay: 'A6', hours: 2 }
    expect(startProblems(s, ok)).toEqual({}); expect(startProblems(s, { ...ok, plate: 'DL08CE5005' }).plate).toMatch(/already/); expect(startProblems(s, { ...ok, plate: 'UP16TT5530' }).plate).toMatch(/blocked/)
    expect(startProblems(s, { ...ok, bay: 'A1' }).bay).toMatch(/taken/); expect(startProblems(s, { ...ok, bay: 'D6' }).bay).toMatch(/fit/); expect(startProblems(s, { ...ok, hours: 0 }).hours).toBeTruthy()
  })
  test('extending clears an overstay, moving frees the old bay', () => {
    let s = run(lot(), start('DL08CE5005'), tick(80)); expect(hoursOver(s, one(s))).toBe(1)
    s = run(s, { type: 'extend', id: one(s).id, hours: 1 }, { type: 'move', id: one(s).id, bay: 'B2' }); expect(statusOf(s, one(s))).toBe('active'); expect(freeBays(s).some(b => b.id === 'A1')).toBe(true)
  })
  test('an overstay ticket replaces the charge, so nobody pays twice, and later hours are still charged', () => {
    let s = run(lot(), start('DL08CE5005'), tick(80)); const before = bill(s, one(s)).total
    s = reducer(s, { type: 'ticket', kind: 'overstay', plate: 'DL08CE5005' }); expect(bill(s, one(s)).total).toBe(before); expect(s.tickets[0].amount).toBe(50)
    expect(quote(s, 'overstay', 'DL08CE5005').problem).toMatch(/already/); s = reducer(s, tick(60)); expect(bill(s, one(s)).total).toBe(before + 20 + 50)
  })
  test('waived and disputed tickets are not asked for at the exit', () => {
    for (const status of ['waived', 'disputed']) { let s = run(lot(), start('DL08CE5005'), tick(80), { type: 'ticket', kind: 'overstay', plate: 'DL08CE5005' }); s = reducer(s, { type: 'ticketStatus', id: s.tickets[0].id, status, reason: 'x' }); expect(bill(s, one(s)).total).toBe(60); s = pay(s, 'upi', 60); expect(auditDay(s).owed).toBe(0) }
  })
  test('ticket rules', () => { const s = seed(); expect(quote(s, 'overstay', 'UP14GG7007').problem).toMatch(/still has/); expect(quote(s, 'no_session', 'UP14GG7007').problem).toMatch(/open session/); expect(quote(s, 'blocking', 'UP14GG7007').amount).toBe(500); expect(quote(s, 'no_session', 'HR01AA2222').amount).toBe(300) })
  test('a pass covers parking but not overstay', () => {
    let s = run(lot(), start('DL08CE5005'), tick(80)); expect(passProblem(s, 'P-198', '')).toMatch(/ended/); expect(passProblem(s, 'zz', '')).toMatch(/No pass/); expect(passProblem(s, 'p-204', one(s).id)).toBe('')
    s = reducer(s, { type: 'usePass', id: one(s).id, no: 'P-204' }); expect(bill(s, one(s)).total).toBe(50)
  })
})

describe('money', () => {
  test('a clean shift has no leak', () => { let s = run(lot(), start('DL08CE5005'), tick(30)); s = reducer(pay(s, 'cash', 40), { type: 'handOver', shift: 1, amount: 40 }); expect(auditShift(s, 1).flags).toHaveLength(0); expect(auditShift(s, 1).leak).toBe(0) })
  test('each kind of leak is found once', () => {
    const d = auditDay(seed()), all = d.shifts.flatMap(h => h.flags), of = t => all.filter(f => f.type === t)
    expect(of('no_session').map(f => f.loss)).toEqual([200]); expect(of('short').map(f => f.loss)).toEqual([60]); expect(of('unpaid').map(f => f.loss)).toEqual([60]); expect(of('plate').map(f => f.loss)).toEqual([0]); expect(of('cash_gap').map(f => f.loss)).toEqual([100])
  })
  test('the lines a person sees add up to the shift and the day', () => {
    const s = seed(), d = auditDay(s)
    for (const h of d.shifts) { expect(sum(h.flags, f => f.loss)).toBe(h.leak); expect(h.leak).toBe(h.owed + Math.max(0, h.cashGap || 0)); expect(h.takenTotal).toBe(h.taken.cash + h.taken.upi + h.taken.fastag) }
    expect(d.collected).toBe(d.taken); expect(d.taken).toBe(sum(s.payments.filter(p => p.t >= -120), p => p.amount)); expect(d.expected - d.collected).toBe(d.owed)
  })
  test('taking more than is due records only what is due', () => { let s = run(lot(), start('DL08CE5005'), tick(30)); s = pay(s, 'cash', 100); expect(auditDay(s).taken).toBe(40); expect(auditDay(s).owed).toBe(0) })
  test('a shortfall under half a rupee is not a flag', () => { let s = run(lot(600, { rates: { ...EMPTY.rates, firstHour: 40.4 } }), start('DL08CE5005'), tick(30)); s = pay(s, 'cash', 40); expect(auditShift(s, 1).flags).toHaveLength(0) })
  test('money collected later clears the flag of the shift the car left in', () => {
    let s = seed(); const x = s.sessions.find(q => q.plate === 'DL08CG5518'), before = auditDay(s)
    s = reducer(s, { type: 'pay', id: x.id, mode: 'upi', amount: 60 }); const d = auditDay(s); expect(d.shifts[1].flags.some(f => f.type === 'unpaid')).toBe(false); expect(d.expected).toBe(before.expected); expect(d.owed).toBe(before.owed - 60); expect(d.shifts[2].taken.upi).toBe(before.shifts[2].taken.upi + 60); expect(d.collected).toBe(d.taken)
  })
  test('ticket totals agree with the ages', () => { const t = ticketTotals(seed()); expect(sum(t.ages, a => a[1].amount)).toBe(t.open.amount) })
})

test('sample day: the counts on the tabs, lists and map agree', () => {
  const s = seed(), parked = s.sessions.filter(inBay)
  expect(s.sessions).toHaveLength(33); expect(new Set(parked.map(x => x.bay)).size).toBe(parked.length); expect(parked).toHaveLength(16)
  expect(s.sessions.filter(x => inFilter(s, x, 'active'))).toHaveLength(16); expect(badges(s)).toEqual({ gates: 1, sessions: 2, tickets: 1, money: 5 }); expect(needs(s)[0].to).toEqual(['gates', 'entry'])
  expect(s.sessions.every(x => plateProblem(x.plate) === '')).toBe(true)
})
test('undo puts everything back, and reset restores the sample', () => {
  const s = seed(), a = reducer(s, { type: 'ticket', kind: 'overstay', plate: 'DL08CE5005' }), b = reducer(a, { type: 'undo' })
  expect(b.tickets).toEqual(s.tickets); expect(b.sessions).toEqual(s.sessions); expect(b.undo).toBe(null); expect(reducer(a, { type: 'reset', state: seed() }).tickets).toHaveLength(s.tickets.length)
})
test('a finished shift asks for its cash count, also after the cash day has changed', () => {
  let s = run(lot(1000), start('DL08CE5005'), tick(30)); s = pay(s, 'cash', 40); expect(badges(s).money).toBe(0)
  s = reducer(s, tick(300)); expect(auditDay(s).taken).toBe(0); expect(badges(s).money).toBe(1); expect(needs(s)[0].title).toBe('Count ₹40 cash')
  expect(badges(reducer(s, { type: 'handOver', shift: 2, amount: 40 })).money).toBe(0)
})
test('old states are never changed in place', () => { const s = seed(), copy = structuredClone(s); run(s, tick(60), { type: 'arrive', lane: 'exit', cond: 'dirty' }, { type: 'ticket', kind: 'overstay', plate: 'DL08CE5005' }); expect(s).toEqual(copy) })

test('the whole chain: dirty plate, corrected, parked, overstays, ticketed, leaves by camera, pays, shows in Money', () => {
  let s = seed(); s = reducer(s, { type: 'turnAway', read: laneNow(s, 'entry').id }); const day0 = auditDay(s), taken0 = ticketTotals(s)
  s = reducer(s, { type: 'arrive', lane: 'entry', cond: 'dirty' }); const r = laneNow(s, 'entry'); expect(r.raw).toContain('?'); expect(badges(s).gates).toBe(1)
  s = reducer(s, { type: 'confirm', read: r.id, plate: r.actual, why: 'Dirty or damaged plate' }); const id = one(s).id, x = () => byId(s.sessions, id); expect(s.parked).toBe(id); expect(inBay(x())).toBe(true); expect(badges(s).gates).toBe(0)
  s = run(s, tick(60), tick(60)); expect(statusOf(s, x())).toBe('grace'); const waiting = badges(s).sessions
  s = reducer(s, tick(15)); expect(statusOf(s, x())).toBe('overstay'); expect(badges(s).sessions).toBe(waiting + 1); expect(needs(s).some(n => n.key === id)).toBe(true); expect(bill(s, x()).total).toBe(80 + 50)
  s = reducer(s, { type: 'ticket', kind: 'overstay', plate: r.actual }); const t = s.tickets.at(-1); expect(t.evidence).toMatchObject({ read: r.id, over: 15 }); expect(needs(s).some(n => n.key === id)).toBe(false); expect(ticketTotals(s).open.amount).toBe(taken0.open.amount + 50)
  s = reducer(s, { type: 'arrive', lane: 'exit', cond: 'clear', session: id }); expect(statusOf(s, x())).toBe('exit'); expect(s.gates.exit.open).toBe(false); expect(bill(s, x()).total).toBe(130)
  s = reducer(s, tick(60)); expect(bill(s, x()).total).toBe(130) // the bill stops when the car reaches the exit
  s = reducer(s, { type: 'pay', id, mode: 'cash', amount: 130 }); expect(s.gates.exit.open).toBe(true); expect(statusOf(s, x())).toBe('ended'); expect(byId(s.tickets, t.id).status).toBe('paid'); expect(ticketTotals(s).open.amount).toBe(taken0.open.amount)
  const d = auditDay(s); expect(d.taken).toBe(day0.taken + 130); expect(d.expected).toBe(day0.expected + 130); expect(d.shifts[2].taken.cash).toBe(130); expect(d.owed).toBe(day0.owed)
  s = reducer(s, { type: 'handOver', shift: 2, amount: 100 }); expect(auditShift(s, 2).flags).toEqual([expect.objectContaining({ type: 'cash_gap', loss: 30 })])
})

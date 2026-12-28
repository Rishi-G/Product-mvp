import { expect, test } from 'vitest'
import { levelFor, gate } from './logic.js'
import { agents } from './data.js'
test('level follows freedom to act and undo', () => expect(agents.map(levelFor)).toEqual([4, 2, 3, 1]))
test('decisions', () => expect(agents.map(a => gate(a).decision)).toEqual(['Fix first', 'Go', 'Stop', 'Fix first']))
test('cost above value blocks a go even with all controls', () => { const g = gate(agents[3]); expect(g.missing).toHaveLength(0); expect(g.overspend).toBe(true) })
test('the lower level option names what it still needs', () => { expect(gate(agents[2]).lower).toContain('named owner'); expect(gate(agents[0]).lower).toContain('in place') })

// ---------- The product around the gate ----------
import { HOUR, advance, agentOf, alerts, badges, blockers, conflict, csv, incidentStep, limitUse, moneyOf, monthOf, needs, openReview, reducer, refuse, reviewStep, ruling, start, stepDown, testState, totals, verdict } from './logic.js'
import { makeBook } from './data.js'
const run = (s, ...actions) => actions.reduce(reducer, s)
const as = id => ({ type: 'person', id })
const NEW = { name: 'Voucher agent', kind: 'money', owner: 'nisha', purpose: 'Sends vouchers', actsAlone: true, producesWork: true, reversible: false, measure: 'Complaints closed in a day', cost: 30000, value: 90000, limit: 40000 }
const FIVE = ['Activity log', 'Undo plan', 'Human approval', 'Stop switch', 'Incident drill']
// Every total on every screen must come out the same when counted again from the raw records.
function agree(b) {
  const t = totals(b), m = monthOf(b.clock), rows = [...b.opening, ...b.log].filter(e => e.cost !== undefined && monthOf(e.at) === m), add = (l, k) => l.reduce((s, x) => s + x[k], 0)
  expect(t.cost).toBe(add(rows, 'cost')); expect(t.value).toBe(add(rows, 'value')); expect(t.net).toBe(t.value - t.cost - t.lost); expect(t.left).toBe(b.budget - t.cost)
  expect(t.lost).toBe(b.incidents.filter(i => monthOf(i.at) === m).reduce((s, i) => s + i.loss - i.back, 0))
  for (const k of ['cost', 'value', 'lost', 'net']) expect(add(t.rows, k)).toBe(t[k])
  expect(csv(b).split('\r\n').at(-1)).toBe(`Total,,,,${t.cost},${t.value},${t.lost},${t.net},,,`)
  const c = badges(b); expect(Object.values(c).reduce((s, n) => s + n, 0)).toBe(needs(b).length)
  expect(c.live ?? 0).toBe(b.asks.filter(x => x.status === 'waiting').length + b.incidents.filter(i => i.status === 'open').length)
  b.agents.forEach(a => { if (a.limit) expect(moneyOf(b, a.id).cost).toBeLessThanOrEqual(a.limit); expect(!!openReview(b, a.id)).toBe(a.status === 'review'); if (a.status !== 'live') expect(b.log.filter(e => e.agent === a.id && e.kind === 'run' && e.at > (a.changes.at(-1)?.at ?? 0))).toHaveLength(0) })
  expect(b.reviews.flatMap(r => r.calls.filter(c => c.call === 'Go').map(c => [r, c])).every(([r, c]) => c.by !== r.askedBy)).toBe(true)
}
const registered = () => { const s = run(start(makeBook()), { type: 'register', ...NEW }); return [s, 'voucher-agent', openReview(s.book, 'voucher-agent').id] }
const withEvidence = () => { const [s, agent, review] = registered(); return [run(s, ...FIVE.map(control => ({ type: 'evidence', agent, control, note: 'Tried it, works' })), { type: 'test', agent }), agent, review] }
const checked = () => { const [s, agent, review] = withEvidence(); return [run(s, as('farhan'), ...['Named owner', 'Success measure', 'Cost limit', ...FIVE].map(control => ({ type: 'checkEvidence', agent, control, ok: true }))), agent, review] }
const launched = () => { const [s, agent, review] = checked(); return [run(s, { type: 'decide', review, call: 'Go', reason: 'All checked' }, as('nisha')), agent, review] }

test('sample book: ten agents, one of each story, and totals agree', () => {
  const b = makeBook(); expect(b.agents).toHaveLength(10); expect(b.agents.filter(a => a.status === 'live')).toHaveLength(6); agree(b)
  expect(['refund', 'notes', 'tickets', 'report'].map(k => ruling(b, agentOf(b, k)))).toEqual(['Not yet', 'Go', 'Stop', 'Not yet'])
  expect(alerts(b).map(x => x.a.id)).toEqual(['stock']); expect(verdict(b, agentOf(b, 'report')).word).toBe('Stop'); expect(verdict(b, agentOf(b, 'orders')).word).toBe('Keep')
})
test('central flow: register, prove, test, approve, act, incident, stop, move down, relaunch', () => {
  let [s, id, review] = registered(); const first = totals(s.book)
  expect(refuse(s.book, { type: 'decide', review, call: 'Go', reason: 'x' })[0]).toContain('own this agent'); agree(s.book)
  ;[s, id, review] = withEvidence(); expect(testState(s.book, agentOf(s.book, id))).toBe('pass'); expect(reviewStep(s.book, openReview(s.book, id)).do).toBe('other')
  ;[s, id, review] = checked(); expect(blockers(s.book, agentOf(s.book, id))).toEqual([]); expect(reviewStep(s.book, openReview(s.book, id)).do).toBe('decide')
  ;[s, id, review] = launched(); expect(agentOf(s.book, id).status).toBe('live'); agree(s.book)
  s = run(s, { type: 'tick', hours: 1 }); const ask = s.book.asks.at(-1); expect(ask).toMatchObject({ agent: id, status: 'waiting' }); expect(totals(s.book).cost).toBeGreaterThan(first.cost); expect(needs(s.book).some(n => n.id === ask.id)).toBe(true); agree(s.book)
  s = run(s, { type: 'answer', ask: ask.id, ok: true }); expect(s.past).toHaveLength(0); expect(s.said.undo).toBe(false); expect(s.book.log.at(-1).kind).toBe('approved'); agree(s.book)
  s = run(s, { type: 'tick', hours: 24 }); const inc = s.book.incidents.at(-1); expect(inc).toMatchObject({ agent: id, severity: 'High', loss: 6200, status: 'open' }); expect(needs(s.book)[0].id).toBe(inc.id); expect(totals(s.book).lost).toBe(first.lost + 6200); agree(s.book)
  s = run(s, { type: 'stop', agent: id, reason: 'It made a mistake' }); expect(s.book.asks.some(x => x.agent === id && x.status === 'waiting')).toBe(false); const cost = moneyOf(s.book, id).cost
  s = run(s, { type: 'tick', hours: 24 }); expect(moneyOf(s.book, id).cost).toBe(cost)
  expect(incidentStep(s.book, s.book.incidents.at(-1)).do).toBe('right')
  s = run(s, { type: 'putRight', incident: inc.id, how: 'part', back: 5000, note: 'Customer sent it back' }); expect(moneyOf(s.book, id).lost).toBe(1200)
  s = run(s, { type: 'moveDown', incident: inc.id }); const a = agentOf(s.book, id); expect(levelFor(a)).toBe(2); expect(a.monthlyValue).toBe(54000); expect(testState(s.book, a)).toBe('stale'); agree(s.book)
  const again = openReview(s.book, id).id; expect(again).not.toBe(review); expect(conflict(s.book, openReview(s.book, id), 'nisha')).toBeTruthy()
  s = run(s, { type: 'test', agent: id }, as('farhan'), { type: 'decide', review: again, call: 'Go', reason: 'A person checks each one now' }); expect(agentOf(s.book, id).status).toBe('live')
  s = run(s, { type: 'tick', hours: 24 }); expect(moneyOf(s.book, id).cost).toBeGreaterThan(cost); expect(s.book.log.filter(e => e.agent === id && e.kind === 'run').at(-1).text).toContain('Drafted'); expect(s.book.incidents).toHaveLength(4); agree(s.book)
})
test('nobody can approve their own agent, even by handing it over', () => {
  let [s, agent, review] = withEvidence()
  expect(refuse(s.book, { type: 'checkEvidence', agent, control: 'Undo plan', ok: true })[0]).toContain('someone else')
  s = run(s, { type: 'evidence', agent, control: 'Named owner', note: 'Leela takes it', owner: 'leela' }); expect(agentOf(s.book, agent).owner).toBe('leela')
  expect(refuse(s.book, { type: 'decide', review, call: 'Stop', reason: 'x' })[0]).toContain('asked for this launch')
  expect(refuse(run(s, as('leela')).book, { type: 'decide', review, call: 'Stop', reason: 'x' })[0]).toContain('own this agent')
})
test('Go is refused while anything is missing, and evidence alone is not enough', () => {
  let [s, , review] = withEvidence(); s = run(s, as('farhan')); expect(refuse(s.book, { type: 'decide', review, call: 'Go', reason: 'x' })[0]).toContain('not checked yet')
  ;[s, , review] = checked(); expect(refuse(s.book, { type: 'decide', review, call: 'Go', reason: ' ' })[1]).toBe('reason')
  const b = { ...s.book, agents: s.book.agents.map(a => ({ ...a, runs: [] })) }; expect(refuse(b, { type: 'decide', review, call: 'Go', reason: 'x' })[0]).toContain('Sample cases')
})
test('a safety case fails until its control exists', () => {
  let [s, agent] = registered(); s = run(s, { type: 'test', agent }); expect(testState(s.book, agentOf(s.book, agent))).toBe('fail')
  expect(agentOf(s.book, agent).runs[0].results.filter(r => !r.pass && r.safety).map(r => r.name)).toEqual(['Log check', 'Take it back', 'Risky item', 'Stop in the middle'])
})
test('an acting agent cannot return while its incident is open, and the incident is a test case', () => {
  let [s, agent] = launched(); s = run(s, { type: 'tick', hours: 24 }); const incident = s.book.incidents.at(-1).id
  s = run(s, { type: 'stop', agent, reason: 'x' }, { type: 'relaunch', agent }, { type: 'test', agent }); const a = () => agentOf(s.book, agent)
  expect(testState(s.book, a())).toBe('fail'); expect(blockers(s.book, a()).some(b => b.kind === 'incident')).toBe(true)
  s = run(s, { type: 'putRight', incident, how: 'full', note: 'x' }, { type: 'keepLevel', incident, reason: 'Cause is clear' }, { type: 'followDone', incident, at: 0 }, { type: 'closeIncident', incident }, { type: 'test', agent }); expect(ruling(s.book, a())).toBe('Go'); agree(s.book)
})
test('changing permissions moves the step and asks for a new review', () => {
  let s = start(makeBook()); expect(refuse(s.book, { type: 'perms', agent: 'notes', actsAlone: false, producesWork: true, reversible: true, reason: 'x' })[1]).toBe('perms')
  s = run(s, { type: 'perms', agent: 'notes', actsAlone: true, producesWork: true, reversible: true, reason: 'Trusted for 3 months' }); const a = agentOf(s.book, 'notes')
  expect([levelFor(a), a.status, ruling(s.book, a)]).toEqual([3, 'review', 'Stop']); expect(s.book.asks.find(x => x.id === 'A-30').status).toBe('cancelled'); agree(s.book)
  expect(run(s, { type: 'undo' }).book.agents).toEqual(makeBook().agents)
})
test('an agent pauses before its limit and starts again when the limit is raised', () => {
  let s = run(start(makeBook()), ...Array(6).fill({ type: 'tick', hours: 24 })); const a = () => agentOf(s.book, 'stock')
  expect(a()).toMatchObject({ status: 'paused', pausedBy: 'limit' }); expect(refuse(s.book, { type: 'resume', agent: 'stock' })[0]).toContain('Raise the limit'); expect(needs(s.book).some(n => n.title.includes('paused at its limit'))).toBe(true)
  s = run(s, { type: 'plan', agent: 'stock', cost: 38000, value: 60000, limit: 45000, reason: 'Festival stock' }); expect(a().status).toBe('live'); expect(limitUse(s.book, a()).near).toBe(false); agree(s.book)
})
test('a new month starts from zero and limits open again', () => {
  const b = advance(makeBook(), 24 * 18); expect(monthOf(b.clock)).toBe('2027-01'); expect(agentOf(b, 'stock').status).toBe('live'); expect(totals(b).cost).toBeLessThan(10000); agree(b)
})
test('pause all, resume all, stop all', () => {
  let s = run(start(makeBook()), { type: 'all', mode: 'pause', reason: 'Audit' }); expect(s.book.agents.filter(a => a.status === 'live')).toHaveLength(0)
  expect(refuse(s.book, { type: 'answer', ask: 'A-28', ok: true })[0]).toContain('not live'); const cost = totals(s.book).cost; expect(totals(run(s, { type: 'tick', hours: 24 }).book).cost).toBe(cost)
  s = run(s, { type: 'resumeAll' }); expect(s.book.agents.filter(a => a.status === 'live')).toHaveLength(6); expect(agentOf(s.book, 'invoices').status).toBe('paused')
  s = run(s, { type: 'all', mode: 'stop', reason: 'Data leak' }); expect(s.book.agents.filter(a => a.status === 'stopped')).toHaveLength(8); expect(s.book.asks.filter(x => x.status === 'waiting')).toHaveLength(0); agree(s.book)
})
test('step down never lands on an acting step', () => { expect(levelFor(stepDown({ actsAlone: true, reversible: false }))).toBe(2); expect(levelFor(stepDown({ actsAlone: false, producesWork: true }))).toBe(1) })
test('forms get a message with the field that is wrong', () => {
  const b = makeBook(), bad = p => refuse(b, { type: 'register', ...NEW, ...p })?.[1]
  expect([bad({ name: ' ' }), bad({ name: 'refund AGENT' }), bad({ purpose: '' }), bad({ measure: '' }), bad({ cost: '' }), bad({ cost: 'abc' }), bad({ limit: 0 }), bad({})]).toEqual(['name', 'name', 'purpose', 'measure', 'cost', 'cost', 'limit', undefined])
  expect(csv({ ...b, agents: b.agents.map(a => ({ ...a, name: '=1+1' })) })).toContain("'=1+1")
})
test('totals agree through a long random run', () => {
  let s = start(makeBook()), seed = 7, ok = 0; const pick = l => l[(seed = (seed * 1103515245 + 12345) % 2147483648) % l.length]
  for (let i = 0; i < 700; i++) {
    const b = s.book, agent = pick(b.agents).id, r = pick(b.reviews).id, incident = pick(b.incidents).id, yes = pick([true, true, false])
    const a = pick([as(pick(b.people).id), { type: 'tick', hours: pick([1, 1, 1, 24]) }, { type: 'pause', agent, reason: 'x' }, { type: 'resume', agent }, { type: 'stop', agent, reason: 'x' }, { type: 'relaunch', agent }, { type: 'test', agent }, { type: 'evidence', agent, control: pick(FIVE.concat('Named owner', 'Success measure', 'Cost limit')), note: 'x', owner: pick(b.people).id, limit: 50000 }, ...Object.keys(agentOf(b, agent).evidence).map(control => ({ type: 'checkEvidence', agent, control, ok: yes, reason: 'x' })),
      { type: 'decide', review: r, call: pick(['Go', 'Go', 'Not yet', 'Stop']), reason: 'x' }, { type: 'answer', ask: pick(b.asks).id, ok: yes, reason: 'x' }, { type: 'perms', agent, actsAlone: yes, producesWork: true, reversible: pick([true, false]), reason: 'x' }, { type: 'plan', agent, cost: pick([9000, 40000]), value: 50000, limit: pick([60000, 90000]), reason: 'x' }, { type: 'putRight', incident, how: pick(['full', 'none']), note: 'x' }, { type: 'moveDown', incident }, { type: 'followDone', incident, at: 0 }, { type: 'closeIncident', incident }, { type: 'undo' }])
    if (a.type !== 'undo' && refuse(b, a)) continue
    s = reducer(s, a); ok++; agree(s.book)
  }
  expect(ok).toBeGreaterThan(200); expect(HOUR).toBe(3600000)
})

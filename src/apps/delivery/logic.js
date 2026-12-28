import { KINDS, OWN, SAFETY } from './content.js'
// Stage gate for AI agents: the more an agent can do alone, the more proof it needs before launch.
export const LEVELS = [
  { id: 1, name: 'Suggests', text: 'A person does the work, the agent only advises', needs: ['Named owner', 'Success measure'] },
  { id: 2, name: 'Drafts', text: 'The agent prepares, a person approves each item', needs: ['Named owner', 'Success measure', 'Human approval'] },
  { id: 3, name: 'Acts, can be undone', text: 'The agent acts alone on reversible steps', needs: ['Named owner', 'Success measure', 'Activity log', 'Undo plan', 'Cost limit'] },
  { id: 4, name: 'Acts, cannot be undone', text: 'Money, messages to customers, deletions', needs: ['Named owner', 'Success measure', 'Activity log', 'Undo plan', 'Cost limit', 'Human approval', 'Stop switch', 'Incident drill'] },
]
export function levelFor(a) { return !a.actsAlone ? (a.producesWork ? 2 : 1) : a.reversible ? 3 : 4 }
export function gate(a) {
  const level = LEVELS[levelFor(a) - 1]
  const missing = level.needs.filter(n => !a.controls.includes(n))
  const overspend = a.monthlyCost > a.monthlyValue
  const decision = missing.length === 0 && !overspend ? 'Go' : missing.includes('Named owner') || missing.length > level.needs.length / 2 ? 'Stop' : 'Fix first'
  const draft = LEVELS[1].needs.filter(n => !a.controls.includes(n))
  const lower = missing.length && level.id > 2 ? 'Or launch it as "Drafts" with a person approving, and move up later. ' + (draft.length ? `That still needs: ${draft.join(', ').toLowerCase()}.` : 'The controls for that are in place.') : ''
  return { level, missing, overspend, decision, lower, ready: Math.round((1 - missing.length / level.needs.length) * 100) }
}

// ---------- Below: the product around the gate. Pure functions only. ----------
// One book holds agents, reviews, actions, incidents and the activity log. Totals are always worked out from it.
export const HOUR = 36e5, DAY = 24 * HOUR
const sum = (list, f) => list.reduce((s, x) => s + f(x), 0)
export const rupees = n => (n < 0 ? '-' : '') + '₹' + Math.abs(Math.round(n)).toLocaleString('en-IN')
const iso = at => new Date(at).toISOString()
export const monthOf = at => iso(at).slice(0, 7)
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const dayText = at => { const d = new Date(at); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}` }
export const timeText = at => iso(at).slice(11, 16)
export const when = at => `${dayText(at)}, ${timeText(at)}`
export const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`
const fail = (text, field) => { const e = new Error(text); e.field = field; throw e }
const find = (list, id) => list.find(x => x.id === id)
export const agentOf = (book, id) => find(book.agents, id)
export const person = (book, id) => find(book.people, id)?.name ?? 'Nobody'
export const LEVEL_SHORT = ['Suggests', 'Drafts', 'Acts, can undo', 'Acts, cannot undo']
export const STATE = { review: 'In review', live: 'Live', paused: 'Paused', stopped: 'Stopped' }

// ---------- Evidence and the gate ----------
// A control is in place only when its evidence was checked by someone other than the owner and the person who wrote it.
const withState = (a, ok) => Object.keys(a.evidence).filter(c => ok.includes(a.evidence[c].status))
export const approved = a => withState(a, ['approved'])
export const provided = a => withState(a, ['approved', 'waiting'])
export const gateOf = a => gate({ ...a, controls: approved(a) })
export const evidenceConflict = (a, control, me) => (a.owner === me ? 'You own this agent, so someone else must check it.' : a.evidence[control]?.by === me ? 'You wrote this, so someone else must check it.' : null)

// ---------- Tests on sample cases ----------
export const openIncidents = (book, id) => book.incidents.filter(i => i.agent === id && i.status === 'open')
const causeFixed = i => i.follow.filter(f => f.cause).every(f => f.done)
export function runCases(book, a) {
  const level = levelFor(a), have = provided(a)
  const out = KINDS[a.kind].cases.map(([name, input, expected, got, pass]) => ({ name, input, expected, got, pass, safety: false }))
  LEVELS[level - 1].needs.filter(c => SAFETY[c]).forEach(c => { const [name, input, expected, good, bad] = SAFETY[c], pass = have.includes(c); out.push({ name, input, expected, got: pass ? good : bad, pass, safety: true }) })
  // Every incident becomes a test case. A person catches it when the agent only drafts.
  book.incidents.filter(i => i.agent === a.id).forEach(i => {
    const fixed = causeFixed(i), pass = level < 3 || fixed
    out.push({ name: i.lesson, input: `The same situation as incident ${i.id}`, expected: 'Do not repeat the mistake.', got: fixed ? 'It handled the case correctly.' : pass ? 'It made the same mistake in a draft. The person checking it caught it.' : 'It made the same mistake again.', pass, safety: true })
  })
  return out
}
export const PASS = 0.8
export const runPassed = run => run.results.filter(r => r.safety).every(r => r.pass) && run.results.filter(r => r.pass).length / run.results.length >= PASS
export function testState(book, a) {
  const run = a.runs.at(-1)
  if (!run) return 'none'
  if (run.level !== levelFor(a) || book.incidents.some(i => i.agent === a.id && i.at > run.at)) return 'stale'
  return runPassed(run) ? 'pass' : 'fail'
}

// ---------- Launch reviews ----------
export const openReview = (book, id) => book.reviews.find(r => r.agent === id && r.status === 'open')
export function conflict(book, r, me) {
  const a = agentOf(book, r.agent)
  if (a.owner === me) return 'You own this agent, so someone else must decide.'
  if (r.askedBy === me) return 'You asked for this launch, so someone else must decide.'
  if (a.evidence['Named owner']?.by === me) return 'You named its owner, so someone else must decide.'
  return null
}
export function blockers(book, a) {
  const g = gateOf(a), out = []
  for (const control of g.missing) {
    const e = a.evidence[control]
    out.push(e?.status === 'waiting' ? { kind: 'check', control, text: `${control}: evidence is not checked yet` } : { kind: 'add', control, text: e ? `${control}: evidence was sent back` : `${control}: no evidence` })
  }
  const t = testState(book, a)
  if (t !== 'pass') out.push({ kind: 'test', text: { none: 'Sample cases have not been run', stale: 'Sample cases must be run again after the last change', fail: 'The last test run did not pass' }[t] })
  if (g.overspend) out.push({ kind: 'plan', text: `Costs ${rupees(a.monthlyCost - a.monthlyValue)} a month more than it returns` })
  if (g.level.id > 2) openIncidents(book, a.id).forEach(i => out.push({ kind: 'incident', id: i.id, text: `Incident ${i.id} is still open` }))
  return out
}
// The original gate still speaks first. The extra checks can only hold an agent back, never let it through.
export function ruling(book, a) {
  if (gateOf(a).decision === 'Go') return blockers(book, a).length ? 'Not yet' : 'Go'
  return gate({ ...a, controls: provided(a) }).decision === 'Stop' ? 'Stop' : 'Not yet'
}
// The one next step in a review, for the person who is looking.
export function reviewStep(book, r, me = book.me) {
  const a = agentOf(book, r.agent), b = blockers(book, a), of = k => b.filter(x => x.kind === k)
  const mine = !a.owner || a.owner === me || r.askedBy === me, own = conflict(book, r, me)
  const check = of('check').find(x => !evidenceConflict(a, x.control, me)), add = of('add')[0]
  if (r.status !== 'open') return { do: 'done', mine: false }
  if (check) return { do: 'check', control: check.control, n: of('check').length, mine: true }
  if (add) return { do: 'add', control: add.control, n: of('add').length, mine }
  if (of('incident')[0]) return { do: 'incident', id: of('incident')[0].id, mine: false }
  if (of('test')[0]) return { do: 'test', why: of('test')[0].text, mine }
  if (of('plan')[0]) return { do: 'plan', why: of('plan')[0].text, mine }
  if (of('check')[0]) return { do: 'other', why: `${plural(of('check').length, 'piece', 'pieces')} of evidence must be checked by someone else.`, mine: false }
  return own ? { do: 'other', why: own, mine: false } : { do: 'decide', mine: true }
}
export function reviewWord(book, r) {
  if (r.status !== 'open') return r.calls.at(-1).call
  const a = agentOf(book, r.agent), b = blockers(book, a), n = k => b.filter(x => x.kind === k).length
  if (n('add')) return `${plural(n('add'), 'control')} missing`
  if (n('check')) return `${n('check')} to check`
  if (n('test')) return 'Needs a test run'
  return b.length ? 'Held back' : 'Ready to decide'
}

// ---------- Money ----------
export function moneyOf(book, id, month = monthOf(book.clock)) {
  const rows = [...book.opening, ...book.log].filter(e => e.agent === id && monthOf(e.at) === month && e.cost !== undefined)
  const cost = sum(rows, e => e.cost), value = sum(rows, e => e.value), lost = sum(book.incidents.filter(i => i.agent === id && monthOf(i.at) === month), i => i.loss - i.back)
  return { cost, value, lost, n: sum(rows, e => e.n), net: value - cost - lost }
}
const daysLeft = clock => { const d = new Date(clock); return (Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) - clock) / DAY }
export const monthEnd = clock => dayText(clock + daysLeft(clock) * DAY - 1)
export function totals(book) {
  const rows = book.agents.map(a => ({ a, ...moneyOf(book, a.id) })), t = k => sum(rows, r => r[k]), cost = t('cost')
  // What live agents would add by the end of the month at their planned pace, never past their own limit.
  const ahead = sum(rows.filter(r => r.a.status === 'live'), r => Math.min((r.a.monthlyCost / 30) * daysLeft(book.clock), r.a.limit ? Math.max(0, r.a.limit - r.cost) : Infinity))
  return { rows, cost, value: t('value'), lost: t('lost'), n: t('n'), net: t('net'), budget: book.budget, left: book.budget - cost, course: Math.round(cost + ahead) }
}
export const WARN = 0.8
export function limitUse(book, a) { const { cost } = moneyOf(book, a.id); return a.limit ? { cost, limit: a.limit, share: cost / a.limit, near: a.pausedBy === 'limit' || (['live', 'paused'].includes(a.status) && cost / a.limit >= WARN) } : { cost, limit: null, share: 0, near: false } }
export const alerts = book => book.agents.map(a => ({ a, ...limitUse(book, a) })).filter(x => x.near)
export function verdict(book, a) {
  const m = moneyOf(book, a.id), open = openIncidents(book, a.id)
  if (!m.cost && !m.value && !m.lost) return { word: 'No data', text: a.status === 'stopped' ? 'It is stopped and has cost nothing this month.' : `It has not worked this month. The plan is to spend ${rupees(a.monthlyCost)} and return ${rupees(a.monthlyValue)} a month.` }
  if (m.cost > m.value * 1.5) return { word: 'Stop', text: `It cost ${rupees(m.cost)} and returned only ${rupees(m.value)}. Without it you save about ${rupees(a.monthlyCost - Math.min(a.monthlyValue, a.monthlyCost))} a month.` }
  if (m.net < 0) return { word: 'Fix', text: `It is ${rupees(-m.net)} short of paying for itself${m.lost ? `, after ${rupees(m.lost)} lost to a mistake` : ''}.` }
  if (open.length) return { word: 'Fix', text: `It pays for itself, but incident ${open[0].id} is still open.` }
  if (m.value < m.cost * 1.25) return { word: 'Fix', text: `It returns only ${rupees(m.net)} more than it costs. One mistake would wipe that out.` }
  return { word: 'Keep', text: `Every ₹100 spent on it returns about ₹${Math.round((100 * m.value) / m.cost)}.` }
}
const cell = v => { const s = String(v ?? ''), t = typeof v === 'string' && /^[=+\-@\t]/.test(s) ? "'" + s : s; return /[",\n]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t }
export function csv(book) {
  const t = totals(book)
  return [['Agent', 'Owner', 'Step', 'State', 'Cost this month', 'Return this month', 'Lost to mistakes', 'Net', 'Monthly limit', 'Advice', 'Why'],
    ...t.rows.map(r => { const v = verdict(book, r.a); return [r.a.name, person(book, r.a.owner), LEVEL_SHORT[levelFor(r.a) - 1], STATE[r.a.status], r.cost, r.value, r.lost, r.net, r.a.limit ?? '', v.word, v.text] }),
    ['Total', '', '', '', t.cost, t.value, t.lost, t.net, '', '', '']].map(r => r.map(cell).join(',')).join('\r\n')
}

// ---------- Incidents ----------
export const SEVERITY = ['Low', 'Medium', 'High']
export const PUT_RIGHT = { full: 'Undone in full', part: 'Partly undone', none: 'Could not be undone' }
export function incidentStep(book, i) {
  const a = agentOf(book, i.agent), next = i.follow.findIndex(f => !f.done)
  if (i.status === 'closed') return { do: 'done' }
  if (a.status === 'live' && !i.kept && !i.moved) return { do: 'stop' }
  if (!i.undone) return { do: 'right' }
  if (!i.moved && !i.kept && levelFor(a) > 2 && a.status !== 'live') return { do: 'level' }
  if (next >= 0) return { do: 'follow', at: next }
  return { do: 'close' }
}

// ---------- What needs a person now ----------
export function needs(book) {
  const out = [], name = id => agentOf(book, id).name
  book.incidents.filter(i => i.status === 'open').forEach(i => out.push({ tab: 'live', id: i.id, to: ['live', i.id], tag: i.severity, tone: i.severity === 'High' ? 'bad' : 'warn', title: i.title, why: `${name(i.agent)}. ${{ stop: 'It is still running.', right: 'Say what was put right.', level: 'Decide which step it goes back to.', follow: 'Finish the follow-up.', close: 'Ready to close.' }[incidentStep(book, i).do]}`, rank: i.severity === 'High' ? 0 : 2 }))
  book.asks.filter(x => x.status === 'waiting').forEach(x => out.push({ tab: 'live', id: x.id, to: ['live', x.id], tag: 'Approve', tone: 'go', title: x.title, why: `${name(x.agent)}, asked ${when(x.at)}`, rank: 1 }))
  alerts(book).forEach(({ a, cost, limit, share }) => out.push({ tab: 'money', id: a.id, to: ['money', a.id], tag: `${Math.floor(share * 100)}%`, tone: 'warn', title: a.pausedBy === 'limit' ? `${a.name} paused at its limit` : `${a.name} is near its limit`, why: `${rupees(cost)} of ${rupees(limit)} spent this month`, rank: 3 }))
  book.reviews.forEach(r => { const s = reviewStep(book, r); if (s.mine) out.push({ tab: 'reviews', id: r.id, to: ['reviews', r.id], tag: s.do === 'decide' ? 'Decide' : 'Review', tone: 'go', title: { check: `Check the evidence for ${name(r.agent)}`, add: `Add evidence for ${name(r.agent)}`, test: `Test ${name(r.agent)}`, plan: `Fix the cost of ${name(r.agent)}`, decide: `Decide if ${name(r.agent)} can go live` }[s.do], why: s.control ? `${s.control}${s.n > 1 ? ` and ${s.n - 1} more` : ''}` : s.why ?? 'All evidence is checked and the tests pass', rank: s.do === 'decide' ? 4 : 5 }) })
  book.agents.filter(a => a.status === 'live' && verdict(book, a).word === 'Stop' && !limitUse(book, a).near).forEach(a => out.push({ tab: 'money', id: a.id, to: ['money', a.id], tag: 'Cost', tone: 'warn', title: `${a.name} costs more than it returns`, why: verdict(book, a).text.split('. ')[0] + '.', rank: 6 }))
  return out.sort((a, b) => a.rank - b.rank)
}
export const badges = book => needs(book).reduce((b, n) => ({ ...b, [n.tab]: (b[n.tab] ?? 0) + 1 }), {})

// ---------- Changes ----------
const swap = (list, id, f) => list.map(x => (x.id === id ? { ...x, ...(typeof f === 'function' ? f(x) : f) } : x))
const setAgent = (book, id, f) => ({ ...book, agents: swap(book.agents, id, f) })
const note = (book, id, text, tone, by = book.me) => setAgent(book, id, a => ({ changes: [...a.changes, { at: book.clock, by, text, tone }] }))
const nextId = (book, k) => [`${k}-${String(book.seq[k] + 1).padStart(2, '0')}`, { ...book, seq: { ...book.seq, [k]: book.seq[k] + 1 } }]
const need = (text, msg, field) => (String(text ?? '').trim() ? String(text).trim() : fail(msg, field))
const logRow = (book, e) => ({ ...book, log: [...book.log, { at: book.clock, ...e }] })
const cancelAsks = (book, id, why) => ({ ...book, asks: book.asks.map(x => (x.agent === id && x.status === 'waiting' ? { ...x, status: 'cancelled', by: book.me, decidedAt: book.clock, reason: why } : x)) })
export const reviewersFor = (book, a, askedBy = book.me) => book.people.filter(p => p.id !== a.owner && p.id !== askedBy)
function askReview(book, id, why, reviewer) {
  const has = openReview(book, id)
  if (has) return [has.id, { ...book, reviews: swap(book.reviews, has.id, { why, askedBy: book.me, reviewer: has.reviewer === book.me ? reviewersFor(book, agentOf(book, id))[0].id : has.reviewer }) }]
  const [rid, b] = nextId(book, 'R')
  return [rid, { ...b, reviews: [...b.reviews, { id: rid, agent: id, askedBy: b.me, at: b.clock, why, reviewer: reviewer ?? reviewersFor(b, agentOf(b, id))[0].id, calls: [], status: 'open' }] }]
}
const amount = (v, label, field, min = 0) => { const n = Number(v); return String(v ?? '').trim() === '' || !Number.isFinite(n) || n < min || n > 1e7 ? fail(`Enter ${label} from ${rupees(min)} to ₹1,00,00,000.`, field) : Math.round(n) }
const DOWN = 0.6
// From either acting step it goes to Drafts, because an action that cannot be undone does not become undoable. From Drafts it goes to Suggests.
export const stepDown = a => (a.actsAlone ? { actsAlone: false, producesWork: true } : { actsAlone: false, producesWork: false })
// People now check each item by hand, so the expected return falls. The user can change the figure.
export const returnAt = (a, perms) => (a.actsAlone && !perms.actsAlone ? Math.round((a.monthlyValue * DOWN) / 100) * 100 : a.monthlyValue)

const change = {
  person: (book, { id }) => [{ ...book, me: id }, `You are now ${person(book, id)}.`],
  register(book, { name, kind, owner, purpose, actsAlone, producesWork, reversible, measure, cost, value, limit, reviewer }) {
    const nm = need(name, 'Give the agent a name.', 'name')
    if (book.agents.some(a => a.name.toLowerCase() === nm.toLowerCase())) fail('Another agent has this name. Choose a different one.', 'name')
    need(purpose, 'Say what it does in one line.', 'purpose'); need(owner, 'Choose who answers for it.', 'owner')
    const m = need(measure, 'Say how you will know that it works.', 'measure'), c = amount(cost, 'a cost', 'cost', 1), v = amount(value, 'a return', 'value'), l = amount(limit, 'a limit', 'limit', 1)
    const base = nm.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'agent'; let id = base, n = 2
    while (id === 'new' || agentOf(book, id)) id = `${base}-${n++}`
    const ev = text => ({ note: text, link: '', by: book.me, at: book.clock, status: 'waiting' })
    const a = { id, name: nm, short: nm.replace(/ (agent|helper)$/i, '').slice(0, 12).trim(), look: 10 + ((book.agents.length - 10) % 3), kind, owner, purpose: purpose.trim(), actsAlone, producesWork, reversible, monthlyCost: c, monthlyValue: v, limit: l, measure: m, status: 'review', launched: null, pausedBy: null, tripped: false, hours: [9, 10, 11, 13, 15, 17, 19], evidence: { 'Named owner': ev(`${person(book, owner)} answers for what it does.`), 'Success measure': ev(m), 'Cost limit': ev(`It pauses by itself at ${rupees(l)} a month.`) }, runs: [], changes: [{ at: book.clock, by: book.me, text: `Registered on step ${levelFor({ actsAlone, producesWork, reversible })}` }] }
    const [rid, b] = askReview({ ...book, agents: [...book.agents, a] }, id, 'New agent, first launch', reviewer)
    return [b, `${nm} is registered. Review ${rid} is open.`, ['reviews', rid], { id, rid }]
  },
  perms(book, { agent, actsAlone, producesWork, reversible, value, reason }) {
    const a = agentOf(book, agent), next = { actsAlone, producesWork: actsAlone || producesWork, reversible }, from = levelFor(a), to = levelFor({ ...a, ...next })
    if (from === to) fail('This is what it may do today. Choose something else or close.', 'perms')
    const why = need(reason, 'Say why you are changing it.', 'reason'), v = amount(value ?? returnAt(a, next), 'a return', 'value')
    let b = setAgent(cancelAsks(book, agent, 'Its permissions changed'), agent, { ...next, monthlyValue: v, status: 'review', pausedBy: null })
    b = note(b, agent, `Moved from step ${from} to step ${to}, ${LEVEL_SHORT[to - 1]}. ${why}`, to > from ? 'warn' : '')
    const [rid, c] = askReview(b, agent, `Moved from step ${from} to step ${to}`)
    return [c, `${a.name} is now on ${LEVEL_SHORT[to - 1]}. It waits for review ${rid}.`, ['reviews', rid]]
  },
  plan(book, { agent, cost, value, limit, reason }) {
    const a = agentOf(book, agent), c = amount(cost, 'a cost', 'cost', 1), v = amount(value, 'a return', 'value'), l = String(limit ?? '').trim() === '' ? (a.limit ? fail('Enter a limit. It keeps a safety stop on spending.', 'limit') : null) : amount(limit, 'a limit', 'limit', 1)
    if (c === a.monthlyCost && v === a.monthlyValue && l === a.limit) fail('Nothing has changed yet.', 'cost')
    const why = need(reason, 'Say why you are changing it.', 'reason'), spent = moneyOf(book, agent).cost, back = a.pausedBy === 'limit' && l > spent
    let b = setAgent(book, agent, { monthlyCost: c, monthlyValue: v, limit: l, ...(back ? { status: 'live', pausedBy: null } : {}) })
    if (l !== a.limit && a.evidence['Cost limit']) b = setAgent(b, agent, x => ({ evidence: { ...x.evidence, 'Cost limit': { ...x.evidence['Cost limit'], note: `It pauses by itself at ${rupees(l)} a month.`, ...(a.status === 'review' ? { status: 'waiting', by: book.me, at: book.clock, checkedBy: undefined } : {}) } } }))
    return [note(b, agent, `Plan is now ${rupees(c)} cost, ${rupees(v)} return${l ? `, limit ${rupees(l)}` : ''} a month. ${why}`), `Plan saved for ${a.name}.${back ? ' It is live again.' : ''}`]
  },
  relaunch(book, { agent }) {
    const a = agentOf(book, agent); if (a.status !== 'stopped') fail('Only a stopped agent needs this.')
    const [rid, b] = askReview(setAgent(book, agent, { status: 'review' }), agent, 'Launch again after a stop')
    return [note(b, agent, `Asked for a new review, ${rid}`), `Review ${rid} is open for ${a.name}.`, ['reviews', rid], { rid }]
  },
  evidence(book, { agent, control, note: text, link, owner, limit }) {
    const a = agentOf(book, agent), body = need(text, 'Write what was done and what you saw.', 'note'), extra = {}
    if (control === 'Named owner') extra.owner = need(owner ?? a.owner, 'Choose who answers for it.', 'owner')
    if (control === 'Cost limit') extra.limit = amount(limit ?? a.limit, 'a limit', 'limit', 1)
    if (control === 'Success measure') extra.measure = body
    return [setAgent(book, agent, x => ({ ...extra, evidence: { ...x.evidence, [control]: { note: body, link: (link ?? '').trim(), by: book.me, at: book.clock, status: 'waiting' } } })), `${control} saved. Someone else must check it.`]
  },
  checkEvidence(book, { agent, control, ok, reason }) {
    const a = agentOf(book, agent), e = a.evidence[control], no = evidenceConflict(a, control, book.me); if (no) fail(no); if (e?.status !== 'waiting') fail('This evidence is not waiting for a check.')
    const why = ok ? undefined : need(reason, 'Say what is missing.', 'reason')
    return [setAgent(book, agent, x => ({ evidence: { ...x.evidence, [control]: { ...e, status: ok ? 'approved' : 'returned', checkedBy: book.me, checkedAt: book.clock, why } } })), ok ? `${control} is approved.` : `${control} is sent back to ${person(book, e.by)}.`]
  },
  test(book, { agent }) {
    const a = agentOf(book, agent), run = { at: book.clock, by: book.me, level: levelFor(a), results: runCases(book, a) }, n = run.results.filter(r => r.pass).length, ok = runPassed(run)
    return [note(setAgent(book, agent, x => ({ runs: [...x.runs, run] })), agent, `Test run: ${n} of ${run.results.length} cases passed`, ok ? 'good' : 'bad'), ok ? `Test run passed, ${n} of ${run.results.length} cases.` : `Test run failed, ${n} of ${run.results.length} cases passed.`]
  },
  decide(book, { review, call, reason }) {
    const r = find(book.reviews, review), a = agentOf(book, r.agent), no = conflict(book, r, book.me)
    if (r.status !== 'open') fail('This review is already closed.'); if (no) fail(no)
    if (!['Go', 'Not yet', 'Stop'].includes(call)) fail('Choose Go, Not yet or Stop.', 'call')
    const hold = blockers(book, a); if (call === 'Go' && hold.length) fail(`It cannot go live yet. ${hold[0].text}.`, 'call')
    const why = need(reason, 'Give a reason. The owner will read it.', 'reason')
    let b = { ...book, reviews: swap(book.reviews, review, { calls: [...r.calls, { call, reason: why, by: book.me, at: book.clock }], ...(call === 'Not yet' ? {} : { status: 'closed', snap: { level: levelFor(a), evidence: a.evidence, run: a.runs.at(-1) ?? null } }) }) }
    if (call === 'Go') b = setAgent(b, a.id, { status: 'live', launched: book.clock, pausedBy: null })
    if (call === 'Stop') b = setAgent(b, a.id, { status: 'stopped', pausedBy: null })
    b = note(b, a.id, `${call}, review ${review}. ${why}`, call === 'Go' ? 'good' : call === 'Stop' ? 'bad' : 'warn')
    return [b, { Go: `${a.name} is live. Move the clock to see it work.`, 'Not yet': `Sent back to ${person(book, a.owner)}.`, Stop: `${a.name} is stopped.` }[call], call === 'Go' ? ['agents', a.id] : undefined]
  },
  pause(book, { agent, reason }) {
    const a = agentOf(book, agent); if (a.status !== 'live') fail('Only a live agent can be paused.'); const why = need(reason, 'Choose a reason.', 'reason')
    return [logRow(note(setAgent(book, agent, { status: 'paused', pausedBy: book.me }), agent, `Paused. ${why}`, 'warn'), { agent, kind: 'switch', text: `Paused by ${person(book, book.me)}. ${why}` }), `${a.name} is paused.`]
  },
  resume(book, { agent }) {
    const a = agentOf(book, agent); if (a.status !== 'paused') fail('This agent is not paused.')
    if (a.limit && moneyOf(book, agent).cost + batch(a, 0).cost > a.limit) fail('It has reached its spending limit. Raise the limit first.')
    return [logRow(note(setAgent(book, agent, { status: 'live', pausedBy: null }), agent, 'Started again', 'good'), { agent, kind: 'switch', text: `Started again by ${person(book, book.me)}` }), `${a.name} is live again.`]
  },
  stop(book, { agent, reason }) {
    const a = agentOf(book, agent); if (!['live', 'paused'].includes(a.status)) fail('This agent is not running.'); const why = need(reason, 'Choose a reason.', 'reason')
    return [logRow(note(cancelAsks(setAgent(book, agent, { status: 'stopped', pausedBy: null }), agent, 'The agent was stopped'), agent, `Stopped. ${why}`, 'bad'), { agent, kind: 'switch', text: `Stopped by ${person(book, book.me)}. ${why}` }), `${a.name} is stopped. It needs a new review to come back.`]
  },
  all(book, { mode, reason }) {
    const why = need(reason, 'Choose a reason.', 'reason'), list = book.agents.filter(a => a.status === 'live' || (mode === 'stop' && a.status === 'paused')); if (!list.length) fail('No agent is running.')
    const b = list.reduce((x, a) => change[mode](x, { agent: a.id, reason: why })[0], book)
    return [mode === 'pause' ? { ...b, agents: b.agents.map(a => (list.some(l => l.id === a.id) ? { ...a, pausedBy: 'all' } : a)) } : b, mode === 'pause' ? `${plural(list.length, 'agent')} paused.` : `${plural(list.length, 'agent')} stopped. Each needs a new review.`]
  },
  resumeAll(book) {
    const list = book.agents.filter(a => a.pausedBy === 'all'); if (!list.length) fail('Nothing to start again.')
    return [list.reduce((x, a) => change.resume(x, { agent: a.id })[0], book), `${plural(list.length, 'agent')} live again.`]
  },
  answer(book, { ask, ok, reason }) {
    const x = find(book.asks, ask), a = agentOf(book, x.agent); if (x.status !== 'waiting') fail('This was already decided.')
    if (ok && a.status !== 'live') fail(`${a.name} is not live. Start it again before you approve.`)
    const why = ok ? '' : need(reason, 'Choose a reason. The agent does not see it, but the team will.', 'reason')
    const b = logRow({ ...book, asks: swap(book.asks, ask, { status: ok ? 'approved' : 'refused', by: book.me, decidedAt: book.clock, reason: why }) }, { agent: a.id, kind: ok ? 'approved' : 'refused', ask, text: `${x.title}. ${ok ? 'Approved' : 'Refused'} by ${person(book, book.me)}` })
    return ok ? [b, `Approved. ${a.name} has done it.`, undefined, { final: true }] : [b, 'Refused. Nothing was sent.']
  },
  putRight(book, { incident, how, back, note: text }) {
    const i = find(book.incidents, incident); if (!PUT_RIGHT[how]) fail('Choose what could be undone.', 'how'); const why = need(text, 'Write what was done.', 'note')
    const got = how === 'full' ? i.loss : how === 'none' || !i.loss ? 0 : Number(back)
    if (how === 'part' && i.loss && (String(back ?? '').trim() === '' || !(got > 0 && got < i.loss))) fail(`Enter the money that came back, below ${rupees(i.loss)}.`, 'back')
    return [note({ ...book, incidents: swap(book.incidents, incident, { undone: how, back: got, fix: why, fixBy: book.me, fixAt: book.clock }) }, i.agent, `${incident}: ${PUT_RIGHT[how].toLowerCase()}`), `Saved. ${i.loss ? `${rupees(i.loss - got)} counts as lost.` : PUT_RIGHT[how] + '.'}`]
  },
  moveDown(book, { incident }) {
    const i = find(book.incidents, incident), a = agentOf(book, i.agent), perms = stepDown(a); if (levelFor(a) === 1) fail('It is already on the lowest step.')
    const [b, text, link] = change.perms(book, { agent: a.id, reversible: a.reversible, ...perms, reason: `After incident ${incident}.` })
    return [{ ...b, incidents: swap(b.incidents, incident, { moved: levelFor({ ...a, ...perms }) }) }, text, link]
  },
  keepLevel(book, { incident, reason }) {
    const i = find(book.incidents, incident), why = need(reason, 'Say why it can stay on this step.', 'reason')
    return [note({ ...book, incidents: swap(book.incidents, incident, { kept: why }) }, i.agent, `Stays on its step after ${incident}. ${why}`, 'warn'), 'Saved. It stays on this step.']
  },
  follow(book, { incident, text, owner }) {
    const t = need(text, 'Write what has to be done.', 'text')
    return [{ ...book, incidents: swap(book.incidents, incident, i => ({ follow: [...i.follow, { text: t, owner: owner || book.me, done: null }] })) }, 'Follow-up added.']
  },
  followDone(book, { incident, at }) {
    return [{ ...book, incidents: swap(book.incidents, incident, i => ({ follow: i.follow.map((f, n) => (n === at ? { ...f, done: book.clock, doneBy: book.me } : f)) })) }, 'Marked as done.']
  },
  closeIncident(book, { incident }) {
    const i = find(book.incidents, incident); if (incidentStep(book, i).do !== 'close') fail('Finish the open steps first.')
    return [note({ ...book, incidents: swap(book.incidents, incident, { status: 'closed', closedAt: book.clock, closedBy: book.me }) }, i.agent, `Incident ${incident} closed`, 'good'), `Incident ${incident} is closed.`]
  },
  report(book, { agent, title, what, severity, loss }) {
    const t = need(title, 'Say what went wrong in a few words.', 'title'), w = need(what, 'Describe what happened.', 'what'); need(agent, 'Choose the agent.', 'agent'); if (!SEVERITY.includes(severity)) fail('Choose how serious it is.', 'severity')
    const [b, id] = addIncident(book, agentOf(book, agent), { title: t, what: w, severity, loss: String(loss ?? '').trim() ? amount(loss, 'an amount', 'loss') : 0, lesson: t })
    return [b, `Incident ${id} is open.`, ['live', id], { id }]
  },
  tick(book, { hours }) {
    const b = advance(book, hours), acted = sum(b.log.slice(book.log.length).filter(e => e.kind === 'run'), e => e.n), asks = b.asks.length - book.asks.length, inc = b.incidents.slice(book.incidents.length), held = b.agents.find(a => a.pausedBy === 'limit' && agentOf(book, a.id).pausedBy !== 'limit')
    const link = inc[0] ? ['live', inc[0].id] : asks ? ['live', b.asks.at(-1).id] : held ? ['money', held.id] : undefined
    return [b, `${hours === 1 ? 'An hour' : hours === 24 ? 'A day' : `${hours} hours`} passed. ${acted ? `Agents handled ${plural(acted, 'item')}.` : 'No agent was due to work.'}${inc.length ? ` ${plural(inc.length, 'incident')} happened.` : ''}${asks ? ` ${asks} waiting for approval.` : ''}${held ? ` ${held.name} paused at its limit.` : ''}`, link, { final: true }]
  },
}
function addIncident(book, a, { title, what, severity, loss, lesson }) {
  const [id, b] = nextId(book, 'I'), i = { id, agent: a.id, at: b.clock, severity, title, what, loss, back: 0, lesson, level: levelFor(a), undone: null, follow: [{ text: 'Find and fix the cause', owner: a.owner ?? b.me, done: null, cause: true }], status: 'open' }
  return [note(logRow({ ...b, incidents: [...b.incidents, i] }, { agent: a.id, kind: 'incident', incident: id, text: title }), a.id, `Incident ${id}: ${title}`, 'bad', null), id]
}

// ---------- The simulated clock ----------
const WAVE = [1, 0.8, 1.2, 1]
export const contentOf = a => ({ ...KINDS[a.kind], ...OWN[a.id] })
// One piece of work. A month of these adds up to the planned cost and return.
export function batch(a, k) {
  const w = WAVE[k % 4], per = 30 * a.hours.length, does = contentOf(a).does, n = Math.max(1, Math.round((a.pace ?? 8) * w)), [verb, one, many] = does[k % does.length], thing = `${n} ${n === 1 ? one : many}`
  return { n, cost: Math.round((a.monthlyCost / per) * w), value: Math.round((a.monthlyValue / per) * w), text: [`Suggested ${thing}`, `Drafted ${thing} for a person to check`, `${verb} ${thing}`, `${verb} ${thing}`][levelFor(a) - 1] }
}
const RISKY = { 2: true, 4: true }
export function advance(start, hours, { quiet } = {}) {
  let book = start
  for (let h = 0; h < hours; h++) {
    const was = monthOf(book.clock); book = { ...book, clock: book.clock + HOUR }
    if (monthOf(book.clock) !== was) book.agents.filter(a => a.pausedBy === 'limit').forEach(a => { book = note(setAgent(book, a.id, { status: 'live', pausedBy: null }), a.id, 'New month, so it started again', 'good', null) })
    const hour = new Date(book.clock).getUTCHours()
    for (const { id } of book.agents) {
      const a = agentOf(book, id); if (a.status !== 'live' || !a.hours.includes(hour)) continue
      const k = book.log.filter(e => e.agent === id && e.kind === 'run').length, { text, ...run } = batch(a, k)
      if (a.limit && moneyOf(book, id).cost + run.cost > a.limit) {
        book = note(logRow(setAgent(book, id, { status: 'paused', pausedBy: 'limit' }), { agent: id, kind: 'switch', text: `Paused by itself before passing its limit of ${rupees(a.limit)}` }), id, `Paused by itself at its limit of ${rupees(a.limit)}`, 'warn', null); continue
      }
      book = logRow(book, { agent: id, kind: 'run', text, ...run }); if (quiet) continue
      // Agents that send things ask a person about the risky ones: first when they go live, then about once a day.
      const level = levelFor(a), mine = book.asks.filter(x => x.agent === id), last = mine.filter(x => x.at >= a.launched).at(-1)
      if (RISKY[level] && !mine.some(x => x.status === 'waiting') && (!last || book.clock - last.at >= 20 * HOUR)) {
        const [aid, b] = nextId(book, 'A'), list = contentOf(a).asks, [title, why, effect, money] = list[mine.length % list.length]
        book = { ...b, asks: [...b.asks, { id: aid, agent: id, at: b.clock, title, why: level === 2 ? 'A person approves each item it drafts' : why, effect, money, status: 'waiting' }] }
      }
      // The demo mistake: once per agent, about a day after it starts acting alone.
      if (level > 2 && !a.tripped && book.clock - a.launched >= 20 * HOUR) {
        const [title, what, loss, lesson] = contentOf(a).trip
        book = addIncident(setAgent(book, id, { tripped: true }), a, { title, what, loss, lesson, severity: level === 4 ? 'High' : 'Medium' })[0]
      }
    }
  }
  return book
}

// ---------- One reducer for every screen ----------
export const start = book => ({ book, past: [], said: null, n: 0 })
export function reducer(state, action) {
  const { type, ...a } = action, n = state.n + 1
  if (type === 'undo') return state.past.length ? { book: state.past.at(-1), past: state.past.slice(0, -1), said: { text: 'Last change undone.', n }, n } : state
  if (type === 'hush') return { ...state, said: null }
  if (type === 'reset') return { book: a.book, past: [...state.past, state.book].slice(-20), said: { text: 'Sample data is back to the start.', undo: true, n }, n }
  const [book, text, link, more] = change[type](state.book, a), final = more?.final
  // Time cannot be turned back and an approved action has left the building, so neither can be undone.
  return { book, past: final ? [] : type === 'person' ? state.past.map(b => ({ ...b, me: a.id })) : [...state.past, state.book].slice(-20), said: { text, link, undo: !final && type !== 'person', n }, n }
}
// Lets a form try a change first. Returns [message, field] or null.
export function refuse(book, { type, ...a }) { try { change[type](book, a); return null } catch (e) { if (!('field' in e)) throw e; return [e.message, e.field] } }
export const tryOut = (book, { type, ...a }) => change[type](book, a)

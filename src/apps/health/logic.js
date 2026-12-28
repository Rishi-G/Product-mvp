// Rules for the cashless desk. Pure functions, admin help only, no medical advice.
// Time is minutes from midnight on 28 Dec 2026. The insurers, the bank and the hospital bill are simulated by nextEvent().
import { inr, date, count } from '../../shared/ui.jsx'

export const LIMIT = { preauth: 60, enhance: 60, final: 180 } // minutes the insurer has. More cover is treated like the first approval here.
export const DOCS = {
  preauth: ['Policy card', 'Photo ID', 'Doctor note', 'Cost estimate'],
  final: ['Discharge summary', 'Final bill', 'Investigation reports', 'Pharmacy bill', 'Implant sticker'],
}
export const REASON_NOTE = "Doctor's reason note"
export const STAGES = [['preauth', 'Pre-approval'], ['admitted', 'Admitted'], ['enhance', 'Enhancement'], ['final', 'Final bill'], ['approved', 'Approved'], ['settled', 'Settled']]
export const ASKING = { preauth: 'Pre-approval', enhance: 'Enhancement', final: 'Final bill' }
export const APPEAL_DAYS = 15, PAY_DAYS = 30 // set in this sample hospital's contracts
// pre and fin: minutes this insurer usually takes. cut: what it usually holds back when it pays.
export const INSURERS = {
  tarangini: { name: 'Tarangini Health', pre: 35, fin: 130, cut: ['Theatre and surgeon', 0.1, 'rate', 'Agreed rate list', 'Theatre and surgeon charge is 10% above the agreed rate.'] },
  kadambari: { name: 'Kadambari General', pre: 40, fin: 110 },
  suvridhi: { name: 'Suvridhi Care', pre: 75, fin: 200, cut: ['Tests', 1, 'paper', 'Investigation reports', 'Tests are billed but we did not receive the reports.'] },
  aarohan: { name: 'Aarohan Assurance', pre: 28, fin: 95 },
}
export const CAUSES = {
  rate: { name: 'Above the agreed rate', point: 'The charge is the same as in the rate list signed by both sides.' },
  paper: { name: 'Paper not received', point: 'The claim can be decided with the paper you asked for.' },
  stay: { name: 'Stay called too long', point: 'The daily notes show why the treating doctor kept the patient on each day.' },
  diagnosis: { name: 'Diagnosis changed', point: 'The treating doctor has explained in writing why the diagnosis changed.' },
  nocover: { name: 'Item not covered', weak: true, point: 'Please look again at whether these items fall under the policy.' },
  waiting: { name: 'Waiting period', weak: true, point: 'Please look again at the cover the patient held before this policy.' },
}
export const TREATMENTS = {
  'Gallbladder operation': { dx: 'Gallstones', estimate: 95000, days: 2 }, 'Appendix operation': { dx: 'Appendicitis', estimate: 60000, days: 3 },
  'Knee replacement': { dx: 'Knee arthritis', estimate: 180000, days: 4, implant: true }, 'Fracture repair': { dx: 'Broken wrist', estimate: 120000, days: 2, implant: true },
  'Heart stent': { dx: 'Blocked artery', estimate: 190000, days: 2, implant: true }, 'Fever care': { dx: 'Fever, cause unknown', estimate: 60000, days: 3 },
}
export const ROOMS = { 'General ward': 2500, 'Shared room': 4500, 'Single room': 7000 }
export const ENHANCE_WHY = ['Longer stay', 'Extra procedure', 'Costlier implant or medicine', 'Problem found during treatment']
export const LOSE_WHY = ['The insurer is right', 'Costs more to chase than it is worth', 'We cannot find the proof']

// ---------- Time ----------
const BASE = Date.UTC(2026, 11, 28)
export const T = (d, h = 0, m = 0) => d * 1440 + h * 60 + m
export const dayOf = t => Math.floor(t / 1440)
export const iso = t => new Date(BASE + dayOf(t) * 864e5).toISOString().slice(0, 10)
export const hm = t => { const m = t - dayOf(t) * 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` }
export const weekday = t => new Date(BASE + dayOf(t) * 864e5).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' })
export const when = (t, now) => (dayOf(t) === dayOf(now) ? hm(t) : `${date(iso(t))}, ${hm(t)}`)
export const span = m => (m < 60 ? `${m} min` : m < 1440 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : count(Math.floor(m / 1440), 'day'))
const add = (l, f) => l.reduce((s, x) => s + f(x), 0)
export const first = c => c.patient.split(' ')[0]
export const low = s => s[0].toLowerCase() + s.slice(1)

// ---------- One claim, worked out from its records ----------
// Who pays what. ask is the insurer's part, patient is the family's part. They always add up to the bill.
export function split(lines, c) {
  const { cap, copay: pct, left } = c.policy, total = add(lines, l => l.amount), nopay = add(lines.filter(l => l.kind === 'nopay'), l => l.amount)
  const nights = lines.filter(l => l.kind === 'room').length, roomOver = nights * Math.max(0, c.rate - cap)
  const payable = total - nopay - roomOver, copay = Math.round((payable * pct) / 100), overSum = Math.max(0, payable - copay - left), ask = payable - copay - overSum
  return { total, nopay, nights, roomOver, copay, overSum, ask, patient: total - ask }
}
const roomLines = (c, n) => Array.from({ length: n }, () => ({ name: 'Room rent', kind: 'room', amount: c.rate }))
export function estimateSplit(c) { return split([...roomLines(c, c.days), { kind: 'care', amount: c.estimate - c.days * c.rate }], c) }
// The bill so far plus the room days still planned.
export const forecast = c => split([...c.lines, ...(c.closedAt == null ? roomLines(c, Math.max(0, c.days - c.lines.filter(l => l.kind === 'room').length)) : [])], c)
export function grouped(lines) {
  const g = []
  for (const l of lines) { const x = g.find(y => y.name === l.name); if (x) { x.amount += l.amount; x.n++ } else g.push({ name: l.name, kind: l.kind, amount: l.amount, n: 1 }) }
  return g
}
export const papersFor = v => [...DOCS[v.stage === 'preauth' ? 'preauth' : 'final'].filter(d => d !== 'Implant sticker' || v.implant), ...(v.stage !== 'preauth' && v.finalDiagnosis !== v.admitDiagnosis ? [REASON_NOTE] : [])]

// Can this be sent? Missing papers and a bill above the approval stop it. Warnings do not.
export function check(v) {
  const missing = papersFor(v).filter(d => d !== REASON_NOTE && !v.docs.includes(d)), risks = []
  if (missing.length) risks.push({ level: 'stop', text: `Missing: ${missing.join(', ')}` })
  if (v.stage === 'final') {
    if (v.bill > v.approved) risks.push({ level: 'stop', text: `Bill is ${inr(v.bill - v.approved)} above the approval. Send an enhancement request first.` })
    if (v.finalDiagnosis !== v.admitDiagnosis && !v.docs.includes(REASON_NOTE)) risks.push({ level: 'warn', text: `Diagnosis changed from "${v.admitDiagnosis}" to "${v.finalDiagnosis}". Attach the doctor's reason, or the insurer will ask for it.` })
    if (v.roomRent > v.roomCap) risks.push({ level: 'warn', text: 'Room rent is above the policy cap. Tell the family about the deduction now.' })
  }
  return { missing, risks, ready: !risks.some(r => r.level === 'stop') }
}
// The insurer's time. It stops while a question is with us.
export function clock(v, now) {
  if (v.sentAt == null) return { state: 'not sent', left: null }
  const limit = LIMIT[v.stage], left = limit - (now - v.sentAt - (v.paused ?? 0))
  return { state: left < 0 ? 'late' : left <= limit * 0.25 ? 'soon' : 'on time', left }
}
export function eligibility(p, { treat, rate, days, estimate }, now) {
  const today = iso(now), out = [], wait = p.waits?.find(w => w.treat === treat && w.until > today)
  const active = p.from <= today && p.to >= today
  out.push(active ? { level: 'ok', name: 'Policy active', text: `Valid until ${long(p.to)}` } : { level: 'stop', name: 'Policy has ended', text: `It ended on ${long(p.to)}. Cashless is not possible unless the family shows a renewed policy.` })
  if (wait) out.push({ level: 'warn', name: 'In the waiting period', text: `${treat} is covered only from ${long(wait.until)}. The insurer will most likely refuse.` })
  else out.push({ level: 'ok', name: 'Waiting period', text: p.waits?.length ? `Only ${low(p.waits[0].treat)} is still waiting, until ${long(p.waits[0].until)}` : 'Nothing is still waiting' })
  if (rate) out.push(rate > p.cap ? { level: 'warn', name: 'Room above the policy limit', text: `The policy allows ${inr(p.cap)} a day. The family pays ${inr(rate - p.cap)} a day${days ? `, ${inr((rate - p.cap) * days)} for ${count(days, 'day')}` : ''}.` } : { level: 'ok', name: 'Room rent', text: `${inr(rate)} a day, the policy allows ${inr(p.cap)}` })
  out.push(p.copay ? { level: 'warn', name: `${p.copay}% co-pay`, text: `The family pays ${p.copay}% of the covered bill.` } : { level: 'ok', name: 'Co-pay', text: 'None' })
  if (estimate) out.push(estimate > p.left ? { level: 'warn', name: 'Estimate above the cover left', text: `Only ${inr(p.left)} is left in this policy.` } : { level: 'ok', name: 'Cover left', text: inr(p.left) })
  return out
}
export const long = d => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

const last = c => c.requests.at(-1)
const pending = c => { const r = last(c); return r && !r.result ? r : null }
const finalOf = c => c.requests.findLast(r => r.kind === 'final')
const approvedOf = c => c.requests.findLast(r => r.kind !== 'final' && r.result?.ok)?.result.amount ?? 0
const paused = (r, now) => (r?.query?.askedAt != null ? (r.query.repliedAt ?? now) - r.query.askedAt : 0)

// Everything the screens need to know about one claim. Nothing here is stored.
export function read(c, now) {
  const r = pending(c), q = r?.query?.askedAt != null && r.query.repliedAt == null ? r.query : null, fin = finalOf(c), ok = fin?.result?.ok, d = c.dispute, open = d && !d.result
  const paid = add(c.payments, p => p.amount), sum = split(c.lines, c), lostFinal = d?.kind === 'final' && d.result?.lost > 0
  const stage = c.cash || lostFinal || c.payments.length ? 'settled' : ok ? 'approved' : r?.kind === 'enhance' ? 'enhance' : c.closedAt != null ? 'final' : c.admittedAt != null ? 'admitted' : 'preauth'
  const v = { ...c, stage, now, insurerName: INSURERS[c.insurer].name, req: r, question: q, sentAt: r?.sentAt ?? null, paused: paused(r, now), sum, bill: sum.ask, approved: approvedOf(c), paid, roomRent: c.rate, roomCap: c.policy.cap, cleared: ok ? fin.result.amount : null }
  v.clock = clock(v, now); v.check = check(v)
  v.over = ['admitted', 'final'].includes(stage) && !(d?.kind === 'final') ? Math.max(0, sum.ask - v.approved) : 0
  v.held = open && d.kind !== 'preauth' ? { part: 'dispute', amount: d.amount } : c.payments.length || lostFinal || c.closedAt == null ? null : ok ? { part: 'bank', amount: fin.result.amount } : { part: r && !q ? 'answer' : 'us', amount: sum.ask }
  v.next = nextStep(v, now)
  v.side = v.next.do ? 'us' : v.next.key === 'done' ? 'done' : v.next.key === 'ward' ? 'ward' : v.next.key === 'bank' ? 'bank' : 'insurer'
  return v
}
// The one thing to do next. do means our desk has to act. rank orders the list on the Desk.
function nextStep(v, now) {
  const d = v.dispute, who = first(v), ins = v.insurerName, left = v.clock.left, limit = LIMIT[v.stage]
  if (v.cash) return { key: 'done', word: 'Paying directly', tone: 'off', title: 'No longer cashless', text: `${who} pays the hospital directly. ${v.cash}.` }
  if (v.cleared != null && v.leftAt == null) { const p = v.sum.patient; return { key: 'collect', do: p ? 'Record payment and discharge' : 'Discharge', rank: 3, word: 'Can go home', tone: 'go', brief: p ? `Collect ${inr(p)}, then discharge` : 'Discharge', title: `${who} can go home`, text: p ? `${ins} approved the bill. Collect ${inr(p)} from the family first.` : `${ins} approved the bill. The family has nothing to pay.`, sub: `Approved at ${when(finalOf(v).result.at, now)}` } }
  if (d && !d.result) {
    if (d.appeal) return { key: 'appealed', word: 'Appeal sent', tone: 'wait', title: 'Appeal is with the insurer', text: `${ins} answers by ${when(d.appeal.answerAt, now)}.` }
    const days = Math.max(0, dayOf(d.deadline) - dayOf(now)), t = `${CAUSES[d.cause].name}. ${days ? `${count(days, 'day')} left to appeal` : 'Today is the last day to appeal'}`
    if (d.kind === 'preauth') return { key: 'refused', do: 'Open the refusal', rank: 5.5, word: 'Refused', tone: 'bad', brief: 'Decide on a refused request', title: 'Pre-approval was refused', text: `${t}.`, sub: t }
    return { key: 'refused', do: 'Open the case', rank: 8 + days / 100, word: d.kind === 'short' ? 'Short paid' : 'Refused', tone: 'bad', brief: `Appeal ${inr(d.amount)}`, title: d.kind === 'short' ? `${inr(d.amount)} was held back` : 'The final bill was refused', text: `${t}.`, sub: t }
  }
  if (v.stage === 'settled') return d?.result ? { key: 'done', word: d.result.won ? 'Won back' : 'Closed at a loss', tone: d.result.won ? 'ok' : 'off', title: d.result.won ? 'All the money is in' : 'This claim is closed', text: d.result.won ? `${inr(d.result.won)} came back after the appeal.` : `${inr(d.result.lost)} was lost. ${d.result.why}.` } : { key: 'done', word: 'Paid', tone: 'ok', title: 'All the money is in', text: `${inr(v.paid)} received from ${ins}.` }
  if (v.question) return { key: 'query', do: 'Write the reply', rank: 1, word: 'Question for us', tone: 'bad', brief: `Answer ${ins}`, title: `${ins} has a question`, text: v.question.text, sub: v.question.why }
  if (v.req) {
    if (left < 0 && v.req.calledAt == null) return { key: 'late', do: 'Log the call', rank: 2, word: `${span(-left)} late`, tone: 'bad', brief: 'Call the insurer desk', title: 'Call the insurer desk', text: `Their ${limit} minute limit passed ${span(-left)} ago. Quote claim number ${v.id}.`, sub: `${ins} is ${span(-left)} late` }
    if (left < 0) return { key: 'wait', word: 'Late, called', tone: 'wait', title: `Call noted at ${when(v.req.calledAt, now)}`, text: `${ins} still owes an answer on ${v.id}.` }
    return { key: 'wait', word: `${left} min left`, tone: 'wait', title: 'Nothing to do yet', text: `${ins} has ${left} of ${limit} minutes left to answer.` }
  }
  if (v.stage === 'approved') {
    const at = finalOf(v).result.at, days = dayOf(now) - dayOf(at)
    if (days > PAY_DAYS && v.chasedAt == null) return { key: 'chase', do: 'Log the call', rank: 9, word: 'Payment overdue', tone: 'bad', brief: `Chase ${inr(v.cleared)}`, title: 'Chase this payment', text: `${ins} approved ${inr(v.cleared)} ${days} days ago. The contract says ${PAY_DAYS} days.`, sub: `Approved ${days} days ago, not paid` }
    return { key: 'bank', word: 'Payment due', tone: 'wait', title: `${inr(v.cleared)} is on its way`, text: v.chasedAt != null ? `Payment chased on ${date(iso(v.chasedAt))}. Bank entries come in at 11:00.` : 'It shows here when it reaches the bank. Bank entries come in at 11:00.' }
  }
  if (v.stage === 'admitted' || v.stage === 'final') {
    const soon = v.stage === 'final'
    if (soon && v.check.missing.length) { const [m, ...rest] = v.check.missing, more = [...rest.map(x => `attach the ${low(x)}`), ...(v.over ? [`ask the insurer to approve ${inr(v.over)} more`] : [])]; return { key: 'attach', do: `Attach ${low(m)}`, doc: m, rank: 4, word: count(v.check.missing.length, 'paper') + ' missing', tone: 'bad', brief: `Attach the ${low(m)}`, title: `Attach the ${low(m)}`, text: more.length ? `Then ${more.join(', and ')}.` : 'Then the final bill can go.', sub: 'Final bill cannot go without it' } }
    if (v.over) return { key: 'enhance', do: `Ask for ${inr(v.over)} more`, rank: soon ? 4 : 5, word: 'Bill too high', tone: 'bad', brief: `Ask for ${inr(v.over)} more`, title: 'The bill has passed the approval', text: `The insurer's part is ${inr(v.sum.ask)} but only ${inr(v.approved)} is approved.${soon ? ' Get the rest approved before you send.' : ' Ask now, not on the day of discharge.'}`, sub: 'Bill is above the approval' }
    if (soon) return { key: 'send', do: 'Send and start the clock', rank: 4, word: 'Ready to send', tone: 'go', brief: 'Send the final bill', title: 'Send the final bill now', text: `All papers are in. ${ins} then has ${LIMIT.final} minutes to answer.`, sub: 'All papers are in' }
    if (now >= v.dischargeAt - 180) return { key: 'close', do: 'Start the final bill', rank: 4.5, word: 'Start final bill', tone: 'go', brief: 'Start the final bill', title: 'Start the final bill', text: `Discharge is planned for ${when(v.dischargeAt, now)}. Close the bill now so ${who} does not wait.`, sub: `Discharge planned for ${when(v.dischargeAt, now)}` }
    return { key: 'ward', word: 'On the ward', tone: 'wait', title: 'Nothing to do yet', text: `Discharge is planned for ${when(v.dischargeAt, now)}. ${inr(Math.max(0, v.approved - v.sum.ask))} of the approval is still free.` }
  }
  if (v.check.missing.length) { const [m, ...rest] = v.check.missing; return { key: 'attach', do: `Attach ${low(m)}`, doc: m, rank: 4.2, word: count(v.check.missing.length, 'paper') + ' missing', tone: 'bad', brief: `Attach the ${low(m)}`, title: `Attach the ${low(m)}`, text: rest.length ? `Then attach the ${rest.map(low).join(' and the ')}.` : 'Then the request can go.', sub: 'Pre-approval not sent' } }
  return { key: 'send', do: 'Send and start the clock', rank: 4.1, word: 'Ready to send', tone: 'go', brief: 'Send the pre-approval', title: 'Send the pre-approval request', text: `All papers are in. ${ins} then has ${LIMIT.preauth} minutes to answer.`, sub: 'All papers are in' }
}
// The ring round a face: papers before sending, time while the insurer decides, approval used on the ward.
export function ring(v) {
  if (v.stage === 'settled' || v.stage === 'approved') return { type: 'full' }
  if (v.question) return { type: 'paused', used: 1 - clock(v, v.now).left / LIMIT[v.stage] }
  if (v.req) return { type: 'clock', used: 1 - v.clock.left / LIMIT[v.stage] }
  if (v.stage === 'admitted') return { type: 'bill', used: v.approved ? v.sum.ask / v.approved : 0 }
  return { type: 'papers', has: papersFor(v).filter(d => d !== REASON_NOTE).map(d => v.docs.includes(d)) }
}

// ---------- What the insurer, the bank and the ward do as time passes ----------
const note = (c, at, text, tone, news) => ({ ...c, log: [...c.log, { at, text, tone, news }] })
const setLast = (c, p) => ({ ...c, requests: [...c.requests.slice(0, -1), { ...last(c), ...p }] })
const bankDay = (t, days = 1) => T(dayOf(t) + Math.max(1, days), 11)
const round = n => Math.round(n / 100) * 100
// Charges for a patient registered here: a fifth more than estimated, in the first two hours.
function care(c) {
  const rest = c.estimate - c.rate * c.days, x = f => round(rest * f)
  return [['Theatre and surgeon', x(c.implant ? 0.5 : 0.7), 'care', 0], ...(c.implant ? [['Implant', x(0.3), 'care', 0]] : []), ['Medicines', x(c.implant ? 0.25 : 0.3), 'care', 0, 120], ['Tests', x(c.implant ? 0.15 : 0.2), 'care', 0, 120], ['Gloves and kits', x(0.02), 'nopay', 0, 120]]
}
function admit(c, at) {
  const d = dayOf(at), feed = (c.care ?? care(c)).map(([name, amount, kind = 'care', off = 0, min = 60]) => ({ name, amount, kind, at: at + off * 1440 + min }))
  for (let i = 0; i < c.days; i++) feed.push({ name: 'Room rent', kind: 'room', amount: c.rate, at: i ? T(d + i, 8) : at + 60 })
  return { ...c, admittedAt: at, dischargeAt: T(d + c.days, ...(c.out ?? [11])), feed: feed.sort((a, b) => a.at - b.at) }
}
const refuse_ = (c, at, kind, cause, amount, text, paper) => ({ ...c, dispute: { kind, cause, amount, text, paper, at, deadline: T(dayOf(at) + APPEAL_DAYS, 18) } })
function answer(c, at) {
  const r = last(c), took = at - r.sentAt - paused(r, at), what = ASKING[r.kind], no = r.plan.deny
  if (no) return refuse_(note(setLast(c, { took, denied: true, result: { at, ok: false } }), at, `${what} refused: ${low(CAUSES[no.cause].name)}`, 'bad', true), at, r.kind, no.cause, r.amount, no.text, no.paper)
  const n = note(setLast(c, { took, result: { at, ok: true, amount: r.amount } }), at, r.kind === 'enhance' ? `Enhancement approved, new total ${inr(r.amount)}` : `${what} approved for ${inr(r.amount)}`, 'good', true)
  return r.kind === 'preauth' ? admit(n, at) : n
}
function pay(c, at) {
  const due = finalOf(c).result.amount, k = INSURERS[c.insurer].cut, line = k && add(c.lines.filter(l => l.name === k[0]), l => l.amount)
  const cut = c.script?.cut !== undefined ? c.script.cut : line ? { cause: k[2], amount: Math.min(due, round(line * k[1])), paper: k[3], text: k[4] } : null
  const got = due - (cut?.amount ?? 0), paid = { ...c, payments: [{ at, amount: got }] }
  if (!cut) return note(paid, at, `${inr(got)} received in the bank, paid in full`, 'good', true)
  return refuse_(note(paid, at, `${inr(got)} received, ${inr(cut.amount)} short`, 'bad', true), at, 'short', cut.cause, cut.amount, cut.text, cut.paper)
}
function judge(c, at) {
  const d = c.dispute, won = !CAUSES[d.cause].weak, end = (p, x) => ({ ...p, dispute: { ...d, result: { at, ...x } } })
  if (!won) return note(end(d.kind === 'preauth' ? { ...c, cash: 'The insurer refused the appeal' } : c, { won: 0, lost: d.amount, why: 'The insurer refused the appeal' }), at, `Appeal refused, ${inr(d.amount)} ${d.kind === 'preauth' ? 'not covered' : 'lost'}`, 'bad', true)
  const w = end(c, { won: d.amount, lost: 0 }), turn = kind => w.requests.map(r => (r.kind === kind && r.denied ? { ...r, result: { at, ok: true, amount: r.amount } } : r))
  if (d.kind === 'preauth') return admit(note({ ...w, requests: turn('preauth') }, at, 'Appeal won, pre-approval given', 'good', true), at)
  return note({ ...w, requests: d.kind === 'final' ? turn('final') : w.requests, payments: [...c.payments, { at, amount: d.amount, appeal: true }] }, at, `Appeal won, ${inr(d.amount)} received`, 'good', true)
}
const lose = (c, at, why, news) => note({ ...c, dispute: { ...c.dispute, result: { at, won: 0, lost: c.dispute.amount, why } }, ...(c.dispute.kind === 'preauth' && { cash: why }) }, at, c.dispute.kind === 'preauth' ? 'Now a paying patient' : `${inr(c.dispute.amount)} counted as lost: ${low(why)}`, 'off', news)
const ask = (c, at) => { const r = last(c); return note(setLast(c, { query: { ...r.query, askedAt: at } }), at, `Question from the insurer: ${low(r.query.why)}`, 'bad', true) }
export function nextEvent(c) {
  const out = [], r = pending(c), q = r?.query, d = c.dispute, fin = finalOf(c)
  if (c.closedAt == null && c.feed.length) out.push([c.feed[0].at, x => ({ ...x, lines: [...x.lines, x.feed[0]], feed: x.feed.slice(1) })])
  if (r && q && q.askedAt == null) out.push([r.sentAt + q.after, ask])
  else if (r && (!q || q.repliedAt != null)) { const at = r.sentAt + r.plan.mins + paused(r, 0); out.push([r.calledAt != null ? Math.min(at, r.calledAt + 15) : at, answer]) }
  if (fin?.result?.ok && !c.payments.length) out.push([c.chasedAt != null ? bankDay(c.chasedAt) : bankDay(fin.result.at, c.script?.payDays), pay])
  if (d && !d.result) out.push(d.appeal ? [d.appeal.answerAt, judge] : [d.deadline, (x, at) => lose(x, at, 'Appeal date passed', true)])
  return out.sort((a, b) => a[0] - b[0])[0] ?? null
}
// The next moment worth jumping to in the simulated clock.
export function nextMoment(c, now) {
  const e = nextEvent(c)?.[0], out = c.admittedAt != null && c.closedAt == null ? c.dischargeAt - 180 : null
  const l = [c.dispute && !c.dispute.result && !c.dispute.appeal ? null : e, out].filter(t => t != null && t > now)
  return l.length ? Math.min(...l) : null
}
export function advance(c, to) { for (let e; (e = nextEvent(c)) && e[0] <= to;) c = e[1](c, e[0]); return c }

// ---------- What the desk does. Each returns the new claim and a short message ----------
const stop = (m, field) => { throw Object.assign(new Error(m), { desk: true, field }) }
function plan(c, kind) {
  const s = c.script?.[kind], ins = INSURERS[c.insurer], p = { mins: kind === 'final' ? ins.fin : ins.pre }
  if (s) return { ...p, ...s }
  const w = kind === 'preauth' && c.policy.waits?.find(x => x.treat === c.treat && x.until > iso(c.createdAt))
  if (w) p.deny = { cause: 'waiting', paper: 'Old policy papers', text: `${c.treat} is not covered until ${long(w.until)}.` }
  if (kind === 'enhance') p.query = { after: 15, why: 'Why the bill went up', paper: "Doctor's note on extra care", text: 'Please explain why the bill went up and send a note from the treating doctor.' }
  if (kind === 'final' && c.finalDiagnosis !== c.admitDiagnosis && !c.docs.includes(REASON_NOTE)) p.query = { after: 40, why: 'Diagnosis changed', paper: REASON_NOTE, text: `The first diagnosis was "${c.admitDiagnosis}" and the final one is "${c.finalDiagnosis}". Please send the doctor's reason.` }
  return p
}
const request = (c, kind, amount, at, more) => { const { query, ...p } = plan(c, kind); return { ...c, requests: [...c.requests, { kind, amount, sentAt: at, plan: p, query: query ?? null, ...more }] } }
const DO = {
  attach(c, { doc }) { return c.docs.includes(doc) ? [{ ...c, docs: c.docs.filter(d => d !== doc) }, `${doc} taken out`] : [{ ...c, docs: [...c.docs, doc] }, `${doc} attached`] },
  send(c, _, now) {
    const v = read(c, now), kind = v.stage
    if (!['preauth', 'final'].includes(kind) || v.req || v.dispute) stop('This cannot be sent now.')
    if (!v.check.ready) stop(v.check.risks[0].text)
    const amount = kind === 'preauth' ? estimateSplit(c).ask : v.sum.ask
    return [note(request(c, kind, amount, now), now, `${ASKING[kind]} sent for ${inr(amount)}`), `Sent to ${v.insurerName}. They have ${LIMIT[kind]} minutes.`]
  },
  enhance(c, { total, why }, now) {
    const v = read(c, now), most = c.policy.left
    if (!['admitted', 'final'].includes(v.stage)) stop('You can ask for more only while the patient is admitted.')
    if (!(total > v.approved)) stop(`Enter more than the ${inr(v.approved)} already approved.`, 'total')
    if (total < v.sum.ask) stop(`The insurer's part is already ${inr(v.sum.ask)}. Ask for at least that.`, 'total')
    if (total > most) stop(`Only ${inr(most)} is left in this policy.`, 'total')
    if (!why) stop('Choose a reason.', 'why')
    return [note(request(c, 'enhance', total, now, { why }), now, `Asked for ${inr(total - v.approved)} more: ${low(why)}`), `Asked for ${inr(total - v.approved)} more. They have ${LIMIT.enhance} minutes.`]
  },
  reply(c, { text, paper }, now) {
    const q = read(c, now).question
    if (!q) stop('There is no open question.')
    if (!text?.trim()) stop('Write a short reply.', 'text')
    if (!paper) stop(`Attach the ${low(q.paper)}. They asked for it.`, 'paper')
    return [note(setLast({ ...c, docs: c.docs.includes(q.paper) ? c.docs : [...c.docs, q.paper] }, { query: { ...q, repliedAt: now, reply: text.trim() } }), now, `Replied and attached the ${low(q.paper)}`), 'Reply sent. Their clock is running again.']
  },
  call(c, _, now) {
    const k = read(c, now).next.key
    if (k === 'chase') return [note({ ...c, chasedAt: now }, now, 'Payment chased by phone'), 'Call noted. Look for the payment after 11:00 tomorrow.']
    if (k !== 'late') stop('There is nothing to chase now.')
    return [note(setLast(c, { calledAt: now }), now, 'Called the insurer desk'), `Call noted at ${hm(now)}.`]
  },
  close(c, _, now) { if (c.admittedAt == null || c.closedAt != null) stop('There is no open bill.'); const s = split(c.lines, c); return [note({ ...c, closedAt: now, feed: [] }, now, `Bill closed at ${inr(s.total)}`), `Bill closed at ${inr(s.total)}. Now attach the papers.`] },
  discharge(c, { how }, now) {
    const v = read(c, now); if (v.next.key !== 'collect') stop('Wait for the final approval first.')
    const p = v.sum.patient; if (p && !how) stop('Choose how the family paid.', 'how')
    return [note({ ...c, leftAt: now, patientPaid: p }, now, p ? `Family paid ${inr(p)} by ${how === 'UPI' ? how : low(how)}, went home` : 'Went home, nothing to pay'), `${first(c)} is discharged. ${inr(v.cleared)} is now due from ${v.insurerName}.`]
  },
  appeal(c, { text, papers }, now) {
    const d = c.dispute; if (!d || d.result || d.appeal) stop('There is nothing to appeal.')
    if (!papers?.includes(d.paper)) stop(`Attach the ${low(d.paper)} first.`, 'paper')
    if (!text?.trim()) stop('The letter is empty.', 'text')
    return [note({ ...c, dispute: { ...d, appeal: { at: now, text: text.trim(), papers, answerAt: d.kind === 'preauth' ? now + 120 : T(dayOf(now) + 1, 15) } } }, now, `Appeal sent for ${inr(d.amount)}`), `Appeal sent for ${inr(d.amount)}.`]
  },
  accept(c, { why }, now) {
    const d = c.dispute; if (!d || d.result || d.appeal) stop('This case is not open.')
    if (!why) stop('Choose a reason.', 'why')
    return [lose(c, now, why), d.kind === 'preauth' ? `${first(c)} is now a paying patient.` : `${inr(d.amount)} counted as lost.`]
  },
}
export const doOn = (c, type, a, now) => DO[type](c, a ?? {}, now)

export const blank = b => ({ implant: !!TREATMENTS[b.treat]?.implant, admitDiagnosis: TREATMENTS[b.treat].dx, finalDiagnosis: TREATMENTS[b.treat].dx, docs: [], requests: [], lines: [], feed: [], payments: [], admittedAt: null, dischargeAt: null, closedAt: null, leftAt: null, chasedAt: null, cash: null, dispute: null, log: [{ at: b.createdAt, text: 'Registered' }], ...b })
// Registration. The first problem comes back with the name of its field.
export function register(s, f) {
  const p = f.policy, rate = ROOMS[f.room], t = TREATMENTS[f.treat]
  if (!p) stop('Check the policy first.', 'number')
  const same = s.claims.find(c => c.policy.no === p.no && !['settled'].includes(read(c, s.now).stage))
  if (same) stop(`This policy is already in use for ${same.patient}, ${same.id}.`, 'number')
  if (!f.patient?.trim()) stop("Enter the patient's name.", 'patient')
  if (p.to < iso(s.now)) stop(`This policy ended on ${long(p.to)}. Ask the family for a renewed one.`, 'number')
  if (!t) stop('Choose the planned treatment.', 'treat')
  if (!rate) stop('Choose a room.', 'room')
  if (!(f.days >= 1 && f.days <= 30)) stop('Enter 1 to 30 days.', 'days')
  const least = rate * f.days + 5000
  if (!(f.estimate >= least)) stop(`Enter at least ${inr(least)}, which covers the room for ${count(f.days, 'day')} and care.`, 'estimate')
  if (f.estimate > 2500000) stop('Enter an estimate up to ₹25,00,000.', 'estimate')
  const id = 'C-' + (Math.max(...s.claims.map(c => +c.id.slice(2))) + 1)
  return blank({ id, patient: f.patient.trim(), look: s.claims.length % 6, insurer: p.insurer, policy: p, treat: f.treat, room: f.room, rate, days: +f.days, estimate: +f.estimate, createdAt: s.now, docs: ['Policy card'] })
}

// ---------- The shared state ----------
export const start = (claims, now) => ({ now, claims, past: null, said: null, n: 0 })
export function reducer(s, a) {
  const say = (p, text, link, keep) => ({ ...s, ...p, past: keep ? { now: s.now, claims: s.claims } : null, said: { n: s.n + 1, text, link, undo: !!keep }, n: s.n + 1 })
  switch (a.type) {
    case 'hush': return s.said ? { ...s, said: null } : s
    case 'reset': return say({ now: a.now, claims: a.claims }, 'Sample data is back to the start.')
    case 'undo': return s.past ? say(s.past, 'Last change undone.') : s
    case 'register': { const c = register(s, a); return say({ claims: [...s.claims, c] }, `${c.patient} registered as ${c.id}.`, null, true) }
    case 'tick': {
      const now = Math.max(s.now, a.to ?? s.now + a.min), claims = s.claims.map(c => advance(c, now)), high = c => read(c, now).next.key === 'enhance'
      // Insurer and bank news, and any bill that has just passed its approval. The claim on screen (a.id) comes first.
      const fresh = [...claims.filter((c, i) => high(c) && !high(s.claims[i])).map(c => ({ id: c.id, patient: c.patient, text: 'the bill has passed the approval' })), ...news(claims, s.now)].sort((x, y) => (y.id === a.id) - (x.id === a.id)), [f] = fresh
      const at = dayOf(now) === dayOf(s.now) ? hm(now) : when(now, s.now)
      return say({ now, claims }, !f ? `It is ${at}. Nothing new.` : fresh.length === 1 ? `It is ${at}. ${f.patient}: ${f.text}.` : `It is ${at}. ${f.patient}: ${f.text}, and ${count(fresh.length - 1, 'more update')}.`, fresh.length === 1 ? where(read(claims.find(c => c.id === f.id), now)) : f && ['desk'])
    }
    default: {
      let text; const claims = s.claims.map(c => { if (c.id !== a.id) return c; const [n, t] = doOn(c, a.type, a, s.now); text = t; return n })
      return say({ claims }, text, null, true)
    }
  }
}
// The reason an action is not possible, or null. Used by forms before they change anything.
export function refuse(s, a) { try { reducer(s, a); return null } catch (e) { if (e.desk) return [e.message, e.field]; throw e } }

// ---------- Lists and totals. Every screen uses these ----------
export const all = s => s.claims.map(c => read(c, s.now))
export const news = (claims, since) => claims.flatMap(c => c.log.filter(l => l.news && l.at > since).map(l => ({ ...l, id: c.id, patient: c.patient, look: c.look }))).sort((a, b) => b.at - a.at)
export const where = v => (v.next.key === 'refused' || v.next.key === 'appealed' ? ['rejections', v.id] : v.stage === 'preauth' && !v.req ? ['admissions', v.id] : ['claims', v.id])
export const needs = l => l.filter(v => v.next.do).sort((a, b) => a.next.rank - b.next.rank || a.clock.left - b.clock.left || (a.id > b.id ? 1 : -1))
export function badges(l) { const b = { admissions: 0, claims: 0, rejections: 0 }; for (const v of needs(l)) b[where(v)[0]]++; return b }
export const HELD = [['us', 'Waiting on us'], ['answer', 'Insurer checking'], ['bank', 'Approved, not paid'], ['dispute', 'Held back or refused']]
export function heldUp(l) { const by = Object.fromEntries(HELD.map(([k]) => [k, 0])); for (const v of l) if (v.held) by[v.held.part] += v.held.amount; return { by, total: add(Object.values(by), x => x) } }
export const clocks = l => l.filter(v => v.req && !v.question).sort((a, b) => a.clock.left - b.clock.left)
export const goingHome = (l, now) => l.filter(v => v.admittedAt != null && !v.cash && (v.leftAt != null ? dayOf(v.leftAt) === dayOf(now) : dayOf(v.dischargeAt) <= dayOf(now))).sort((a, b) => (a.leftAt != null) - (b.leftAt != null) || a.dischargeAt - b.dischargeAt)
export const cases = l => l.filter(v => v.dispute)
export const caseState = d => (d.result ? (d.result.won ? 'won' : 'lost') : d.appeal ? 'sent' : 'open')
export function causeCost(l) {
  const rows = Object.keys(CAUSES).map(k => ({ cause: k, name: CAUSES[k].name, n: 0, total: 0, open: 0, won: 0, lost: 0 }))
  for (const { dispute: d } of l) if (d && d.kind !== 'preauth') { const r = rows.find(x => x.cause === d.cause); r.n++; r.total += d.amount; if (!d.result) r.open += d.amount; else { r.won += d.result.won; r.lost += d.result.lost } }
  return rows.filter(r => r.n).sort((a, b) => b.total - a.total)
}

// ---------- Reports ----------
const byIns = f => Object.entries(INSURERS).map(([id, i]) => ({ id, name: i.name, ...f(id) }))
const avg = l => (l.length ? Math.round(add(l, x => x) / l.length) : null)
export function speed(l) {
  const of = q => { const rs = l.filter(q).flatMap(v => v.requests).filter(r => r.took != null), pre = rs.filter(r => r.kind !== 'final'), fin = rs.filter(r => r.kind === 'final'); return { n: rs.length, pre: avg(pre.map(r => r.took)), fin: avg(fin.map(r => r.took)), late: rs.filter(r => r.took > LIMIT[r.kind]).length } }
  return { rows: byIns(id => of(v => v.insurer === id)), all: of(() => true) }
}
export function clean(l) {
  const of = q => { const a = l.filter(q).filter(v => v.requests.some(r => r.took != null)), asked = a.filter(v => v.requests.some(r => r.query?.askedAt != null)), no = a.filter(v => v.requests.some(r => r.denied) && !asked.includes(v)); return { n: a.length, asked: asked.length, refused: no.length, clean: a.length - asked.length - no.length } }
  return { rows: byIns(id => of(v => v.insurer === id)), all: of(() => true) }
}
export function money(l) {
  const of = q => { const a = l.filter(q).filter(v => v.cleared != null), d = a.filter(v => v.dispute?.kind === 'short').map(v => v.dispute); return { n: a.length, approved: add(a, v => v.cleared), received: add(a, v => v.paid), bank: add(a.filter(v => v.held?.part === 'bank'), v => v.held.amount), dispute: add(d.filter(x => !x.result), x => x.amount), lost: add(d, x => x.result?.lost ?? 0) } }
  return { rows: byIns(id => of(v => v.insurer === id)), all: of(() => true) }
}
export function questions(l) {
  const qs = l.flatMap(v => v.requests).map(r => r.query).filter(q => q?.askedAt != null), rows = []
  for (const q of qs) { let r = rows.find(x => x.why === q.why); if (!r) rows.push((r = { why: q.why, n: 0, took: [] })); r.n++; if (q.repliedAt != null) r.took.push(q.repliedAt - q.askedAt) }
  return { rows: rows.map(r => ({ ...r, took: avg(r.took) })).sort((a, b) => b.n - a.n || (a.why > b.why ? 1 : -1)), n: qs.length, took: avg(qs.filter(q => q.repliedAt != null).map(q => q.repliedAt - q.askedAt)) }
}
export const AGES = ['Up to 7 days', '8 to 30 days', '31 to 60 days', 'Over 60 days']
export function ageing(l, now) {
  const zone = v => { const d = dayOf(now) - dayOf(v.closedAt); return d <= 7 ? 0 : d <= 30 ? 1 : d <= 60 ? 2 : 3 }
  const of = q => { const ages = [0, 0, 0, 0]; for (const v of l) if (v.held && q(v)) ages[zone(v)] += v.held.amount; return { ages, total: add(ages, x => x) } }
  return { rows: byIns(id => of(v => v.insurer === id)), ...of(() => true) }
}
const csv = rows => rows.map(r => r.map(x => { const t = String(x ?? ''); return /[",\n]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t }).join(',')).join('\r\n')
export const CSV = {
  speed: l => { const s = speed(l), r = x => [x.pre, x.fin, x.n, x.late]; return csv([['Insurer', 'Average minutes before treatment', 'Average minutes for a final bill', 'Answers', 'Late answers'], ...s.rows.map(x => [x.name, ...r(x)]), ['All', ...r(s.all)]]) },
  clean: l => { const s = clean(l), r = x => [x.n, x.clean, x.asked, x.refused]; return csv([['Insurer', 'Claims answered', 'Clean first time', 'Had a question', 'Refused'], ...s.rows.map(x => [x.name, ...r(x)]), ['All', ...r(s.all)]]) },
  money: l => { const s = money(l), r = x => [x.approved, x.received, x.bank, x.dispute, x.lost]; return csv([['Insurer', 'Approved', 'Received', 'Not paid yet', 'Held back', 'Lost'], ...s.rows.map(x => [x.name, ...r(x)]), ['Total', ...r(s.all)]]) },
  questions: l => { const s = questions(l); return csv([['Reason', 'Questions', 'Average minutes to reply'], ...s.rows.map(x => [x.why, x.n, x.took]), ['All', s.n, s.took]]) },
  ageing: (l, now) => { const s = ageing(l, now); return csv([['Insurer', ...AGES, 'Total'], ...s.rows.map(x => [x.name, ...x.ages, x.total]), ['Total', ...s.ages, s.total]]) },
}

export function letter(v, now) {
  const d = v.dispute, about = d.kind === 'preauth' ? 'pre-approval request' : 'claim'
  return `To ${v.insurerName}, claims desk\n\n${ASKING[d.kind] ? `Your refusal of ${about} ${v.id}` : `Short payment on claim ${v.id}`}, ${v.patient}, policy ${v.policy.no}\n\nYou ${d.kind === 'short' ? 'held back' : 'refused'} ${inr(d.amount)} on ${long(iso(d.at))}. Your reason: "${d.text}"\n\n${CAUSES[d.cause].point} We attach the ${low(d.paper)}.\n\nPlease ${d.kind === 'preauth' ? 'approve the request' : `pay ${inr(d.amount)}`} or tell us in writing which policy term applies.\n\nInsurance desk, Ketakivan Hospital`
}
export const suggestReply = q => q.paper === REASON_NOTE ? "The first diagnosis was made on admission, before the test results came in. The treating doctor's note is attached." : `The ${low(q.paper)} is attached. Please continue with the request.`

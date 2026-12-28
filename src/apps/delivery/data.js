import { SAMPLE_NOTE } from './content.js'
import { LEVELS, advance, levelFor, runCases, rupees } from './logic.js'
export const agents = [
  { id: 'Refund agent', short: 'Refunds', actsAlone: true, producesWork: true, reversible: false, controls: ['Named owner', 'Activity log', 'Cost limit', 'Success measure', 'Human approval'], monthlyCost: 60000, monthlyValue: 210000 },
  { id: 'Meeting notes agent', short: 'Notes', actsAlone: false, producesWork: true, reversible: true, controls: ['Named owner', 'Success measure', 'Human approval'], monthlyCost: 9000, monthlyValue: 40000 },
  { id: 'Ticket routing agent', short: 'Tickets', actsAlone: true, producesWork: true, reversible: true, controls: ['Activity log'], monthlyCost: 25000, monthlyValue: 30000 },
  { id: 'Report helper', short: 'Reports', actsAlone: false, producesWork: false, reversible: true, controls: ['Named owner', 'Success measure'], monthlyCost: 30000, monthlyValue: 18000 },
]

// ---------- The sample book ----------
// Kelvandi Home is an invented online furniture shop. The four agents above are part of its ten.
const at = (day, time = '10:00', month = 12) => Date.parse(`2026-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}T${time}:00Z`)
export const people = [
  { id: 'nisha', name: 'Nisha Varma', role: 'Operations manager', look: 0 },
  { id: 'farhan', name: 'Farhan Qureshi', role: 'Risk lead', look: 2 },
  { id: 'leela', name: 'Leela Menon', role: 'Customer support head', look: 3 },
  { id: 'tarun', name: 'Tarun Bedi', role: 'Finance head', look: 1 },
  { id: 'ira', name: 'Ira Dutta', role: 'IT lead', look: 5 },
]
const ALL = LEVELS[3].needs
const [refund, notes, tickets, report] = agents
// spent and earned: this month up to 12 December, 08:00. After that every rupee comes from the activity log.
const LIST = [
  { ...refund, key: 'refund', kind: 'money', owner: 'leela', limit: 70000, pace: 6, purpose: 'Reads a return request, checks the policy and pays the refund.', measure: 'Share of refunds paid within a day. Target 95 percent.', status: 'review' },
  { ...notes, key: 'notes', kind: 'writing', owner: 'ira', limit: 12000, pace: 3, purpose: 'Writes notes and action lists from recorded calls.', measure: 'Minutes saved per meeting. Target 20.', status: 'live', launched: at(9, '10:00', 9), spent: [3300, 14600, 96] },
  { ...tickets, key: 'tickets', kind: 'records', owner: null, limit: null, pace: 20, purpose: 'Reads new support tickets and moves them to the right team.', measure: '', status: 'review', spent: [6700, 8000, 640] },
  { ...report, key: 'report', kind: 'writing', owner: 'tarun', limit: null, pace: 2, purpose: 'Suggests charts and corrections for the weekly report.', measure: 'Hours saved on the weekly report. Target 10.', status: 'live', launched: at(20, '10:00', 8), spent: [11000, 6600, 58] },
  { key: 'orders', id: 'Order update agent', short: 'Orders', kind: 'support', owner: 'leela', limit: 50000, pace: 24, actsAlone: true, producesWork: true, reversible: false, controls: ALL, monthlyCost: 42000, monthlyValue: 126000, purpose: 'Tells customers where their order is and answers questions.', measure: 'Share of questions solved without a call. Target 70 percent.', status: 'live', launched: at(6, '10:00', 10), spent: [15400, 46200, 1180] },
  { key: 'stock', id: 'Stock reorder agent', short: 'Stock', kind: 'records', owner: 'nisha', limit: 34000, pace: 5, actsAlone: true, producesWork: true, reversible: true, controls: LEVELS[2].needs, monthlyCost: 38000, monthlyValue: 60000, purpose: 'Orders stock that is running low. Orders can be cancelled for 24 hours.', measure: 'Days an item is out of stock. Target below 2.', status: 'live', launched: at(2, '10:00', 11), spent: [26900, 38200, 210] },
  { key: 'invoices', id: 'Invoice matching agent', short: 'Invoices', kind: 'records', owner: 'tarun', limit: 34000, pace: 9, actsAlone: true, producesWork: true, reversible: true, controls: LEVELS[2].needs, monthlyCost: 28000, monthlyValue: 88000, purpose: 'Matches supplier invoices with deliveries and flags wrong totals.', measure: 'Share of invoices matched right. Target 98 percent.', status: 'paused', pausedBy: 'tarun', launched: at(14, '10:00', 9), spent: [9300, 29300, 410] },
  { key: 'replies', id: 'Review reply agent', short: 'Replies', kind: 'writing', owner: 'leela', limit: 16000, pace: 4, actsAlone: false, producesWork: true, reversible: true, controls: [...LEVELS[1].needs, 'Cost limit'], monthlyCost: 12000, monthlyValue: 26000, purpose: 'Drafts replies to public reviews.', measure: 'Share of reviews answered within a day. Target 90 percent.', status: 'live', launched: at(12, '10:00', 10), spent: [4400, 9500, 152] },
  { key: 'shifts', id: 'Shift planning helper', short: 'Shifts', kind: 'records', owner: 'ira', limit: 10000, pace: 3, actsAlone: false, producesWork: false, reversible: true, controls: LEVELS[0].needs, monthlyCost: 8000, monthlyValue: 22000, purpose: 'Suggests who should work which shift in the warehouse.', measure: 'Hours of overtime. Target 15 percent less.', status: 'live', launched: at(26, '10:00', 10), spent: [2900, 8100, 71] },
  { key: 'discount', id: 'Discount agent', short: 'Discounts', kind: 'support', owner: 'leela', limit: 30000, pace: 10, actsAlone: true, producesWork: true, reversible: false, controls: ALL, monthlyCost: 24000, monthlyValue: 52000, purpose: 'Offers a discount to customers who leave with a full cart.', measure: 'Sales won back each week. Target ₹40,000.', status: 'stopped', launched: at(3, '10:00', 11) },
]
const nameOf = id => people.find(p => p.id === id)?.name
const LINK = { 'Undo plan': 'undo-steps', 'Stop switch': 'switch-test', 'Incident drill': 'drill-notes', 'Activity log': 'log-check' }
function evidenceFor(a, day) {
  const checker = a.owner === 'farhan' ? 'nisha' : 'farhan'
  return Object.fromEntries(a.controls.map(c => [c, {
    note: c === 'Success measure' && a.measure ? a.measure : c === 'Cost limit' && a.limit ? `It pauses by itself at ${rupees(a.limit)} a month.` : SAMPLE_NOTE[c](nameOf(a.owner)),
    link: LINK[c] ? `agents/${a.key}/${LINK[c]}` : '', by: a.owner ?? 'ira', at: day, status: 'approved', checkedBy: checker, checkedAt: day + 36e5,
  }]))
}
const ask = (id, agent, day, time, title, why, effect, money, more) => ({ id, agent, at: at(day, time), title, why, effect, money, status: 'waiting', ...more })
const done = (status, by, day, time, reason = '') => ({ status, by, decidedAt: at(day, time), reason })
export function makeBook() {
  const reviews = [], base = { clock: at(12, '08:00'), me: 'nisha', budget: 200000, people, seq: { R: 14, A: 30, I: 5 }, asks: [], log: [], opening: [] }
  const list = LIST.map((s, n) => {
    const { key, id, controls, spent, ...a } = s, first = a.launched ?? at(8), evidence = evidenceFor(s, first - 2 * 864e5)
    return { ...a, id: key, name: id, look: n, launched: a.launched ?? null, pausedBy: a.pausedBy ?? null, tripped: !!a.launched, hours: [9, 12, 15, 18], evidence, runs: [], changes: [{ at: first - 5 * 864e5, by: a.owner, text: `Registered on step ${levelFor(a)}` }] }
  })
  const get = k => list.find(a => a.id === k)
  const incidents = [
    { id: 'I-03', agent: 'shifts', at: at(18, '11:20', 11), severity: 'Low', title: 'Suggested a shift for someone on leave', what: 'The leave list was two days old. The team lead saw it and did not use the plan.', loss: 0, back: 0, lesson: 'Person on leave', level: 1, undone: 'full', fix: 'The plan was corrected before it was shared.', fixBy: 'ira', fixAt: at(18, '12:00', 11), kept: 'A person makes every plan.', follow: [{ text: 'Load the leave list every morning', owner: 'ira', done: at(20, '10:00', 11), doneBy: 'ira', cause: true }], status: 'closed', closedAt: at(20, '10:30', 11), closedBy: 'ira' },
    { id: 'I-04', agent: 'discount', at: at(24, '19:05', 11), severity: 'High', title: 'Gave 40 percent off to 212 customers', what: 'It added two offers together. The rule allows only one offer for each customer.', loss: 86000, back: 31000, lesson: 'Two offers at once', level: 4, undone: 'part', fix: 'Orders not yet packed were changed after a call to the customer.', fixBy: 'leela', fixAt: at(25, '15:00', 11), kept: 'Stopped, so the step does not matter for now.', follow: [{ text: 'Allow one offer for each customer', owner: 'leela', done: null, cause: true }], status: 'closed', closedAt: at(27, '12:00', 11), closedBy: 'nisha' },
    { id: 'I-05', agent: 'stock', at: at(13, '15:00'), severity: 'Medium', title: 'Ordered 200 lamp shades instead of 20', what: 'It read a pack of 10 as one piece. The order went to the supplier at 15:00 and can be cancelled for a fee.', loss: 1800, back: 0, lesson: 'Pack size', level: 3, undone: null, follow: [{ text: 'Find and fix the cause', owner: 'nisha', done: null, cause: true }], status: 'open' },
  ]
  // Reviews that were decided before today, with the evidence as it was then.
  const past = [['notes', 'Go', 'Low risk. A person sends every summary.'], ['invoices', 'Go', 'Every match can be undone, and the steps were tried.'], ['orders', 'Go', 'All eight controls checked. The drill took 35 minutes.'], ['replies', 'Go', 'Replies go out only after Leela\'s team has read them.'], ['shifts', 'Go', 'It only advises.'], ['stock', 'Go', 'Orders can be cancelled for a day. The limit is low on purpose.'], ['report', 'Go', 'It cost ₹12,000 a month at launch, below its return.'], ['discount', 'Stop', 'It broke the one offer rule. It stays off until the rule is built in.']]
  const order = ['report', 'notes', 'invoices', 'orders', 'replies', 'shifts', 'stock', 'discount']
  order.forEach((k, n) => {
    const a = get(k), [, call, reason] = past.find(p => p[0] === k), day = call === 'Stop' ? at(27, '11:00', 11) : a.launched
    const run = { at: day - 864e5, by: a.owner, level: levelFor(a), results: runCases({ incidents: call === 'Stop' ? incidents : [] }, a) }
    a.runs = [run]; a.changes.push({ at: run.at, by: a.owner, text: `Test run: ${run.results.filter(r => r.pass).length} of ${run.results.length} cases passed`, tone: call === 'Stop' ? 'bad' : 'good' }, { at: day, by: 'farhan', text: `${call}, review R-${String(n + 5).padStart(2, '0')}. ${reason}`, tone: call === 'Stop' ? 'bad' : 'good' })
    reviews.push({ id: `R-${String(n + 5).padStart(2, '0')}`, agent: k, askedBy: a.owner, at: day - 3 * 864e5, why: call === 'Stop' ? 'Launch again after an incident' : 'First launch', reviewer: 'farhan', calls: [{ call, reason, by: 'farhan', at: day }], status: 'closed', snap: { level: levelFor(a), evidence: a.evidence, run } })
  })
  reviews.push({ id: 'R-13', agent: 'tickets', askedBy: 'ira', at: at(9), why: 'It ran for a week without a review', reviewer: 'farhan', calls: [], status: 'open' }, { id: 'R-14', agent: 'refund', askedBy: 'leela', at: at(10), why: 'First launch', reviewer: 'nisha', calls: [{ call: 'Not yet', reason: 'There is no plan for a wrong refund. Money that has left cannot be pulled back.', by: 'nisha', at: at(11, '16:00') }], status: 'open' })
  get('refund').evidence['Undo plan'] = { note: 'A wrong refund is claimed back by letter within 2 days. Finance keeps ₹20,000 aside for refunds that do not come back.', link: 'agents/refund/undo-steps', by: 'leela', at: at(12, '09:30'), status: 'waiting' }
  get('refund').changes.push({ at: at(11, '16:00'), by: 'nisha', text: 'Not yet, review R-14. There is no plan for a wrong refund.', tone: 'warn' })
  get('tickets').changes.push({ at: at(8, '17:00'), by: 'ira', text: 'Switched off. It ran for a week without a review.', tone: 'bad' })
  get('invoices').changes.push({ at: at(10, '11:00'), by: 'tarun', text: 'Paused. Supplier codes are being changed.', tone: 'warn' })
  get('discount').changes.splice(-2, 0, { at: at(24, '19:05', 11), by: null, text: 'Incident I-04: Gave 40 percent off to 212 customers', tone: 'bad' }, { at: at(24, '19:20', 11), by: 'leela', text: 'Stopped. Too many offers going out.', tone: 'bad' })
  LIST.forEach(a => a.spent && base.opening.push({ agent: a.key, at: at(1), cost: a.spent[0], value: a.spent[1], n: a.spent[2] }))
  const book = advance({ ...base, agents: list, reviews, incidents: incidents.slice(0, 2) }, 50, { quiet: true })
  book.asks = [
    ask('A-24', 'orders', 9, '12:00', 'Tell 26 customers about a packing delay', 'Goes to more than 20 people', '26 customers get a message.', 0, done('approved', 'leela', 9, '12:20')),
    ask('A-25', 'replies', 9, '15:00', 'Reply to a 2 star review from Jatin Sood', 'A person approves each item it drafts', 'The reply is public.', 0, done('approved', 'leela', 9, '16:10')),
    ask('A-26', 'orders', 10, '15:00', 'Offer a ₹3,000 voucher to Pooja Nath', 'Vouchers above ₹1,000 need a person', 'The voucher reaches the customer at once.', 3000, done('refused', 'nisha', 10, '15:40', 'The amount is wrong')),
    ask('A-27', 'notes', 11, '12:00', 'Share notes of the supplier call with 14 people', 'A person approves each item it drafts', '14 people get the notes by email.', 0, done('approved', 'ira', 11, '12:15')),
    ask('A-28', 'orders', 14, '09:00', 'Tell 48 customers that their sofa is 6 days late', 'Goes to more than 20 people', '48 customers get a message. It cannot be called back.', 0),
    ask('A-29', 'replies', 13, '18:00', 'Reply to a 1 star review from Tara Bhasin', 'A person approves each item it drafts', 'The reply is public. It says sorry and offers a new table top.', 0),
    ask('A-30', 'notes', 14, '09:00', 'Share notes of the Diwali returns review with 30 people', 'A person approves each item it drafts', '30 people get the notes by email.', 0),
  ]
  book.incidents = incidents
  book.log = [...book.log, { at: at(13, '15:00'), agent: 'stock', kind: 'incident', incident: 'I-05', text: incidents[2].title }].sort((a, b) => a.at - b.at)
  book.agents = book.agents.map(a => (a.id === 'stock' ? { ...a, changes: [...a.changes, { at: at(13, '15:00'), by: null, text: 'Incident I-05: Ordered 200 lamp shades instead of 20', tone: 'bad' }] } : a))
  return book
}

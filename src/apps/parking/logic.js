// Everything LotLedger knows how to do, as pure functions over one state object.
// Times are minutes from midnight at the start of the sample day, so yesterday is negative.
import { distance, plateProblem, showPlate, spoil, tidy } from './plate.js'

export const RATES = { firstHour: 40, perHour: 20, cap: 200, grace: 10, overstay: 50 }
export const AUTO = 90            // the barrier opens by itself at this confidence or more
export const STAY = 120           // stay given to a car the camera lets in
export const TYPES = { car: 'Car', suv: 'SUV', bike: 'Two-wheeler' }
export const MODES = { upi: 'UPI', cash: 'Cash', fastag: 'FASTag' }
const by = m => m === 'cash' ? 'cash' : MODES[m]
export const FINES = { wrong_bay: 200, no_session: 300, blocking: 500 }
export const TICKETS = { overstay: 'Overstay', wrong_bay: 'Wrong bay', no_session: 'No session', blocking: 'Blocking' }
const ROTA = [{ name: 'Night', attendant: 'Imran Ansari', look: 2 }, { name: 'Morning', attendant: 'Raju Yadav', look: 1 }, { name: 'Evening', attendant: 'Geeta Rawat', look: 5 }]
const row = (r, kinds) => kinds.map((kind, i) => ({ id: r + (i + 1), kind }))
export const BAYS = [...row('A', Array(6).fill('any')), ...row('B', Array(6).fill('any')), ...row('C', ['any', 'any', 'any', 'any', 'ev', 'ev']), ...row('D', ['access', 'access', 'bike', 'bike', 'bike', 'bike'])]
export const BAY_KIND = { any: '', ev: 'EV charging', access: 'Reserved for disabled drivers', bike: 'Two-wheelers' }

/* ---------- time, shifts and price ---------- */
export const inr = n => '₹' + Math.round(n).toLocaleString('en-IN')
export const dur = m => { const a = Math.abs(Math.round(m)), h = Math.floor(a / 60); return [h && `${h} h`, (a % 60 || !h) && `${a % 60} min`].filter(Boolean).join(' ') }
export const clockText = t => { const m = ((t % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` }
export const dayText = t => new Date(Date.UTC(2026, 11, 28) + Math.floor(t / 1440) * 864e5).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
export const when = (t, now) => Math.floor(t / 1440) === Math.floor(now / 1440) ? clockText(t) : `${dayText(t)}, ${clockText(t)}`
// A night shift starts at 22:00 and hands its cash over in the morning, so a cash day runs from 22:00 to 22:00.
export const shiftOf = t => Math.floor((t + 120) / 480)
export const cashDay = t => Math.floor(shiftOf(t) / 3)
export const shiftInfo = n => ({ n, ...ROTA[((n % 3) + 3) % 3], start: n * 480 - 120, end: n * 480 + 360 })
const onDuty = s => shiftInfo(shiftOf(s.clock)).attendant

export function tariff(minutes, { firstHour = 40, perHour = 20, cap = 200 } = {}) {
  if (minutes <= 0) return 0
  const days = Math.floor(minutes / 1440), rest = minutes - days * 1440
  return days * cap + (rest > 0 ? Math.min(cap, firstHour + (Math.ceil(rest / 60) - 1) * perHour) : 0)
}
// Two-wheelers pay half of the parking fee.
export const ratesFor = (type, r) => type === 'bike' ? { ...r, firstHour: r.firstHour / 2, perHour: r.perHour / 2, cap: r.cap / 2 } : r
// The parking fee as whole-rupee lines that always add up to the fee.
export function feeLines(minutes, type, rates) {
  const r = ratesFor(type, rates), total = Math.round(tariff(minutes, r)), lines = []
  if (!total) return { total, lines }
  const days = Math.floor(minutes / 1440), rest = minutes - days * 1440
  if (days) lines.push([days === 1 ? '1 full day at the daily cap' : `${days} full days at the daily cap`, Math.round(days * r.cap)])
  if (rest > 0) {
    const more = Math.ceil(rest / 60) - 1
    lines.push(['First hour', Math.round(r.firstHour)])
    if (more) lines.push([`Next ${more === 1 ? 'hour' : more + ' hours'} at ₹${r.perHour}`, Math.round(more * r.perHour)])
  }
  const off = total - lines.reduce((n, l) => n + l[1], 0)
  if (off < -1) lines.push(['Daily cap applied', off])
  else if (off) lines[lines.length - 1][1] += off
  return { total, lines }
}

/* ---------- reading the state ---------- */
export const byId = (list, id) => list.find(x => x.id === id)
export const isOpen = x => x.exit == null
export const inBay = x => isOpen(x) && x.atExit == null
export const openByPlate = (s, plate) => s.sessions.find(x => isOpen(x) && x.plate === tidy(plate))
const endAt = (s, x) => x.exit ?? x.atExit ?? s.clock
export const minutesOver = (s, x) => x.lost ? 0 : endAt(s, x) - (x.entry + x.booked)
export const minutesLeft = (s, x) => -minutesOver(s, x)
export const isOver = (s, x) => minutesOver(s, x) > (x.rates || s.rates).grace
export const hoursOver = (s, x) => isOver(s, x) ? Math.ceil(minutesOver(s, x) / 60) : 0
export const ticketsFor = (s, x) => s.tickets.filter(t => t.session === x.id)
const hoursTicketed = (s, x) => ticketsFor(s, x).reduce((n, t) => n + (t.hours || 0), 0)
export const paidOn = (s, kind, id) => s.payments.reduce((n, p) => n + (p[kind] === id ? p.amount : 0), 0)
export const ticketDue = (s, t) => t.status === 'open' ? t.amount - paidOn(s, 'ticket', t.id) : 0
export const passOf = (s, plate) => s.passes.find(p => p.plate === plate)

// The bill for one session. After it ends the bill is frozen, so later price changes leave it alone.
export function bill(s, x) {
  let b = x.bill
  if (!b) {
    const rates = x.rates || s.rates, lines = []
    let fee
    if (x.lost) { fee = Math.round(ratesFor(x.type, rates).cap); lines.push(['No entry record, daily cap charged', fee]) }
    else {
      const f = feeLines(endAt(s, x) - x.entry, x.type, rates), hours = Math.max(0, hoursOver(s, x) - hoursTicketed(s, x))
      fee = f.total; lines.push(...f.lines)
      if (x.pass && fee) { lines.push([`Monthly pass ${x.pass}`, -fee]); fee = 0 }
      if (hours) { const c = Math.round(hours * rates.overstay); fee += c; lines.push([`Overstay charge, ${hours === 1 ? '1 hour' : hours + ' hours'} at ₹${rates.overstay}`, c]) }
    }
    b = { fee, lines }
  }
  const paid = paidOn(s, 'session', x.id), tickets = ticketsFor(s, x).filter(t => ticketDue(s, t) > 0)
  const feeDue = b.fee - paid, ticketTotal = tickets.reduce((n, t) => n + ticketDue(s, t), 0)
  return { fee: b.fee, lines: b.lines, paid, feeDue, tickets, ticketTotal, total: feeDue + ticketTotal }
}
export function statusOf(s, x) {
  if (!isOpen(x)) return bill(s, x).feeDue > 0 ? 'unpaid' : 'ended'
  if (x.atExit != null) return 'exit'
  return isOver(s, x) ? 'overstay' : minutesOver(s, x) >= 0 ? 'grace' : 'active'
}
export const STATUS = { active: 'Active', grace: 'In grace', overstay: 'Overstay', exit: 'At the exit', unpaid: 'Unpaid', ended: 'Ended' }
export const inFilter = (s, x, f) => f === 'active' ? isOpen(x) : f === 'overstay' ? isOpen(x) && isOver(s, x) : statusOf(s, x) === f

export const bayFits = (bay, v) => bay.kind === 'any' ? v.type !== 'bike' : bay.kind === 'bike' ? v.type === 'bike' : bay.kind === 'ev' ? v.type !== 'bike' && v.plateKind === 'ev' : false
export const inWrongBay = x => inBay(x) && !bayFits(byId(BAYS, x.bay), x)
export const freeBays = s => BAYS.filter(b => !s.sessions.some(x => inBay(x) && x.bay === b.id))
export const bestBay = (s, v) => { const free = freeBays(s).filter(b => bayFits(b, v)); return (free.find(b => b.kind === v.plateKind) || free[0])?.id }

// Sessions that could be the car a poor read belongs to, closest first.
export function likely(s, read) {
  const inside = s.sessions.filter(x => isOpen(x) && x.atExit == null)
  if (!read.raw) return read.lane === 'exit' ? inside.filter(x => x.type === read.type).slice(0, 4).map(session => ({ session, off: null })) : []
  return inside.map(session => ({ session, off: distance(read.raw, session.plate) })).filter(m => m.off <= 1.5).sort((a, b) => a.off - b.off).slice(0, 3)
}
export const laneNow = (s, lane) => s.reads.find(r => r.lane === lane && r.state === 'waiting')
export const laneQueue = (s, lane) => s.reads.filter(r => r.lane === lane && r.state === 'queued')

/* ---------- small helpers for the actions ---------- */
const swap = (list, id, patch) => list.map(x => x.id === id ? { ...x, ...(typeof patch === 'function' ? patch(x) : patch) } : x)
const setSession = (s, id, patch) => ({ ...s, sessions: swap(s.sessions, id, patch) })
const setRead = (s, id, patch) => ({ ...s, reads: swap(s.reads, id, patch) })
const setTicket = (s, id, patch) => ({ ...s, tickets: swap(s.tickets, id, patch) })
const log = (s, id, text) => setSession(s, id, x => ({ log: [...x.log, { t: s.clock, text }] }))
const say = (s, text, to) => ({ ...s, note: { text, to, n: s.seq } })
const next = s => [{ ...s, seq: s.seq + 1 }, s.seq + 1]
const car = p => showPlate(p)

function addSession(s, v) {
  const [a, n] = next(s), id = 'S-' + n, pass = passOf(s, v.plate)?.no
  const x = { id, plate: v.plate, type: v.type, plateKind: v.plateKind || 'private', paint: v.paint ?? n % 8, bay: v.bay, entry: s.clock, booked: v.booked || STAY, exit: null, atExit: null, tag: v.tag || null, pass: v.pass || pass || null, lost: !!v.lost, log: [] }
  return [{ ...a, sessions: [...a.sessions, x], parked: v.lost ? a.parked : id }, x]
}
// Take money for a session and close it. Money covers the parking fee first, then its tickets.
function finish(s, id, { mode, amount, reason }) {
  let x = byId(s.sessions, id)
  if (!x.bill) {
    const { fee, lines } = bill(s, x), at = endAt(s, x)
    s = setSession(s, id, { exit: at, atExit: null, bill: { fee, lines }, rates: x.rates || s.rates })
    x = byId(s.sessions, id)
  }
  const b = bill(s, x)
  let left = Math.min(Math.round(amount), b.total), receipt = null
  if (left > 0) {
    const [a, n] = next(s); s = a; receipt = 'R-' + n
    const take = (part, due) => { const amount = Math.min(left, due); if (amount > 0) { left -= amount; s = { ...s, payments: [...s.payments, { receipt, t: s.clock, mode, amount, ...part }] } } }
    take({ session: id }, b.feeDue)
    for (const t of b.tickets) { take({ ticket: t.id, from: id }, ticketDue(s, t)); if (!ticketDue(s, t)) s = setTicket(s, t.id, { status: 'paid', log: [...t.log, { t: s.clock, text: `Paid by ${by(mode)}, receipt ${receipt}` }] }) }
    s = log(s, id, `Paid ${inr(Math.min(Math.round(amount), b.total))} by ${by(mode)}, receipt ${receipt}`)
  }
  const owed = b.total - Math.min(Math.round(amount), b.total)
  if (owed > 0) s = setSession(log(s, id, `Left owing ${inr(owed)}. Reason: ${reason}`), id, { owedWhy: reason })
  return [s, receipt, owed]
}
const pass = (s, read, text, patch = {}) => ({ ...setRead(s, read.id, { state: 'done', result: text, ...patch }), gates: { ...s.gates, [read.lane]: { open: true, read: read.id } } })
const wait = (s, read, stage, patch = {}) => ({ ...setRead(s, read.id, { state: 'waiting', stage, ...patch }), gates: { ...s.gates, [read.lane]: { open: false, read: read.id } } })

// One rule for both lanes: decide what an accepted plate means. `force` skips the check a person has just overruled.
function decide(s, readId, force) {
  const r = byId(s.reads, readId), plate = r.plate
  if (r.lane === 'entry') {
    const block = s.blocked.find(b => b.plate === plate), inside = openByPlate(s, plate)
    if (inside) return say(wait(s, r, 'inside'), `${car(plate)} is already inside. The barrier stays closed.`)
    if (block && force !== 'blocked') return say(wait(s, r, 'blocked'), `${car(plate)} is on the blocked list. The barrier stays closed.`)
    const bay = r.wantBay || bestBay(s, r)
    if (!bay) return say(wait(s, r, 'full'), `No free bay for ${car(plate)}. The barrier stays closed.`)
    let [a, x] = addSession(s, { ...r, plate, bay, tag: r.tag })
    a = log(a, x.id, r.by ? `Let in by ${r.by}. Camera read ${r.raw || 'nothing'}, plate set to ${car(plate)}` : `Entry camera read the plate at ${r.conf}%`)
    a = log(a, x.id, `Session started at ${bay} for ${dur(x.booked)}${x.pass ? `, monthly pass ${x.pass}` : ''}`)
    return say(pass(a, r, `Let in, bay ${bay}`, { session: x.id }), `Barrier open. ${car(plate)} is parked at ${bay}.`, { label: 'See it on the map', go: ['live', x.id] })
  }
  const x = openByPlate(s, plate)
  if (!x) return say(wait(s, r, 'nomatch'), `No open session for ${car(plate)}. The barrier stays closed.`)
  if (x.atExit == null) {
    s = log(setSession(s, x.id, { atExit: s.clock, rates: s.rates }), x.id, r.by ? `At the exit. Camera read ${r.raw || 'nothing'}, matched by ${r.by}` : `Exit camera read the plate at ${r.conf}%`)
  }
  const now = byId(s.sessions, x.id), due = bill(s, now).total
  if (due > 0 && !now.tag) return say(wait(s, r, 'pay', { session: x.id }), `${car(plate)} has ${inr(due)} to pay. The barrier stays closed.`)
  const [a] = finish(s, x.id, { mode: 'fastag', amount: due })
  const how = due > 0 ? `${inr(due)} paid by FASTag` : now.pass ? `covered by pass ${now.pass}` : 'nothing to pay'
  return say(pass(log(a, x.id, 'Barrier opened, car left'), r, `Let out, ${how}`, { session: x.id }), `Barrier open. ${car(plate)} left, ${how}.`, { label: 'See the receipt', go: ['sessions', x.id] })
}
// When the front vehicle is dealt with, the camera turns to the next one in line.
function pull(s, lane) {
  if (laneNow(s, lane)) return s
  const q = laneQueue(s, lane)[0]
  return q ? look(s, q.id) : s
}
function look(s, id) {
  const r = byId(s.reads, id)
  if (!r.raw || r.conf < AUTO) return say(wait(s, r, 'check'), r.raw ? `The ${r.lane} camera is only ${r.conf}% sure. Please check the plate.` : `The ${r.lane} camera could not read a plate. Please type it.`)
  return pull(decide(setRead(s, id, { plate: r.raw }), id), r.lane)
}

/* ---------- vehicles the simulator can send ---------- */
const POOL = [['DL03CK4821', 'car', 3], ['UP16BT8042', 'suv', 0], ['HR26BK0518', 'car', 2], ['DL08CB3085', 'car', 6], ['24BH8160BK', 'suv', 1], ['UP14ES7702', 'car', 7], ['DL05SB1880', 'bike', 0], ['RJ14CB2208', 'car', 4]]
function newcomer(s) {
  for (let k = s.sent; ; k++) {
    const [p, type, paint] = POOL[k % POOL.length], turn = Math.floor(k / POOL.length)
    const plate = turn ? p.replace(/\d{4}/, d => String((Number(d) + turn * 137) % 9000 + 800).padStart(4, '0')) : p
    if (!openByPlate(s, plate) && !s.reads.some(r => r.actual === plate && r.state !== 'done')) return [k + 1, { actual: plate, type, paint, plateKind: 'private', tag: null }]
  }
}
export const CONDITIONS = {
  entry: { clear: 'Clear read', dirty: 'Dirty plate', confused: 'Two characters confused', none: 'No plate read', inside: 'Plate already inside', blocked: 'Blocked vehicle' },
  exit: { unpaid: 'Unpaid exit', clear: 'Clear read, FASTag or pass pays', dirty: 'Dirty plate', confused: 'Two characters confused', none: 'No plate read', nomatch: 'No matching session' },
}
export function canLeave(s, cond) {
  const busy = s.reads.filter(r => r.state !== 'done').map(r => r.actual)
  return s.sessions.filter(x => inBay(x) && !busy.includes(x.plate) && (cond === 'clear' ? x.tag || x.pass && !bill(s, x).total : cond === 'unpaid' ? !x.tag && bill(s, x).total > 0 : true))
}

/* ---------- actions ---------- */
const A = {
  tick(s, { min }) {
    const was = s.sessions.filter(x => inBay(x) && isOver(s, x)).length
    const a = { ...s, clock: s.clock + min, gates: { entry: { ...s.gates.entry, open: false }, exit: { ...s.gates.exit, open: false } } }
    const more = a.sessions.filter(x => inBay(x) && isOver(a, x)).length - was
    return say(a, `It is ${clockText(a.clock)}. ${more ? `${more} more ${more === 1 ? 'car is' : 'cars are'} over time.` : 'No new overstays.'}`)
  },
  arrive(s, { lane, cond, session, vehicle, bay, booked }) {
    let v = vehicle
    if (!v && session) { const x = byId(s.sessions, session); v = { actual: x.plate, type: x.type, paint: x.paint, plateKind: x.plateKind, tag: x.tag } }
    else if (!v && cond === 'inside') { const x = s.sessions.find(inBay); if (!x) return say(s, 'Nobody is inside yet, so no plate can repeat.'); v = { actual: x.plate, type: x.type, paint: x.paint, plateKind: x.plateKind, tag: null } }
    else if (!v && cond === 'blocked') v = { actual: s.blocked[0].plate, type: 'suv', paint: 5, plateKind: 'private', tag: null }
    else if (!v) { const [sent, n] = newcomer(s); v = n; s = { ...s, sent } }
    const [a, n] = next(s), how = ['dirty', 'confused', 'none'].includes(cond) ? cond : 'clear'
    const r = { id: 'L-' + n, lane, t: s.clock, ...v, ...spoil(v.actual, how), cond: how, plate: null, state: 'queued', stage: null, result: null, session: null, by: null, wantBay: bay, booked }
    const b = { ...a, reads: [...a.reads, r] }
    return laneNow(b, lane) ? say(b, `A vehicle is now waiting behind the one at the ${lane}.`) : look(b, r.id)
  },
  // A person sets the plate for a poor or wrong read. The old and new read are both kept.
  confirm(s, { read, plate, why }) {
    const r = byId(s.reads, read), to = tidy(plate), by = onDuty(s)
    if (!r || r.state !== 'waiting' || plateProblem(to)) return s
    if (to !== (r.plate || r.raw)) s = { ...s, corrections: [...s.corrections, { t: s.clock, read, lane: r.lane, from: r.plate || r.raw, to, why, by }] }
    return pull(decide(setRead(s, read, { plate: to, by }), read), r.lane)
  },
  letIn(s, { read, reason }) {
    const by = onDuty(s), a = decide(setRead(s, read, { by, reason }), read, 'blocked'), r = byId(a.reads, read)
    return pull(r.session ? log(a, r.session, `Blocked vehicle let in. Reason: ${reason}`) : a, 'entry')
  },
  // The plate is already inside: the earlier exit was missed. Close that session as unpaid, then let the car in.
  missedExit(s, { read, reason }) {
    const r = byId(s.reads, read), old = openByPlate(s, r.plate), queued = s.reads.some(q => q.session === old.id && q.state === 'waiting')
    if (queued) return say(s, 'That car is at the exit now. Finish it there first.')
    const [a] = finish(s, old.id, { mode: 'cash', amount: 0, reason })
    return pull(decide(setRead(a, read, { by: onDuty(s) }), read), 'entry')
  },
  turnAway(s, { read }) {
    const r = byId(s.reads, read), by = onDuty(s)
    let a = setRead(s, read, { state: 'done', result: r.lane === 'exit' ? 'Went back to its bay' : 'Turned away', by })
    if (r.session) { const x = byId(a.sessions, r.session), bay = freeBays(a).some(b => b.id === x.bay) ? x.bay : bestBay(a, x) || x.bay; a = log(setSession(a, x.id, { atExit: null, rates: null, bay }), x.id, `Did not leave, back at ${bay}`) }
    a = { ...a, gates: { ...a.gates, [r.lane]: { open: false, read } } }
    return pull(say(a, r.lane === 'exit' ? `${car(r.plate || r.raw || '')} went back. The barrier stayed closed.` : 'Vehicle turned away. The barrier stayed closed.'), r.lane)
  },
  // Exit with no session. Charge the daily cap, as for a lost entry ticket.
  chargeCap(s, { read }) {
    const r = byId(s.reads, read)
    let [a, x] = addSession(s, { ...r, plate: r.plate, bay: '', lost: true })
    a = log(setSession(a, x.id, { atExit: s.clock, rates: s.rates }), x.id, `Reached the exit with no entry record. Daily cap charged by ${onDuty(s)}`)
    return say(wait(a, r, 'pay', { session: x.id, by: onDuty(s) }), `Daily cap charged to ${car(r.plate)}. Take the payment to open the barrier.`)
  },
  pay(s, { id, mode, amount, reason }) {
    const x = byId(s.sessions, id), was = isOpen(x)
    amount = Math.min(Math.round(amount), bill(s, x).total)
    const [a, receipt, owed] = finish(s, id, { mode, amount, reason })
    const r = a.reads.find(q => q.session === id && q.state === 'waiting'), text = receipt ? `${inr(amount)} taken by ${by(mode)}.` : owed ? 'Nothing was taken.' : 'Nothing to pay.'
    const left = owed ? ` ${inr(owed)} is still owed.` : '', to = { label: receipt ? 'See the receipt' : 'See the session', go: ['sessions', id] }
    if (!r) return say(was ? log(a, id, `Session ended by hand by ${onDuty(s)}`) : a, `${text}${was ? ' Session ended.' : ''}${left}`, to)
    return pull(say(pass(log(a, id, 'Barrier opened, car left'), r, owed ? `Let out owing ${inr(owed)}` : amount ? `Let out, ${inr(amount)} paid by ${by(mode)}` : 'Let out, nothing to pay'), `${text} Barrier open.${left}`, to), 'exit')
  },
  usePass(s, { id, no }) {
    const a = log(setSession(s, id, { pass: no }), id, `Monthly pass ${no} applied`), due = bill(a, byId(a.sessions, id)).total
    return say(a, `Pass ${no} covers the parking fee. ${due ? `${inr(due)} is still to pay.` : 'Nothing is left to pay.'}`)
  },
  start(s, { plate, vehicle, bay, hours, plateKind }) {
    const [a, x] = addSession(s, { plate: tidy(plate), type: vehicle, bay, booked: hours * 60, plateKind })
    return say(log(a, x.id, `Session started by hand at ${bay} for ${dur(x.booked)} by ${onDuty(s)}`), `Session started. ${car(x.plate)} is at ${bay}.`, { label: 'Open the session', go: ['sessions', x.id] })
  },
  extend(s, { id, hours }) {
    const a = setSession(s, id, x => ({ booked: x.booked + hours * 60 })), x = byId(a.sessions, id)
    return say(log(a, id, `Extended by ${dur(hours * 60)}, now until ${clockText(x.entry + x.booked)}`), `${car(x.plate)} can stay until ${clockText(x.entry + x.booked)}.`)
  },
  move(s, { id, bay }) {
    const from = byId(s.sessions, id).bay
    return say(log(setSession({ ...s, parked: id }, id, { bay }), id, `Moved from ${from} to ${bay}`), `${car(byId(s.sessions, id).plate)} moved to ${bay}.`)
  },
  ticket(s, { kind, plate, note }) {
    const [a, n] = next(s), p = tidy(plate), x = openByPlate(s, p), id = 'T-' + n, q = quote(s, kind, p)
    const read = x && s.reads.find(r => r.session === x.id && r.lane === 'entry')
    const t = { id, plate: p, kind, session: x?.id || null, t: s.clock, amount: q.amount, hours: q.hours || 0, status: 'open', by: onDuty(s), evidence: { read: read?.id || null, entry: x?.entry ?? null, until: x ? x.entry + x.booked : null, over: kind === 'overstay' ? minutesOver(s, x) : null, bay: x?.bay || null, note: note || '' }, log: [{ t: s.clock, text: `Issued by ${onDuty(s)}` }] }
    const b = { ...a, tickets: [...a.tickets, t] }
    return say(x ? log(b, x.id, `${TICKETS[kind]} ticket ${id} issued, ${inr(q.amount)}`) : b, `Ticket ${id} issued to ${car(p)} for ${inr(q.amount)}.`, { label: 'Open the ticket', go: ['tickets', id] })
  },
  ticketStatus(s, { id, status, reason }) {
    const t = byId(s.tickets, id), word = { waived: 'Waived', disputed: 'Disputed', open: 'Dispute rejected, ticket stands' }[status]
    const a = setTicket(s, id, { status, reason, log: [...t.log, { t: s.clock, text: `${word}. Reason: ${reason}` }] })
    return say(t.session ? log(a, t.session, `Ticket ${id}: ${word.toLowerCase()}`) : a, `Ticket ${id}: ${word.toLowerCase()}.`)
  },
  payTicket(s, { id, mode }) {
    const t = byId(s.tickets, id), due = ticketDue(s, t), [a, n] = next(s), receipt = 'R-' + n
    const b = setTicket({ ...a, payments: [...a.payments, { receipt, t: s.clock, mode, amount: due, ticket: id, from: t.session }] }, id, { status: 'paid', log: [...t.log, { t: s.clock, text: `Paid by ${by(mode)}, receipt ${receipt}` }] })
    return say(t.session ? log(b, t.session, `Ticket ${id} paid, ${inr(due)} by ${by(mode)}`) : b, `${inr(due)} taken by ${by(mode)} for ticket ${id}.`)
  },
  handOver: (s, { shift, amount }) => say({ ...s, handed: { ...s.handed, [shift]: amount } }, `${inr(amount)} cash counted for the ${shiftInfo(shift).name.toLowerCase()} shift.`),
  answer: (s, { key, text }) => say({ ...s, answers: { ...s.answers, [key]: { text, t: s.clock } } }, 'Answer saved. This question is closed.'),
  rates: (s, { rates }) => say({ ...s, rates }, `New prices saved. ${s.sessions.filter(x => isOpen(x) && x.atExit == null).length} open sessions repriced, ended ones unchanged.`),
}
const QUIET = { closeBarrier: (s, { lane }) => ({ ...s, gates: { ...s.gates, [lane]: { ...s.gates[lane], open: false } } }), hush: s => ({ ...s, note: null }) }

export function reducer(s, action) {
  if (action.type === 'reset') return { ...action.state, note: { text: 'Sample data is back to the start.', n: s.seq } }
  if (action.type === 'undo') return s.undo ? { ...s.undo, note: { text: 'Undone.', n: s.seq + 0.5 }, undo: null } : s
  if (QUIET[action.type]) return QUIET[action.type](s, action)
  const done = A[action.type](s, action)
  return done === s ? s : { ...done, undo: { ...s, undo: null } }
}

/* ---------- checks a form shows beside a field ---------- */
export function startProblems(s, { plate, bay, type, hours, plateKind }) {
  const e = {}, p = plateProblem(plate), b = byId(BAYS, bay)
  if (p) e.plate = p
  else if (openByPlate(s, plate)) e.plate = `This plate already has an open session at ${openByPlate(s, plate).bay || 'the exit'}.`
  else if (s.blocked.some(x => x.plate === tidy(plate))) e.plate = 'This vehicle is blocked. Clear its unpaid ticket first.'
  if (!b) e.bay = 'Choose a free bay.'
  else if (!freeBays(s).includes(b)) e.bay = 'That bay is taken.'
  else if (!bayFits(b, { type, plateKind }) && b.kind !== 'access') e.bay = `${bay} does not fit this vehicle.`
  if (!(hours >= 1 && hours <= 24)) e.hours = 'Type 1 to 24 hours.'
  return e
}
export function passProblem(s, no, id) {
  const p = s.passes.find(x => x.no === (no || '').trim().toUpperCase())
  if (!p) return 'No pass has this number.'
  if (p.until < s.clock) return `This pass ended on ${dayText(p.until)}.`
  const x = s.sessions.find(q => isOpen(q) && q.pass === p.no && q.id !== id)
  return x ? `This pass is in use by ${showPlate(x.plate)} now.` : ''
}
// What a ticket would cost, or why it cannot be issued. Overstay tickets take over the overstay charge, so nobody pays twice.
export function quote(s, kind, plate) {
  const bad = plateProblem(plate)
  if (bad) return { problem: bad }
  const x = openByPlate(s, plate)
  if (kind === 'overstay') {
    if (!x) return { problem: 'This plate has no open session, so there is no overstay. Use a No session ticket.' }
    if (!isOver(s, x)) return { problem: minutesOver(s, x) < 0 ? `This car still has ${dur(minutesLeft(s, x))}.` : `This car is in its ${s.rates.grace} minute grace.` }
    const hours = hoursOver(s, x) - hoursTicketed(s, x)
    return hours > 0 ? { hours, amount: Math.round(hours * (x.rates || s.rates).overstay) } : { problem: 'This overstay already has a ticket.' }
  }
  if (kind === 'no_session' && x) return { problem: `This plate has an open session at ${x.bay || 'the exit'}.` }
  if (x && ticketsFor(s, x).some(t => t.kind === kind && t.status !== 'waived')) return { problem: `This car already has a ${TICKETS[kind].toLowerCase()} ticket.` }
  return { amount: FINES[kind] }
}

/* ---------- money ---------- */
export const FLAGS = { no_session: 'Left with no session', unpaid: 'Left without paying', short: 'Paid less than was due', plate: 'FASTag belongs to another plate', cash_gap: 'Cash handed over is short' }
const total = (list, f) => list.reduce((n, x) => n + f(x), 0)
// One shift: what the cars that left should have paid, what came in, and the questions that remain.
export function auditShift(s, n) {
  const info = shiftInfo(n), exits = s.sessions.filter(x => !isOpen(x) && shiftOf(x.exit) === n)
  const paidIn = s.payments.filter(p => shiftOf(p.t) === n), taken = { cash: 0, upi: 0, fastag: 0 }
  for (const p of paidIn) taken[p.mode] += p.amount
  const flags = [], cars = exits.map(x => {
    const fee = x.bill.fee, tickets = ticketsFor(s, x).filter(t => !['waived', 'disputed'].includes(t.status) && !s.payments.some(p => p.ticket === t.id && p.t < x.exit))
    const due = fee + total(tickets, t => t.amount), paid = paidOn(s, 'session', x.id) + total(tickets, t => paidOn(s, 'ticket', t.id)), loss = due - paid
    const add = (type, loss) => flags.push({ key: [n, type, x.id].join('|'), type, loss, shift: n, session: x.id, plate: x.plate, due, paid })
    if (loss > 0) add(x.lost && !paid ? 'no_session' : paid ? 'short' : 'unpaid', loss)
    if (x.tag && x.tag !== x.plate) add('plate', 0)
    return { session: x, due, paid }
  })
  // Tickets paid on their own: for a car still parked, or one with no session.
  const own = s.payments.filter(p => {
    if (!p.ticket) return false
    const x = byId(s.sessions, byId(s.tickets, p.ticket).session)
    return shiftOf(p.t) === n && !(x && !isOpen(x) && p.t >= x.exit)
  })
  const ownTotal = total(own, p => p.amount), expected = total(cars, c => c.due) + ownTotal, collected = total(cars, c => c.paid) + ownTotal
  const handed = s.handed[n], cashGap = handed == null ? null : taken.cash - handed
  if (cashGap > 0) flags.push({ key: [n, 'cash_gap', handed].join('|'), type: 'cash_gap', loss: cashGap, shift: n, plate: '', recorded: taken.cash, handed })
  flags.sort((a, b) => b.loss - a.loss)
  return { ...info, cars, passes: exits.filter(x => x.pass).length, expected, collected, owed: expected - collected, taken, takenTotal: total(paidIn, p => p.amount), handed, cashGap, flags, leak: total(flags, f => f.loss), todo: flags.filter(f => !s.answers[f.key]).length, running: s.clock < info.end }
}
export function auditDay(s, d = cashDay(s.clock)) {
  const shifts = [0, 1, 2].map(i => d * 3 + i).filter(n => n <= shiftOf(s.clock)).map(n => auditShift(s, n)), sum = f => total(shifts, f)
  return { d, shifts, expected: sum(x => x.expected), collected: sum(x => x.collected), owed: sum(x => x.owed), cashGap: sum(x => Math.max(0, x.cashGap || 0)), taken: sum(x => x.takenTotal), modes: { cash: sum(x => x.taken.cash), upi: sum(x => x.taken.upi), fastag: sum(x => x.taken.fastag) }, todo: sum(x => x.todo) }
}
// Yesterday's shifts stay on the list until their questions are closed.
const recentShifts = s => [cashDay(s.clock), cashDay(s.clock) - 1].filter(d => d >= 0).flatMap(d => auditDay(s, d).shifts).filter(h => !h.running)
const uncounted = h => h.handed == null && h.taken.cash > 0
export const ageDays = (s, t) => Math.max(0, Math.floor((s.clock - t.t) / 1440))
export function ticketTotals(s) {
  const of = st => s.tickets.filter(t => t.status === st), sum = (l, f) => ({ n: l.length, amount: total(l, f) }), open = of('open'), owed = t => ticketDue(s, t)
  const age = (a, b) => sum(open.filter(t => ageDays(s, t) >= a && ageDays(s, t) <= b), owed)
  return { open: sum(open, owed), paid: sum(of('paid'), t => t.amount), disputed: sum(of('disputed'), t => t.amount), waived: sum(of('waived'), t => t.amount), ages: [['Up to 7 days', age(0, 7)], ['8 to 30 days', age(8, 30)], ['Over 30 days', age(31, 1e9)]] }
}

/* ---------- what needs a person now, and the counts on the tabs ---------- */
const hasTicket = (s, x, kind) => ticketsFor(s, x).some(t => t.kind === kind)
export function needs(s) {
  const out = []
  for (const lane of ['entry', 'exit']) {
    const r = laneNow(s, lane)
    if (!r) continue
    const x = byId(s.sessions, r.session), what = { check: ['Check a plate', r.raw ? `The camera is ${r.conf}% sure` : 'The camera could not read it'], inside: ['Plate already inside', showPlate(r.plate)], blocked: ['Blocked vehicle', showPlate(r.plate)], full: ['No free bay', showPlate(r.plate)], nomatch: ['No session for this car', showPlate(r.plate)], pay: ['Take a payment', `${showPlate(r.plate)}${x ? `, ${inr(bill(s, x).total)} due` : ''}`] }[r.stage]
    out.push({ key: r.id, kind: 'gate', where: lane === 'entry' ? 'Entry' : 'Exit', title: what[0], text: what[1], to: ['gates', lane] })
  }
  const inside = s.sessions.filter(inBay)
  for (const x of inside.filter(x => isOver(s, x) && !hasTicket(s, x, 'overstay')).sort((a, b) => minutesOver(s, b) - minutesOver(s, a))) out.push({ key: x.id, kind: 'overstay', where: x.bay, title: `Over by ${dur(minutesOver(s, x))}`, text: showPlate(x.plate), to: ['live', x.id] })
  for (const x of inside.filter(x => inWrongBay(x) && !hasTicket(s, x, 'wrong_bay'))) out.push({ key: x.id + 'w', kind: 'wrong', where: x.bay, title: `Wrong bay: ${BAY_KIND[byId(BAYS, x.bay).kind] || 'not for two-wheelers'}`, text: showPlate(x.plate), to: ['live', x.id] })
  for (const t of s.tickets.filter(t => t.status === 'disputed')) out.push({ key: t.id, kind: 'dispute', where: 'Ticket', title: `Decide a dispute, ${inr(t.amount)}`, text: showPlate(t.plate), to: ['tickets', t.id] })
  for (const h of recentShifts(s).filter(uncounted)) out.push({ key: 'c' + h.n, kind: 'money', where: 'Money', title: `Count ${inr(h.taken.cash)} cash`, text: `${h.name} shift has ended`, to: ['money', 'shift-' + h.n] })
  for (const h of recentShifts(s).filter(h => h.todo)) out.push({ key: 'm' + h.n, kind: 'money', where: 'Money', title: `Ask about ${inr(h.leak)}`, text: `${h.name} shift, ${h.todo} open ${h.todo === 1 ? 'question' : 'questions'}`, to: ['money', 'shift-' + h.n] })
  return out
}
export function badges(s) {
  const n = needs(s), c = k => n.filter(x => k.includes(x.kind)).length
  return { gates: c(['gate']), sessions: c(['overstay', 'wrong']), tickets: c(['dispute']), money: recentShifts(s).reduce((t, h) => t + h.todo + (uncounted(h) ? 1 : 0), 0) }
}

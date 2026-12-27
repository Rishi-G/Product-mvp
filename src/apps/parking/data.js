// The sample day is made by playing its events through the real actions, so every total agrees with its records.
import { reducer, RATES, openByPlate } from './logic.js'

const DAY = 1440, NOW = 880 // 14:40
export const EMPTY = { clock: 0, rates: RATES, seq: 1000, sent: 0, sessions: [], reads: [], tickets: [], payments: [], corrections: [], handed: {}, answers: {}, parked: null, note: null, undo: null,
  passes: [{ no: 'P-204', plate: 'DL01CA1001', holder: 'Meera Joshi', until: 40 * DAY }, { no: 'P-207', plate: 'UP16PC6677', holder: 'Arun Bedi', until: 12 * DAY }, { no: 'P-198', plate: 'HR26AC4100', holder: 'Farah Khan', until: -6 * DAY }],
  blocked: [{ plate: 'UP16TT5530', reason: 'Blocking ticket of ₹500, unpaid for 41 days', since: -11 * DAY }],
  gates: { entry: { open: false, read: null }, exit: { open: false, read: null } } }

// plate, type, paint, bay, in, hours, then options: tag, kind, how the camera read it, by hand
const IN = [
  ['DL11CN1413', 'car', 4, 'A1', -300, 6], ['DL04CR6120', 'car', 2, 'A2', -60, 5], ['UP78MN2210', 'suv', 1, 'A3', 20, 2], ['HR29TU8804', 'car', 7, 'B1', 100, 4, { tag: 1 }],
  ['DL13CQ1615', 'car', 0, 'A1', 380, 1], ['UP16XY3320', 'suv', 6, 'A2', 400, 3], ['DL05SK9034', 'bike', 1, 'D3', 400, 6], ['DL03CB7012', 'car', 3, 'C5', 420, 4], ['DL09CD2231', 'car', 5, 'A4', 460, 3], ['HR26KL4590', 'suv', 4, 'B2', 480, 1, { tag: 'HR26KL4950' }],
  ['DL10CF6006', 'suv', 0, 'B6', 500, 3], ['UP16PC6677', 'car', 2, 'B3', 505, 8], ['DL01CA1001', 'car', 1, 'B2', 545, 10], ['DL07SN1211', 'bike', 6, 'D3', 560, 8], ['DL02CM8145', 'car', 7, 'A1', 610, 3], ['DL02CJ9009', 'suv', 4, 'B1', 636, 4],
  ['DL08CE5005', 'car', 3, 'A1', 690, 2], ['DL08CG5518', 'car', 2, 'A3', 695, 2], ['DL10CT4471', 'car', 6, 'A2', 700, 3], ['UP32KK1110', 'bike', 2, 'D5', 705, 8], ['24BH4417CD', 'car', 1, 'B5', 730, 7, { tag: 1, cond: 'dirty' }],
  ['UP14JK2903', 'suv', 5, 'A6', 760, 2], ['HR26DD4004', 'car', 6, 'A5', 765, 2, { tag: 1 }], ['DL12CP1514', 'car', 4, 'C5', 780, 5, { tag: 1, kind: 'ev' }], ['HR51VB1267', 'car', 0, 'B3', 790, 2, { tag: 1 }], ['UP14GG7007', 'suv', 7, 'A2', 805, 5, { tag: 1 }],
  ['UP16BB2002', 'car', 2, 'B4', 815, 1, { cond: 'confused' }], ['DL09SP1312', 'bike', 3, 'D4', 830, 4], ['UP80RR1716', 'car', 0, 'C6', 835, 4], ['DL05CH8008', 'car', 5, 'A4', 845, 4, { hand: 1 }], ['RJ14QQ1615', 'suv', 6, 'C2', 852, 5], ['DL01RT3456', 'car', 1, 'C3', 861, 3, { tag: 1, kind: 'taxi' }],
]
// plate, out, how it was paid, money received if less than the bill, and why
const OUT = [
  ['UP78MN2210', 140, 'upi'], ['DL11CN1413', 30, 'cash'], ['DL04CR6120', 200, 'cash', 60, 'Driver had no more cash'], ['HR29TU8804', 340], ['DL13CQ1615', 430, 'upi'], ['HR26KL4590', 525], ['UP16XY3320', 530, 'cash'], ['DL03CB7012', 620, 'cash'], ['DL05SK9034', 688, 'cash'],
  ['DL02CM8145', 689, 'cash'], ['UP16PC6677', 760], ['DL09CD2231', 770, 'upi'], ['DL08CG5518', 800, 'upi', 0, 'UPI payment failed'], ['UP14JK2903', 850, 'upi'], ['DL10CT4471', 800, 'cash'], ['HR51VB1267', 870],
]
const old = (id, plate, kind, days, amount, status, by, reason, note) => ({ id, plate, kind, session: null, t: -days * DAY + 700, amount, hours: 0, status, by, reason, evidence: { read: null, entry: null, until: null, over: null, bay: null, note }, log: [{ t: -days * DAY + 700, text: `Issued by ${by}` }, ...(status === 'open' ? [] : [{ t: (1 - days) * DAY + 600, text: status === 'paid' ? 'Paid by UPI, receipt R-0871' : `${status === 'waived' ? 'Waived' : 'Disputed'}. Reason: ${reason}` }])] })
const OLD = [
  old('T-0801', 'UP16TT5530', 'blocking', 41, 500, 'open', 'Raju Yadav', '', 'Parked across B2 and B3 for two hours.'),
  old('T-0817', 'DL08CG5518', 'wrong_bay', 12, 200, 'open', 'Geeta Rawat', '', 'Petrol car in EV bay C6.'),
  old('T-0822', 'HR26WX9903', 'no_session', 9, 300, 'disputed', 'Imran Ansari', 'Driver says the entry gate was open and nobody stopped him', 'Found in A4 with no session.'),
  old('T-0829', 'DL01CQ3345', 'wrong_bay', 5, 200, 'paid', 'Raju Yadav', '', 'Car in D1 without a disabled permit.'),
  old('T-0833', 'UP80LM7782', 'blocking', 3, 500, 'waived', 'Geeta Rawat', 'Ambulance needed the lane, driver moved at once', 'Stopped in the exit lane.'),
]
export function seed() {
  const events = [
    ...IN.map(([plate, type, paint, bay, t, hours, o = {}]) => ({ t, run: s => {
      if (o.hand) return reducer(s, { type: 'start', plate, vehicle: type, bay, hours, plateKind: o.kind })
      const kind = o.kind || 'private', tag = o.tag === 1 ? plate : o.tag || null
      s = reducer(s, { type: 'arrive', lane: 'entry', cond: o.cond || 'clear', vehicle: { actual: plate, type, paint, plateKind: kind, tag }, bay, booked: hours * 60 })
      return o.cond ? reducer(s, { type: 'confirm', read: s.reads.at(-1).id, plate, why: o.cond === 'dirty' ? 'Dirty or damaged plate' : 'Characters look alike' }) : s
    } })),
    ...OUT.map(([plate, t, mode, amount, reason]) => ({ t, run: s => {
      const id = openByPlate(s, plate).id
      s = reducer(s, { type: 'arrive', lane: 'exit', cond: 'clear', session: id })
      return s.reads.at(-1).state === 'waiting' ? reducer(s, { type: 'pay', id, mode, amount: amount ?? 1e6, reason }) : s
    } })),
    { t: 315, run: s => { s = reducer(s, { type: 'arrive', lane: 'exit', cond: 'nomatch', vehicle: { actual: 'DL06CV7741', type: 'car', paint: 5, plateKind: 'private', tag: null } }); const read = s.reads.at(-1).id; s = reducer(s, { type: 'chargeCap', read }); return reducer(s, { type: 'pay', id: s.sessions.at(-1).id, mode: 'cash', amount: 0, reason: 'Driver refused, no entry record' }) } },
    { t: 500, run: s => reducer(s, { type: 'ticket', kind: 'wrong_bay', plate: 'DL03CB7012', note: 'Petrol car on the EV charger.' }) },
    { t: 760, run: s => reducer(s, { type: 'ticket', kind: 'overstay', plate: 'DL10CF6006', note: '' }) },
    { t: 876, run: s => reducer(s, { type: 'arrive', lane: 'entry', cond: 'dirty' }) },
  ].sort((a, b) => a.t - b.t)
  let s = { ...EMPTY, tickets: OLD, payments: [{ receipt: 'R-0871', t: -4 * DAY + 600, mode: 'upi', amount: 200, ticket: 'T-0829', from: null }] }
  for (const e of events) s = e.run({ ...s, clock: e.t })
  return { ...s, clock: NOW, handed: { 0: 200, 1: 460 }, parked: null, note: null, undo: null, gates: { entry: { open: false, read: s.gates.entry.read }, exit: { ...s.gates.exit, open: false } } }
}

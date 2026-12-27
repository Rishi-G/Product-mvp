// Match what the gate counted with what was ticketed and what was paid, shift by shift.
export const FLAGS = {
  no_ticket: 'Vehicle left without a ticket',
  unpaid: 'Ticket has no payment',
  short: 'Paid less than the tariff',
  plate: 'Tag plate and camera plate differ',
  cash_gap: 'Cash handed over is less than cash recorded',
}
export function tariff(minutes, { firstHour = 40, perHour = 20, cap = 200 } = {}) {
  if (minutes <= 0) return 0
  const extra = Math.max(0, Math.ceil(minutes / 60) - 1)
  return Math.min(cap, firstHour + extra * perHour)
}
export function auditShift(shift, rates) {
  // Every loss is a whole rupee, so the lines a person sees always add up to the shift total.
  const issues = [], whole = Math.round
  let due = 0, paid = 0, cash = 0
  for (const e of shift.exits) {
    const owed = tariff(e.minutes, rates)
    due += owed; paid += e.paid || 0
    if (e.mode === 'cash') cash += e.paid || 0
    const add = (type, loss) => issues.push({ type, plate: e.plate, loss: whole(loss), shift: shift.id, ref: e.ticket || '-' })
    if (!e.ticket) add('no_ticket', Math.max(0, owed - (e.paid || 0)))
    else if (!e.paid) add('unpaid', owed)
    else if (whole(owed - e.paid) > 0) add('short', owed - e.paid)
    if (e.tagPlate && e.tagPlate !== e.plate) add('plate', 0)
  }
  const cashGap = whole(cash - shift.cashHanded)
  if (cashGap > 0) issues.push({ type: 'cash_gap', plate: '-', loss: cashGap, shift: shift.id, ref: shift.attendant })
  const leak = issues.reduce((s, i) => s + i.loss, 0)
  return { id: shift.id, site: shift.site, attendant: shift.attendant, vehicles: shift.exits.length, due, paid, leak, rate: due ? leak / due : 0, issues }
}
export const auditAll = (shifts, rates) => shifts.map(s => auditShift(s, rates)).sort((a, b) => b.leak - a.leak)

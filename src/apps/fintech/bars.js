import { assess, allowed, addDays, days } from './logic.js'
import { invoices, TODAY } from './data.js'
import { count } from '../../shared/ui.jsx'
// Every invoice sits on the same calendar: allowed days, then late days up to today.
export function axis(list, today) {
  const start = list.map(i => i.accepted).sort()[0], end = [today, ...list.map(i => i.due)].sort().at(-1)
  const ticks = []
  for (let m = start.slice(0, 8) + '01'; m <= end; m = addDays(m, 32).slice(0, 8) + '01') if (m >= start) ticks.push({ at: days(start, m), name: new Date(m + 'T00:00:00Z').toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }) })
  return { start, max: Math.max(1, days(start, end)), now: days(start, today), ticks }
}
export function segments(inv, today, start = inv.accepted) {
  const w = allowed(inv), gone = days(inv.accepted, today)
  return [{ w: days(start, inv.accepted), blank: true }, { w, solid: Math.max(0, Math.min(1, gone / w)), gap: 0 }, { w: Math.max(0, gone - w), solid: 0, gap: 1 }]
}
export const label = i => `Accepted ${i.accepted}, ${allowed(i)} days allowed, due ${i.due}, ${i.late > 0 ? count(i.late, 'day') + ' late' : count(-i.late, 'day') + ' left'}`
export function summary() {
  const all = invoices.map(i => assess(i, TODAY, 0)).sort((a, b) => b.late - a.late), late = all.filter(i => i.late > 0)
  const n = late.reduce((s, i) => s + i.late, 0)
  return { finding: n ? `${count(n, 'day')} late in all, on ${late.length} of ${all.length} invoices` : `None of ${all.length} invoices is late`, bar: { segs: all.flatMap(i => segments(i, TODAY)), label: `Allowed days and late days for each invoice: ${all.map(i => `${i.id}, ${i.late > 0 ? i.late + ' days late' : 'not due yet'}`).join('; ')}` } }
}

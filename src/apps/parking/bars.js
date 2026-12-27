import { auditAll, tariff } from './logic.js'
import { shifts } from './data.js'
import { inr } from '../../shared/ui.jsx'
// One segment per vehicle, as wide as the rupees due, then one for recorded cash that was not handed over.
// The hatched width of a shift is always equal to its leak.
export function segments(shift, rates) {
  const segs = shift.exits.map(e => {
    const w = tariff(e.minutes, rates), solid = w ? Math.min(1, (e.paid || 0) / w) : 0
    return { w, solid, gap: 1 - solid }
  })
  const cash = cashGap(shift)
  return cash > 0 ? [...segs, { w: cash, solid: 0, gap: 1 }] : segs
}
export const cashGap = shift => Math.max(0, shift.exits.reduce((s, e) => s + (e.mode === 'cash' ? e.paid || 0 : 0), 0) - shift.cashHanded)
export const width = segs => segs.reduce((s, x) => s + x.w, 0)
export const hatch = segs => segs.reduce((s, x) => s + x.w * x.gap, 0)
export const finding = res => {
  const leak = res.reduce((s, r) => s + r.leak, 0), short = res.filter(r => r.leak > 0).length
  return leak ? `${inr(leak)} missing from ${short} of ${res.length} shifts` : "Nothing missing in any shift"
}
export function summary() {
  const res = auditAll(shifts)
  const segs = res.map(r => { const s = segments(shifts.find(x => x.id === r.id)), w = width(s), gap = hatch(s) / w; return { w, solid: 1 - gap, gap } })
  return { finding: finding(res), bar: { segs, label: `One block for each shift: ${res.map(r => `${r.id}, ${r.leak ? inr(r.leak) + ' missing' : 'nothing missing'}`).join('; ')}` } }
}

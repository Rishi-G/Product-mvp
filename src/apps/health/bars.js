import { check, clock, DOCS, LIMIT } from './logic.js'
import { claims, NOW } from './data.js'
import { count } from '../../shared/ui.jsx'
export const papers = c => DOCS[c.stage].filter(d => d !== 'Implant sticker' || c.implant)
// Before sending: one segment per needed paper. After sending: time used against the insurer's limit.
// In both the width 1 is the full need or the full limit, so rows line up and anything past 1 is overrun.
export function segments(c, now) {
  if (c.sentAt == null) { const need = papers(c); return need.map(d => { const has = c.docs.includes(d); return { w: 1 / need.length, solid: has ? 1 : 0, gap: has ? 0 : 1 } }) }
  const used = (now - c.sentAt) / LIMIT[c.stage]
  return [{ w: 1, solid: Math.min(1, used), gap: 0 }, { w: Math.max(0, used - 1), solid: 0, gap: 1 }]
}
export const reach = (list, now) => Math.max(1, ...list.filter(c => c.sentAt != null).map(c => (now - c.sentAt) / LIMIT[c.stage]))
export function result(c, now) {
  const { left } = clock(c, now), r = check(c)
  if (left != null) return left < 0 ? `${-left} min late` : `${left} min left`
  if (r.ready) return 'Ready to send'
  const n = r.missing.length
  if (c.stage === 'final' && c.bill > c.approved) return n ? `${n} missing, bill too high` : 'Bill too high'
  return `${count(n, 'paper')} missing`
}
export function label(c, now) {
  if (c.sentAt != null) return `${now - c.sentAt} minutes used of the insurer's ${LIMIT[c.stage]}`
  const need = papers(c), { missing } = check(c)
  return `${need.length - missing.length} of ${need.length} papers ready${missing.length ? ', missing: ' + missing.join(', ') : ''}`
}
export function summary() {
  const unsent = claims.filter(c => c.sentAt == null), need = unsent.reduce((s, c) => s + papers(c).length, 0), gone = unsent.reduce((s, c) => s + check(c).missing.length, 0)
  const finding = gone ? `${gone} of ${need} papers missing from ${count(unsent.length, 'claim')} waiting to be sent` : `All papers ready for ${count(unsent.length, 'claim')} waiting to be sent`
  return { finding, bar: { segs: unsent.flatMap(c => segments(c, NOW).map(s => ({ ...s, w: 1 }))), label: `One block for each needed paper: ${need - gone} ready, ${gone} missing` } }
}

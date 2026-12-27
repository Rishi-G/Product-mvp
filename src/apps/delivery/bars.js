import { gate } from './logic.js'
import { agents } from './data.js'
import { count } from '../../shared/ui.jsx'
// One segment of the same width per control the level needs, so more autonomy makes a longer bar.
export const segments = a => gate(a).level.needs.map(n => { const has = a.controls.includes(n); return { w: 1, solid: has ? 1 : 0, gap: has ? 0 : 1 } })
export const byLevel = list => [...list].sort((a, b) => gate(b).level.id - gate(a).level.id)
export function label(a) { const { level, missing } = gate(a); return `${level.needs.length - missing.length} of ${level.needs.length} controls in place${missing.length ? ', missing: ' + missing.join(', ') : ''}` }
export function result(a) {
  const { missing, overspend, decision } = gate(a)
  return decision === 'Go' ? 'Go' : `${decision}: ${[missing.length && `${missing.length} missing`, overspend && 'costs too much'].filter(Boolean).join(', ')}`
}
export function finding(list) {
  const all = list.map(gate), need = all.reduce((s, g) => s + g.level.needs.length, 0), gone = all.reduce((s, g) => s + g.missing.length, 0), go = all.filter(g => g.decision === 'Go').length
  return `${go} of ${count(list.length, 'agent')} ready to launch, ${gone} of ${need} controls missing`
}
export function summary() {
  const list = byLevel(agents), segs = list.flatMap(segments)
  return { finding: finding(list), bar: { segs, label: `One block for each control the agents need: ${segs.filter(s => s.solid).length} in place, ${segs.filter(s => s.gap).length} missing` } }
}

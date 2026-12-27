import { rank, PROOF, PROOF_LABEL } from './logic.js'
import { role, candidates } from './data.js'
// Proof counts the way the score does: a claim alone is worth a fifth of the skill, so solid adds up to
// "proven" and hatched to the difference between "claimed" and "proven".
export const segment = (proof = 'none', w = 1) => ({ w, solid: PROOF[proof], gap: proof === 'none' ? 0 : 1 - PROOF[proof] })
export const segments = (c, r) => r.skills.map(s => segment(c.proof[s.name], s.weight))
export const label = (c, r) => r.skills.map(s => `${s.name}: ${PROOF_LABEL[c.proof[s.name] || 'none'].toLowerCase()}`).join(', ')
export const widest = all => all.reduce((a, b) => (b.claimed - b.proven > a.claimed - a.proven ? b : a))
export const finding = all => { const c = widest(all); if (c.claimed === c.proven) return `Everything ${all.length} candidates claim counts as proven`; return `${c.id} claims ${c.claimed}% of the role, but ${c.proven}% counts as proven` }
export function summary() {
  const all = rank(candidates, role), c = widest(all)
  return { finding: finding(all), bar: { segs: segments(c, role), label: `One block for each skill of ${c.id}. ${label(c, role)}` } }
}

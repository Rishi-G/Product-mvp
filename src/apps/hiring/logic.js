// Rank candidates by proof behind each skill, not by how polished the resume is. Never rejects anyone.
export const PROOF = { none: 0, claim: 0.2, link: 0.6, reference: 0.8, demo: 1 }
export const PROOF_LABEL = { none: 'Not mentioned', claim: 'Claimed only', link: 'Work link', reference: 'Reference confirmed', demo: 'Shown live' }
export function score(candidate, role) {
  let got = 0, claimed = 0, total = 0
  const gaps = []
  for (const s of role.skills) {
    const p = candidate.proof[s.name] || 'none'
    total += s.weight; got += s.weight * PROOF[p]; if (p !== 'none') claimed += s.weight
    if (PROOF[p] < 0.6) gaps.push({ ...s, proof: p })
  }
  gaps.sort((a, b) => b.weight - a.weight)
  return { proven: Math.round((got / total) * 100), claimed: Math.round((claimed / total) * 100), gaps, ask: gaps[0] ? question(gaps[0]) : 'Every skill has at least a work link. A person decides the next step.' }
}
export function question({ name, proof }) {
  return proof === 'none' ? `Ask if they have used ${name}. It may only be missing from the resume.` : `Ask for one ${name} decision they made, what went wrong and what they changed.`
}
export const rank = (list, role) => list.map(c => ({ ...c, ...score(c, role) })).sort((a, b) => b.proven - a.proven)

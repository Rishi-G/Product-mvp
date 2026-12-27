// Stage gate for AI agents: the more an agent can do alone, the more proof it needs before launch.
export const LEVELS = [
  { id: 1, name: 'Suggests', text: 'A person does the work, the agent only advises', needs: ['Named owner', 'Success measure'] },
  { id: 2, name: 'Drafts', text: 'The agent prepares, a person approves each item', needs: ['Named owner', 'Success measure', 'Human approval'] },
  { id: 3, name: 'Acts, can be undone', text: 'The agent acts alone on reversible steps', needs: ['Named owner', 'Success measure', 'Activity log', 'Undo plan', 'Cost limit'] },
  { id: 4, name: 'Acts, cannot be undone', text: 'Money, messages to customers, deletions', needs: ['Named owner', 'Success measure', 'Activity log', 'Undo plan', 'Cost limit', 'Human approval', 'Stop switch', 'Incident drill'] },
]
export function levelFor(a) { return !a.actsAlone ? (a.producesWork ? 2 : 1) : a.reversible ? 3 : 4 }
export function gate(a) {
  const level = LEVELS[levelFor(a) - 1]
  const missing = level.needs.filter(n => !a.controls.includes(n))
  const overspend = a.monthlyCost > a.monthlyValue
  const decision = missing.length === 0 && !overspend ? 'Go' : missing.includes('Named owner') || missing.length > level.needs.length / 2 ? 'Stop' : 'Fix first'
  const draft = LEVELS[1].needs.filter(n => !a.controls.includes(n))
  const lower = missing.length && level.id > 2 ? 'Or launch it as "Drafts" with a person approving, and move up later. ' + (draft.length ? `That still needs: ${draft.join(', ').toLowerCase()}.` : 'The controls for that are in place.') : ''
  return { level, missing, overspend, decision, lower, ready: Math.round((1 - missing.length / level.needs.length) * 100) }
}

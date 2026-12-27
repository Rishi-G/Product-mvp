import { audit } from './logic.js'
import { facts, answers } from './data.js'
import { count } from '../../shared/ui.jsx'
export const LABEL = { name: 'Business name', phone: 'Phone', area: 'Area', hours: 'Opening hours', service: 'Main service' }
// One segment per checked fact: right is solid, wrong is hatched, absent is an outline.
export const segments = r => r.rows.filter(x => x.state !== 'not checked').map(x => ({ w: 1, solid: x.state === 'right' ? 1 : 0, gap: x.state === 'wrong' ? 1 : 0 }))
export const label = r => r.rows.map(x => `${LABEL[x.field]}: ${x.state}`).join(', ')
const tally = (rows, state) => rows.filter(x => x.state === state).length
export function result(r) {
  if (r.score == null) return 'Not checked'
  const wrong = tally(r.rows, 'wrong'), absent = tally(r.rows, 'absent')
  if (!r.seen) return wrong ? `Not named, ${wrong} wrong` : 'Not named'
  return [wrong && `${wrong} wrong`, absent && `${absent} absent`].filter(Boolean).join(', ') || 'All right'
}
export function finding(res) {
  if (res.every(r => r.score == null)) return `Add your business name to check ${count(res.length, 'answer')}`
  const wrong = tally(res.flatMap(r => r.rows), 'wrong'), seen = res.filter(r => r.seen).length
  return `${count(wrong, 'wrong fact')} in ${count(res.length, 'answer')}, and ${seen} of ${res.length} ${seen === 1 ? 'names' : 'name'} the business`
}
export function summary() {
  const res = answers.map(a => audit(facts, a.text)), rows = res.flatMap(r => r.rows)
  return { finding: finding(res), bar: { segs: res.flatMap(segments), label: `One block for each fact in each answer: ${tally(rows, 'right')} right, ${tally(rows, 'wrong')} wrong, ${tally(rows, 'absent')} absent` } }
}

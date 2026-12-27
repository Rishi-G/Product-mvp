// Compare what AI assistants say about a local business with the facts the owner confirms.
const norm = s => String(s).toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()
const digits = s => String(s).replace(/\D/g, '')
export const FIELDS = ['name', 'phone', 'area', 'hours', 'service']
// Each phone number in the text on its own, as digits.
const phones = s => (String(s).match(/\d(?:(?:[ .-]|\) ?| ?\()?\d){9,13}/g) || []).map(digits)
// Each opening range in the text as [start, end] in minutes. "10 to 8 pm" is read as 10 am to 8 pm.
export function ranges(s) {
  const text = String(s).replace(/\b([ap])\.\s?m\b\.?/gi, '$1m').replace(/(\d)([ap])\.\s?m\b\.?/gi, '$1$2m')
  const re = /(?<!\d)(\d{1,2})(?::(\d\d))?\s*(am|pm)?\s*(?:to|until|[-–—])\s*(\d{1,2})(?::(\d\d))?\s*(am|pm)?(?!\d)/gi
  const out = []
  for (const [, h1, m1, p1, h2, m2, p2] of text.matchAll(re)) {
    if (!p2 && !(m1 && m2)) continue
    const at = (h, m, p) => (p ? (h % 12) + (p.toLowerCase() === 'pm' ? 12 : 0) : +h) * 60 + +(m || 0)
    const end = at(h2, m2, p2)
    let start = at(h1, m1, p1 || p2)
    if (!p1 && p2 && start >= end) start = at(h1, m1, 'am')
    out.push(start + '-' + end)
  }
  return out
}
const judge = (found, ok) => (!found.length ? 'absent' : found.some(ok) ? 'right' : 'wrong')
export function audit(facts, answer) {
  const text = norm(answer)
  const rows = FIELDS.map(field => {
    const want = facts[field], phone = digits(want).slice(-10), hours = ranges(want)[0]
    let state
    if (!norm(want)) state = 'not checked'
    else if (field === 'phone' && phone) state = judge(phones(answer), p => { const i = p.indexOf(phone); return i >= 0 && i <= 3 })
    else if (field === 'hours' && hours) state = judge(ranges(answer), r => r === hours)
    else state = text.includes(norm(want)) ? 'right' : 'absent'
    return { field, want, state }
  })
  const checked = rows.filter(r => r.state !== 'not checked'), right = rows.filter(r => r.state === 'right').length
  const seen = rows[0].state === 'right'
  // Without a business name there is nothing to look for, so there is no score.
  const score = rows[0].state === 'not checked' ? null : seen ? Math.round((right / checked.length) * 100) : 0
  return { seen, rows, score }
}
const FIX = { name: 'Use one exact business name on the website, Google profile and directories.', phone: 'Replace the old number in every directory that still shows it.', area: 'Add the area name to the website title and contact page.', hours: 'Put opening hours as text on the website and match the Google profile.', service: 'Give the main service its own page with a plain answer in the first line.' }
export function fixes(results) {
  const n = {}
  for (const r of results) for (const x of r.rows) if (x.state === 'wrong' || x.state === 'absent') n[x.field] = (n[x.field] || 0) + (x.state === 'wrong' ? 2 : 1)
  return Object.entries(n).sort((a, b) => b[1] - a[1]).map(([field, weight]) => ({ field, weight, text: FIX[field] }))
}

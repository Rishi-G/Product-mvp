// Compare what AI assistants say about a local business with the facts the owner confirms.
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
const digits = s => String(s).replace(/\D/g, '')
export const FIELDS = ['name', 'phone', 'area', 'hours', 'service']
export function audit(facts, answer) {
  const text = norm(answer), nums = digits(answer)
  const seen = text.includes(norm(facts.name))
  const rows = FIELDS.map(field => {
    const want = facts[field]
    let state
    if (field === 'phone') state = nums.includes(digits(want).slice(-10)) ? 'right' : /\d[\d\s-]{8,}\d/.test(answer) ? 'wrong' : 'absent'
    else if (field === 'hours') { const got = answer.match(/\d{1,2}(?::\d\d)?\s*(?:am|pm)\s*(?:to|-)\s*\d{1,2}(?::\d\d)?\s*(?:am|pm)/i); state = !got ? 'absent' : norm(got[0]).replace(/ to /, ' ') === norm(want).replace(/ to /, ' ') ? 'right' : 'wrong' }
    else state = text.includes(norm(want)) ? 'right' : 'absent'
    return { field, want, state }
  })
  const right = rows.filter(r => r.state === 'right').length
  return { seen, rows, score: seen ? Math.round((right / rows.length) * 100) : 0 }
}
const FIX = { name: 'Use one exact business name on the website, Google profile and directories.', phone: 'Replace the old number in every directory that still shows it.', area: 'Add the area name to the website title and contact page.', hours: 'Put opening hours as text on the website and match the Google profile.', service: 'Give the main service its own page with a plain answer in the first line.' }
export function fixes(results) {
  const n = {}
  for (const r of results) for (const x of r.rows) if (x.state !== 'right') n[x.field] = (n[x.field] || 0) + (x.state === 'wrong' ? 2 : 1)
  return Object.entries(n).sort((a, b) => b[1] - a[1]).map(([field, weight]) => ({ field, weight, text: FIX[field] }))
}

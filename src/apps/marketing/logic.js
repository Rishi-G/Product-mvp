// Compare what AI assistants say about a local business with the facts the owner confirms.
const norm = s => String(s).toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()
const digits = s => String(s).replace(/\D/g, '')
export const FIELDS = ['name', 'phone', 'area', 'hours', 'service']
const PHONE = /\d(?:(?:[ .-]|\) ?| ?\()?\d){9,13}/g
// Each phone number in the text on its own, as digits.
const phones = s => (String(s).match(PHONE) || []).map(digits)
// Reads "8 p.m." as "8pm", and keeps the place each character had in the original text.
function tidy(s) {
  let text = String(s), at = [...Array(text.length).keys()]
  for (const re of [/\b[ap]\.\s?m\b\.?/gi, /\d[ap]\.\s?m\b\.?/gi]) {
    const drop = new Set()
    for (const m of text.matchAll(re)) for (let i = 0; i < m[0].length; i++) if (/[.\s]/.test(m[0][i])) drop.add(m.index + i)
    at = at.filter((_, i) => !drop.has(i)); text = text.split('').filter((_, i) => !drop.has(i)).join('')
  }
  return { text, at }
}
// Each opening range in the text in minutes, with where it stands. "10 to 8 pm" is read as 10 am to 8 pm.
function findRanges(s) {
  const { text, at } = tidy(s)
  const re = /(?<!\d)(\d{1,2})(?::(\d\d))?\s*(am|pm)?\s*(?:to|until|[-–—])\s*(\d{1,2})(?::(\d\d))?\s*(am|pm)?(?!\d)/gi
  const out = []
  for (const hit of text.matchAll(re)) {
    const [all, h1, m1, p1, h2, m2, p2] = hit
    if (!p2 && !(m1 && m2)) continue
    const time = (h, m, p) => (p ? (h % 12) + (p.toLowerCase() === 'pm' ? 12 : 0) : +h) * 60 + +(m || 0)
    const end = time(h2, m2, p2)
    let start = time(h1, m1, p1 || p2)
    if (!p1 && p2 && start >= end) start = time(h1, m1, 'am')
    const from = at[hit.index], to = at[hit.index + all.trimEnd().length - 1] + 1
    out.push({ range: start + '-' + end, from, to: to + (/[ap]\.\s?m\.$/i.test(String(s).slice(from, to + 1)) ? 1 : 0) })
  }
  return out
}
export const ranges = s => findRanges(s).map(r => r.range)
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
// The answer cut into pieces, each with the state of the fact it holds, so the screen can mark it.
// It follows audit(): when a fact is right, only the matching text is marked; when it is wrong, all that was found is.
export function pieces(facts, answer) {
  const text = String(answer), spots = []
  for (const { field, want, state } of audit(facts, answer).rows) {
    if (state !== 'right' && state !== 'wrong') continue
    const phone = digits(want).slice(-10), hours = ranges(want)[0]
    if (field === 'phone' && phone) {
      for (const m of text.matchAll(PHONE)) { const i = digits(m[0]).indexOf(phone); if (state === 'wrong' || (i >= 0 && i <= 3)) spots.push({ field, state, from: m.index - (text[m.index - 1] === '+' ? 1 : 0), to: m.index + m[0].length }) }
    } else if (field === 'hours' && hours) {
      for (const r of findRanges(text)) if (state === 'wrong' || r.range === hours) spots.push({ field, state, from: r.from, to: r.to })
    } else {
      const re = new RegExp(norm(want).split(' ').join('[^\\p{L}\\p{M}\\p{N}]+'), 'giu')
      for (const m of text.matchAll(re)) spots.push({ field, state, from: m.index, to: m.index + m[0].length })
    }
  }
  const cuts = [...new Set([0, text.length, ...spots.flatMap(s => [s.from, s.to])])].sort((a, b) => a - b)
  return cuts.slice(1).map((to, i) => {
    const on = spots.filter(s => s.from <= cuts[i] && s.to >= to)
    return { text: text.slice(cuts[i], to), state: on.some(s => s.state === 'wrong') ? 'wrong' : on.length ? 'right' : null, field: (on.find(s => s.state === 'wrong') || on[0])?.field }
  })
}
const FIX = { name: 'Use one exact business name on the website, Google profile and directories.', phone: 'Replace the old number in every directory that still shows it.', area: 'Add the area name to the website title and contact page.', hours: 'Put opening hours as text on the website and match the Google profile.', service: 'Give the main service its own page with a plain answer in the first line.' }
export function fixes(results) {
  const n = {}
  for (const r of results) for (const x of r.rows) if (x.state === 'wrong' || x.state === 'absent') n[x.field] = (n[x.field] || 0) + (x.state === 'wrong' ? 2 : 1)
  return Object.entries(n).sort((a, b) => b[1] - a[1]).map(([field, weight]) => ({ field, weight, text: FIX[field] }))
}

// Compare what AI assistants say about a local business with the facts the owner confirms.
// Hindi letters can be stored in two ways, and Hindi digits are digits too. Both are made the same first, one for one.
const fold = s => String(s ?? '').normalize('NFC').replace(/[०-९]/g, d => '०१२३४५६७८९'.indexOf(d))
export const norm = s => fold(s).toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()
const digits = s => fold(s).replace(/\D/g, '')
// Finds a name, area or service in a text. "Sector 1" is not found in "Sector 18".
const made = new Map()
function phrase(want) {
  if (!made.has(want)) made.set(want, new RegExp('(?<![\\p{L}\\p{M}\\p{N}])' + norm(want).split(' ').join('[^\\p{L}\\p{M}\\p{N}]+') + '(?!\\p{N})', 'giu'))
  const re = made.get(want); re.lastIndex = 0; return re
}
const has = (text, want) => norm(want) !== '' && phrase(want).test(fold(text))
export const FIELDS = ['name', 'phone', 'area', 'hours', 'service']
const PHONE = /\d(?:(?:[ .-]|\) ?| ?\()?\d){9,13}/g
// Each phone number in the text on its own, as digits.
const phones = s => (fold(s).match(PHONE) || []).map(digits)
// Reads "8 p.m." as "8pm", and keeps the place each character had in the original text.
function tidy(s) {
  let text = fold(s), at = [...Array(text.length).keys()]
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
// others: values known to be wrong, such as an old area or a misspelled name. { name: [], area: [] }
export function audit(facts, answer, others = {}) {
  const rows = FIELDS.map(field => {
    const want = facts[field], phone = digits(want).slice(-10), hours = ranges(want)[0]
    let state
    if (!norm(want)) state = 'not checked'
    else if (field === 'phone' && phone) state = judge(phones(answer), p => { const i = p.indexOf(phone); return i >= 0 && i <= 3 })
    else if (field === 'hours' && hours) state = judge(ranges(answer), r => r === hours)
    else state = has(answer, want) ? 'right' : (others[field] || []).some(o => has(answer, o)) ? 'wrong' : 'absent'
    return { field, want, state }
  })
  const checked = rows.filter(r => r.state !== 'not checked'), right = rows.filter(r => r.state === 'right').length
  const seen = rows[0].state === 'right' || rows[0].state === 'wrong'
  // Without a business name there is nothing to look for, so there is no score.
  const score = rows[0].state === 'not checked' ? null : seen ? Math.round((right / checked.length) * 100) : 0
  return { seen, rows, score }
}
// The answer cut into pieces, each with the state of the fact it holds, so the screen can mark it.
// It follows audit(): when a fact is right, only the matching text is marked; when it is wrong, all that was found is.
export function pieces(facts, answer, others = {}) {
  const raw = String(answer ?? '').normalize('NFC'), text = fold(raw), spots = []
  for (const { field, want, state } of audit(facts, answer, others).rows) {
    if (state !== 'right' && state !== 'wrong') continue
    const phone = digits(want).slice(-10), hours = ranges(want)[0]
    if (field === 'phone' && phone) {
      for (const m of text.matchAll(PHONE)) { const i = digits(m[0]).indexOf(phone); if (state === 'wrong' || (i >= 0 && i <= 3)) spots.push({ field, state, from: m.index - (text[m.index - 1] === '+' ? 1 : 0), to: m.index + m[0].length }) }
    } else if (field === 'hours' && hours) {
      for (const r of findRanges(text)) if (state === 'wrong' || r.range === hours) spots.push({ field, state, from: r.from, to: r.to })
    } else {
      for (const v of state === 'right' ? [want] : others[field]) if (norm(v)) for (const m of text.matchAll(phrase(v))) spots.push({ field, state, from: m.index, to: m.index + m[0].length })
    }
  }
  const cuts = [...new Set([0, text.length, ...spots.flatMap(s => [s.from, s.to])])].sort((a, b) => a - b)
  return cuts.slice(1).map((to, i) => {
    const on = spots.filter(s => s.from <= cuts[i] && s.to >= to)
    return { text: raw.slice(cuts[i], to), state: on.some(s => s.state === 'wrong') ? 'wrong' : on.length ? 'right' : null, field: (on.find(s => s.state === 'wrong') || on[0])?.field }
  })
}
const FIX = { name: 'Use one exact business name on the website and every listing.', phone: 'Replace the old number in every directory that still shows it.', area: 'Add the area name to the website title and contact page.', hours: 'Put opening hours as text on the website and match every listing.', service: 'Give the main service its own page with a plain answer in the first line.' }
export function fixes(results) {
  const n = {}
  for (const r of results) for (const x of r.rows) if (x.state === 'wrong' || x.state === 'absent') n[x.field] = (n[x.field] || 0) + (x.state === 'wrong' ? 2 : 1)
  return Object.entries(n).sort((a, b) => b[1] - a[1]).map(([field, weight]) => ({ field, weight, text: FIX[field] }))
}

// ---------- The product: one book behind every screen ----------
// book = { today, cur, shops }. Counts, badges and totals are never stored. They are worked out from the records each time.
export const LABEL = { name: 'Name', phone: 'Phone', area: 'Area', hours: 'Opening hours', service: 'Main service', photos: 'Photos' }
export const BOTS = ['Assistant 1', 'Assistant 2', 'Assistant 3']
export const addDays = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10)
export const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5)
export const day = s => new Date(s + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
export const list = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1))
const many = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`
const say12 = m => { const h = Math.floor(m / 60) % 24, r = m % 60; return `${h % 12 || 12}${r ? ':' + String(r).padStart(2, '0') : ''} ${h < 12 ? 'am' : 'pm'}` }
const mins = t => { const [h, m] = String(t).split(':').map(Number); return h * 60 + m }
export const hoursText = (open, close) => `${say12(mins(open))} to ${say12(mins(close))}`
export const hoursInputs = text => { const r = ranges(text)[0]; return r ? r.split('-').map(m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`) : ['', ''] }
export const shopOf = book => book.shops[book.cur]
export const latest = shop => shop.checks.at(-1)
export const factsAt = (shop, check) => check.facts || shop.facts

// ----- Listings -----
export const live = shop => shop.listings.filter(l => !l.dupOf)
export const nextDays = (shop, today) => shop.special.filter(s => s.date >= today).sort((a, b) => a.date.localeCompare(b.date))
// Is one value on a listing the confirmed one? Uses the same matching as the answers.
export function same(field, want, got) {
  if (field === 'photos') return Number(got) >= Number(want) ? 'right' : 'missing'
  if (!norm(got)) return 'missing'
  if (field === 'name') return norm(got) === norm(want) ? 'right' : 'wrong'
  if (field === 'special') return norm(got) === norm(want) || (ranges(want)[0] && ranges(got)[0] === ranges(want)[0]) ? 'right' : 'wrong'
  return audit({ [field]: want }, got).rows.find(r => r.field === field).state === 'right' ? 'right' : 'wrong'
}
export function compare(shop, l, today) {
  const rows = [...FIELDS, 'photos'].map(field => ({ id: field, field, label: LABEL[field], want: shop.facts[field], got: l[field], state: same(field, shop.facts[field], l[field]) }))
  return [...rows, ...nextDays(shop, today).map(s => ({ id: 'special:' + s.id, field: 'special', label: `${s.name}, ${day(s.date)}`, want: s.hours, got: l.special?.[s.id] || '', state: same('special', s.hours, l.special?.[s.id]) }))]
}
export const toFix = (shop, l, today) => compare(shop, l, today).filter(r => r.state !== 'right')
// Facts right on the real listings. Duplicates are counted on their own, because they are merged, not fixed.
export function listingTally(shop, today) {
  const rows = live(shop).flatMap(l => compare(shop, l, today)), right = rows.filter(r => r.state === 'right').length
  const bad = live(shop).filter(l => toFix(shop, l, today).length).length, dups = shop.listings.length - live(shop).length
  return { right, total: rows.length, fix: rows.length - right, bad, dups, need: bad + dups, count: shop.listings.length }
}
// Values that are known to be wrong now: found on a listing, or confirmed or seen earlier.
export function wrongValues(shop, facts = shop.facts) {
  const out = {}
  for (const f of ['name', 'area']) out[f] = [...new Set([...(shop.old[f] || []), ...shop.listings.map(l => l[f]), ...(facts === shop.facts ? [] : [shop.facts[f]])])].filter(v => norm(v) && !has(v, facts[f]) && !has(facts[f], v))
  return out
}
const keepOld = (shop, field, value) => ['name', 'area'].includes(field) && norm(value) ? { ...shop.old, [field]: [...new Set([...(shop.old[field] || []), value])] } : shop.old

// ----- Answers -----
export const answersOf = (shop, check) => check.answers.filter(a => check !== latest(shop) || shop.questions.some(q => q.id === a.q && !q.stopped))
export const asking = shop => shop.questions.filter(q => !q.stopped)
export function read(shop, check, a) {
  const facts = factsAt(shop, check), r = audit(facts, a.text, wrongValues(shop, facts)), n = s => r.rows.filter(x => x.state === s).length
  return { ...a, ...r, facts, right: n('right'), wrong: n('wrong'), missing: r.seen ? n('absent') : 0 }
}
export function verdict(v) {
  if (!v) return { word: 'Not asked yet', icon: 'dash', mood: 'out' }
  if (!v.seen) return { word: 'Not named', icon: 'cross', mood: 'out' }
  if (v.wrong) return { word: `${v.wrong} wrong`, icon: 'cross', mood: 'wrong' }
  return v.missing ? { word: `${v.missing} missing`, icon: 'dash', mood: 'good' } : { word: 'All right', icon: 'tick', mood: 'good' }
}
// "Named" counts only questions that do not already say the business name.
const open = (shop, check, id) => { const q = shop.questions.find(x => x.id === id); return !has(q.text, factsAt(shop, check).name) }
export function answerTally(shop, check = latest(shop)) {
  const all = answersOf(shop, check).map(a => read(shop, check, a)), fair = all.filter(a => open(shop, check, a.q)), sum = k => all.reduce((s, a) => s + a[k], 0)
  const right = sum('right'), wrong = sum('wrong')
  return { right, wrong, stated: right + wrong, missing: sum('missing'), named: fair.filter(a => a.seen).length, asked: fair.length, answers: all.length, bad: all.filter(a => a.wrong).length }
}
export const byBot = (shop, check = latest(shop)) => BOTS.map((name, bot) => { const all = answersOf(shop, check).filter(a => a.bot === bot).map(a => read(shop, check, a)), s = k => all.reduce((n, a) => n + a[k], 0); return { bot, name, right: s('right'), wrong: s('wrong'), stated: s('right') + s('wrong'), named: all.filter(a => a.seen).length, asked: all.length } })
// Other businesses in an answer: the ones we know, and two or more capitalised words with a word this trade uses.
const NAMES = /\p{Lu}[\p{L}\p{M}'’]*(?:\s+(?:&\s+)?\p{Lu}[\p{L}\p{M}'’]*)+/gu
export function rivals(shop, text) {
  const known = shop.rivals.filter(r => has(text, r)), trade = new RegExp(shop.trade, 'i'), own = [shop.facts.name, ...(shop.old.name || []), ...shop.listings.map(l => l.name)]
  const more = (String(text).match(NAMES) || []).map(n => n.replace(/^(Try|The|Visit|Call|Popular|Best|Book|Top)\s+/, '')).filter(n => n.includes(' ') && trade.test(n) && !own.some(o => norm(o) && (has(n, o) || has(o, n))) && !known.some(k => has(n, k) || has(k, n)))
  return [...new Set([...known, ...more])]
}
export function namedInstead(shop, check = latest(shop)) {
  const n = {}
  for (const a of answersOf(shop, check)) for (const r of rivals(shop, a.text)) n[r] = (n[r] || 0) + 1
  return Object.entries(n).map(([name, times]) => ({ name, times })).sort((a, b) => b.times - a.times || a.name.localeCompare(b.name))
}
export const heard = (facts, text, field, others) => [...new Set(pieces(facts, text, others).filter(p => p.field === field && p.state === 'wrong').map(p => p.text.trim()))]
// Listings that show the same wrong value.
export const shownOn = (shop, field, value) => shop.listings.filter(l => {
  if (!norm(l[field]) || same(field, shop.facts[field], l[field]) === 'right') return false
  if (field === 'phone') return digits(l.phone).slice(-10) === digits(value).slice(-10)
  if (field === 'hours') return ranges(l.hours)[0] === ranges(value)[0]
  return norm(l[field]) === norm(value)
})
// What is wrong in one answer and which listing it comes from.
export function why(shop, check, v) {
  const others = wrongValues(shop, v.facts)
  return v.rows.filter(r => r.state === 'wrong').map(r => { const says = heard(v.facts, v.text, r.field, others); return { field: r.field, says, on: says.flatMap(s => shownOn(shop, r.field, s)) } })
}
export const readsFrom = (shop, bot, q) => {
  const id = shop.reads[bot], i = shop.questions.findIndex(x => x.id === q)
  return (i === 3 && shop.listings.find(l => l.dupOf === id)) || shop.listings.find(l => l.id === id)
}
// Simulated assistant. It repeats the listing it reads, and names the business only when that listing covers what the question is about.
const blocks = (shop, l, q) => (q.need || ['service']).filter(f => (f === 'photos' ? l.photos < 5 : f === 'hours' ? !norm(l.hours) : same(f, shop.facts[f], l[f]) !== 'right'))
export const whyNot = (shop, bot, q) => { const l = readsFrom(shop, bot, q.id); return { listing: l, fields: blocks(shop, l, q) } }
export function answer(shop, q, bot) {
  const l = readsFrom(shop, bot, q.id), i = shop.questions.indexOf(q), [r0, r1, r2] = shop.rivals, alt = (i + bot) % 2, main = l.service && has(l.service, shop.facts.service) ? shop.facts.service : String(l.service || '').split(',')[0]
  if (blocks(shop, l, q).length || shop.tough === `${bot} ${q.id}`) return alt ? `You could start with ${r1}, then compare it with ${r2}.` : `Popular choices in ${shop.city} include ${r0} and ${r1}.`
  const v = { ...l, main }, say = [
    alt ? [`${v.name} is a ${shop.kind}${v.area && ' near ' + v.area}.`, v.main && `People go there for ${v.main}.`, v.hours && `It is open ${v.hours}.`, v.phone && `The number is ${v.phone}.`]
      : [`${v.main ? `For ${v.main}` : 'For this'}${v.area && ' near ' + v.area}, you can try ${v.name}.`, v.hours && `It is open ${v.hours}.`, v.phone && `Call ${v.phone}.`],
    alt ? [`Try ${v.name}${v.area && ', ' + v.area}.`, v.hours && `Opening hours are ${v.hours}.`, v.phone && `Phone: ${v.phone}.`] : [`${v.name} is a ${shop.kind}${v.hours && ' open ' + v.hours}.`, v.phone && `Phone: ${v.phone}.`],
    alt ? [`${r1} is mentioned often. ${v.name}${v.area && ' near ' + v.area} is another option.`, v.hours && `It is open ${v.hours}.`] : [`Two options are ${r0} and ${v.name}.`, v.area && `The second one is near ${v.area}.`, v.main && `It is known for ${v.main}.`],
  ][bot]
  return say.filter(Boolean).join(' ')
}
export const ask = shop => asking(shop).flatMap(q => BOTS.map((_, bot) => ({ q: q.id, bot, text: answer(shop, q, bot) })))

// ----- Reviews -----
export const THEMES = { wait: 'Waiting time', staff: 'Staff', quality: 'Quality', price: 'Price', clean: 'Cleanliness', info: 'Wrong details online' }
export const themeName = (shop, t) => (t === 'quality' ? shop.quality : THEMES[t])
export const reviewState = r => (r.flag ? 'flagged' : r.reply ? 'replied' : 'waiting')
export const waiting = shop => shop.reviews.filter(r => reviewState(r) === 'waiting')
export function rating(shop, until = '9999') {
  const now = shop.reviews.filter(r => r.date <= until), n = shop.base.count + now.length
  return { count: n, value: Math.round(((shop.base.sum + now.reduce((s, r) => s + r.stars, 0)) / n) * 10) / 10 }
}
// Signs worth a second look. A person decides, never the rule.
export function doubts(shop, r) {
  const out = [], twin = shop.reviews.find(x => x.id !== r.id && norm(x.text) === norm(r.text)), other = rivals(shop, r.text)
  if (twin) out.push(`The text is the same as the review by ${twin.who}.`)
  if (other.length) out.push(`It names another business, ${list(other)}.`)
  return out
}
const THANKS = { wait: 'We work hard to keep to time, so this is good to hear.', staff: 'We will share your words with the team.', quality: 'It means a lot to everyone who works here.', price: 'We try to keep our prices clear and fair.', clean: 'We will pass this on to the people who look after the place.', info: 'We are glad the details online helped.' }
const SORRY = { wait: 'Nobody should be kept waiting without being told why.', staff: 'Everyone should be treated with care and respect here.', quality: 'This is not the standard we want.', price: 'Costs should be clear before anything starts.', clean: 'We are checking this with the team today.' }
export function draftReply(shop, r) {
  const who = /\d/.test(r.who) ? 'Hello' : r.who.split(' ')[0], f = shop.facts, sorry = r.theme === 'info' ? `Some details online were out of date. We are open ${f.hours} and our number is ${f.phone}.` : SORRY[r.theme]
  if (r.stars >= 4) return `Thank you${who === 'Hello' ? '' : ', ' + who}. ${THANKS[r.theme]}`
  if (r.stars === 3) return `Thank you for the honest feedback${who === 'Hello' ? '' : ', ' + who}. ${sorry} If you would like to tell us more, please call ${f.phone}.`
  return `${who}, we are sorry to read this. ${sorry}${r.theme === 'info' ? ' Please ask for the manager, so we can put it right.' : ` Please call us on ${f.phone} and ask for the manager, so we can put it right.`}`
}
export const askText = (shop, v) => `Hello ${v.name.split(' ')[0]}, thank you for choosing ${shop.facts.name}. If you have a minute, please leave us an honest review, good or bad. It helps us improve and helps others decide: ${shop.link}`
const GIFT = /\b(discounts?|coupons?|vouchers?|cash ?back|rewards?|gifts?|prizes?|lucky draw)\b|\d\s*%\s*off|(?<!feel |pain |sugar )\bfree\s+(?!to\b|parking\b)\p{L}|छूट|मुफ्त|मुफ़्त|इनाम/iu
const STEER = /\b(5|five)[ -]?stars?\b|\b(good|positive|great|nice) (review|rating)|\bif you (are|were|liked|loved|enjoyed)\b|\b(remove|delete|change|update|edit) (your|the|this) (review|rating)/i
// Rewards for reviews, asking only happy people, and asking for stars all break the rules of review sites.
export function unfair(text, kind) {
  const t = fold(text)
  if (GIFT.test(t) && (kind === 'ask' || /\b(reviews?|ratings?|stars?)\b/i.test(t))) return 'Take out the reward. Review sites do not allow anything in return for a review.'
  if (STEER.test(t)) return kind === 'ask' ? 'Ask everyone the same way, for an honest review. Do not ask for stars or only for good reviews.' : 'Do not ask for the review to be changed or removed. Offer to help instead.'
  return null
}
// A clinic reply must not confirm in public that someone is a patient.
export const tooPrivate = (shop, text) => (shop.health && /\byour (treatment|appointment|visit|tooth|teeth|root canal|x-?ray|report|surgery|filling|braces)\b|\b(as|our) (a )?patient\b|\btreated you\b/i.test(text) ? 'This may confirm that the person is a patient. It is safer to leave health and visit details out.' : null)
export function themes(shop, today) {
  const now = today.slice(0, 7), prev = addDays(now + '-01', -1).slice(0, 7), first = addDays(prev + '-01', -1).slice(0, 7), months = [first, prev, now]
  const rows = Object.keys(THEMES).map(id => { const all = shop.reviews.filter(r => r.theme === id && months.includes(r.date.slice(0, 7))); return { id, name: themeName(shop, id), total: all.length, avg: all.length ? all.reduce((s, r) => s + r.stars, 0) / all.length : 0, by: months.map(m => { const x = all.filter(r => r.date.startsWith(m)); return { month: m, good: x.filter(r => r.stars >= 4).length, bad: x.filter(r => r.stars < 4).length } }) } }).filter(r => r.total)
  return { months, rows: rows.sort((a, b) => a.avg - b.avg || b.total - a.total) }
}

// ----- What to do first -----
const HARM = { name: 80, phone: 100, hours: 95, area: 75, service: 60, special: 55, photos: 30 }
export function issues(shop, today) {
  const out = [], check = latest(shop), all = answersOf(shop, check).map(a => read(shop, check, a)), causes = all.flatMap(v => why(shop, check, v).map(w => ({ ...w, bot: v.bot })))
  const repeat = (id, f) => [...new Set(causes.filter(c => (!f || c.field === f) && c.on.some(l => l.id === id)).map(c => c.bot))].sort().map(b => BOTS[b])
  for (const l of shop.listings) {
    const bad = toFix(shop, l, today)
    if (l.dupOf) { const who = repeat(l.id); out.push({ kind: 'listing', id: l.id, at: ['listings', l.id], title: `Merge the second copy of ${shop.listings.find(x => x.id === l.dupOf).title}`, why: who.length ? `${list(who)} may be reading the old copy.` : 'Two copies confuse customers and assistants.', weight: 88 }); continue }
    if (!bad.length) continue
    const worst = [...bad].sort((a, b) => HARM[b.field] - HARM[a.field])[0], who = repeat(l.id, worst.field)
    out.push({ kind: 'listing', id: l.id, at: ['listings', l.id], title: bad.length === 1 ? `Fix ${worst.field === 'special' ? worst.label : worst.label.toLowerCase()} on ${l.title}` : `Fix ${bad.length} details on ${l.title}`,
      why: worst.state === 'wrong' ? `${worst.label} ${worst.field === 'hours' ? 'are' : 'is'} wrong${who.length ? `, and ${list(who)} ${who.length > 1 ? 'repeat' : 'repeats'} it` : ''}.` : worst.field === 'photos' ? `Only ${worst.got} of ${worst.want} photos.` : `${worst.label} ${worst.field === 'special' ? 'hours are' : worst.field === 'hours' ? 'are' : 'is'} missing.`, weight: HARM[worst.field] + who.length * 10 })
  }
  for (const r of waiting(shop)) out.push({ kind: 'review', id: r.id, at: ['reviews', r.id], stars: r.stars, title: `Reply to ${r.who}`, why: `${many(r.stars, 'star')}, waiting ${many(days(r.date, today), 'day')}.`, weight: (r.stars <= 2 ? 96 : r.stars === 3 ? 58 : 25) + Math.min(9, days(r.date, today)) })
  const stale = causes.filter(c => !c.on.length).length
  if (stale) out.push({ kind: 'check', id: 'check', at: ['answers'], title: 'Run the weekly check', why: `${many(stale, 'wrong fact')} in the answers ${stale === 1 ? 'is' : 'are'} already fixed on the listings.`, weight: 70 })
  return out.sort((a, b) => b.weight - a.weight)
}
export const badges = (shop, today) => ({ answers: answerTally(shop).bad, listings: listingTally(shop, today).need, reviews: waiting(shop).length })

// ----- Report -----
export const monthsOf = shop => [...new Set(shop.checks.map(c => c.date.slice(0, 7)))].reverse()
export const monthName = (m, long) => new Date(m + '-01T00:00:00Z').toLocaleDateString('en-GB', { month: long ? 'long' : 'short', year: long ? 'numeric' : undefined, timeZone: 'UTC' })
const mean = a => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null)
export const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0)
export function monthReport(shop, month, today) {
  const checks = shop.checks.filter(c => c.date.startsWith(month)), last = checks.at(-1)
  if (!last) return null
  const end = month === today.slice(0, 7) ? today : month + '-31', t = answerTally(shop, last), l = last === latest(shop) ? listingTally(shop, today) : last.listing
  const replies = shop.reviews.filter(r => r.reply?.date.startsWith(month)), log = shop.log.filter(x => x.date.startsWith(month)), sum = k => log.filter(x => x.kind === k).reduce((s, x) => s + x.n, 0)
  return { month, check: last.date, named: t.named, asked: t.asked, right: t.right, stated: t.stated, wrong: t.wrong, listRight: l.right, listTotal: l.total, rating: rating(shop, end).value, reviews: shop.reviews.filter(r => r.date.startsWith(month)).length,
    replyDays: mean(replies.map(r => days(r.date, r.reply.date))), replies: replies.length, waiting: shop.reviews.filter(r => r.date <= end && !(r.reply?.date <= end) && !(r.flag?.date <= end)).length,
    calls: Math.round(mean(checks.map(c => c.calls))), directions: Math.round(mean(checks.map(c => c.directions))), weeks: checks.length, done: { fixed: sum('fix'), merged: sum('merge'), replied: replies.length, asked: sum('ask') }, log }
}
const points = (a, b, unit) => { const d = Math.round((a - b) * 10) / 10, n = Math.abs(d); return { d, text: d === 0 ? 'No change' : unit === 'day' ? `${many(n, 'day')} ${d < 0 ? 'faster' : 'slower'}` : `${d > 0 ? 'Up' : 'Down'} ${unit ? many(n, unit) : n}` } }
export function reportRows(shop, month, today) {
  const now = monthReport(shop, month, today), at = monthsOf(shop).indexOf(month), prev = at + 1 < monthsOf(shop).length ? monthReport(shop, monthsOf(shop)[at + 1], today) : null
  const row = (id, name, note, get, show, unit, better = 1) => { const c = prev && get(prev) !== null && get(now) !== null ? points(get(now), get(prev), unit) : null; return { id, name, note, now: show(now), prev: prev ? show(prev) : 'No data', change: c ? c.text : 'No data', tone: !c || c.d * better === 0 ? 'same' : c.d * better > 0 ? 'good' : 'bad' } }
  const share = (a, b) => `${pct(a, b)}%`
  return { now, prev, rows: [
    row('named', 'Named by assistants', r => `${r.named} of ${r.asked} answers`, r => pct(r.named, r.asked), r => share(r.named, r.asked), 'point'),
    row('facts', 'Facts right in answers', r => `${r.right} of ${r.stated} facts stated`, r => pct(r.right, r.stated), r => share(r.right, r.stated), 'point'),
    row('listings', 'Facts right on listings', r => `${r.listRight} of ${r.listTotal}`, r => pct(r.listRight, r.listTotal), r => share(r.listRight, r.listTotal), 'point'),
    row('rating', 'Rating', r => many(r.reviews, 'new review'), r => r.rating, r => r.rating.toFixed(1), ''),
    row('reply', 'Average reply time', r => many(r.replies, 'reply', 'replies'), r => r.replyDays === null ? null : Math.round(r.replyDays * 10) / 10, r => r.replyDays === null ? 'No replies' : many(Math.round(r.replyDays * 10) / 10, 'day'), 'day', -1),
    row('calls', 'Calls a week', r => `Average of ${many(r.weeks, 'week')}`, r => r.calls, r => String(r.calls), ''),
    row('directions', 'Direction requests a week', r => `Average of ${many(r.weeks, 'week')}`, r => r.directions, r => String(r.directions), ''),
  ].map(r => ({ ...r, noteNow: r.note(now), note: undefined })) }
}
const cell = v => { let s = String(v ?? ''); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }
export function csv(shop, month, today) {
  const { rows, now, prev } = reportRows(shop, month, today)
  return [[shop.facts.name, monthName(month, true)], ['Measure', prev ? monthName(prev.month, true) : 'Month before', monthName(month, true), 'Change', 'Based on'], ...rows.map(r => [r.name, r.prev, r.now, r.change, r.noteNow]), [], ['Date', 'Work done'], ...now.log.map(l => [l.date, l.text])].map(r => r.map(cell).join(',')).join('\r\n')
}

// ----- Actions: one pure reducer -----
const bad = (text, field) => { throw Object.assign(new Error(text), { field }) }
const edit = (book, fn) => ({ ...book, shops: { ...book.shops, [book.cur]: fn(shopOf(book)) } })
const note = (shop, date, kind, text, n = 1) => [...shop.log, { date, kind, text, n }]
const find = (l, id, what) => l.find(x => x.id === id) || bad(`This ${what} is no longer here.`)
function put(shop, l, rows) {
  let next = { ...l }, old = shop.old
  for (const r of rows) {
    old = keepOld({ old }, r.field, r.state === 'wrong' ? r.got : '')
    if (r.field === 'special') next.special = { ...next.special, [r.id.slice(8)]: r.want }
    else next[r.field] = r.field === 'service' && norm(r.got) ? `${r.want}, ${r.got}` : r.want
  }
  return { ...shop, old, listings: shop.listings.map(x => (x.id === l.id ? next : x)) }
}
export const change = {
  shop: (book, { id }) => [{ ...book, cur: id }],
  facts(book, { facts }) {
    const shop = shopOf(book), f = { ...facts }
    for (const k of FIELDS) f[k] = String(f[k] ?? '').normalize('NFC').trim()
    if (!norm(f.name)) bad('Enter the business name.', 'name')
    if (digits(f.phone).length < 10 || digits(f.phone).length > 13) bad('Enter a phone number with 10 digits.', 'phone')
    if (!norm(f.area)) bad('Enter the area customers search for.', 'area')
    const [r] = ranges(f.hours), [from, to] = (r || '').split('-').map(Number)
    if (!r) bad('Enter opening and closing times.', 'hours')
    if (to <= from) bad('Closing time must be after opening time.', 'hours')
    if (!norm(f.service)) bad('Enter the main service.', 'service')
    const moved = FIELDS.filter(k => f[k] !== shop.facts[k])
    if (!moved.length) bad('Nothing has changed yet.', 'none')
    let old = shop.old; for (const k of moved) old = keepOld({ old }, k, shop.facts[k])
    const next = { ...shop, facts: { ...shop.facts, ...f }, old, log: note(shop, book.today, 'facts', `${list(moved.map(k => LABEL[k]))} changed to ${list(moved.map(k => f[k]))}`) }
    const t = answerTally(next), l = listingTally(next, book.today)
    return [edit(book, () => next), `Rechecked everything. ${many(t.bad, 'answer')} and ${many(l.bad, 'listing')} now have something to fix.`]
  },
  special(book, { date, name, hours }) {
    const shop = shopOf(book)
    if (!norm(name)) bad('Enter a name, such as New Year.', 'name')
    if (!/^\d{4}-\d\d-\d\d$/.test(date || '')) bad('Choose a date.', 'date')
    if (date < book.today) bad(`Choose a date from ${day(book.today)} on.`, 'date')
    if (shop.special.some(s => s.date === date)) bad('This date already has special hours.', 'date')
    const [r] = ranges(hours), [from, to] = (r || '').split('-').map(Number)
    if (norm(hours) !== 'closed' && !(r && to > from)) bad('Enter an opening time and a later closing time.', 'hours')
    const s = { id: 's' + date, date, name: name.trim(), hours }
    return [edit(book, sh => ({ ...sh, special: [...sh.special, s], log: note(sh, book.today, 'facts', `Special hours added for ${s.name}, ${day(date)}`) })), `${s.name} added. Now send it to your listings.`]
  },
  dropSpecial: (book, { id }) => { const s = find(shopOf(book).special, id, 'special day'); return [edit(book, sh => ({ ...sh, special: sh.special.filter(x => x !== s) })), `${s.name} removed.`] },
  fix(book, { id, row }) {
    const shop = shopOf(book), l = find(shop.listings, id, 'listing'), rows = toFix(shop, l, book.today).filter(r => !row || r.id === row)
    if (l.dupOf) bad('Merge this copy instead of fixing it.')
    if (!rows.length) bad('Nothing to fix here.')
    const what = list(rows.map(r => (r.field === 'special' ? r.label : r.label.toLowerCase())))
    return [edit(book, s => ({ ...put(s, l, rows), log: note(s, book.today, 'fix', `${l.title}: ${what} fixed`, rows.length) })), row ? `${rows[0].label} is now right on ${l.title}.` : `${l.title} now matches all your facts.`]
  },
  fixAll(book) {
    let shop = shopOf(book), n = 0, log = shop.log
    for (const l of live(shop)) { const rows = toFix(shop, l, book.today); if (rows.length) { n += rows.length; shop = put(shop, l, rows); log = note({ log }, book.today, 'fix', `${l.title}: ${list(rows.map(r => (r.field === 'special' ? r.label : r.label.toLowerCase())))} fixed`, rows.length) } }
    if (!n) bad('Every listing already matches.')
    return [edit(book, () => ({ ...shop, log })), `${many(n, 'detail')} fixed. Run the weekly check to see new answers.`, ['answers']]
  },
  merge(book, { id }) {
    const l = find(shopOf(book).listings, id, 'listing'), main = shopOf(book).listings.find(x => x.id === l.dupOf) || bad('This is not a duplicate.')
    return [edit(book, s => ({ ...s, old: ['name', 'area'].reduce((o, f) => (same(f, s.facts[f], l[f]) === 'wrong' ? keepOld({ old: o }, f, l[f]) : o), s.old), listings: s.listings.filter(x => x !== l), log: note(s, book.today, 'merge', `Second copy of ${main.title} merged`) })), `Merged. Only one ${main.title} is left.`, ['listings', main.id]]
  },
  paste(book, { q, bot, text }) {
    if (!norm(text)) bad('Paste the answer first.', 'text')
    const shop = shopOf(book), check = latest(shop), a = { q, bot, text: text.normalize('NFC').trim(), pasted: true }; find(shop.questions, q, 'question')
    const answers = check.answers.some(x => x.q === q && x.bot === bot) ? check.answers.map(x => (x.q === q && x.bot === bot ? a : x)) : [...check.answers, a]
    const v = verdict(read(shop, check, a))
    return [edit(book, s => ({ ...s, checks: [...s.checks.slice(0, -1), { ...check, answers }] })), `Answer checked: ${v.word.toLowerCase()}.`]
  },
  question(book, { text }) {
    const t = String(text || '').normalize('NFC').trim(), shop = shopOf(book)
    if (norm(t).length < 6) bad('Write the question as a customer would ask it.', 'text')
    if (asking(shop).some(q => norm(q.text) === norm(t))) bad('You already ask this question.', 'text')
    const id = 'q' + (shop.questions.length + 1)
    return [edit(book, s => ({ ...s, questions: [...s.questions, { id, text: t, need: ['service'], own: true }] })), 'Question added. It is asked at the next weekly check.', ['answers', id]]
  },
  stop: (book, { id }) => { if (asking(shopOf(book)).length < 2) bad('Keep at least one question.'); return [edit(book, s => ({ ...s, questions: s.questions.map(q => (q.id === id ? { ...q, stopped: true } : q)) })), 'Question removed. Past answers stay in your reports.'] },
  check(book) {
    const shop = shopOf(book), prev = latest(shop), date = addDays(prev.date, 7), was = answerTally(shop)
    const kept = { ...prev, facts: shop.facts, listing: listingTally(shop, book.today) }, k = shop.checks.length
    const asked = shop.visits.filter(v => v.asked && v.will && !v.wrote).slice(0, 2), fresh = [...asked.map(v => ({ id: 'r' + v.id, who: v.name, look: v.look, site: 'Maps listing', ...v.will, date: addDays(date, -1), fromAsk: true })), ...shop.coming.slice(0, 1).map(r => ({ ...r, date: addDays(date, -2) }))]
    const next = { ...shop, checks: [...shop.checks.slice(0, -1), kept, { date, answers: ask(shop), calls: shop.usual[0] + ((k * 3) % 5), directions: shop.usual[1] + ((k * 5) % 7) }], coming: shop.coming.slice(1), reviews: [...shop.reviews, ...fresh], visits: shop.visits.map(v => (asked.includes(v) ? { ...v, wrote: true } : v)) }
    const today = date > book.today ? date : book.today, t = answerTally(next), d = t.right - was.right
    return [{ ...book, today, shops: { ...book.shops, [book.cur]: next } }, `Checked on ${day(date)}. ${t.wrong ? `${many(t.wrong, 'fact')} still wrong` : 'No wrong facts'}, and you are named in ${t.named} of ${t.asked} answers.${fresh.length ? ` ${many(fresh.length, 'new review')} came in.` : ''}`, ['report']]
  },
  reply(book, { id, text }) {
    const r = find(shopOf(book).reviews, id, 'review'), t = String(text || '').trim()
    if (!t) bad('Write a reply first.', 'text')
    const no = unfair(t, 'reply'); if (no) bad(no, 'text')
    return [edit(book, s => ({ ...s, reviews: s.reviews.map(x => (x === r ? { ...r, flag: undefined, reply: { text: t, date: r.reply?.date || book.today } } : x)), log: r.reply ? s.log : note(s, book.today, 'reply', `Replied to ${r.who}, ${many(r.stars, 'star')}`) })), r.reply ? 'Reply updated.' : `Reply to ${r.who} posted.`]
  },
  flag(book, { id, reason }) {
    const r = find(shopOf(book).reviews, id, 'review'); if (!reason) bad('Choose a reason.', 'reason')
    return [edit(book, s => ({ ...s, reviews: s.reviews.map(x => (x === r ? { ...r, flag: { reason, date: book.today } } : x)), log: note(s, book.today, 'flag', `Review by ${r.who} reported: ${reason.toLowerCase()}`) })), 'Reported to the review site. It counts in your rating until the site removes it.']
  },
  unflag: (book, { id }) => [edit(book, s => ({ ...s, reviews: s.reviews.map(x => (x.id === id ? { ...x, flag: undefined } : x)), log: note(s, book.today, 'flag', 'Report withdrawn') })), 'Report withdrawn. The review is back in your inbox.'],
  asked(book, { id, text }) {
    const v = find(shopOf(book).visits, id, 'customer'); if (v.asked) bad(`${v.name} was already asked on ${day(v.asked)}.`)
    const no = !norm(text) ? 'Write a message first.' : unfair(text, 'ask'); if (no) bad(no, 'text')
    return [edit(book, s => ({ ...s, visits: s.visits.map(x => (x === v ? { ...v, asked: book.today } : x)), log: note(s, book.today, 'ask', `Asked ${v.name} for an honest review`) })), `${v.name} is marked as asked.`]
  },
}
export const start = book => ({ book, past: [], said: null, n: 0 })
export function reducer(state, action) {
  const { type, ...a } = action, n = state.n + 1
  if (type === 'undo') return state.past.length ? { book: state.past.at(-1), past: state.past.slice(0, -1), said: { text: 'Last change undone.', n }, n } : state
  if (type === 'hush') return { ...state, said: null }
  if (type === 'shop') return { ...state, book: change.shop(state.book, a)[0], said: null }
  if (type === 'reset') return { book: a.book, past: [...state.past, state.book].slice(-20), said: { text: 'Sample data is back to the start.', undo: true, n }, n }
  const [book, text, link] = change[type](state.book, a)
  return { book, past: [...state.past, state.book].slice(-20), said: { text, link, undo: true, n }, n }
}
// Lets a form check a change before it is made. Returns the error or null.
export function refuse(book, { type, ...a }) { try { change[type](book, a); return null } catch (e) { return e } }

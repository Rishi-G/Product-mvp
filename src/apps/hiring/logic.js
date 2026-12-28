// Rules for the whole product. Pure functions only. Nobody is ever rejected by a rule: a person moves people.
import { inr } from '../../shared/ui.jsx'

// ---------- Proof ----------
export const PROOF = { none: 0, claim: 0.2, link: 0.6, reference: 0.8, demo: 1 }
export const PROOF_LABEL = { none: 'Not mentioned', claim: 'Claimed only', link: 'Work link', reference: 'Reference confirmed', demo: 'Shown live' }
// How a skill sounds inside a question, and what a good answer holds. Other skills use a general form.
const SKILLS = {
  'User research': ['run user research', 'user research', 'A finding that changed the plan, and how many people it came from.'],
  'Design systems': ['worked on a design system', 'design system', 'Who used it, what they refused to add, and how they handled exceptions.'],
  Prototyping: ['built prototypes', 'prototyping', 'What the prototype was meant to answer, and what they threw away.'],
  Accessibility: ['worked on accessibility', 'accessibility', 'A real barrier a person hit, and how the fix was tested.'],
  Stakeholders: ['worked with stakeholders', 'stakeholder', 'A disagreement, both sides of it, and how it ended.'],
  React: ['built with React', 'React', 'Why state lives where it does, and what they would move now.'],
  Testing: ['written automated tests', 'testing', 'A bug a test caught, and one it missed.'],
  Performance: ['made a slow page faster', 'performance', 'Numbers before and after, and how they were measured.'],
  'Code review': ['reviewed code for others', 'code review', 'A review comment that taught someone something.'],
  Renewals: ['handled renewals', 'renewal', 'A customer who was about to leave, and what changed their mind.'],
  Onboarding: ['onboarded new customers', 'onboarding', 'How they knew the customer was up and running.'],
  'Product training': ['trained customers', 'training', 'How they checked that people could do it alone afterwards.'],
  'Usage data': ['worked with usage data', 'usage data', 'A number they watched, and what they did when it moved.'],
}
const lower = s => (/^[A-Z][a-z]/.test(s) && s !== 'React' ? s[0].toLowerCase() + s.slice(1) : s)
export const skillWords = name => { const [doing, topic, listen] = SKILLS[name] ?? [`used ${lower(name)} in your work`, lower(name), 'One real example, their own part in it, and what they would change.']; return { doing, topic, listen } }
// n varies the wording, so a kit does not ask the same sentence four times.
export function question({ name, proof }, n = 0) {
  const { doing, topic } = skillWords(name)
  return proof === 'none' ? `Have you ${doing}? It may only be missing from your resume.` : [`Tell me about one ${topic} decision you made. What went wrong, and what did you change?`, `Show me one piece of ${topic} work. Which part was yours, and which part was not?`, `Think of a time ${topic} work was cut short. What did you keep, and why?`, `What would you do differently in your last ${topic} work, and what stopped you then?`][n % 4]
}
export function score(candidate, role) {
  let got = 0, claimed = 0, total = 0
  const gaps = []
  for (const s of role.skills) {
    const p = candidate.proof[s.name] || 'none'
    total += s.weight; got += s.weight * PROOF[p]; if (p !== 'none') claimed += s.weight
    if (PROOF[p] < 0.6) gaps.push({ ...s, proof: p })
  }
  gaps.sort((a, b) => b.weight - a.weight)
  return { proven: total ? Math.round((got / total) * 100) : 0, claimed: total ? Math.round((claimed / total) * 100) : 0, gaps, ask: gaps[0] ? question(gaps[0]) : 'Every skill has at least a work link. A person decides the next step.' }
}
export const rank = (list, role) => list.map(c => ({ ...c, ...score(c, role) })).sort((a, b) => b.proven - a.proven)

// ---------- Dates. Every time is a plain local 'YYYY-MM-DDTHH:MM'. ----------
const ms = s => Date.parse((s.length > 10 ? s : s + 'T00:00') + ':00Z')
const iso = n => new Date(n).toISOString().slice(0, 16)
export const dayOf = s => s.slice(0, 10)
export const timeOf = s => s.slice(11)
export const days = (a, b) => Math.round((ms(dayOf(b)) - ms(dayOf(a))) / 864e5)
export const addDays = (s, n) => dayOf(iso(ms(dayOf(s)) + n * 864e5))
export const addMins = (s, n) => iso(ms(s) + n * 6e4)
const fmt = (s, o) => new Date(ms(s)).toLocaleDateString('en-GB', { timeZone: 'UTC', ...o }).replace(',', '')
export const shortDate = s => fmt(s, { day: 'numeric', month: 'short' })
export const weekday = s => fmt(s, { weekday: 'short', day: 'numeric', month: 'short' })
export const isWeekend = s => [0, 6].includes(new Date(ms(dayOf(s))).getUTCDay())
export function nextWorkday(s) { let d = addDays(s, 1); while (isWeekend(d)) d = addDays(d, 1); return d }
export const when = (now, s) => { const n = days(now, s); return `${n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : weekday(s)}, ${timeOf(s)}` }
// The same inside a sentence: 'today, 14:00' but 'Tue 29 Dec, 14:00'.
export const whenIn = (now, s) => when(now, s).replace(/^To/, 'to')
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`
export const lakh = n => `₹${+n.toFixed(2)} lakh`
const names = l => (l.length < 2 ? l[0] ?? '' : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`)
const sum = (l, f) => l.reduce((s, x) => s + f(x), 0)
const nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] ?? 'th')

// ---------- Reading the book ----------
export const STAGE = { applied: 'Applied', proof: 'Proof asked', interview: 'Interview', decision: 'Decision', offer: 'Offer', joined: 'Joined', notnow: 'Not now' }
export const STAGES = Object.keys(STAGE)
const FREE = ['applied', 'proof', 'interview', 'decision'] // stages a person can be moved to by hand
export const SOURCES = ['Referral', 'Job board', 'Careers page', 'We reached out', 'Campus event']
export const first = p => p.name.split(' ')[0]
export const roleOf = (book, id) => book.roles.find(r => r.id === id)
export const stageOf = p => p.path.at(-1).stage
export const offerOf = (book, id) => book.offers.filter(o => o.person === id).at(-1)
// A person as every screen sees them: best proof per skill, percent proven, stage.
export function readPerson(book, p) {
  const role = roleOf(book, p.role), proof = {}
  for (const s of role.skills) { const best = p.proofs.filter(x => x.skill === s.name).map(x => x.kind).sort((a, b) => PROOF[b] - PROOF[a])[0]; proof[s.name] = best ?? (p.claims.includes(s.name) ? 'claim' : 'none') }
  const c = { ...p, proof, roleTitle: role.title, stage: stageOf(p), since: p.path.at(-1).at }
  return { ...c, ...score(c, role) }
}
export const person = (book, id) => { const p = book.people.find(x => x.id === id); return p && readPerson(book, p) }
export const people = (book, role) => book.people.filter(p => !role || p.role === role).map(p => readPerson(book, p))
export const board = (book, role) => rank(people(book, role), roleOf(book, role))
export const place = (book, id) => { const p = book.people.find(x => x.id === id), l = board(book, p.role); return { at: l.findIndex(x => x.id === id) + 1, of: l.length } }

export const live = i => !i.cancelled
export const cardsLeft = i => i.with.filter(w => !i.cards[w])
export function readInterview(book, i) {
  const end = addMins(i.start, i.mins), left = cardsLeft(i)
  const status = i.cancelled ? 'cancelled' : !left.length ? 'done' : book.now < i.start ? 'booked' : book.now < end ? 'now' : 'due'
  return { ...i, end, left, status, p: person(book, i.person), kit: i.kit ?? kitFor(book, i.person) }
}
export const interviews = (book, id) => book.interviews.filter(i => !id || i.person === id).map(i => readInterview(book, i)).sort((a, b) => a.start.localeCompare(b.start))
// Up to four questions. The ones someone picked come first, then the heaviest skills with no real proof.
export function kitFor(book, id) {
  const p = person(book, id), role = roleOf(book, p.role), gap = name => p.gaps.find(g => g.name === name)
  const list = [...p.asks.filter(gap).map(gap), ...p.gaps.filter(g => !p.asks.includes(g.name))].slice(0, 4)
  if (!list.length) { const s = [...role.skills].sort((a, b) => b.weight - a.weight)[0]; return [{ skill: s.name, proof: p.proof[s.name], q: `Walk me through the ${skillWords(s.name).topic} work you are most proud of. What was your own part?`, listen: skillWords(s.name).listen }] }
  return list.map((g, n) => ({ skill: g.name, proof: g.proof, q: question(g, n), listen: skillWords(g.name).listen, picked: p.asks.includes(g.name) }))
}
// An interviewer sees other cards only after sending in their own. Anyone else waits for all of them.
export function visibleCards(i, viewer) {
  const all = Object.keys(i.cards)
  if (!cardsLeft(i).length) return all
  if (!i.with.includes(viewer)) return []
  return i.cards[viewer] ? all : []
}
export const SCORE = { 0: 'Not covered', 1: 'No evidence', 2: 'Some', 3: 'Good', 4: 'Strong' }
export const VERDICT = { yes: 'Yes, hire', unsure: 'Not sure', no: 'Not for this role' }
export function compare(book, i) {
  const rows = roleOf(book, i.p.role).skills.map(s => { const got = i.with.map(w => i.cards[w]?.scores[s.name] ?? 0), real = got.filter(Boolean); return { skill: s.name, got, apart: real.length > 1 && Math.max(...real) - Math.min(...real) >= 2, live: real.length > 0 && real.length === got.length && Math.min(...real) >= 3 && i.p.proof[s.name] !== 'demo' } })
  return { rows, apart: rows.filter(r => r.apart), live: rows.filter(r => r.live) }
}

// ---------- Whose turn is it? ----------
const QUIET = 5 // days without a reply before we remind
export function turn(book, p) {
  const o = offerOf(book, p.id), out = (who, text, act, since, to) => ({ who, text, act, since, days: days(since, book.now), to })
  if (p.stage === 'joined') return out('none', 'Joined the team', null, p.since)
  if (p.stage === 'notnow') return p.aside.told ? out('none', 'Set aside for now', 'back', p.since) : out('us', 'Tell them they are set aside', 'tell', p.since)
  if (p.stage === 'offer') {
    if (o.status === 'accepted') return book.now >= o.starts ? out('us', `${days(o.starts, book.now) ? `Was due to start ${shortDate(o.starts)}` : 'Starts today'}. Confirm they joined`, 'join', o.starts) : out('them', `Accepted. Starts ${shortDate(o.starts)}`, 'join', o.replied)
    return dayOf(book.now) > o.replyBy ? out('us', `No reply by ${shortDate(o.replyBy)}. Call them`, 'reply', addDays(o.replyBy, 1)) : out('them', `Offer sent. Reply due ${shortDate(o.replyBy)}`, 'reply', o.sent)
  }
  const list = interviews(book, p.id).filter(live), due = list.find(i => i.status === 'due'), next = list.find(i => ['booked', 'now'].includes(i.status))
  if (due) return out('us', `Scorecard missing from ${names(due.left.map(w => first(book.team[w])))}`, 'cards', due.end, due.id)
  if (next) return out('booked', next.status === 'now' ? 'Interview is on now' : `Interview ${whenIn(book.now, next.start)}`, 'cards', p.since, next.id)
  if (filled(book, roleOf(book, p.role))) return out('us', 'The role is filled. Tell them', 'aside', p.since)
  if (p.stage === 'decision') return out('us', 'Make a decision', 'decide', p.since)
  if (p.stage === 'interview') return out('us', 'Book the interview', 'book', p.since)
  const open = p.requests.filter(r => !r.answered)
  if (p.stage === 'proof') {
    if (!open.length) return out('us', p.requests.length ? 'Proof is in. Book the interview' : 'Send the message asking for proof', p.requests.length ? 'book' : 'ask', p.requests.at(-1)?.answered ?? p.since)
    const last = open.at(-1).at, n = days(last, book.now)
    return n >= QUIET ? out('us', `No reply in ${n} days. Send a reminder`, 'ask', last) : out('them', `Asked for proof ${shortDate(last)}`, 'proof', last)
  }
  return p.gaps.length ? out('us', 'Ask for proof', 'ask', p.since) : out('us', 'Proof is in. Book the interview', 'book', p.since)
}
export const waiting = (book, role) => people(book, role).map(p => ({ ...p, turn: turn(book, p) })).filter(p => p.turn.who === 'us').sort((a, b) => b.turn.days - a.turn.days)
export const active = p => !['joined', 'notnow'].includes(p.stage)

// ---------- Roles ----------
export const hired = (book, role) => book.offers.filter(o => o.status === 'accepted' && book.people.find(p => p.id === o.person).role === role.id).length
export const filled = (book, role) => hired(book, role) >= role.openings
export const stageCounts = (book, role) => { const l = people(book, role); return STAGES.map(s => ({ stage: s, n: l.filter(p => p.stage === s).length })) }
export function risk(book, role) {
  if (filled(book, role)) return null
  const left = days(book.now, role.fillBy), l = people(book, role.id), late = l.filter(p => p.stage === 'decision' || (p.stage === 'offer' && offerOf(book, p.id).status === 'waiting')).length
  if (left < 0) return `The fill-by date passed ${plural(-left, 'day')} ago`
  if (!l.some(active) && days(role.opened, book.now) >= 7) return 'Nobody is in progress'
  if (left <= 21 && !late) return `${plural(left, 'day')} left and nobody has reached a decision`
  return null
}
export const readRole = (book, r) => ({ ...r, counts: stageCounts(book, r.id), total: book.people.filter(p => p.role === r.id).length, hired: hired(book, r), filled: filled(book, r), risk: risk(book, r), left: days(book.now, r.fillBy), waiting: waiting(book, r.id).length, flags: checkText(r.text) })
export const roles = book => book.roles.map(r => readRole(book, r))
export const badges = book => ({ jobs: roles(book).filter(r => r.risk).length, candidates: waiting(book).length, interviews: interviews(book).filter(i => i.status === 'due').length })

// ---------- Wording check for a job text. A short word list, not a judge. ----------
const WORDS = [
  ['bias', /\b(rock ?star|ninja|guru|hacker)s?\b/gi, 'Many good people do not see themselves in this word.', 'Name the skill instead', 'expert'],
  ['bias', /\b(young|youthful|energetic|digital native)\b/gi, 'This can read as an age limit.', 'Say what the work needs'],
  ['bias', /\b(recent graduates?|freshers? only)\b/gi, 'This shuts out people who are changing careers.', 'Say the level of the work'],
  ['bias', /\b(he\/she|he|his|him|she|her)\b/gi, 'This assumes the gender of the person.', 'Use "you" or "they"'],
  ['bias', /\b(salesm[ae]n|manpower|chairm[ae]n|girls?|boys?|guys)\b/gi, 'This word leaves people out.', 'Use a word for any person'],
  ['bias', /\b(male|female|married|unmarried|bachelors? only)\b/gi, 'Gender or family life has nothing to do with the job.', 'Remove it'],
  ['bias', /\b(native (english )?speaker|native english|mother tongue)\b/gi, 'This judges where a person grew up, not how well they speak.', 'Say what they must write or explain'],
  ['bias', /\b(cultur(?:e|al) fit)\b/gi, 'This often means "like us".', 'Name the way of working you need'],
  ['bias', /\b(tier[- ]?1|top (college|university|institute)s?|premier institutes?)\b/gi, 'This ranks the college, not the skill.', 'Ask for proof of the skill'],
  ['bias', /\b(aggressive|dominant|dominate)\b/gi, 'This can put people off and says little about the work.', 'Describe the result you want', 'determined'],
  ['vague', /\b(fast[- ]paced|hit the ground running|wear many hats|work hard,? play hard)\b/gi, 'Readers often take this to mean too much work.', 'Say what a normal week holds'],
  ['vague', /\b(world[- ]class|best[- ]in[- ]class|cutting[- ]edge|synerg(y|ies)|dynamic|self[- ]starter|go[- ]getter)\b/gi, 'This could be said of any job.', 'Remove it or give a fact'],
  ['vague', /\b(good|excellent|strong) communication( skills)?\b/gi, 'Nobody can tell what this means here.', 'Say who they talk to and about what'],
  ['vague', /\b(competitive (salary|pay)|as per industry standards?)\b/gi, 'People want to know the pay.', 'Give the pay range'],
  ['vague', /\b(passionate|passion)\b/gi, 'A feeling cannot be shown as proof.', 'Name the work they will do'],
]
export function checkText(text) {
  const found = []
  for (const [kind, re, why, fix, swap] of WORDS) for (const m of text.matchAll(re)) if (!found.some(f => m.index < f.at + f.word.length && f.at < m.index + m[0].length)) found.push({ kind, word: m[0], at: m.index, why, fix, swap })
  return found.sort((a, b) => a.at - b.at)
}

// ---------- Messages. Shown for copying, never sent from here. ----------
export const askMessage = (book, p, skills) => `Hi ${first(p)}, thank you for applying for ${p.roleTitle}. Your resume mentions a lot, and we would like to see some of it. Could you share one piece of work that shows ${names(skills.map(lower))}? A link, a file or a short screen recording is fine. A few lines on your own part help most. If the work is private, just tell us and we will find another way. Thank you, ${first(book.team[book.me])}`
export const REASON = {
  stronger: ['Someone else has stronger proof', 'we are going ahead with someone whose shown work is closer to what this role needs'],
  skill: ['An essential skill is not shown yet', 'this role leans on a skill we have not been able to see in your work yet'],
  filled: ['The role is filled', 'the role has now been filled'],
  fit: ['Pay, place or timing did not work', 'we could not make the pay, place or timing work for both of us'],
  withdrew: ['They asked to stop', 'you asked us to stop here'],
}
export const asideMessage = (book, p, reason) => `Hi ${first(p)}, thank you for the time you gave to ${p.roleTitle}. I am writing because ${REASON[reason]?.[1] ?? 'we are not moving ahead for now'}. ${reason === 'withdrew' ? 'I understand, and I have closed it on our side.' : 'This is about this role at this time, not about your worth.'} ${reason === 'skill' && p.gaps[0] ? `If you have work that shows ${lower(p.gaps[0].name)}, do send it. ` : ''}We will keep your details on our list, unless you ask us not to. You can write to me any time. Wishing you well, ${first(book.team[book.me])}`
export const offerMessage = (book, p, o) => `Hi ${first(p)}, we would love you to join us as ${p.roleTitle}. The pay is ${lakh(o.pay)} a year and we hope you can start on ${shortDate(o.starts)}. Please reply by ${shortDate(o.replyBy)}, and ask me anything before you decide. Thank you, ${first(book.team[book.me])}`

// ---------- Reports ----------
const median = l => { if (!l.length) return null; const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }
export function stageTime(book, role) {
  const all = book.people.filter(p => !role || p.role === role)
  return ['applied', 'proof', 'interview', 'decision', 'offer'].map(stage => {
    const visits = all.flatMap(p => p.path.map((v, i) => ({ ...v, end: p.path[i + 1]?.at })).filter(v => v.stage === stage)), done = visits.filter(v => v.end).map(v => days(v.at, v.end)), now = visits.filter(v => !v.end).map(v => days(v.at, book.now))
    return { stage, left: done.length, typical: median(done), now: now.length, longest: now.length ? Math.max(...now) : null }
  })
}
export function waits(book, role) {
  const l = people(book, role).filter(p => p.stage !== 'joined').map(p => ({ ...p, turn: turn(book, p) }))
  const rows = STAGES.filter(s => s !== 'joined').map(stage => { const at = l.filter(p => p.stage === stage), us = at.filter(p => p.turn.who === 'us'); return { stage, us: us.length, them: at.filter(p => p.turn.who === 'them').length, booked: at.filter(p => p.turn.who === 'booked').length, longest: us.length ? Math.max(...us.map(p => p.turn.days)) : null } }).filter(r => r.us + r.them + r.booked)
  return { rows, us: sum(rows, r => r.us), them: sum(rows, r => r.them), booked: sum(rows, r => r.booked) }
}
export const bySource = (book, role) => { const l = people(book, role); return SOURCES.map(source => { const g = l.filter(p => p.source === source); return { source, n: g.length, claimed: g.length ? Math.round(sum(g, p => p.claimed) / g.length) : 0, proven: g.length ? Math.round(sum(g, p => p.proven) / g.length) : 0 } }).filter(r => r.n).sort((a, b) => b.proven - a.proven) }
export const OFFER = { waiting: 'Waiting for reply', accepted: 'Accepted', declined: 'Declined', dropped: 'Accepted, did not join' }
export function offerResults(book, role) {
  const list = book.offers.map(o => ({ ...o, p: person(book, o.person) })).filter(o => !role || o.p.role === role), n = s => list.filter(o => o.status === s).length, replied = list.filter(o => o.replied)
  return { list, total: list.length, waiting: n('waiting'), accepted: n('accepted'), declined: n('declined'), dropped: n('dropped'), replyDays: median(replied.map(o => days(o.sent, o.replied))) }
}
export const FEW = 10 // below this many people a rate says nothing
const reached = (p, stage) => p.path.some(v => v.stage !== 'notnow' && STAGES.indexOf(v.stage) >= STAGES.indexOf(stage))
export function fairness(book, factor, role) {
  const l = people(book, role), groups = factor === 'portfolio' ? [['With a public portfolio', p => p.portfolio], ['No public portfolio', p => !p.portfolio]] : SOURCES.map(s => [s, p => p.source === s])
  const rows = groups.map(([name, f]) => { const g = l.filter(f), i = g.filter(p => reached(p, 'interview')), d = i.filter(p => reached(p, 'decision')), o = d.filter(p => reached(p, 'offer')); return { name, steps: [[i.length, g.length], [d.length, i.length], [o.length, d.length]] } }).filter(r => r.steps[0][1])
  // A gap is pointed out only between groups that are both large enough.
  const gaps = [0, 1, 2].map(k => { const big = rows.filter(r => r.steps[k][1] >= FEW).map(r => ({ name: r.name, rate: r.steps[k][0] / r.steps[k][1] })).sort((a, b) => b.rate - a.rate); return big.length > 1 && big.at(-1).rate < big[0].rate * 0.8 ? { step: k, high: big[0], low: big.at(-1) } : null })
  return { rows, gaps, enough: [0, 1, 2].map(k => rows.filter(r => r.steps[k][1] >= FEW).length > 1) }
}
export const FAIR_STEPS = ['Reached interview', 'Then reached decision', 'Then got an offer']
// A cell that begins like a formula is kept as text when the file is opened in a spreadsheet.
const cell = v => { let s = String(v ?? ''); if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }
const toCsv = rows => rows.map(r => r.map(cell).join(',')).join('\r\n')
export const CSV = {
  time: (b, r) => toCsv([['Stage', 'People who left it', 'Typical days', 'In it now', 'Longest now, days'], ...stageTime(b, r).map(x => [STAGE[x.stage], x.left, x.typical, x.now, x.longest])]),
  waits: (b, r) => { const w = waits(b, r); return toCsv([['Stage', 'Waiting on us', 'Waiting on them', 'Interview booked', 'Longest wait on us, days'], ...w.rows.map(x => [STAGE[x.stage], x.us, x.them, x.booked, x.longest]), ['Total', w.us, w.them, w.booked, '']]) },
  source: (b, r) => { const l = bySource(b, r); return toCsv([['Source', 'People', 'Average mentioned %', 'Average proven %'], ...l.map(x => [x.source, x.n, x.claimed, x.proven]), ['Total', sum(l, x => x.n), '', '']]) },
  offers: (b, r) => toCsv([['Candidate', 'Role', 'Sent', 'Pay, lakh a year', 'Result', 'Replied', 'Reason'], ...offerResults(b, r).list.map(o => [o.p.name, o.p.roleTitle, dayOf(o.sent), o.pay, OFFER[o.status], o.replied ? dayOf(o.replied) : '', o.reason ?? ''])]),
  fair: (b, r, factor) => toCsv([['Group', ...FAIR_STEPS.flatMap(s => [s, 'Out of'])], ...fairness(b, factor, r).rows.map(x => [x.name, ...x.steps.flat()])]),
}

// ---------- Booking ----------
export const SLOTS = Array.from({ length: 16 }, (_, i) => `${String(10 + (i >> 1)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`)
export function clash(book, { person: id, start, mins, with: panel }, skip) {
  const end = addMins(start, mins), hits = (s, m) => s < end && start < addMins(s, m)
  for (const i of book.interviews) if (live(i) && i.id !== skip && hits(i.start, i.mins)) {
    const span = `${timeOf(i.start)} to ${timeOf(addMins(i.start, i.mins))}`
    if (i.person === id) return `${first(book.people.find(p => p.id === id))} already has an interview, ${span}`
    const w = panel.find(x => i.with.includes(x)); if (w) return `${first(book.team[w])} is in another interview, ${span}`
  }
  for (const b of book.busy) if (panel.includes(b.who) && hits(b.start, b.mins)) return `${first(book.team[b.who])} has ${b.what}, ${timeOf(b.start)} to ${timeOf(addMins(b.start, b.mins))}`
  return null
}

// ---------- Changes. Each returns [new book, confirmation, address] or throws a message for the form. ----------
const need = (ok, why, field) => { if (!ok) throw Object.assign(new Error(why), { field }) }
const edit = (list, id, f) => list.map(x => (x.id === id ? { ...x, ...f(x) } : x))
const setP = (book, id, f, line) => ({ ...book, people: edit(book.people, id, p => { const n = f(p); return line ? { ...n, log: [...p.log, { at: book.now, text: line }] } : n }) })
const goTo = (book, id, stage, line) => setP(book, id, p => (stageOf(p) === stage ? {} : { path: [...p.path, { stage, at: book.now }] }), line)
const raw = (book, id) => book.people.find(p => p.id === id)
const slug = (book, name) => { const base = name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item', used = x => [...book.people, ...book.roles].some(p => p.id === x) || /^(new|stages|board)$/.test(x) || /^(edit|board)-/.test(x); let id = base, n = 2; while (used(id)) id = `${/^(new|stages|board|edit)/.test(base) ? 'x-' : ''}${base}-${n++}`; return id }
const checkSlot = (book, a, skip) => {
  need(a.with.length, 'Choose at least one interviewer.', 'with'); need(a.start?.length === 16, 'Choose a day and a time.', 'start'); need(!isWeekend(a.start), 'That day is a weekend. Pick a weekday.', 'day'); need(a.start > book.now, 'That time has passed. Pick a later one.', 'start')
  const c = clash(book, a, skip); need(!c, `${c}. Pick another time.`, 'start')
}
export const change = {
  clock: (book, { to }) => { need(to > book.now, 'The sample clock only moves forward.'); return [{ ...book, now: to }, `The sample clock now says ${weekday(to)}, ${timeOf(to)}.`] },
  saveRole(book, { id, title, team, place: where, openings, fillBy, pay, skills, text }) {
    need(title?.trim(), 'Give the role a title.', 'title'); need(Number.isInteger(openings) && openings > 0 && openings < 100, 'Enter 1 or more.', 'openings')
    need(fillBy && (id ? true : fillBy > dayOf(book.now)), 'Pick a date after today.', 'fillBy'); need(pay[0] > 0 && pay[1] >= pay[0], 'Enter the lowest pay first, then the highest.', 'pay')
    const list = skills.map(s => ({ ...s, name: s.name.trim() })).filter(s => s.name); need(list.length, 'Add at least one skill.', 'skills'); need(new Set(list.map(s => s.name.toLowerCase())).size === list.length, 'Two skills have the same name.', 'skills'); need(list.every(s => s.weight >= 1 && s.weight <= 5), 'Weights go from 1 to 5.', 'skills')
    const body = { title: title.trim(), team: team.trim(), place: where, openings, fillBy, pay, text: text.trim(), skills: list.map(({ name, weight }) => ({ name, weight })) }
    if (!id) { const r = { id: slug(book, title), opened: book.now, ...body }; return [{ ...book, roles: [...book.roles, r] }, `${r.title} is open. Add the first candidate.`, ['jobs', r.id]] }
    // A renamed skill keeps the proof that was filed under its old name.
    const map = Object.fromEntries(list.filter(s => s.was && s.was !== s.name).map(s => [s.was, s.name])), to = n => map[n] ?? n, mine = p => p.role === id
    const next = { ...book, roles: edit(book.roles, id, () => body), people: book.people.map(p => (mine(p) ? { ...p, claims: p.claims.map(to), asks: p.asks.map(to), proofs: p.proofs.map(x => ({ ...x, skill: to(x.skill) })), requests: p.requests.map(x => ({ ...x, skills: x.skills.map(to) })) } : p)),
      interviews: book.interviews.map(i => (mine(raw(book, i.person)) ? { ...i, asked: i.asked.map(to), kit: i.kit?.map(k => ({ ...k, skill: to(k.skill) })), cards: Object.fromEntries(Object.entries(i.cards).map(([w, c]) => [w, { ...c, scores: Object.fromEntries(Object.entries(c.scores).map(([k, v]) => [to(k), v])) }])) } : i)) }
    return [next, `${body.title} saved. Proven scores use the new weights.`, ['jobs', id]]
  },
  addPerson(book, { name, role, source, portfolio, claims, look, tone }) {
    need(name?.trim(), 'Enter a name.', 'name'); need(roleOf(book, role), 'Choose a role.', 'role'); need(SOURCES.includes(source), 'Choose where they came from.', 'source')
    need(!book.people.some(p => p.role === role && p.name.toLowerCase() === name.trim().toLowerCase()), 'This person is already on the list for this role.', 'name')
    const n = book.people.length, id = slug(book, name)
    const p = { id, name: name.trim(), look: look ?? n % 6, tone: tone ?? (n / 6 | 0) % 4, role, source, portfolio: !!portfolio, claims, asks: [], proofs: [], requests: [], notes: [], path: [{ stage: 'applied', at: book.now }], log: [{ at: book.now, text: `Applied. Source: ${source}` }] }
    const next = { ...book, people: [...book.people, p] }
    return [next, `${p.name} added at ${person(next, id).proven}% proven.`, ['candidates', id]]
  },
  ask(book, { person: id, skills }) {
    need(skills.length, 'Choose at least one skill.', 'skills'); const p = raw(book, id), again = p.requests.some(r => !r.answered), line = `${again ? 'Reminded' : 'Asked'} for proof of ${names(skills.map(lower))}`
    let next = setP(book, id, q => ({ requests: [...q.requests.map(r => (r.answered ? r : { ...r, answered: book.now, replaced: true })), { at: book.now, skills }] }), line)
    if (stageOf(p) === 'applied') next = goTo(next, id, 'proof')
    return [next, `${again ? 'Reminder' : 'Request'} to ${first(p)} recorded. Now waiting on them.`]
  },
  addProof(book, { person: id, skill, kind, what }) {
    need(kind in PROOF && kind !== 'none', 'Choose the kind of proof.', 'kind'); const text = (what ?? '').trim(), p = raw(book, id), was = person(book, id), from = place(book, id)
    if (kind === 'link') need(/^(https?:\/\/)?[^\s/.]+(\.[^\s/.]+)+(\/\S*)?$/i.test(text), 'Paste a web address, like work.example.com/case.', 'what')
    if (kind === 'reference') need(text, 'Say who confirmed it.', 'what'); if (kind === 'demo') need(text, 'Say what they showed.', 'what')
    if (kind === 'claim') { need(!p.claims.includes(skill), 'This is already on file as a claim.', 'kind'); return [setP(book, id, q => ({ claims: [...q.claims, skill] }), `Resume mentions ${lower(skill)}`), `${skill} added as a claim.`] }
    const next = setP({ ...book, seq: book.seq + 1 }, id, q => ({ proofs: [...q.proofs, { id: 'f' + book.seq, skill, kind, what: text, at: book.now }], asks: q.asks.filter(a => a !== skill), requests: q.requests.map(r => (!r.answered && r.skills.includes(skill) ? { ...r, answered: book.now } : r)) }), `${PROOF_LABEL[kind]} added for ${lower(skill)}`)
    const is = person(next, id), at = place(next, id), rise = is.proven !== was.proven ? `${first(p)} goes from ${was.proven}% to ${is.proven}% proven` : `Saved. ${first(p)} stays at ${is.proven}% proven`
    return [next, `${rise}${at.at < from.at ? `, and from ${nth(from.at)} to ${nth(at.at)} on the board` : ''}.`]
  },
  dropProof(book, { person: id, proof, reason }) {
    need(reason, 'Choose a reason.', 'reason'); const x = raw(book, id).proofs.find(f => f.id === proof), next = setP(book, id, q => ({ proofs: q.proofs.filter(f => f.id !== proof) }), `${PROOF_LABEL[x.kind]} for ${lower(x.skill)} taken off. ${reason}`)
    return [next, `Proof taken off. ${first(raw(book, id))} is now ${person(next, id).proven}% proven.`]
  },
  note(book, { person: id, text }) { need(text.trim(), 'Write a note first.', 'text'); return [setP(book, id, p => ({ notes: [...p.notes, { at: book.now, by: book.me, text: text.trim() }] })), 'Note saved.'] },
  question(book, { person: id, skill }) {
    const p = raw(book, id), on = p.asks.includes(skill), next = interviews(book, id).find(i => i.status === 'booked')
    return [setP(book, id, () => ({ asks: on ? p.asks.filter(a => a !== skill) : [...p.asks, skill] })), on ? 'Question taken off the interview.' : next ? `Added to the interview kit, ${whenIn(book.now, next.start)}.` : `Saved. It will be first in the kit when you book ${first(p)}.`]
  },
  move(book, { person: id, stage }) {
    const p = person(book, id), o = offerOf(book, id); need(stage in STAGE, 'Choose a stage.', 'stage'); need(stage !== p.stage, `${first(p)} is already in ${STAGE[stage]}.`, 'stage')
    need(stage !== 'notnow', 'Use Set aside, so there is a reason and a message.', 'stage'); need(stage !== 'offer', 'Use Make an offer, so the pay and dates are on file.', 'stage'); need(stage !== 'joined', 'Someone joins after they accept an offer.', 'stage')
    need(!(p.stage === 'offer' && ['waiting', 'accepted'].includes(o?.status)), 'Record the reply to the offer first.', 'stage'); need(p.stage !== 'joined', `${first(p)} has already joined.`, 'stage')
    need(!(['applied', 'proof'].includes(stage) && interviews(book, id).some(i => i.status === 'booked')), 'Cancel the booked interview first.', 'stage')
    return [goTo(p.stage === 'notnow' ? setP(book, id, () => ({ aside: null })) : book, id, stage, `Moved from ${STAGE[p.stage]} to ${STAGE[stage]}`), `${first(p)} moved to ${STAGE[stage]}.`]
  },
  aside(book, { person: id, reason }) {
    const p = person(book, id); need(REASON[reason], 'Choose a reason.', 'reason'); need(!['joined', 'notnow'].includes(p.stage), `${first(p)} is in ${STAGE[p.stage]}.`, 'reason'); need(!(p.stage === 'offer' && ['waiting', 'accepted'].includes(offerOf(book, id).status)), 'Record the reply to the offer first.', 'reason')
    const next = { ...book, interviews: book.interviews.map(i => (i.person === id && live(i) && i.start > book.now ? { ...i, cancelled: 'Set aside' } : i)) }
    return [goTo(setP(next, id, () => ({ aside: { reason, from: p.stage, at: book.now } })), id, 'notnow', `Set aside. ${REASON[reason][0]}`), `${first(p)} is set aside and stays on the list. Send the message next.`]
  },
  told: (book, { person: id }) => [setP(book, id, p => ({ aside: { ...p.aside, told: book.now } }), 'Told with a message'), `Recorded that ${first(raw(book, id))} was told.`],
  back(book, { person: id }) { const p = raw(book, id), to = FREE.includes(p.aside.from) ? p.aside.from : 'decision'; return [goTo(setP(book, id, () => ({ aside: null })), id, to, `Brought back to ${STAGE[to]}`), `${first(p)} is back in ${STAGE[to]}.`] },
  book(book, a) {
    need(raw(book, a.person), 'Choose a candidate.', 'person'); const p = person(book, a.person); need(active(p) && p.stage !== 'offer', `${first(p)} is in ${STAGE[p.stage]}. Move them first.`, 'person'); checkSlot(book, a)
    const i = { id: 'i' + book.seq, person: a.person, start: a.start, mins: a.mins, with: a.with, place: a.place, cards: {}, asked: [] }
    return [goTo({ ...book, seq: book.seq + 1, interviews: [...book.interviews, i] }, a.person, 'interview', `Interview booked for ${weekday(a.start)}, ${timeOf(a.start)} with ${names(a.with.map(w => first(book.team[w])))}`), `${first(p)} is booked for ${whenIn(book.now, a.start)}. The kit is ready.`, ['interviews', i.id]]
  },
  rebook(book, { id, ...a }) {
    const i = book.interviews.find(x => x.id === id); need(!Object.keys(i.cards).length, 'A scorecard is already in, so the time cannot change.', 'start'); checkSlot(book, { ...a, person: i.person }, id)
    return [setP({ ...book, interviews: edit(book.interviews, id, () => ({ start: a.start, mins: a.mins, with: a.with, place: a.place })) }, i.person, () => ({}), `Interview moved to ${weekday(a.start)}, ${timeOf(a.start)}`), `Moved to ${whenIn(book.now, a.start)}. Tell ${first(raw(book, i.person))}.`]
  },
  cancel(book, { id, reason }) { const i = book.interviews.find(x => x.id === id); need(!Object.keys(i.cards).length, 'A scorecard is already in.', 'reason'); need(reason, 'Choose a reason.', 'reason'); return [setP({ ...book, interviews: edit(book.interviews, id, () => ({ cancelled: reason })) }, i.person, () => ({}), `Interview cancelled. ${reason}`), `Interview cancelled. ${first(raw(book, i.person))} needs a new time.`] },
  asked(book, { id, skill }) { const i = readInterview(book, book.interviews.find(x => x.id === id)); return [{ ...book, interviews: edit(book.interviews, id, () => ({ kit: i.kit, asked: i.asked.includes(skill) ? i.asked.filter(s => s !== skill) : [...i.asked, skill] })) }, null] },
  card(book, { id, by, scores, verdict, note }) {
    const i = readInterview(book, book.interviews.find(x => x.id === id)); need(live(i), 'This interview was cancelled.'); need(i.with.includes(by), 'Only the interviewers fill in a scorecard.'); need(!i.cards[by], 'This scorecard is already in.'); need(book.now >= i.start, `Scorecards open when the interview starts, ${whenIn(book.now, i.start)}.`)
    need(Object.values(scores).some(Boolean), 'Score at least one skill you covered.', 'scores'); need(verdict in VERDICT, 'Choose what you would do.', 'verdict'); need(note.trim().length >= 10, 'Write what you saw or heard, in a sentence.', 'note')
    let next = { ...book, interviews: edit(book.interviews, id, () => ({ kit: i.kit, cards: { ...i.cards, [by]: { scores, verdict, note: note.trim(), at: book.now } } })) }
    next = setP(next, i.person, () => ({}), `${first(book.team[by])} sent in a scorecard`)
    const left = i.left.filter(w => w !== by), more = interviews(next, i.person).some(x => ['booked', 'now', 'due'].includes(x.status))
    if (left.length) return [next, `Scorecard is in. Waiting for ${names(left.map(w => first(book.team[w])))}.`]
    if (!more && i.p.stage === 'interview') next = goTo(next, i.person, 'decision', 'All scorecards are in. Waiting for a decision')
    return [next, `All scorecards are in. ${first(i.p)} is waiting for a decision.`]
  },
  offer(book, { person: id, pay, replyBy, starts, reason }) {
    const p = person(book, id), role = roleOf(book, p.role); need(p.stage === 'decision', `Move ${first(p)} to Decision first.`); need(pay > 0 && pay < 1000, 'Enter the pay in lakh a year.', 'pay')
    need(!filled(book, role), 'Every opening for this role is taken. Raise the openings in Jobs first.', 'pay')
    need((pay >= role.pay[0] && pay <= role.pay[1]) || reason?.trim(), `This is outside the range of ${lakh(role.pay[0])} to ${lakh(role.pay[1])}. Say why.`, 'reason')
    need(replyBy > dayOf(book.now), 'Pick a date after today.', 'replyBy'); need(starts > replyBy, 'The start date must come after the reply date.', 'starts')
    const o = { id: 'o' + book.seq, person: id, pay, sent: book.now, replyBy, starts, status: 'waiting', ...(reason?.trim() && { why: reason.trim() }) }
    return [goTo({ ...book, seq: book.seq + 1, offers: [...book.offers, o] }, id, 'offer', `Offer made, ${lakh(pay)} a year`), `Offer to ${first(p)} recorded. Reply due ${shortDate(replyBy)}.`]
  },
  reply(book, { person: id, answer, reason }) {
    const o = offerOf(book, id), p = person(book, id), role = roleOf(book, p.role); need(o?.status === 'waiting', 'There is no open offer.'); need(['accepted', 'declined'].includes(answer), 'Choose their answer.', 'answer')
    if (answer === 'declined') need(reason, 'Choose their reason.', 'reason')
    const next = { ...book, offers: edit(book.offers, o.id, () => ({ status: answer, replied: book.now, ...(answer === 'declined' && { reason }) })) }
    if (answer === 'declined') return [goTo(setP(next, id, () => ({ aside: { reason: 'declined', from: 'offer', at: book.now, told: book.now } })), id, 'notnow', `Said no to the offer. ${reason}`), `${first(p)} said no. The reason is in Reports.`]
    const left = role.openings - hired(next, role)
    return [setP(next, id, () => ({}), 'Said yes to the offer'), `${first(p)} said yes. ${left > 0 ? `${plural(left, 'opening')} left` : `${role.title} is filled`}.`]
  },
  joined(book, { person: id }) { const o = offerOf(book, id), p = person(book, id); need(o?.status === 'accepted' && p.stage === 'offer', 'They have not accepted an offer.'); need(book.now >= o.starts, `${first(p)} starts on ${shortDate(o.starts)}.`); return [goTo(book, id, 'joined', 'Joined the team'), `${first(p)} has joined.`] },
  dropped(book, { person: id, reason }) { need(reason, 'Choose their reason.', 'reason'); const o = offerOf(book, id), p = person(book, id); need(o?.status === 'accepted' && p.stage === 'offer', 'They have not accepted an offer.'); return [goTo(setP({ ...book, offers: edit(book.offers, o.id, () => ({ status: 'dropped', reason })) }, id, () => ({ aside: { reason: 'declined', from: 'offer', at: book.now, told: book.now } })), id, 'notnow', `Did not join. ${reason}`), `Recorded. The opening is free again.`] },
}
export const NO_REASON = ['Pay was too low', 'Took another job', 'Place or hours did not suit', 'Stayed where they are']
export const start = book => ({ book, past: [], said: null, n: 0 })
export function reducer(state, action) {
  const { type, ...a } = action, n = state.n + 1
  if (type === 'undo') return state.past.length ? { book: state.past.at(-1), past: state.past.slice(0, -1), said: { text: 'Last change undone.', n }, n } : state
  if (type === 'hush') return { ...state, said: null }
  if (type === 'reset') return { book: a.book, past: [...state.past, state.book].slice(-30), said: { text: 'Sample data is back to the start.', undo: true, n }, n }
  const [book, text, link] = change[type](state.book, a)
  return { book, past: [...state.past, state.book].slice(-30), said: text ? { text, link, undo: true, n } : null, n }
}
// Lets a form try a change first. Returns { text, field } or null.
export function refuse(book, { type, ...a }) { try { change[type](book, a); return null } catch (e) { if (!('field' in e)) throw e; return { text: e.message, field: e.field } } }
export { inr, names, lower, plural }

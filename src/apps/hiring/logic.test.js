import { expect, test } from 'vitest'
import * as L from './logic.js'
import { makeBook } from './data.js'
const { score, rank } = L
const seed = makeBook(), D = 'senior-product-designer', role = L.roleOf(seed, D)
const candidates = L.people(seed, D), who = name => candidates.find(p => p.name === name)
const play = (state, ...actions) => actions.reduce(L.reducer, state)
const bad = (book, a) => L.refuse(book, a)?.text ?? null
const sum = (l, f) => l.reduce((s, x) => s + f(x), 0)

// What the first version promised.
test('a resume that claims everything proves little', () => { const r = score(who('Ananya Rao'), role); expect(r.claimed).toBe(100); expect(r.proven).toBe(20) })
test('proof beats claims in the ranking', () => { expect(rank(candidates, role)[0].name).toBe('Meera Nair'); expect(rank(candidates, role).slice(0, 3).map(c => [c.name, c.proven])).toEqual([['Meera Nair', 62], ['Dev Malhotra', 48], ['Kabir Sethi', 44]]) })
test('the next question targets the heaviest unproven skill', () => expect(score(who('Dev Malhotra'), role).ask).toContain('user research'))
test('nobody is dropped', () => { expect(rank(candidates, role)).toHaveLength(candidates.length); expect(candidates.some(c => c.stage === 'notnow')).toBe(true) })

// Every screen must count the same people, whatever was done before.
function agree(book) {
  const w = L.waits(book), badge = L.badges(book), all = L.people(book), roles = L.roles(book)
  expect(w.us).toBe(L.waiting(book).length); expect(badge.candidates).toBe(w.us); expect(sum(roles, r => r.waiting)).toBe(w.us)
  expect(w.us + w.them + w.booked + all.filter(p => p.stage === 'joined' || (p.stage === 'notnow' && p.aside.told)).length).toBe(all.length)
  for (const r of [undefined, ...book.roles.map(x => x.id)]) {
    const n = L.people(book, r).length
    expect(sum(L.stageCounts(book, r), c => c.n)).toBe(n); expect(sum(L.bySource(book, r), x => x.n)).toBe(n)
    for (const f of ['portfolio', 'source']) expect(sum(L.fairness(book, f, r).rows, x => x.steps[0][1])).toBe(n)
    const o = L.offerResults(book, r); expect(o.waiting + o.accepted + o.declined + o.dropped).toBe(o.total)
    for (const x of L.stageTime(book, r)) expect(x.now).toBe(L.people(book, r).filter(p => p.stage === x.stage).length)
  }
  expect(sum(roles, r => r.hired)).toBe(L.offerResults(book).accepted)
  expect(badge.interviews).toBe(L.interviews(book).filter(i => i.status === 'due').length)
  for (const p of all) { const o = L.offerOf(book, p.id); if (p.stage === 'offer') expect(['waiting', 'accepted']).toContain(o.status); if (p.stage === 'joined') expect(o.status).toBe('accepted'); if (p.stage === 'notnow') expect(p.aside).toBeTruthy() }
  expect(+L.CSV.waits(book).split('\r\n').at(-1).split(',')[1]).toBe(w.us); expect(+L.CSV.source(book).split('\r\n').at(-1).split(',')[1]).toBe(all.length)
}
test('the sample book agrees with itself', () => { expect(seed.people).toHaveLength(22); agree(seed) })

test('main flow: role, claim only candidate, proof, interview, two scorecards, offer, yes, joined', () => {
  let s = play(L.start(seed), { type: 'saveRole', title: 'Data Analyst', team: 'Data', place: 'Pune', openings: 1, fillBy: '2027-02-01', pay: [10, 16], text: 'You will answer questions with data.', skills: [{ name: 'SQL', weight: 3 }, { name: 'Usage data', weight: 2 }] })
  const step = a => { s = play(s, a); agree(s.book) }, r = 'data-analyst', asha = 'asha-kamath', p = () => L.person(s.book, asha)
  step({ type: 'addPerson', name: 'Bimal Sen', role: r, source: 'Referral', portfolio: false, claims: ['SQL', 'Usage data'] })
  step({ type: 'addPerson', name: 'Asha Kamath', role: r, source: 'Job board', portfolio: false, claims: ['SQL'] })
  expect(p().proven).toBe(12); expect(L.place(s.book, asha).at).toBe(2); expect(L.turn(s.book, p()).act).toBe('ask')
  step({ type: 'ask', person: asha, skills: ['SQL'] }); expect(p().stage).toBe('proof'); expect(L.turn(s.book, p()).who).toBe('them')
  step({ type: 'addProof', person: asha, skill: 'SQL', kind: 'link', what: 'asha.example.com/queries' })
  expect(p().proven).toBe(36); expect(L.place(s.book, asha).at).toBe(1); expect(s.said.text).toContain('from 2nd to 1st'); expect(L.turn(s.book, p()).act).toBe('book')
  step({ type: 'book', person: asha, start: '2026-12-28T13:00', mins: 45, with: ['nisha', 'omkar'], place: 'Video call' })
  const id = s.said.link[1], iv = () => L.interviews(s.book).find(i => i.id === id)
  expect(p().stage).toBe('interview'); expect(iv().kit.map(k => k.skill)).toEqual(['Usage data'])
  const card = (by, n) => ({ type: 'card', id, by, verdict: 'yes', note: 'Explained a real query step by step.', scores: { SQL: n, 'Usage data': 2 } })
  expect(bad(s.book, card('nisha', 4))).toContain('open when the interview starts')
  step({ type: 'clock', to: '2026-12-28T13:00' }); step(card('omkar', 3)); expect(L.visibleCards(iv(), 'nisha')).toEqual([]); expect(p().stage).toBe('interview')
  step(card('nisha', 4)); expect(L.visibleCards(iv(), 'nisha')).toEqual(['omkar', 'nisha']); expect(p().stage).toBe('decision'); expect(L.compare(s.book, iv()).live.map(x => x.skill)).toEqual(['SQL'])
  const before = L.offerResults(s.book).total
  step({ type: 'offer', person: asha, pay: 14, replyBy: '2027-01-02', starts: '2027-01-11' }); expect(L.offerResults(s.book).total).toBe(before + 1)
  step({ type: 'reply', person: asha, answer: 'accepted' }); expect(L.roles(s.book).at(-1).filled).toBe(true)
  expect(L.turn(s.book, L.person(s.book, 'bimal-sen')).text).toContain('The role is filled') // still on the list, a person must act
  expect(bad(s.book, { type: 'joined', person: asha })).toContain('starts on 11 Jan')
  step({ type: 'clock', to: '2027-01-11T10:00' }); step({ type: 'joined', person: asha }); expect(p().stage).toBe('joined')
  step({ type: 'undo' }); expect(p().stage).toBe('offer')
})

test('scorecards stay hidden until the viewer has sent in their own', () => {
  const i = { with: ['a', 'b', 'c'], cards: { a: {} } }
  expect(L.visibleCards(i, 'a')).toEqual(['a']); expect(L.visibleCards(i, 'b')).toEqual([]); expect(L.visibleCards(i, 'recruiter')).toEqual([])
  expect(L.visibleCards({ with: ['a', 'b'], cards: { a: {}, b: {} } }, 'recruiter')).toEqual(['a', 'b'])
})
test('booking refuses clashes, weekends and the past', () => {
  const a = { type: 'book', person: 'zoya-ansari', mins: 45, with: ['arjun'], place: 'Video call' }, at = start => bad(seed, { ...a, start })
  expect(at('2026-12-28T14:30')).toContain('Arjun is in another interview'); expect(at('2026-12-28T11:30')).toContain('a design review'); expect(at('2027-01-02T11:00')).toContain('weekend'); expect(at('2026-12-28T10:00')).toContain('passed'); expect(at('2026-12-28T12:00')).toBeNull()
  expect(bad(seed, { ...a, person: 'dev-malhotra', with: ['nisha'], start: '2026-12-28T14:00' })).toContain('Dev already has an interview')
})
test('setting aside needs a reason, keeps the person, and is open work until they are told', () => {
  const id = 'dev-malhotra', n = L.waiting(seed).length; expect(bad(seed, { type: 'aside', person: id })).toBe('Choose a reason.')
  let s = play(L.start(seed), { type: 'aside', person: id, reason: 'stronger' })
  expect(L.board(s.book, D)).toHaveLength(candidates.length); expect(L.waiting(s.book)).toHaveLength(n + 1); expect(L.interviews(s.book, id).at(-1).status).toBe('cancelled'); agree(s.book)
  s = play(s, { type: 'told', person: id }); expect(L.waiting(s.book)).toHaveLength(n); s = play(s, { type: 'back', person: id }); expect(L.person(s.book, id).stage).toBe('interview'); agree(s.book)
})
test('no rule moves anyone to Not now: only people do', () => {
  const s = play(L.start(seed), { type: 'clock', to: '2027-03-01T10:00' }); expect(L.people(s.book).map(p => p.stage)).toEqual(L.people(seed).map(p => p.stage)); agree(s.book)
  expect(bad(seed, { type: 'move', person: 'ananya-rao', stage: 'notnow' })).toContain('Set aside'); expect(bad(seed, { type: 'move', person: 'ananya-rao', stage: 'offer' })).toContain('Make an offer')
})
test('weights change the rank, and a renamed skill keeps its proof', () => {
  const skills = role.skills.map(s => ({ ...s, was: s.name, weight: s.name === 'Accessibility' ? 5 : 1, name: s.name === 'Design systems' ? 'Design kits' : s.name })), s = play(L.start(seed), { type: 'saveRole', ...role, place: role.place, skills })
  expect(L.board(s.book, D)[0].name).toBe('Dev Malhotra'); expect(L.person(s.book, 'dev-malhotra').proof['Design kits']).toBe('demo'); agree(s.book)
})
test('the word check flags vague and possibly biased words, and leaves plain text alone', () => {
  expect(L.checkText('We want a young rockstar. He is a salesman.').map(f => f.word)).toEqual(['young', 'rockstar', 'He', 'salesman'])
  expect(L.checkText('You will show the team where the theme goes and help other people.')).toEqual([])
})
test('fairness points at a gap only between groups that are large enough', () => {
  const f = L.fairness(seed, 'portfolio'); expect(f.gaps[0].low.name).toBe('No public portfolio'); expect(f.gaps.slice(1)).toEqual([null, null]); expect(L.fairness(seed, 'source').gaps).toEqual([null, null, null])
})
test('a formula in a name stays text in the CSV', () => { const s = play(L.start(seed), { type: 'saveRole', ...role, title: '=1+1' }); expect(L.CSV.offers(s.book)).not.toMatch(/,=1/); const t = play(L.start(seed), { type: 'reply', person: 'ritu-saxena', answer: 'declined', reason: '=HYPERLINK("x")' }); expect(L.CSV.offers(t.book)).toContain(`"'=HYPERLINK(""x"")"`) })
test('totals still agree after a long run of random actions', () => {
  let s = L.start(seed), r = 7; const rnd = n => (r = (r * 48271) % 2147483647) % n, any = l => l[rnd(l.length)]
  let done = 0
  for (let k = 0; k < 500; k++) {
    const b = s.book, p = any(b.people), i = any(b.interviews), sk = any(L.roleOf(b, p.role).skills).name
    const a = any([{ type: 'ask', person: p.id, skills: [sk] }, { type: 'addProof', person: p.id, skill: sk, kind: any(['link', 'demo', 'reference']), what: 'a.example.com/x' }, { type: 'move', person: p.id, stage: any(L.STAGES) }, { type: 'aside', person: p.id, reason: 'fit' }, { type: 'offer', person: p.id, pay: L.roleOf(b, p.role).pay[0], replyBy: L.addDays(b.now, 3), starts: L.addDays(b.now, 9) },
      { type: 'reply', person: p.id, answer: any(['accepted', 'declined']), reason: 'x' }, { type: 'joined', person: p.id }, { type: 'dropped', person: p.id, reason: 'x' }, { type: 'book', person: p.id, start: `${L.nextWorkday(b.now)}T${any(L.SLOTS)}`, mins: 45, with: [any(Object.keys(b.team))], place: 'x' },
      { type: 'card', id: i.id, by: any(i.with), scores: { [sk]: 1 + rnd(4) }, verdict: 'yes', note: 'Long enough note' }, { type: 'cancel', id: i.id, reason: 'x' }, { type: 'clock', to: L.addMins(b.now, 60 * (1 + rnd(9))) }, ...(p.aside ? [{ type: 'back', person: p.id }, { type: 'told', person: p.id }] : [])])
    if (!L.refuse(b, a)) { s = play(s, a); done++; agree(s.book) }
  }
  expect(done).toBeGreaterThan(150)
})

import { useMemo, useState } from 'react'
import { NO_REASON, PROOF_LABEL, REASON, SLOTS, SOURCES, STAGE, active, addDays, askMessage, asideMessage, clash, dayOf, first, interviews, isWeekend, lakh, lower, nextWorkday, offerOf, people, person, roleOf, timeOf, weekday, whenIn } from './logic.js'
import { useStore } from './store.jsx'
import { ActForm, Field, KINDS, Message, Proof, Radios, Sheet, worth } from './parts.jsx'

function ProofSheet({ id, skill, close }) {
  const { book } = useStore(), p = person(book, id), role = roleOf(book, p.role), asked = p.requests.find(r => !r.answered)?.skills[0]
  const [s, setS] = useState(skill ?? asked ?? p.gaps[0]?.name ?? role.skills[0].name), [kind, setKind] = useState('link'), [what, setWhat] = useState('')
  const field = { demo: ['What did they show?', 'Rebuilt a form with us on a call'], reference: ['Who confirmed it?', 'Design head at her last job, by phone'], link: ['Link to the work', 'work.example.com/case'] }[kind]
  return <Sheet title={skill ? `What proof does ${first(p)} have for ${lower(skill)}?` : `Add proof for ${first(p)}`} close={close}><ActForm close={close} button="Save proof" make={() => ({ type: 'addProof', person: id, skill: s, kind, what })}>{err => <>
    {!skill && <Field label="Skill">{f => <select {...f} value={s} onChange={e => setS(e.target.value)}>{role.skills.map(x => <option key={x.name}>{x.name}</option>)}</select>}</Field>}
    <fieldset className="kinds"><legend>Kind of proof</legend>{KINDS.filter(k => k !== 'none').map(k => <label key={k}><input type="radio" name="kind" checked={kind === k} onChange={() => setKind(k)} /><Proof kind={k} /><b>{PROOF_LABEL[k]}</b><span>Counts {worth(k)}</span></label>)}{err('kind') && <p className="err">{err('kind')}</p>}</fieldset>
    {field && <Field key={kind} label={field[0]} err={err('what')} hint={`Example: ${field[1]}`}>{f => <input {...f} type="text" inputMode={kind === 'link' ? 'url' : undefined} autoComplete="off" autoCapitalize={kind === 'link' ? 'none' : undefined} value={what} onChange={e => setWhat(e.target.value)} />}</Field>}
  </>}</ActForm></Sheet>
}
function AskSheet({ id, close }) {
  const { book } = useStore(), p = person(book, id), before = p.requests.filter(r => !r.answered).at(-1)
  const [skills, set] = useState(() => (before ? before.skills.filter(s => p.gaps.some(g => g.name === s)) : p.gaps.slice(0, 2).map(g => g.name)))
  return <Sheet title={before ? `Remind ${first(p)}` : `Ask ${first(p)} for proof`} close={close}><ActForm close={close} button="Mark as sent" make={() => ({ type: 'ask', person: id, skills })}>{err => <>
    <fieldset className="radios"><legend>Skills with no real proof yet</legend>{p.gaps.map(g => <label key={g.name}><input type="checkbox" checked={skills.includes(g.name)} onChange={e => set(e.target.checked ? [...skills, g.name] : skills.filter(x => x !== g.name))} aria-invalid={err('skills') ? true : undefined} /><span>{g.name}<small>{PROOF_LABEL[g.proof]}, weight {g.weight}</small></span></label>)}{err('skills') && <p className="err">{err('skills')}</p>}</fieldset>
    {skills.length > 0 && <Message text={(before ? `Hi again. ` : '') + askMessage(book, p, skills)} />}<p className="hint">Nothing is sent from here. Copy the message, send it yourself, then mark it as sent.</p>
  </>}</ActForm></Sheet>
}
function MoveSheet({ id, stage: want, close }) {
  const { book, open } = useStore(), p = person(book, id), [stage, set] = useState(want ?? ''), o = p.stage === 'offer' && ['waiting', 'accepted'].includes(offerOf(book, id)?.status)
  return <Sheet title={`Move ${first(p)}`} close={close}><p className="sub">Now in {STAGE[p.stage]}.</p><ActForm close={close} button="Move" make={() => ({ type: 'move', person: id, stage })}>{err => <>
    <Radios legend="New stage" value={stage} set={set} err={err('stage')} options={['applied', 'proof', 'interview', 'decision'].filter(s => s !== p.stage).map(s => [s, STAGE[s]])} />
    <div className="also"><p>Offer and Joined follow a real offer. Not now needs a reason and a kind message.</p>{p.stage === 'decision' && <button type="button" className="btn2" onClick={() => open({ kind: 'offer', id })}>Make an offer</button>}{!o && active(p) && <button type="button" className="btn2" onClick={() => open({ kind: 'aside', id })}>Set aside</button>}</div></>}</ActForm></Sheet>
}
function AsideSheet({ id, close }) {
  const { book } = useStore(), p = person(book, id), [reason, set] = useState(''), due = interviews(book, id).find(i => i.status === 'booked')
  return <Sheet title={`Set ${first(p)} aside for now`} close={close}><p className="sub">{first(p)} stays on the list and can be brought back.{due && ` The interview ${whenIn(book.now, due.start)} will be cancelled.`}</p><ActForm close={close} button="Set aside" make={() => ({ type: 'aside', person: id, reason })}>{err => <>
    <Radios legend="Reason" value={reason} set={set} err={err('reason')} options={Object.entries(REASON).map(([k, v]) => [k, v[0]])} />{reason && <Message text={asideMessage(book, p, reason)} />}</>}</ActForm></Sheet>
}
function ReasonSheet({ title, note, options, action, button, close }) {
  const [reason, set] = useState('')
  return <Sheet title={title} close={close}>{note && <p className="sub">{note}</p>}<ActForm close={close} button={button} make={() => ({ ...action, reason })}>{err => <Radios legend="Reason" options={options.map(o => [o, o])} value={reason} set={set} err={err('reason')} />}</ActForm></Sheet>
}
function OfferSheet({ id, close }) {
  const { book } = useStore(), p = person(book, id), role = roleOf(book, p.role), mid = (role.pay[0] + role.pay[1]) / 2
  const [pay, setPay] = useState(String(mid)), [replyBy, setReply] = useState(addDays(book.now, 7)), [starts, setStarts] = useState(addDays(book.now, 35)), [why, setWhy] = useState(''), out = +pay && (+pay < role.pay[0] || +pay > role.pay[1])
  return <Sheet title={`Offer for ${p.name}`} close={close}><p className="sub">{role.title}. Range {lakh(role.pay[0])} to {lakh(role.pay[1])} a year.</p><ActForm close={close} button="Record the offer" make={() => ({ type: 'offer', person: id, pay: +pay, replyBy, starts, reason: out ? why : '' })}>{err => <>
    <Field label="Pay, lakh rupees a year" err={err('pay')}>{f => <input {...f} type="text" inputMode="decimal" value={pay} onChange={e => setPay(e.target.value.replace(/[^\d.]/g, ''))} />}</Field>
    {out && <Field label="Why outside the range?" err={err('reason')}>{f => <input {...f} type="text" value={why} onChange={e => setWhy(e.target.value)} />}</Field>}
    <div className="two"><Field label="Reply by" err={err('replyBy')}>{f => <input {...f} type="date" value={replyBy} onChange={e => setReply(e.target.value)} />}</Field><Field label="Start date" err={err('starts')}>{f => <input {...f} type="date" value={starts} onChange={e => setStarts(e.target.value)} />}</Field></div></>}</ActForm></Sheet>
}
function AddSheet({ role: r0, close }) {
  const { book } = useStore(), [v, setV] = useState({ name: '', role: r0 ?? book.roles[0].id, source: '', portfolio: false, claims: [] }), set = p => setV({ ...v, ...p }), role = roleOf(book, v.role)
  return <Sheet title="Add a candidate" close={close}><ActForm close={close} button="Add candidate" make={() => ({ type: 'addPerson', ...v })}>{err => <>
    <Field label="Full name" err={err('name')}>{f => <input {...f} type="text" autoComplete="off" value={v.name} onChange={e => set({ name: e.target.value })} />}</Field>
    <Field label="Role" err={err('role')}>{f => <select {...f} value={v.role} onChange={e => set({ role: e.target.value, claims: [] })}>{book.roles.map(r => <option key={r.id} value={r.id}>{r.title}</option>)}</select>}</Field>
    <Field label="Where they came from" err={err('source')}>{f => <select {...f} value={v.source} onChange={e => set({ source: e.target.value })}><option value="">Choose</option>{SOURCES.map(s => <option key={s}>{s}</option>)}</select>}</Field>
    <fieldset className="radios"><legend>Skills the resume mentions</legend>{role.skills.map(s => <label key={s.name}><input type="checkbox" checked={v.claims.includes(s.name)} onChange={e => set({ claims: e.target.checked ? [...v.claims, s.name] : v.claims.filter(c => c !== s.name) })} /><span>{s.name}</span></label>)}</fieldset>
    <label className="check"><input type="checkbox" checked={v.portfolio} onChange={e => set({ portfolio: e.target.checked })} /><span>Has a public portfolio</span></label></>}</ActForm></Sheet>
}
function BookSheet({ id, interview, close }) {
  const { book } = useStore(), old = book.interviews.find(i => i.id === interview), who = people(book).filter(p => active(p) && p.stage !== 'offer')
  const [v, setV] = useState(() => { const day = isWeekend(book.now) || timeOf(book.now) > '16:00' ? nextWorkday(book.now) : dayOf(book.now); return old ? { person: old.person, day: dayOf(old.start), time: timeOf(old.start), mins: old.mins, with: old.with, place: old.place } : { person: id ?? '', day, time: '', mins: 45, with: [], place: 'Video call' } }), set = p => setV({ ...v, ...p })
  const p = v.person && person(book, v.person), start = v.day && v.time ? `${v.day}T${v.time}` : ''
  const slots = useMemo(() => SLOTS.map(t => { const s = `${v.day}T${t}`; return { t, why: !v.day ? 'Pick a day' : s <= book.now ? 'Passed' : clash(book, { person: v.person, start: s, mins: v.mins, with: v.with }, interview) } }), [book, v]), now = slots.find(s => s.t === v.time)
  return <Sheet title={old ? `Move ${first(p)}'s interview` : p ? `Book an interview with ${first(p)}` : 'Book an interview'} close={close}><ActForm close={close} button={old ? 'Move interview' : 'Book interview'} make={() => ({ type: old ? 'rebook' : 'book', ...(old && { id: interview }), person: v.person, start, mins: v.mins, with: v.with, place: v.place })}>{err => <>
    {!id && !old && <Field label="Candidate" err={err('person')}>{f => <select {...f} value={v.person} onChange={e => set({ person: e.target.value })}><option value="">Choose</option>{who.map(c => <option key={c.id} value={c.id}>{c.name}, {c.roleTitle}</option>)}</select>}</Field>}
    {id && err('person') && <p className="err" role="alert">{err('person')}</p>}
    <fieldset className="radios panelists"><legend>Interviewers</legend>{Object.entries(book.team).map(([k, t]) => <label key={k}><input type="checkbox" checked={v.with.includes(k)} aria-invalid={err('with') ? true : undefined} onChange={e => set({ with: e.target.checked ? [...v.with, k] : v.with.filter(w => w !== k) })} /><span>{t.name}<small>{t.job}</small></span></label>)}{err('with') && <p className="err">{err('with')}</p>}</fieldset>
    <div className="two"><Field label="Day" err={err('day') ?? (isWeekend(v.day || book.now) ? 'That day is a weekend.' : undefined)}>{f => <input {...f} type="date" min={dayOf(book.now)} value={v.day} onChange={e => set({ day: e.target.value })} />}</Field><Field label="Length">{f => <select {...f} value={v.mins} onChange={e => set({ mins: +e.target.value })}>{[30, 45, 60, 90].map(m => <option key={m} value={m}>{m} minutes</option>)}</select>}</Field></div>
    <fieldset className="slots"><legend>Start time{v.day && `, ${weekday(v.day)}`}</legend><div>{slots.map(s => <label key={s.t} className={s.why ? 'taken' : ''}><input type="radio" name="slot" checked={v.time === s.t} disabled={!!s.why && v.time !== s.t} aria-invalid={err('start') ? true : undefined} onChange={() => set({ time: s.t })} /><span><b>{s.t}</b>{s.why && <small>{s.why === 'Passed' || s.why === 'Pick a day' ? s.why : `${s.why.split(' ')[0]} busy`}</small>}</span></label>)}</div>
      {(now?.why || err('start')) && <p className="err" role="alert">{now?.why ? `${now.why}. Pick another time.` : err('start')}</p>}<p className="hint">Greyed times clash with another interview or with a calendar. Calendars are sample data.</p></fieldset>
    <Field label="Where">{f => <select {...f} value={v.place} onChange={e => set({ place: e.target.value })}>{['Video call', 'Phone call', 'Office, room 1', 'Office, room 2'].map(x => <option key={x}>{x}</option>)}</select>}</Field></>}</ActForm></Sheet>
}
export function Sheets({ kind, ...p }) {
  const S = { proof: ProofSheet, ask: AskSheet, move: MoveSheet, aside: AsideSheet, offer: OfferSheet, add: AddSheet, book: BookSheet, reason: ReasonSheet }[kind]
  return <S key={kind} {...p} />
}
export const CANCEL = ['Candidate cannot make it', 'Interviewer cannot make it', 'Candidate did not come', 'Booked by mistake'], TAKE_OFF = ['Added by mistake', 'The link does not work', 'It is not their work']
export { NO_REASON }

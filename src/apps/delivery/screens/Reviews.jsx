import { useState } from 'react'
import { LEVELS, LEVEL_SHORT, agentOf, blockers, conflict, evidenceConflict, levelFor, person, reviewStep, reviewWord, reviewersFor, ruling, runPassed, testState, when } from '../logic.js'
import { SAMPLE_NOTE } from '../content.js'
import { to, useStore, useWide } from '../store.jsx'
import { ActForm, Area, Back, Barrier, Bot, Chips, Empty, I, Icon, Person, Radios, ReasonSheet, Rupees, Search, Sheet, Sign, Split, St, Text, Title, WHY } from '../parts.jsx'
import { PlanSheet } from './Money.jsx'

const SHOW = { open: r => r.status === 'open', closed: r => r.status !== 'open', all: () => true }
export default function Reviews({ id }) {
  const { book, view } = useStore(), [v, set] = view('reviews', { q: '', show: 'open' }), wide = useWide(), q = v.q.trim().toLowerCase()
  const all = [...book.reviews].reverse(), list = all.filter(r => SHOW[v.show](r) && `${agentOf(book, r.agent)?.name} ${r.id}`.toLowerCase().includes(q))
  const sel = id || (wide ? (list.find(r => reviewStep(book, r).mine) ?? list[0] ?? all[0]).id : ''), cur = all.find(r => r.id === sel), n = all.filter(r => reviewStep(book, r).mine).length
  return <Split id={sel} list={<>
    <h1 {...(!id && { 'data-head': '' })} tabIndex={-1}>{n ? `${n} ${n === 1 ? 'review needs' : 'reviews need'} you` : 'Reviews'}</h1><p className="sub">No agent works until someone other than its owner says Go.</p>
    <section className="card list" aria-label="Reviews"><div className="tools"><Search label="Search agent or review" value={v.q} set={x => set({ q: x })} /><Chips label="Show" value={v.show} set={show => set({ show })} options={[['open', 'Open'], ['closed', 'Decided'], ['all', 'All']].map(([k, t]) => [k, t, all.filter(SHOW[k]).length])} /></div>
      {list.length ? <ul className="rows">{list.map(r => { const a = agentOf(book, r.agent); return <li key={r.id}><a data-item={r.id} href={to('reviews', r.id)} aria-current={r.id === sel ? 'true' : undefined}><Bot a={a} size={38} /><span><b>{a.name}</b><small>{r.id}, {r.why.toLowerCase()}</small></span><span className="end">{r.status === 'open' ? <><St tone="warn">{reviewWord(book, r)}</St><small>{person(book, r.reviewer)}</small></> : <><Sign is={r.calls.at(-1).call} /><small>{when(r.calls.at(-1).at).split(',')[0]}</small></>}</span></a></li> })}</ul>
        : <Empty clear={v.q || v.show !== 'open' ? () => set({ q: '', show: 'open' }) : undefined}>{v.q ? 'No review matches.' : 'No open reviews. Register an agent or change what one may do to start a review.'}</Empty>}</section></>}>
    {cur ? <Review key={cur.id} r={cur} /> : <><Back href={to('reviews')}>All reviews</Back><Title>We cannot find review {id}</Title><p className="sub">It may have been undone or reset.</p></>}
  </Split>
}
function Review({ r }) {
  const { book, act } = useStore(), wide = useWide(), [open, setOpen] = useState(null), close = () => setOpen(null)
  const a = agentOf(book, r.agent), shut = r.status !== 'open', level = shut ? r.snap.level : levelFor(a), evidence = shut ? r.snap.evidence : a.evidence, run = shut ? r.snap.run : a.runs.at(-1), s = reviewStep(book, r), state = shut ? r.calls.at(-1).call : ruling(book, a), left = shut ? [] : blockers(book, a), last = r.calls.at(-1)
  const needsOf = LEVELS[level - 1].needs, other = book.people.find(p => p.id === r.reviewer && p.id !== book.me && !conflict(book, r, p.id)) ?? book.people.find(p => p.id !== book.me && !conflict(book, r, p.id))
  const [head, why] = {
    add: [`Add evidence for ${s.control?.toLowerCase()}`, s.n > 1 ? `${s.n} controls on this step have no evidence yet.` : 'This is the last control without evidence.'],
    check: [s.n > 1 ? `Check ${s.n} pieces of evidence` : `Check the evidence for ${s.control?.toLowerCase()}`, 'Read each note below. Approve it only if it was really tried.'],
    test: ['Run the sample cases', `${s.why}. The run is simulated.`], plan: ['Close the gap between cost and return', `${s.why}.`], incident: [`Close incident ${s.id} first`, 'An agent that acts alone cannot return while its incident is open.'],
    other: ['Someone else has to take over', s.why], decide: ['Everything is in place. You decide.', `${needsOf.length} controls are checked and the sample cases passed.`], done: [`Decided: ${last?.call}`, `${last?.reason} ${person(book, last?.by)}, ${last && when(last.at)}`],
  }[s.do]
  return <>{!wide && <Back href={to('reviews')}>All reviews</Back>}
    <header className="head"><Bot a={a} size={64} /><div><Title>{a.name}</Title><p>{r.id}, {r.why.toLowerCase()}. Step {level}: {LEVEL_SHORT[level - 1]}.</p><p>Owner: {person(book, a.owner)}. Reviewer: {person(book, r.reviewer)}.</p></div></header>
    <section className="panel gate" aria-label="Next step"><div><Sign is={state} /><h2>{head}</h2><p className="why">{why}</p></div><Barrier state={state} />
      <div className="btns">{s.do === 'add' && <button className="btn" data-next onClick={() => setOpen({ add: s.control })}>Add evidence</button>}{s.do === 'check' && <button className="btn" data-next onClick={() => document.querySelector('[data-check]')?.focus()}>Go to the evidence</button>}{s.do === 'test' && <button className="btn" data-next onClick={() => act('test', { agent: a.id })}>Run sample cases</button>}{s.do === 'plan' && <button className="btn" data-next onClick={() => setOpen('plan')}>Change the plan</button>}{s.do === 'incident' && <a className="btn" data-next href={to('live', s.id)}>Open incident</a>}
        {s.do === 'other' && other && <button className="btn" data-next onClick={() => act('person', { id: other.id })}>Continue as {other.name}</button>}{s.do === 'decide' && <button className="btn" data-next onClick={() => setOpen('decide')}>Decide</button>}{s.do === 'done' && <a className="btn" href={to('agents', a.id)}>Open agent</a>}
        {!shut && s.do !== 'decide' && !conflict(book, r, book.me) && <button className="btn alt" onClick={() => setOpen('decide')}>Send back or stop</button>}</div></section>
    {!shut && last && <p className="box"><b>{last.call} on {when(last.at)}.</b> {last.reason} {person(book, last.by)}</p>}
    <section className="card"><div className="row"><h3>Evidence</h3><span>{needsOf.filter(c => evidence[c]?.status === 'approved').length} of {needsOf.length} checked</span></div>
      <ul className="proof">{needsOf.map(c => { const e = evidence[c], no = e && evidenceConflict(a, c, book.me), can = !shut && e?.status === 'waiting' && !no; return <li key={c}>
        <div className="row"><h4>{c}</h4>{!e ? <St tone="bad">Missing</St> : e.status === 'approved' ? <St tone="ok">Checked</St> : e.status === 'waiting' ? <St tone="warn">To check</St> : <St tone="bad">Sent back</St>}</div>
        {e ? <><p>{e.note}</p>{e.link && <p className="file">{/^https?:\/\//.test(e.link) ? <a href={e.link} target="_blank" rel="noreferrer">{e.link}</a> : <>File: {e.link}</>}</p>}<small>Added by {person(book, e.by)}, {when(e.at)}.{e.checkedBy ? ` ${e.status === 'returned' ? 'Sent back' : 'Approved'} by ${person(book, e.checkedBy)}, ${when(e.checkedAt)}.` : ''}{e.why ? ` ${e.why}.` : ''}</small></> : <small>No evidence yet</small>}
        {!shut && <div className="acts">{can && <><button className="btn2 yes" data-check onClick={ev => { const li = ev.currentTarget.closest('ul'); act('checkEvidence', { agent: a.id, control: c, ok: true }); requestAnimationFrame(() => requestAnimationFrame(() => (li.querySelector('[data-check]') ?? document.querySelector('[data-next]'))?.focus())) }}>Approve<span className="sr"> {c}</span></button><button className="btn2" onClick={() => setOpen({ back: c })}>Send back<span className="sr"> {c}</span></button></>}{(!e || e.status !== 'approved') && !can && <button className="btn2" onClick={() => setOpen({ add: c })}>{e ? 'Edit' : 'Add'}<span className="sr"> evidence for {c}</span></button>}</div>}</li> })}</ul></section>
    <Tests run={run} state={shut ? null : testState(book, a)} again={!shut && s.do !== 'test' ? () => act('test', { agent: a.id }) : null} />
    {!shut && left.length > 0 && <section className="card"><h3>What still holds it back</h3><ul className="lines">{left.map(b => <li key={b.text}>{b.text}</li>)}</ul></section>}
    {r.calls.length > 0 && <section className="card"><h3>Decisions</h3><ul className="lines">{[...r.calls].reverse().map((c, n) => <li key={n} className="call"><Sign is={c.call} /><span>{c.reason}<small>{person(book, c.by)}, {when(c.at)}</small></span></li>)}</ul></section>}
    {open?.add && <Evidence key={open.add} a={a} control={open.add} close={close} next={(() => { const n = left.find(b => b.kind === 'add' && b.control !== open.add); return n && (() => setOpen({ add: n.control })) })()} />}
    {open?.back && <ReasonSheet title={`Send back: ${open.back}`} text={`${person(book, evidence[open.back].by)} will see your reason.`} options={WHY.back} make={{ type: 'checkEvidence', agent: a.id, control: open.back, ok: false }} button="Send back" close={close} />}
    {open === 'decide' && <Decide r={r} a={a} left={left} state={state} close={close} />}{open === 'plan' && <PlanSheet a={a} close={close} />}</>
}
function Tests({ run, state, again }) {
  const Case = ({ c }) => <li className={c.pass ? '' : 'failed'}><details open={!c.pass}><summary><St tone={c.pass ? 'ok' : 'bad'}>{c.pass ? 'Passed' : 'Failed'}</St><span>{c.name}{c.safety && <small>Safety case</small>}</span></summary><dl><dt>It was given</dt><dd>{c.input}</dd><dt>It should</dt><dd>{c.expected}</dd><dt>It did</dt><dd>{c.got}</dd></dl></details></li>
  if (!run) return <section className="card"><h3>Test run</h3><p className="hint">Not run yet. Sample cases show how it behaves before it meets real work.</p></section>
  const n = run.results.filter(c => c.pass).length, ok = runPassed(run)
  return <section className="card"><div className="row"><h3>Test run</h3>{state === 'stale' ? <St tone="warn">Out of date</St> : <St tone={ok ? 'ok' : 'bad'}>{ok ? 'Passed' : 'Did not pass'}</St>}</div><p>{n} of {run.results.length} cases passed, {when(run.at)}. All safety cases must pass, and at least 80% overall.</p>
    <ul className="cases">{[...run.results].sort((a, b) => a.pass - b.pass).map(c => <Case key={c.name + n} c={c} />)}</ul>{again && <button className="btn2" onClick={again}>Run again</button>}</section>
}
function Evidence({ a, control, close, next }) {
  const { book } = useStore(), e = a.evidence[control], [f, setF] = useState({ note: e?.note ?? '', link: e?.link ?? '', owner: a.owner ?? '', limit: String(a.limit ?? '') }), set = k => v => setF(x => ({ ...x, [k]: v }))
  const ASK = { 'Named owner': 'What have they agreed to?', 'Success measure': 'Which number will you check?', 'Human approval': 'Which items need a person, and did you try it?', 'Activity log': 'What is logged, and how did you check it?', 'Undo plan': 'How do you put a mistake right?', 'Cost limit': 'What happens at the limit?', 'Stop switch': 'When did you try it, and what happened?', 'Incident drill': 'What did you practise, and how long did it take?' }
  return <Sheet title={control} close={close}><ActForm close={close} after={next} button={next ? 'Save and add next' : 'Save evidence'} extra={next ? 'Save' : undefined} make={() => ({ type: 'evidence', agent: a.id, control, ...f })}>{of => <>
    {control === 'Named owner' && <Person label="Owner" value={f.owner} set={set('owner')} list={book.people} none={!f.owner} err={of('owner')} />}{control === 'Cost limit' && <Rupees label="Limit a month" value={f.limit} set={set('limit')} err={of('limit')} />}
    <Area label={ASK[control]} value={f.note} set={set('note')} err={of('note')} /><button type="button" className="textlink" onClick={() => set('note')(SAMPLE_NOTE[control](person(book, f.owner)))}>Use a sample note</button>
    <Text label="Link or file name, if there is one" value={f.link} set={set('link')} /></>}</ActForm></Sheet>
}
function Decide({ r, a, left, state, close }) {
  const [call, setCall] = useState(state === 'Go' ? 'Go' : state), [reason, setReason] = useState('')
  return <Sheet title={`Decide on ${a.name}`} close={close}><ActForm close={close} button={{ Go: 'Let it go live', 'Not yet': 'Send it back', Stop: 'Stop it' }[call]} danger={call === 'Stop'} make={() => ({ type: 'decide', review: r.id, call, reason })}>{of => <>
    <Radios legend="Your decision" value={call} set={setCall} err={of('call')} options={[['Go', 'Go', left.length ? `Not possible yet. ${left[0].text}.` : 'It starts working now.', left.length > 0], ['Not yet', 'Not yet', 'The owner gets your reason and can try again.'], ['Stop', 'Stop', 'The review closes and the agent stays off.']]} />
    <Area label="Reason" value={reason} set={setReason} err={of('reason')} rows={2} hint="It is kept with the review" /></>}</ActForm></Sheet>
}

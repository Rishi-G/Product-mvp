import { useState } from 'react'
import { inr, count } from '../../../shared/ui.jsx'
import { LEVELS, LEVEL_SHORT, STATE, agentOf, dayText, gateOf, incidentStep, levelFor, limitUse, moneyOf, openIncidents, openReview, person, returnAt, reviewStep, reviewWord, reviewersFor, testState, verdict, when } from '../logic.js'
import { KINDS } from '../content.js'
import { to, useStore, useWide } from '../store.jsx'
import { go } from '../../../shared/Shell.jsx'
import { ActForm, Area, Back, Bot, Chips, Empty, Field, History, I, Icon, Person, Radios, Rupees, Search, Sheet, Sign, Split, St, Stairs, SwitchSheet, Text, Title } from '../parts.jsx'

export default function Agents({ id }) {
  const { book, view } = useStore(), [v, set] = view('agents', { q: '', state: 'all', level: '' }), wide = useWide()
  if (id === 'new') return <Register />
  const q = v.q.trim().toLowerCase(), hit = a => (v.state === 'all' || a.status === v.state) && (!v.level || levelFor(a) === +v.level) && `${a.name} ${person(book, a.owner)} ${a.purpose}`.toLowerCase().includes(q)
  const list = book.agents.filter(hit), sel = id || (wide ? (list[0] ?? book.agents[0]).id : ''), cur = agentOf(book, sel)
  return <Split id={sel} list={<>
    <div className="row"><h1 {...(!id && { 'data-head': '' })} tabIndex={-1}>Agents</h1><a className="btn" href={to('agents', 'new')}><Icon d={I.plus} size={18} />Register agent</a></div>
    <section className="card list" aria-label="All agents"><div className="tools"><Search label="Search agent or owner" value={v.q} set={x => set({ q: x })} />
      <Chips label="State" value={v.state} set={state => set({ state })} options={[['all', 'All', book.agents.length], ...Object.entries(STATE).map(([k, t]) => [k, t, book.agents.filter(a => a.status === k).length])]} />
      <label className="sort">Step<select value={v.level} onChange={e => set({ level: e.target.value })}><option value="">All steps</option>{LEVEL_SHORT.map((l, n) => <option key={l} value={n + 1}>{l}</option>)}</select></label></div>
      {list.length ? <ul className="rows">{list.map(a => { const c = a.changes.at(-1); return <li key={a.id}><a data-item={a.id} href={to('agents', a.id)} aria-current={a.id === sel ? 'true' : undefined}><Bot a={a} size={38} /><span><b>{a.name}</b><small>{a.owner ? person(book, a.owner) : 'No owner'}</small><small>Changed {dayText(c.at)}</small></span><span className="end"><Sign is={a.status} /><small>{LEVEL_SHORT[levelFor(a) - 1]}</small></span></a></li> })}</ul> : <Empty clear={() => set({ q: '', state: 'all', level: '' })}>No agent matches.</Empty>}</section></>}>
    {cur ? <Agent key={cur.id} a={cur} /> : <><Back href={to('agents')}>All agents</Back><Title>We cannot find this agent</Title><p className="sub">It may have been undone or reset.</p></>}
  </Split>
}

// The one thing to do next for this agent.
function next(book, a) {
  const inc = openIncidents(book, a.id)[0], ask = book.asks.find(x => x.agent === a.id && x.status === 'waiting'), r = openReview(book, a.id)
  if (r) return { head: { check: 'Its evidence is ready to check', add: 'Its evidence is not complete', test: 'It needs a test run', plan: 'It costs more than it returns', decide: 'It is ready for a decision', incident: 'Its incident is still open', other: 'It is waiting for someone else' }[reviewStep(book, r).do], why: `Review ${r.id}: ${reviewWord(book, r).toLowerCase()}. It does no work until someone says Go.`, link: ['Open review', to('reviews', r.id)] }
  if (inc && a.status !== 'stopped') return { head: incidentStep(book, inc).do === 'stop' ? 'An incident is open and it is still running' : 'An incident is open', why: inc.title + '.', link: ['Open incident', to('live', inc.id)] }
  if (a.pausedBy === 'limit') return { head: 'It paused at its spending limit', why: `It has spent ${inr(moneyOf(book, a.id).cost)} of ${inr(a.limit)}. Raise the limit or wait for next month.`, link: ['Look at its money', to('money', a.id)] }
  if (ask) return { head: 'It is waiting for your answer', why: ask.title + '.', link: ['Open request', to('live', ask.id)] }
  if (a.status === 'paused') return { head: 'It is paused', why: a.changes.at(-1).text, run: ['Start again', 'resume'] }
  if (a.status === 'stopped') return { head: 'It is stopped', why: 'It can come back only through a new review.', run: ['Ask for a new review', 'relaunch'] }
  return { head: 'It is working', why: verdict(book, a).text }
}
function Agent({ a }) {
  const { book, act } = useStore(), wide = useWide(), [open, setOpen] = useState(null), close = () => setOpen(null)
  const level = levelFor(a), g = gateOf(a), n = next(book, a), m = moneyOf(book, a.id), run = a.runs.at(-1), t = testState(book, a), r = openReview(book, a.id), v = verdict(book, a), use = limitUse(book, a)
  return <>{!wide && <Back href={to('agents')}>All agents</Back>}
    <header className="head"><Bot a={a} size={64} /><div><Title>{a.name}</Title><p>{a.purpose}</p><p>{a.owner ? `Owner: ${person(book, a.owner)}` : 'It has no owner'}</p></div><Sign is={a.status} /></header>
    <section className="panel" aria-label="What to do next"><h2>{n.head}</h2><p className="why">{n.why}</p>
      <div className="btns">{n.link && <a className="btn" href={n.link[1]}>{n.link[0]}</a>}{n.run && <button className="btn" onClick={() => act(n.run[1], { agent: a.id })}>{n.run[0]}</button>}
        {a.status === 'live' && <button className="btn alt" onClick={() => setOpen('pause')}>Pause</button>}{['live', 'paused'].includes(a.status) && <button className="btn alt" onClick={() => setOpen('stop')}>Stop</button>}</div></section>
    <section className="card may"><div className="row"><h3>What it may do</h3><button className="btn2" onClick={() => setOpen('perms')}>Change</button></div><Stairs compact list={[a]} at={level} /><p className="cap">{level === 4 ? 'It acts alone on money, messages or deletions, and asks a person about the risky ones' : LEVELS[level - 1].text}.</p></section>
    <section className="card"><div className="row"><h3>Controls for this step</h3><span>{g.level.needs.length - g.missing.length} of {g.level.needs.length} in place</span></div>
      <ul className="lines">{g.level.needs.map(c => { const e = a.evidence[c]; return <li key={c}><span>{c}</span>{!g.missing.includes(c) ? <St tone="ok">In place</St> : e?.status === 'waiting' ? <St tone="warn">To check</St> : <St tone="bad">Missing</St>}</li> })}</ul>{r && <a className="textlink" href={to('reviews', r.id)}>Open review {r.id}</a>}</section>
    <section className="card"><div className="row"><h3>Tests</h3>{t === 'pass' ? <St tone="ok">Passed</St> : t === 'none' ? <St tone="warn">Not run</St> : t === 'stale' ? <St tone="warn">Run again</St> : <St tone="bad">Failed</St>}</div><p>{run ? `${run.results.filter(x => x.pass).length} of ${run.results.length} sample cases passed on ${when(run.at)}.` : 'It has not been tried on sample cases.'}</p>{(() => { const last = r ?? book.reviews.filter(x => x.agent === a.id).at(-1); return last && <a className="textlink" href={to('reviews', last.id)}>Read the cases in {last.id}</a> })()}</section>
    <section className="card"><div className="row"><h3>Cost and return this month</h3><Sign is={v.word} /></div><dl className="quad"><div><dt>Cost</dt><dd>{inr(m.cost)}</dd></div><div><dt>Return</dt><dd>{inr(m.value)}</dd></div><div><dt>Lost</dt><dd>{inr(m.lost)}</dd></div><div><dt>Limit</dt><dd>{use.limit ? inr(use.limit) : 'None'}</dd></div></dl><a className="textlink" href={to('money', a.id)}>Open in Money</a></section>
    <History title="Timeline" rows={[...a.changes].reverse()} />
    {(open === 'pause' || open === 'stop') && <SwitchSheet a={a} mode={open} close={close} />}{open === 'perms' && <Perms a={a} close={close} />}</>
}
const ALONE = [['advise', 'It only gives advice', 'A person does the work.'], ['draft', 'It prepares work', 'A person approves each item.'], ['act', 'It acts by itself', 'Nobody checks each item first.']]
const UNDO = [['yes', 'Yes, every action can be undone', 'For example, moving a ticket.'], ['no', 'No, some cannot be undone', 'For example, sending money or a message.']]
const permsOf = (how, undo) => ({ actsAlone: how === 'act', producesWork: how !== 'advise', reversible: undo === 'yes' })
function Perms({ a, close }) {
  const { book } = useStore(), [how, setHow] = useState(a.actsAlone ? 'act' : a.producesWork ? 'draft' : 'advise'), [undo, setUndo] = useState(a.reversible ? 'yes' : 'no'), [reason, setReason] = useState(''), [val, setVal] = useState(null)
  const p = permsOf(how, undo), from = levelFor(a), at = levelFor(p), value = val ?? String(returnAt(a, p)), more = LEVELS[at - 1].needs.filter(c => a.evidence[c]?.status !== 'approved')
  return <Sheet title={`What may ${a.name} do?`} close={close}><ActForm close={() => { close() }} button={from === at ? 'Save change' : 'Move and ask for review'} make={() => ({ type: 'perms', agent: a.id, ...p, value, reason })}>{of => <>
    <Stairs compact list={[{ ...a, ...p }]} at={at} />
    <Radios legend="How does it work?" options={ALONE} value={how} set={setHow} err={of('perms')} />{how === 'act' && <Radios legend="Can its actions be undone?" options={UNDO} value={undo} set={setUndo} />}
    {from !== at && <p className="box">{a.status === 'live' ? 'It stops working until someone else approves it. ' : ''}{more.length ? `This step still needs: ${more.join(', ').toLowerCase()}.` : 'The controls for this step are in place.'}</p>}
    <Rupees label="Expected return a month" value={value} set={setVal} err={of('value')} hint={a.actsAlone && !p.actsAlone ? 'Lowered to 60 percent, because a person now checks every item. Change it if you know better.' : undefined} />
    <Text label="Why are you changing it?" value={reason} set={setReason} err={of('reason')} /></>}</ActForm></Sheet>
}

const STEPS = ['About', 'What it may do', 'Money']
function Register() {
  const { book, act } = useStore(), [at, setAt] = useState(0), [f, setF] = useState({ name: '', kind: 'support', owner: book.me, purpose: '', how: '', undo: '', measure: '', cost: '', value: '', limit: '', reviewer: '' }), [err, setErr] = useState({}), set = k => v => { setF({ ...f, [k]: v }); setErr({}) }
  const p = permsOf(f.how, f.undo), known = f.how && (f.how !== 'act' || f.undo), level = known ? levelFor(p) : null, rev = reviewersFor(book, f), used = book.agents.some(a => a.name.toLowerCase() === f.name.trim().toLowerCase())
  const focus = () => requestAnimationFrame(() => document.querySelector('.guide [aria-invalid=true]')?.focus()), money = (v, min) => v !== '' && +v >= min && +v <= 1e7
  const check = () => at === 0 ? { ...(!f.name.trim() ? { name: 'Give the agent a name.' } : used ? { name: 'Another agent has this name. Choose a different one.' } : {}), ...(!f.purpose.trim() && { purpose: 'Say what it does in one line.' }) }
    : at === 1 ? { ...(!f.how && { how: 'Choose how it works.' }), ...(f.how === 'act' && !f.undo && { undo: 'Choose one. If you are not sure, choose No.' }) }
    : { ...(!f.measure.trim() && { measure: 'Say how you will know that it works.' }), ...(!money(f.cost, 1) && { cost: 'Enter a cost from ₹1.' }), ...(!money(f.value, 0) && { value: 'Enter a return. Use 0 if there is none.' }), ...(!money(f.limit, 1) && { limit: 'Enter a limit from ₹1.' }) }
  const send = e => {
    e.preventDefault(); const bad = check(); if (Object.keys(bad).length) { setErr(bad); return focus() }
    if (at < 2) { setAt(at + 1); scrollTo(0, 0); return requestAnimationFrame(() => document.querySelector('.guide [data-head]')?.focus()) }
    const id = `R-${String(book.seq.R + 1).padStart(2, '0')}`; act('register', { ...f, ...p, reviewer: rev.some(x => x.id === f.reviewer) ? f.reviewer : rev[0].id }); go('delivery', 'reviews', id)
  }
  return <div className="guide"><Back href={to('agents')}>All agents</Back><h1 data-head tabIndex={-1}>{['Register an agent', 'What may it do?', 'How will you know it is worth it?'][at]}</h1>
    <ol className="crumbs" aria-label="Progress">{STEPS.map((s, n) => <li key={s} aria-current={n === at ? 'step' : undefined} className={n < at ? 'done' : ''}>{n + 1}. {s}</li>)}</ol>
    <form className="card" noValidate onSubmit={send}>
      {at === 0 && <><Text label="Name" value={f.name} set={set('name')} err={err.name} maxLength={40} hint="For example, Voucher agent" /><Text label="What does it do?" value={f.purpose} set={set('purpose')} err={err.purpose} maxLength={120} hint="One line, in plain words" /><Field label="Kind of work" hint="Decides which sample cases it is tested on">{a => <select {...a} value={f.kind} onChange={e => set('kind')(e.target.value)}>{Object.entries(KINDS).map(([k, x]) => <option key={k} value={k}>{x.name}: {x.hint.toLowerCase()}</option>)}</select>}</Field><Person label="Who answers for it?" value={f.owner} set={set('owner')} list={book.people} hint="The owner cannot approve the launch" /></>}
      {at === 1 && <><Radios legend="How does it work?" options={ALONE} value={f.how} set={set('how')} err={err.how} />{f.how === 'act' && <Radios legend="Can its actions be undone?" options={UNDO} value={f.undo} set={set('undo')} err={err.undo} />}
        <div aria-live="polite">{level ? <><Stairs compact list={[{ id: 'x', look: 10 + ((book.agents.length - 10) % 3), status: 'review', ...p }]} at={level} /><p className="box"><b>Step {level} of 4: {LEVEL_SHORT[level - 1]}.</b> It needs {count(LEVELS[level - 1].needs.length, 'control')} before launch: {LEVELS[level - 1].needs.join(', ').toLowerCase()}.</p></> : <p className="hint">Your answers place it on one of four steps.</p>}</div></>}
      {at === 2 && <><Area label="How will you know it works?" value={f.measure} set={set('measure')} err={err.measure} rows={2} hint="One number, for example: share of complaints closed in a day" /><div className="two"><Rupees label="Expected cost a month" value={f.cost} set={set('cost')} err={err.cost} /><Rupees label="Expected return a month" value={f.value} set={set('value')} err={err.value} hint="Time saved or sales, in rupees" /></div><Rupees label="Spending limit a month" value={f.limit} set={set('limit')} err={err.limit} hint="It pauses by itself at this amount" /><Person label="Who should review it?" value={rev.some(x => x.id === f.reviewer) ? f.reviewer : rev[0].id} set={set('reviewer')} list={rev} hint="Someone who does not own it" /></>}
      <div className="btns"><button className="btn">{at < 2 ? 'Continue' : 'Register agent'}</button>{at > 0 && <button type="button" className="btn2" onClick={() => { setErr({}); setAt(at - 1) }}>Back</button>}</div></form></div>
}

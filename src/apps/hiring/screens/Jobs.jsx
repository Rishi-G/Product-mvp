import { useEffect, useRef, useState } from 'react'
import { count } from '../../../shared/ui.jsx'
import { STAGE, checkText, lakh, plural, readRole, refuse, roles, shortDate } from '../logic.js'
import { to, useStore, useWide } from '../store.jsx'
import { Back, Dots, Empty, Field, Icon, Search, Split, St, Title } from '../parts.jsx'

const State = ({ r }) => (r.filled ? <St tone="ok">Filled</St> : r.risk ? <St tone="bad">At risk</St> : <St tone="go">On track</St>)
const left = r => (r.left < 0 ? `${plural(-r.left, 'day')} late` : `${plural(r.left, 'day')} left`)
export const WEIGHT = ['', '1, nice to have', '2, useful', '3, important', '4, very important', '5, essential']

function Marked({ text, flags }) {
  const out = []; let at = 0
  flags.forEach((f, i) => { out.push(text.slice(at, f.at), <mark key={i}>{f.word}</mark>); at = f.at + f.word.length })
  return <p className="jobtext">{out}{text.slice(at)}</p>
}
export const Flags = ({ flags, swap }) => <ul className="flags">{flags.map((f, i) => <li key={i + f.word}><div><b>{f.word}</b> <St tone={f.kind === 'bias' ? 'bad' : 'warn'}>{f.kind === 'bias' ? 'May put people off' : 'Vague'}</St><p>{f.why} {f.fix}{f.swap ? `, for example "${f.swap}"` : ''}.</p></div>{swap && f.swap && <button type="button" className="quiet" onClick={() => swap(f)}>Use "{f.swap}"</button>}</li>)}</ul>

function Role({ r }) {
  const { open, view } = useStore(), [, setC] = view('cands')
  return <>
    <Back href={to('jobs')}>All jobs</Back>
    <div className="head"><div><Title>{r.title}</Title><p className="sub">{[r.team, r.place].filter(Boolean).join('. ')}</p></div><State r={r} /></div>
    {r.risk && <p className="alert">{r.risk}. {r.waiting ? <a href={to('candidates', 'stages')} onClick={() => setC({ role: r.id, source: '', q: '', us: true })}>{count(r.waiting, 'person is', 'people are')} waiting on you</a> : 'Add people, or change the date.'}</p>}
    <div className="btns tight">{r.total ? <a className="btn" href={to('candidates', 'board-' + r.id)}>Open proof board</a> : <button className="btn" onClick={() => open({ kind: 'add', role: r.id })}>Add candidate</button>}{r.total > 0 && <button className="btn2" onClick={() => open({ kind: 'add', role: r.id })}>Add candidate</button>}<a className="btn2" href={to('jobs', 'edit-' + r.id)}>Edit role</a></div>
    <section className="card"><h2>{count(r.total, 'person', 'people')}</h2><ul className="counts">{r.counts.map(c => <li key={c.stage} className={c.n ? '' : 'zero'}><a href={to('candidates', 'stages')} onClick={() => setC({ role: r.id, source: '', q: '', us: false })}><b>{c.n}</b><span>{STAGE[c.stage]}</span></a></li>)}</ul></section>
    <section className="card"><dl className="facts"><div><dt>Openings</dt><dd>{r.hired} of {r.openings} filled</dd></div><div><dt>Fill by</dt><dd>{shortDate(r.fillBy)}, {left(r)}</dd></div><div><dt>Pay a year</dt><dd>{lakh(r.pay[0])} to {lakh(r.pay[1])}</dd></div><div><dt>Opened</dt><dd>{shortDate(r.opened)}</dd></div></dl></section>
    <section className="card"><h2>How much each skill matters</h2><ul className="skills">{r.skills.map(s => <li key={s.name}><span>{s.name}</span><Dots n={s.weight} label={`${s.weight} of 5`} /></li>)}</ul></section>
    <section className="card"><h2>Job text</h2>{r.text ? <Marked text={r.text} flags={r.flags} /> : <p className="none-yet">No text yet.</p>}{r.flags.length > 0 && <><h2 className="gap">{count(r.flags.length, 'word')} to look at again</h2><Flags flags={r.flags} /></>}{r.text && !r.flags.length && <p className="allgood">{Icon.tick} The word check found nothing.</p>}<p className="hint">This checks a short word list. It can miss things, so ask someone else to read it too.</p></section></>
}
const blank = book => ({ title: '', team: '', place: '', openings: '1', fillBy: '', lo: '', hi: '', text: '', skills: [{ k: 1, name: '', weight: 3 }, { k: 2, name: '', weight: 3 }], n: 3 })
const fromRole = r => ({ title: r.title, team: r.team, place: r.place, openings: String(r.openings), fillBy: r.fillBy, lo: String(r.pay[0]), hi: String(r.pay[1]), text: r.text, skills: r.skills.map((s, i) => ({ ...s, was: s.name, k: i })), n: r.skills.length })
function Editor({ r }) {
  const { book, act, view } = useStore(), [d, setD] = view('draft-' + (r?.id ?? 'new'), r ? fromRole(r) : blank(book)), [err, setErr] = useState(null), form = useRef(null)
  const set = p => { setErr(null); setD(p) }, of = f => (err?.field === f ? err.text : undefined), text = k => e => set({ [k]: e.target.value }), num = k => e => set({ [k]: e.target.value.replace(/[^\d.]/g, '') }), skill = (k, p) => set({ skills: d.skills.map(s => (s.k === k ? { ...s, ...p } : s)) }), flags = checkText(d.text)
  const back = r ? to('jobs', r.id) : to('jobs')
  const save = e => {
    e.preventDefault(); const a = { type: 'saveRole', id: r?.id, title: d.title, team: d.team, place: d.place, openings: +d.openings, fillBy: d.fillBy, pay: [+d.lo, +d.hi], text: d.text, skills: d.skills.map(({ name, weight, was }) => ({ name, weight, was })) }, bad = refuse(book, a)
    if (bad) { setErr(bad); requestAnimationFrame(() => form.current.querySelector('[aria-invalid=true]')?.focus()); return }
    act('saveRole', a); setD(null); location.hash = r ? to('jobs', r.id) : to('jobs', 'last')
  }
  const add = () => { const k = Date.now(); set({ skills: [...d.skills, { k, name: '', weight: 2 }] }); requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById('skill-' + k)?.focus())) }
  return <>
    <Back href={back}>{r ? 'Back without saving' : 'All jobs'}</Back><Title>{r ? `Edit ${r.title}` : 'New role'}</Title>
    <form ref={form} className="editor" noValidate onSubmit={save}>
      <section className="card"><Field label="Job title" err={of('title')}>{f => <input {...f} type="text" value={d.title} onChange={text('title')} />}</Field>
        <div className="two"><Field label="Team">{f => <input {...f} type="text" value={d.team} onChange={text('team')} />}</Field><Field label="Place">{f => <input {...f} type="text" value={d.place} onChange={text('place')} />}</Field><Field label="Openings" err={of('openings')}>{f => <input {...f} type="text" inputMode="numeric" value={d.openings} onChange={num('openings')} />}</Field><Field label="Fill by" err={of('fillBy')}>{f => <input {...f} type="date" value={d.fillBy} onChange={text('fillBy')} />}</Field>
          <Field label="Lowest pay, lakh a year" err={of('pay')}>{f => <input {...f} type="text" inputMode="decimal" value={d.lo} onChange={num('lo')} />}</Field><Field label="Highest pay, lakh a year">{f => <input {...f} type="text" inputMode="decimal" value={d.hi} onChange={num('hi')} />}</Field></div></section>
      <section className="card"><h2>Skills to look for</h2><p className="hint first">These become the rows of the proof board. Three to six work best.</p>
        <ul className="skilledit">{d.skills.map((s, i) => <li key={s.k}><input id={'skill-' + s.k} type="text" aria-label={`Skill ${i + 1}`} placeholder="Skill" value={s.name} aria-invalid={of('skills') ? true : undefined} onChange={e => skill(s.k, { name: e.target.value })} /><select aria-label={`How much skill ${i + 1} matters`} value={s.weight} onChange={e => skill(s.k, { weight: +e.target.value })}>{[1, 2, 3, 4, 5].map(w => <option key={w} value={w}>{WEIGHT[w]}</option>)}</select><button type="button" className="icon" aria-label={`Remove skill ${s.name || i + 1}`} onClick={() => { set({ skills: d.skills.filter(x => x.k !== s.k) }); document.getElementById('add-skill').focus() }}>{Icon.close}</button></li>)}</ul>
        {of('skills') && <p className="err">{of('skills')}</p>}<button type="button" id="add-skill" className="btn2" disabled={d.skills.length >= 8} onClick={add}>{Icon.plus}Add skill</button></section>
      <section className="card"><Field label="Job text">{f => <textarea {...f} rows={8} value={d.text} onChange={text('text')} />}</Field>
        <div role="status">{flags.length > 0 && <h2 className="gap">{count(flags.length, 'word')} to look at again</h2>}{d.text && !flags.length && <p className="allgood">{Icon.tick} The word check found nothing.</p>}</div>
        {flags.length > 0 && <Flags flags={flags} swap={f => set({ text: d.text.slice(0, f.at) + f.swap + d.text.slice(f.at + f.word.length) })} />}<p className="hint">This checks a short word list. It can miss things. You can save with words still marked.</p></section>
      <div className="btns"><button className="btn">{r ? 'Save role' : 'Open role'}</button><a className="btn2" href={back} onClick={() => setD(null)}>Cancel</a></div>
    </form></>
}
export default function Jobs({ id }) {
  const { book, view } = useStore(), wide = useWide(), [v, set] = view('jobs', { q: '' }), all = roles(book), list = all.filter(r => `${r.title} ${r.team} ${r.place}`.toLowerCase().includes(v.q.toLowerCase().trim()))
  const editing = id.startsWith('edit-') ? id.slice(5) : null, cur = all.find(r => r.id === (editing ?? (id === 'last' ? all.at(-1).id : id))) ?? (wide && id !== 'new' ? list[0] : null)
  useEffect(() => { if (id === 'last') location.replace(to('jobs', all.at(-1).id)) }, [id]) // a new role gets its real address
  const rows = <><div className="head"><h1 data-head={id ? undefined : true} tabIndex={-1}>{count(all.filter(r => !r.filled).length, 'open role')}</h1><a className="btn" href={to('jobs', 'new')}>{Icon.plus}New role</a></div>
    <div className="card list"><Search label="Search jobs" value={v.q} set={q => set({ q })} />
      {list.length ? <ul className="rows">{list.map(r => <li key={r.id}><a data-item={r.id} href={to('jobs', r.id)} aria-current={cur?.id === r.id ? 'true' : undefined}><span><b>{r.title}</b><small>{count(r.total, 'person', 'people')}, {r.waiting} waiting on us</small></span><span className="end"><State r={r} /><small>{r.filled ? `${r.hired} hired` : left(r)}</small></span></a></li>)}</ul> : <Empty clear={() => set({ q: '' })}>No job matches "{v.q}".</Empty>}</div></>
  return <Split id={id} list={rows}>{id === 'new' ? <Editor key="new" /> : editing && cur ? <Editor key={cur.id} r={cur} /> : cur ? <Role r={readRole(book, cur)} /> : <><Back href={to('jobs')}>All jobs</Back><Title>Not found</Title><p className="sub">This job is not on the list any more.</p></>}</Split>
}

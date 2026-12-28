import { useRef, useState } from 'react'
import { inr } from '../../../shared/ui.jsx'
import { go } from '../../../shared/Shell.jsx'
import { INSURERS, ROOMS, TREATMENTS, eligibility, estimateSplit, register, when } from '../logic.js'
import { POLICIES } from '../data.js'
import { to, useStore, useWide } from '../store.jsx'
import { Back, Bed, Checks, Chips, Empty, Field, Head, Icon, Lost, Money, Search, Split, St, Title } from '../parts.jsx'
import { Expect, Next, Papers } from '../claim.jsx'

const SHOW = { new: ['Before treatment', v => v.stage === 'preauth'], in: ['In hospital', v => v.admittedAt != null && v.leftAt == null && !v.cash], all: ['All', () => true] }
export default function Admissions({ id }) {
  const { list, view } = useStore(), [f, set] = view('admissions', { q: '', show: 'new' }), wide = useWide(), q = f.q.trim().toLowerCase()
  const rows = list.filter(v => SHOW[f.show][1](v) && `${v.patient} ${v.id} ${v.policy.no} ${v.treat}`.toLowerCase().includes(q)), sel = id || (wide ? rows[0]?.id ?? 'new' : ''), cur = list.find(v => v.id === sel)
  return <Split id={sel} list={<>
    <div className="bar"><h1 {...(!id && { 'data-head': '' })} tabIndex={-1}>Admissions</h1><a className="btn" href={to('admissions', 'new')}>{Icon.plus}Register patient</a></div>
    <section className="card list"><div className="tools"><Search label="Search patient or policy" value={f.q} set={q => set({ q })} /><Chips label="Show patients" value={f.show} set={show => set({ show })} options={Object.entries(SHOW).map(([k, [n, t]]) => [k, n, list.filter(t).length])} /></div>
      {rows.length ? <ul className="rows">{rows.map(v => <li key={v.id}><a data-item={v.id} href={to('admissions', v.id)} aria-current={v.id === sel ? 'true' : undefined}><Bed v={v} size={52} /><span className="grow"><b>{v.patient}</b><small>{v.treat}, {v.insurerName}</small></span><St tone={v.next.tone}>{v.next.word}</St></a></li>)}</ul> : <Empty clear={() => set({ q: '', show: 'all' })}>{f.q ? 'No patient matches.' : 'No one is waiting for pre-approval.'}</Empty>}</section></>}>
    {sel === 'new' ? <Register /> : cur ? <Admission v={cur} key={cur.id} /> : <Lost id={id} back={to('admissions')} name="All patients" />}
  </Split>
}
function Admission({ v }) {
  const wide = useWide(), sent = v.stage !== 'preauth' || v.req || v.dispute
  return <>{!wide && <Back href={to('admissions')}>All patients</Back>}<Head v={v}>{v.treat}, {v.id}. Registered {when(v.createdAt, v.now)}</Head>
    <Next v={v}>{sent && <a className={'btn alt'} href={to('claims', v.id)}>Open claim</a>}</Next>
    {v.stage === 'preauth' && <Papers v={v} />}
    <section className="card"><h3>Is the patient covered?</h3><p className="hint">{v.insurerName}, policy {v.policy.no}. {v.room} at {inr(v.rate)} a day.</p><Checks list={eligibility(v.policy, v, v.createdAt)} /><Expect v={v} /></section></>
}

const EMPTY = { insurer: 'tarangini', number: '', policy: null, patient: '', treat: '', room: '', days: '', estimate: '' }
function Register() {
  const { state, act, view } = useStore(), wide = useWide(), [f, set] = view('register', EMPTY), [err, setErr] = useState(null), form = useRef(null), p = f.policy
  const put = x => { setErr(null); set(x) }, at = n => (err?.field === n ? err.text : null), fail = e => { setErr(e); requestAnimationFrame(() => form.current?.querySelector('[aria-invalid=true]')?.focus()) }
  const look = (insurer = f.insurer, number = f.number) => { const hit = POLICIES.find(x => x.no === number.trim().toUpperCase() && x.insurer === insurer); if (hit) put({ insurer, number: hit.no, policy: hit, patient: hit.holder }); else { set({ insurer, number, policy: null }); fail({ field: 'number', text: number.trim() ? `${INSURERS[insurer].name} has no policy with this number. Use a sample below.` : 'Enter the policy number from the card.' }) } }
  const facts = { ...f, treat: f.treat, rate: ROOMS[f.room], days: +f.days, estimate: +f.estimate }, full = p && f.room && facts.days && facts.estimate > facts.rate * facts.days, e = full && estimateSplit({ ...facts, policy: p })
  const save = ev => { ev.preventDefault(); if (!p) return look(); const a = { ...f, days: +f.days, estimate: +f.estimate }; try { const c = register(state, a); act('register', a); set(null); go('health', 'admissions', c.id) } catch (x) { if (!x.desk) throw x; fail({ field: x.field, text: x.message }) } }
  return <>{!wide && <Back href={to('admissions')}>All patients</Back>}<Title>Register a patient</Title>
    <form ref={form} noValidate onSubmit={save} className="reg"><section className="card"><h2>1. Check the policy</h2>
      <div className="two"><Field label="Insurer">{a => <select {...a} value={f.insurer} onChange={x => put({ insurer: x.target.value, policy: null })}>{Object.entries(INSURERS).map(([k, i]) => <option key={k} value={k}>{i.name}</option>)}</select>}</Field>
        <Field label="Policy number" err={at('number')}>{a => <input {...a} autoComplete="off" autoCapitalize="characters" spellCheck="false" value={f.number} onChange={x => put({ number: x.target.value, policy: null })} />}</Field></div>
      {!p && <div className="btns"><button type="button" className="btn" onClick={() => look()}>Check policy</button></div>}
      {!p && <div className="samples"><p className="hint">The insurer lookup is simulated. Sample policies:</p>{POLICIES.map(x => <button type="button" key={x.no} onClick={() => look(x.insurer, x.no)}><b>{x.no}</b><span>{x.holder}, {x.tag}</span></button>)}</div>}
      {p && <Checks list={eligibility(p, facts, state.now)} />}</section>
      {p && <section className="card"><h2>2. Plan the stay</h2>
        <Field label="Patient" err={at('patient')}>{a => <input {...a} autoComplete="off" value={f.patient} onChange={x => put({ patient: x.target.value })} />}</Field>
        <Field label="Planned treatment" err={at('treat')}>{a => <select {...a} value={f.treat} onChange={x => { const t = TREATMENTS[x.target.value]; put({ treat: x.target.value, ...(t && { days: String(t.days), estimate: String(t.estimate) }) }) }}><option value="">Choose</option>{Object.keys(TREATMENTS).map(t => <option key={t}>{t}</option>)}</select>}</Field>
        <Field label="Room" err={at('room')} hint={f.room && ROOMS[f.room] > p.cap ? `${inr(ROOMS[f.room] - p.cap)} a day above the policy limit` : undefined}>{a => <select {...a} value={f.room} onChange={x => put({ room: x.target.value })}><option value="">Choose</option>{Object.entries(ROOMS).map(([k, r]) => <option key={k} value={k}>{k}, {inr(r)} a day</option>)}</select>}</Field>
        <div className="two"><Field label="Days in hospital" err={at('days')}>{a => <Money {...a} value={f.days} onChange={days => put({ days })} />}</Field><Field label="Cost estimate, ₹" err={at('estimate')}>{a => <Money {...a} value={f.estimate} onChange={estimate => put({ estimate })} />}</Field></div>
        {e && <dl className="pair"><div><dt>Ask the insurer for</dt><dd>{inr(e.ask)}</dd></div><div><dt>Family pays about</dt><dd>{inr(e.patient)}</dd></div></dl>}
        <div className="btns"><button className="btn">Register patient</button><button type="button" className="btn2" onClick={() => { setErr(null); set(null) }}>Start again</button></div></section>}
    </form></>
}

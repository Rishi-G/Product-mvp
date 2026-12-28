import { useState } from 'react'
import { count, date, inr } from '../../../shared/ui.jsx'
import { CAUSES, caseState, cases, causeCost, dayOf, heldUp, iso, letter, refuse, when } from '../logic.js'
import { to, useStore, useWide } from '../store.jsx'
import { Back, Bed, Chips, Empty, Field, Head, History, Lost, Paper, Pick, Search, Split, St } from '../parts.jsx'
import { Next } from '../claim.jsx'

const WORD = { open: ['bad', 'To decide'], sent: ['wait', 'Appeal sent'], won: ['ok', 'Won back'], lost: ['off', 'Lost'] }, KIND = { preauth: 'Pre-approval refused', final: 'Final bill refused', short: 'Paid short' }
export default function Rejections({ id }) {
  const { state, list, view } = useStore(), [f, set] = view('rejections', { q: '', show: '', cause: '' }), wide = useWide(), all = cases(list).sort((a, b) => !!a.dispute.result - !!b.dispute.result || !!a.dispute.appeal - !!b.dispute.appeal || a.dispute.deadline - b.dispute.deadline), q = f.q.trim().toLowerCase()
  const rows = all.filter(v => (!f.show || caseState(v.dispute) === f.show) && (!f.cause || v.dispute.cause === f.cause) && `${v.patient} ${v.id} ${v.insurerName}`.toLowerCase().includes(q)), sel = id || (wide ? all[0]?.id : ''), cur = all.find(v => v.id === sel)
  const open = heldUp(list).by.dispute, cost = causeCost(list), max = cost[0]?.total ?? 1, pre = all.filter(v => v.dispute.kind === 'preauth' && !v.dispute.result).length
  return <Split id={sel} list={<>
    <h1 {...(!id && { 'data-head': '' })} tabIndex={-1}>{open ? `${inr(open)} to win back` : 'Nothing to win back'}</h1>
    {pre > 0 && <p className="sub">Plus {count(pre, 'request')} refused before treatment, with no bill yet.</p>}
    <section className="card"><h2>{cost[0] ? `${cost[0].name} costs us most` : 'No money refused yet'}</h2><ul className="cost">{cost.map(r => <li key={r.cause}><p><span>{r.name}</span><b>{inr(r.total)}</b></p><div className="parts" aria-hidden="true" style={{ width: Math.max(4, (100 * r.total) / max) + '%' }}>{['open', 'won', 'lost'].map(k => r[k] > 0 && <i key={k} className={k} style={{ flexGrow: r[k] }} />)}</div><small>{[r.open && `${inr(r.open)} open`, r.won && `${inr(r.won)} won back`, r.lost && `${inr(r.lost)} lost`].filter(Boolean).join(', ')}</small></li>)}</ul></section>
    <section className="card list"><div className="tools"><Search label="Search cases" value={f.q} set={q => set({ q })} /><Chips label="Show cases" value={f.show} set={show => set({ show })} options={[['', 'All', all.length], ...Object.entries(WORD).map(([k, [, n]]) => [k, n, all.filter(v => caseState(v.dispute) === k).length])]} /><div className="picks"><Pick label="Reason" value={f.cause} set={cause => set({ cause })} options={[['', 'All reasons'], ...Object.entries(CAUSES).map(([k, c]) => [k, c.name])]} /></div></div>
      {rows.length ? <ul className="rows">{rows.map(v => { const d = v.dispute, s = caseState(d), days = dayOf(d.deadline) - dayOf(state.now); return <li key={v.id}><a data-item={v.id} href={to('rejections', v.id)} aria-current={v.id === sel ? 'true' : undefined}><Bed v={v} size={52} /><span className="grow"><b>{v.patient}</b><small>{CAUSES[d.cause].name}{s === 'open' ? `, ${count(days, 'day')} left` : ''}</small></span><span className="end"><b>{inr(d.amount)}</b><St tone={WORD[s][0]}>{WORD[s][1]}</St></span></a></li> })}</ul> : <Empty clear={() => set({ q: '', show: '', cause: '' })}>No case matches.</Empty>}</section></>}>
    {cur ? <Case v={cur} key={cur.id} /> : <Lost id={id} back={to('rejections')} name="All cases" />}
  </Split>
}
function Case({ v }) {
  const { state, act, view, open } = useStore(), wide = useWide(), d = v.dispute, s = caseState(d), c = CAUSES[d.cause], [f, set] = view('appeal-' + v.id, { text: letter(v, state.now), papers: [] }), [err, setErr] = useState(null), days = dayOf(d.deadline) - dayOf(state.now)
  const send = () => { const a = { type: 'appeal', id: v.id, ...f }, bad = refuse(state, a); if (bad) { setErr({ text: bad[0], field: bad[1] }); requestAnimationFrame(() => document.querySelector(bad[1] === 'text' ? '.appeal textarea' : '.appeal .paper')?.focus()) } else act('appeal', a) }
  const tap = p => { setErr(null); set({ papers: f.papers.includes(p) ? f.papers.filter(x => x !== p) : [...f.papers, p] }) }, extra = v.docs.filter(p => ['Discharge summary', 'Doctor note'].includes(p) && p !== d.paper).slice(-2)
  return <>{!wide && <Back href={to('rejections')}>All cases</Back>}<Head v={v} right={<p className="sum">{inr(d.amount)}<St tone={WORD[s][0]}>{WORD[s][1]}</St></p>}>{KIND[d.kind]}, {v.insurerName}. <a href={to('claims', v.id)}>Open claim {v.id}</a></Head>
    <section className="card"><h2>What the insurer says</h2><blockquote>{d.text}</blockquote><dl className="pair"><div><dt>Refused on</dt><dd>{date(iso(d.at))}</dd></div><div><dt>Appeal by</dt><dd>{date(iso(d.deadline))}</dd></div>{s === 'open' && <div className={days < 4 ? 'bad' : ''}><dt>Time left</dt><dd>{days > 0 ? count(days, 'day') : 'Today'}</dd></div>}</dl></section>
    {s === 'open' && <section className="card appeal"><h3>{c.weak ? 'This appeal is likely to fail' : 'This is worth an appeal'}</h3><p className="hint">{c.weak ? 'The policy wording supports the insurer. Appeal only if you have new proof.' : `The ${d.paper[0].toLowerCase() + d.paper.slice(1)} answers this reason.`}</p>
      <h4>Proof</h4><ul className="papers">{[d.paper, ...extra].map(p => <Paper key={p} name={p} on={f.papers.includes(p)} optional={p !== d.paper} tap={() => tap(p)} />)}</ul>{err?.field === 'paper' && <p className="err" role="alert">{err.text}</p>}
      <Field label="Letter to the insurer" err={err?.field === 'text' ? err.text : null} hint="Written from the claim. Change anything you like.">{p => <textarea {...p} rows={wide ? 12 : 14} value={f.text} onChange={e => { setErr(null); set({ text: e.target.value }) }} />}</Field>
      <div className="btns"><button className="btn" onClick={send}>Send appeal</button><button className="btn2" onClick={() => open({ kind: 'accept', id: v.id })}>{d.kind === 'preauth' ? 'Treat as paying patient' : 'Accept the loss'}</button></div></section>}
    {s !== 'open' && <Next v={v} />}
    {d.appeal && <section className="card"><h3>Appeal sent {when(d.appeal.at, state.now)}</h3><p className="hint">Proof: {d.appeal.papers.join(', ')}</p><details className="fold-it"><summary>Read the letter</summary><p className="letter">{d.appeal.text}</p></details></section>}
    <History v={v} /></>
}

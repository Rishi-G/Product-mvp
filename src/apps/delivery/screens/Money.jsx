import { useState } from 'react'
import { inr } from '../../../shared/ui.jsx'
import { LEVEL_SHORT, STATE, agentOf, alerts, csv, levelFor, limitUse, openIncidents, monthEnd, monthOf, moneyOf, person, totals, verdict } from '../logic.js'
import { to, useStore, useWide } from '../store.jsx'
import { ActForm, Back, Bars, Bot, Chips, Empty, I, Icon, Meter, Rupees, Sheet, Sign, Split, SwitchSheet, Text, Title } from '../parts.jsx'

const signed = n => (n < 0 ? '-' : '') + inr(Math.abs(n)), MONTH = { '2026-12': 'December', '2027-01': 'January' }
function download(book) {
  const url = URL.createObjectURL(new Blob(['\ufeff' + csv(book)], { type: 'text/csv;charset=utf-8' })), a = document.createElement('a')
  a.href = url; a.download = `agentgate-${monthOf(book.clock)}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export default function Money({ id }) {
  const { book, view } = useStore(), [v, set] = view('money', { word: 'all' }), wide = useWide(), t = totals(book), rows = t.rows.map(r => ({ ...r, v: verdict(book, r.a) })).sort((a, b) => b.cost - a.cost), max = Math.max(...rows.flatMap(r => [r.cost, r.value]), 1)
  const list = rows.filter(r => v.word === 'all' || r.v.word === v.word), sel = id || (wide ? (alerts(book)[0]?.a.id ?? rows[0].a.id) : ''), cur = agentOf(book, sel)
  return <Split id={sel} list={<>
    <div className="row"><h1 {...(!id && { 'data-head': '' })} tabIndex={-1}>{t.net >= 0 ? `Agents returned ${inr(t.net)} more than they cost` : `Agents cost ${inr(-t.net)} more than they returned`}</h1></div>
    <section className="card"><div className="row"><h2>{MONTH[monthOf(book.clock)] ?? 'This month'} so far</h2><button className="btn2" onClick={() => download(book)}><Icon d={I.down} size={18} />CSV</button></div>
      <dl className="quad"><div><dt>Cost</dt><dd>{inr(t.cost)}</dd></div><div><dt>Return</dt><dd>{inr(t.value)}</dd></div><div><dt>Lost to mistakes</dt><dd>{inr(t.lost)}</dd></div><div><dt>Net</dt><dd>{signed(t.net)}</dd></div></dl>
      <Meter share={t.cost / t.budget} label={`${Math.round((100 * t.cost) / t.budget)}% of the budget is spent`} /><p className="hint">{inr(t.left)} of the {inr(t.budget)} budget is left. On course for {inr(t.course)} by {monthEnd(book.clock)}{t.course > t.budget ? ', which is over budget' : ''}.</p></section>
    {alerts(book).map(x => <a key={x.a.id} className="alert" href={to('money', x.a.id)}><b>{x.a.pausedBy === 'limit' ? `${x.a.name} paused at its limit` : `${x.a.name} has used ${Math.floor(x.share * 100)}% of its limit`}</b><span>{inr(x.cost)} of {inr(x.limit)}</span></a>)}
    <section className="card list"><div className="tools"><h2>Keep, fix or stop</h2><Chips label="Advice" value={v.word} set={word => set({ word })} options={['all', 'Keep', 'Fix', 'Stop', 'No data'].map(w => [w, w === 'all' ? 'All' : w, w === 'all' ? rows.length : rows.filter(r => r.v.word === w).length])} /><p className="legend"><i className="c" />Cost<i className="v" />Return</p></div>
      {list.length ? <ul className="rows money">{list.map(r => <li key={r.a.id}><a data-item={r.a.id} href={to('money', r.a.id)} aria-current={r.a.id === sel ? 'true' : undefined}><span><b>{r.a.name}</b><Bars cost={r.cost} value={r.value} max={max} /><small>{inr(r.cost)} cost, {inr(r.value)} return</small></span><span className="end"><Sign is={r.v.word} /><b className={r.net < 0 ? 'minus' : ''}>{signed(r.net)}</b></span></a></li>)}</ul> : <Empty clear={() => set({ word: 'all' })}>No agent has this advice now.</Empty>}
      {v.word === 'all' && <p className="total"><span>All {rows.length} agents, net</span><b>{signed(t.net)}</b></p>}</section></>}>
    {cur ? <One key={cur.id} a={cur} /> : <><Back href={to('money')}>All agents</Back><Title>We cannot find this agent</Title></>}
  </Split>
}
function One({ a }) {
  const { book, act } = useStore(), wide = useWide(), [open, setOpen] = useState(null), close = () => setOpen(null), m = moneyOf(book, a.id), v = verdict(book, a), use = limitUse(book, a), run = ['live', 'paused'].includes(a.status), inc = openIncidents(book, a.id)[0]
  return <>{!wide && <Back href={to('money')}>All agents</Back>}
    <header className="head"><Bot a={a} size={64} /><div><Title>{a.name}</Title><p>{STATE[a.status]}. Step {levelFor(a)}: {LEVEL_SHORT[levelFor(a) - 1]}. Owner: {person(book, a.owner)}</p></div><Sign is={v.word} /></header>
    <section className="panel"><h2>{{ Keep: 'Keep it', Fix: 'Fix it', Stop: 'Stop it, or make it cheaper', 'No data': 'Nothing to judge yet' }[v.word]}</h2><p className="why">{v.text}</p><div className="btns">{v.word === 'Stop' && run ? <><button className="btn" onClick={() => setOpen('stop')}>Stop it</button><button className="btn alt" onClick={() => setOpen('plan')}>Change the plan</button></> : <>{inc && <a className="btn" href={to('live', inc.id)}>Open incident</a>}<button className={'btn' + (!inc && (use.near || v.word === 'Fix') ? '' : ' alt')} onClick={() => setOpen('plan')}>{use.near ? 'Change the limit' : 'Change the plan'}</button></>}<a className="btn alt" href={to('agents', a.id)}>Open agent</a></div></section>
    <section className="card"><h3>This month</h3><ul className="lines sum"><li><span>Return</span><b>{inr(m.value)}</b></li><li><span>Cost</span><b>-{inr(m.cost)}</b></li><li><span>Lost to mistakes</span><b>-{inr(m.lost)}</b></li><li className="last"><span>Net</span><b>{signed(m.net)}</b></li></ul><p className="hint">{m.n.toLocaleString('en-IN')} items handled. Return is the owner's estimate of time saved and sales.</p></section>
    <section className="card"><div className="row"><h3>Spending limit</h3><b>{use.limit ? `${Math.floor(use.share * 100)}% used` : 'None'}</b></div>{use.limit ? <><Meter share={use.share} label={`${Math.floor(use.share * 100)}% of the limit is used`} /><p className="hint">{inr(use.cost)} of {inr(use.limit)}. {a.pausedBy === 'limit' ? 'It paused by itself. Raise the limit and it starts again.' : 'You get a warning at 80%, and it pauses by itself before 100%.'}</p></> : <p className="hint">Nothing stops it from spending more. Set a limit under Change the plan.</p>}</section>
    <section className="card"><h3>Plan for a full month</h3><dl className="quad"><div><dt>Cost</dt><dd>{inr(a.monthlyCost)}</dd></div><div><dt>Return</dt><dd>{inr(a.monthlyValue)}</dd></div></dl></section>
    {open === 'plan' && <PlanSheet a={a} close={close} />}{open === 'stop' && <SwitchSheet a={a} mode="stop" close={close} />}</>
}
export function PlanSheet({ a, close }) {
  const [f, setF] = useState({ cost: String(a.monthlyCost), value: String(a.monthlyValue), limit: String(a.limit ?? ''), reason: '' }), set = k => v => setF({ ...f, [k]: v })
  return <Sheet title={`Plan for ${a.name}`} close={close}><ActForm close={close} button="Save plan" make={() => ({ type: 'plan', agent: a.id, ...f })}>{of => <><Rupees label="Spending limit a month" value={f.limit} set={set('limit')} err={of('limit')} hint="It pauses by itself at this amount" /><div className="two"><Rupees label="Expected cost a month" value={f.cost} set={set('cost')} err={of('cost')} /><Rupees label="Expected return a month" value={f.value} set={set('value')} err={of('value')} /></div><Text label="Why are you changing it?" value={f.reason} set={set('reason')} err={of('reason')} hint="For example, moved to a cheaper model" /></>}</ActForm></Sheet>
}

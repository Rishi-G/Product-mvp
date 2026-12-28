import { useState } from 'react'
import { inr, count } from '../../../shared/ui.jsx'
import { monthEnd, needs, person, totals } from '../logic.js'
import { to, useStore } from '../store.jsx'
import { I, Icon, Meter, Stairs } from '../parts.jsx'

export default function Today() {
  const { book } = useStore(), list = needs(book), t = totals(book), [all, setAll] = useState(false), n = (l, f) => l.filter(f).length
  const live = n(book.agents, a => a.status === 'live'), wait = n(book.asks, x => x.status === 'waiting'), open = n(book.incidents, i => i.status === 'open')
  return <>
    <h1 data-head tabIndex={-1}>{list.length ? `${count(list.length, 'thing needs', 'things need')} you now` : 'Nothing needs you now'}</h1>
    <p className="sub">{person(book, book.me)}, Kelvandi Home</p>
    <ul className="stats">
      <li><a href={to('live', 'switches')}><b>{live} of {book.agents.length}</b><span>Agents live</span></a></li>
      <li><a href={to('live', 'waiting')}><b>{wait}</b><span>Waiting for approval</span></a></li>
      <li className={open ? 'warn' : ''}><a href={to('live', 'incidents')}><b>{open}</b><span>{open === 1 ? 'Incident' : 'Incidents'} open</span></a></li>
      <li className="wide"><a href={to('money')}><b>{inr(t.cost)}</b><span>spent of {inr(t.budget)} this month</span><Meter share={t.cost / t.budget} label={`${Math.round((100 * t.cost) / t.budget)}% of the budget is spent`} /><span>On course for {inr(t.course)} by {monthEnd(book.clock)}</span></a></li>
    </ul>
    <div className="today">
      <section className="panel" aria-label="Needs you now"><h2>Needs you now</h2>
        {list.length ? <ul className="needs">{(all ? list : list.slice(0, 5)).map(i => <li key={i.tab + i.id}><a href={to(...i.to)}><span className={'tag ' + i.tone}>{i.tag}</span><span><b>{i.title}</b><small>{i.why}</small></span><Icon d={I.next} size={18} /></a></li>)}</ul> : <p className="why">No approvals, incidents, limits or reviews are waiting. Move the clock forward to let the agents work.</p>}
        {list.length > 5 && <button className="link" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${list.length}`}</button>}
      </section>
      <section className="card stage" aria-label="Agents on the steps of trust"><header><h2>How much each agent may do</h2><p>The higher the step, the more it does alone.</p></header><Stairs list={book.agents} pick={a => to('agents', a.id)} /></section>
    </div></>
}

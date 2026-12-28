import { useState } from 'react'
import { count } from '../../../shared/ui.jsx'
import { days, dayOf, first, interviews, live, names, offerResults, roles, shortDate, timeOf, waiting, lakh } from '../logic.js'
import { to, useStore } from '../store.jsx'
import { Icon, Person, St } from '../parts.jsx'

export const Days = ({ n }) => <span className={'days' + (n >= 7 ? ' long' : '')}><b>{n}</b> {n === 1 ? 'day' : 'days'}</span>
export default function Today() {
  const { book } = useStore(), [all, setAll] = useState(false), w = waiting(book), shown = all ? w : w.slice(0, 5), top = w[0]
  const today = interviews(book).filter(i => live(i) && dayOf(i.start) === dayOf(book.now)), offers = offerResults(book).list.filter(o => o.status === 'waiting' && o.p.stage === 'offer'), risky = roles(book).filter(r => r.risk)
  const href = p => (p.turn.act === 'cards' ? to('interviews', p.turn.to) : to('candidates', p.id))
  return <>
    <h1 data-head tabIndex={-1}>{w.length ? `${count(w.length, 'person', 'people')} ${w.length === 1 ? 'is' : 'are'} waiting on you` : 'Nobody is waiting on you'}</h1>
    <p className="sub">{top ? `${top.name} has waited longest, ${count(top.turn.days, 'day')}.` : 'Every person has a reply, a date or a decision.'}</p>
    <div className="today">
      {w.length > 0 && <section className="panel line" aria-labelledby="t-wait"><h2 id="t-wait">Reply to these first</h2>
        <ol>{shown.map(p => <li key={p.id}><a href={href(p)}><Person p={p} size={52} /><span><b>{p.name}</b><small>{p.turn.text}</small></span><Days n={p.turn.days} />{Icon.next}</a></li>)}</ol>
        {w.length > 5 && <button className="btn alt" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${w.length}`}</button>}</section>}
      <div className="stack">
        <section className="card" aria-labelledby="t-int"><h2 id="t-int">Interviews today</h2>
          {today.length ? <ul className="links">{today.map(i => <li key={i.id}><a href={to('interviews', i.id)}><b className="hour">{timeOf(i.start)}</b><span><b>{i.p.name}</b><small>With {names(i.with.map(x => first(book.team[x])))}</small></span>{{ booked: <St>Kit ready</St>, now: <St tone="go">On now</St>, due: <St tone="bad">Scorecard due</St>, done: <St tone="ok">Done</St> }[i.status]}{Icon.next}</a></li>)}</ul> : <p className="none-yet">No interviews today. <a href={to('interviews')}>See the schedule</a></p>}</section>
        <section className="card" aria-labelledby="t-off"><h2 id="t-off">Offers awaiting reply</h2>
          {offers.length ? <ul className="links">{offers.map(o => { const n = days(book.now, o.replyBy); return <li key={o.id}><a href={to('candidates', o.person)}><Person p={o.p} size={40} /><span><b>{o.p.name}</b><small>{lakh(o.pay)} a year</small></span><St tone={n < 0 ? 'bad' : n <= 1 ? 'warn' : ''}>{n < 0 ? 'Reply is late' : n === 0 ? 'Reply due today' : n === 1 ? 'Reply due tomorrow' : `Due ${shortDate(o.replyBy)}`}</St>{Icon.next}</a></li> })}</ul> : <p className="none-yet">No open offers.</p>}</section>
        <section className="card" aria-labelledby="t-risk"><h2 id="t-risk">Roles at risk</h2>
          {risky.length ? <ul className="links">{risky.map(r => <li key={r.id}><a href={to('jobs', r.id)}><span><b>{r.title}</b><small>{r.risk}</small></span>{Icon.next}</a></li>)}</ul> : <p className="none-yet">Every open role is on track.</p>}</section>
      </div>
    </div></>
}

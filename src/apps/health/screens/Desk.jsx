import { useState } from 'react'
import { count, inr } from '../../../shared/ui.jsx'
import { HELD, clocks, first, goingHome, heldUp, hm, needs, news, weekday, when, where, T, dayOf } from '../logic.js'
import { to, useStore } from '../store.jsx'
import { Bed, Icon, St } from '../parts.jsx'

export default function Desk() {
  const { state, list, view } = useStore(), [, setClaims] = view('claims', {}), [more, setMore] = useState(false), todo = needs(list), [top, ...rest] = todo, run = clocks(list), late = run.filter(v => v.clock.left < 0).length, home = goingHome(list, state.now), h = heldUp(list), latest = news(state.claims, T(dayOf(state.now)) - 1).slice(0, 5)
  return <><h1 data-head tabIndex={-1}>{todo.length ? `${count(todo.length, 'claim')} ${todo.length === 1 ? 'needs' : 'need'} us now` : 'Nothing is waiting on us'}</h1>
    <p className="sub">{weekday(state.now)}, Ketakivan Hospital. {run.length ? `${count(run.length, 'clock')} running at insurers${late ? `, ${late} late` : ''}.` : 'No clocks are running at insurers.'}</p>
    <div className="desk"><div className="col">
      {top && <section className="panel first" aria-label="Do this first"><Bed v={top} size={96} /><div><p className="who">{top.patient}, {top.id}</p><h2>{top.next.brief}</h2><p className="why">{top.next.sub ?? top.next.text}</p></div><a className="btn" href={to(...where(top))}>Open {first(top)}'s {where(top)[0] === 'rejections' ? 'case' : 'claim'}</a></section>}
      {rest.length > 0 && <section className="card list" aria-labelledby="needs"><h2 id="needs">Needs you now</h2><ul className="rows">{(more ? rest : rest.slice(0, 5)).map(v => <li key={v.id}><a href={to(...where(v))}><Bed v={v} size={52} /><span className="grow"><b>{v.next.brief}</b><small>{v.patient}. {v.next.sub}</small></span>{Icon.next}</a></li>)}</ul>
        {rest.length > 5 && <button className="btn2" aria-expanded={more} onClick={() => setMore(!more)}>{more ? 'Show fewer' : `Show all ${todo.length}`}</button>}</section>}
      {latest.length > 0 && <section className="card news"><h2>Latest news today</h2><ul className="history links">{latest.map((l, i) => <li key={i} className={l.tone}><time>{hm(l.at)}</time><a href={to('claims', l.id)}>{l.patient}</a><span>{l.text}</span></li>)}</ul></section>}
    </div><div className="col">
      <section className="card"><h2>Clocks at insurers</h2><p className="hint">60 minutes before treatment, 180 for a final bill. The ring fills as time runs out.</p>
        {run.length ? <ul className="beds">{run.map(v => <li key={v.id}><a href={to('claims', v.id)}><Bed v={v} size={92} /><b>{first(v)}</b><St tone={v.clock.left < 0 ? 'bad' : 'wait'}>{v.next.word}</St></a></li>)}</ul> : <p className="empty">No request is with an insurer right now.</p>}</section>
      <section className="card"><h2>Going home today</h2>{home.length ? <ul className="home-list">{home.map(v => <li key={v.id}><time>{v.leftAt != null ? hm(v.leftAt) : when(v.dischargeAt, state.now)}</time><a href={to('claims', v.id)}>{v.patient}</a>{v.leftAt != null ? <St tone="ok">Gone home</St> : <St tone={v.next.tone}>{v.next.word}</St>}</li>)}</ul> : <p className="empty">No discharges planned today.</p>}</section>
      <section className="card"><h2>{inr(h.total)} held up</h2><p className="hint">Insurer money for closed bills that has not reached the bank.</p>
        <div className="parts" aria-hidden="true">{HELD.map(([k]) => h.by[k] > 0 && <i key={k} className={k} style={{ flexGrow: h.by[k] }} />)}</div>
        <ul className="legend">{HELD.map(([k, name]) => <li key={k}><a href={k === 'dispute' ? to('rejections') : to('claims')} onClick={() => k !== 'dispute' && setClaims({ q: '', stage: '', ins: '', who: '', held: k })}><i className={'k ' + k} /><span>{name}</span><b>{inr(h.by[k])}</b></a></li>)}</ul></section>
    </div></div></>
}

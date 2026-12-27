import { useState } from 'react'
import { go } from '../../../shared/Shell.jsx'
import { auditDay, BAY_KIND, BAYS, dayText, dur, inBay, inr, inWrongBay, isOpen, laneNow, laneQueue, minutesLeft, minutesOver, needs, shiftInfo, shiftOf, statusOf, ticketsFor } from '../logic.js'
import { showPlate } from '../plate.js'
import { Barrier, CarTop, I, Icon, useLot } from '../parts.jsx'
import SessionDetail, { StartSheet } from './Session.jsx'

const brief = m => { const a = Math.abs(m), h = Math.floor(a / 60); return h ? `${h}h${a % 60 ? ' ' + (a % 60) + 'm' : ''}` : `${a}m` }
const Tiny = { ev: 'EV', access: 'Reserved', bike: '' }

function Bay({ bay, x, on, start }) {
  const { s } = useLot()
  if (!x) return <button className={'bay k-' + bay.kind} onClick={start}><span className="sr">{`${bay.id}, free${BAY_KIND[bay.kind] ? ', ' + BAY_KIND[bay.kind] : ''}. Start a session here`}</span><span className="bid" aria-hidden="true">{bay.id}</span><span className="free" aria-hidden="true"><Icon d={I.plus} size={18} />{Tiny[bay.kind] && <small>{Tiny[bay.kind]}</small>}</span></button>
  const st = statusOf(s, x), over = st === 'overstay', wrong = inWrongBay(x), ticket = ticketsFor(s, x).some(t => t.status !== 'waived')
  const time = over ? `over by ${dur(minutesOver(s, x))}` : st === 'grace' ? 'in grace' : `${dur(minutesLeft(s, x))} left`
  return <button className={'bay k-' + bay.kind + (s.parked === x.id ? ' new' : '')} data-row={x.id} aria-pressed={on} onClick={() => go('parking', 'live', x.id)}>
    <span className="sr">{`${bay.id}, ${showPlate(x.plate)}, ${time}${wrong ? ', wrong bay' : ''}${ticket ? ', has a ticket' : ''}`}</span><span className="bid" aria-hidden="true">{bay.id}{bay.kind === 'ev' && ' EV'}</span><CarTop v={x} />{(wrong || ticket) && <span aria-hidden="true" className={'mark' + (wrong && !ticket ? ' warn' : '')}>{ticket ? <Icon d={I.ticket} size={13} w={2.6} /> : '!'}</span>}
    <span aria-hidden="true" className={'left ' + st}>{over ? '+' + brief(minutesOver(s, x)) : st === 'grace' ? 'Grace' : brief(minutesLeft(s, x))}</span></button>
}
function Gate({ lane }) {
  const { s } = useLot(), r = laneNow(s, lane), open = s.gates[lane].open, more = laneQueue(s, lane).length
  return <a className={'gate' + (r ? ' wait' : '')} href={'#/parking/gates/' + lane}><span>{lane === 'entry' ? 'Entry gate' : 'Exit gate'}</span><b>{r ? `Vehicle waiting${more ? `, ${more} behind` : ''}` : open ? 'Barrier open' : 'Clear'}</b></a>
}
export default function Live({ id }) {
  const { s, act } = useLot(), [bay, setBay] = useState(null), [all, setAll] = useState(false)
  const shift = shiftInfo(shiftOf(s.clock)), list = needs(s), inside = s.sessions.filter(isOpen), parked = inside.filter(inBay), over = inside.filter(x => statusOf(s, x) === 'overstay'), day = auditDay(s), x = s.sessions.find(q => q.id === id)
  const shown = all ? list : list.slice(0, 4), stats = [[`${parked.length} of ${BAYS.length}`, 'Bays taken', null], [inside.length, 'Active sessions', ['sessions', 'active']], [over.length, over.length === 1 ? 'Overstay' : 'Overstays', ['sessions', 'overstay']], [inr(day.taken), 'Taken today', ['money']]]
  return <div className={'live' + (id ? ' has-d' : '')}>
    <div className="list">
      <div className="head"><h1>Market Lot</h1><p className="who">{dayText(s.clock)}, {shift.name.toLowerCase()} shift<span className="duty">, {shift.attendant}</span></p></div>
      <ul className="stats">{stats.map(([n, t, to]) => <li key={t} className={t.startsWith('Overstay') && n ? 'hot' : ''}>{to ? <a href={'#/parking/' + to.join('/')}><b>{n}</b><span>{t}</span></a> : <div><b>{n}</b><span>{t}</span></div>}</li>)}</ul>
      <div className="live-grid">
        <section className="lot" aria-label="The lot from above">
          <div className="gates"><Gate lane="entry" /><Gate lane="exit" /></div>
          {['A', 'B', 'C', 'D'].map(r => <div className="bays" key={r}>{BAYS.filter(b => b.id[0] === r).map(b => { const v = parked.find(q => q.bay === b.id); return <Bay key={b.id} bay={b} x={v} on={!!v && v.id === id} start={() => setBay(b.id)} /> })}</div>)}
          <ul className="key" aria-label="What the marks mean"><li><span className="left active">40m</span>Time left</li><li><span className="left grace">Grace</span>Just ran out</li><li><span className="left overstay">+1h</span>Over time</li><li><span className="mark warn">!</span>Wrong bay</li><li><span className="mark"><Icon d={I.ticket} size={13} w={2.6} /></span>Has a ticket</li></ul>
        </section>
        <section className="needs" aria-labelledby="needs-h"><h2 id="needs-h">Needs you now</h2>
          {list.length ? <><ul>{shown.map(n => <li key={n.key}><a href={'#/parking/' + n.to.join('/')} className={n.kind}><span className="where">{n.where}</span><span><b>{n.title}</b><small>{n.text}</small></span><Icon d={I.next} size={18} /></a></li>)}</ul>
            {list.length > 4 && <button className="link" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${list.length}`}</button>}</>
            : <p className="calm">Nothing is waiting. Move the clock forward or send a vehicle from <a href="#/parking/gates">Gates</a>.</p>}</section>
      </div>
    </div>
    {id && <SessionDetail x={x} back={['live']} backText="Back to the lot" />}
    {bay && <StartSheet bay={bay} close={() => setBay(null)} />}
  </div>
}

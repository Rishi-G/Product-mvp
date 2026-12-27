import { useState } from 'react'
import { bill, clockText, dur, inFilter, inr, inWrongBay, isOpen, minutesLeft, minutesOver, statusOf, when } from '../logic.js'
import { fold } from '../plate.js'
import { Empty, Filters, Find, I, Icon, Plate, Status, typeText, useLot } from '../parts.jsx'
import SessionDetail, { StartSheet } from './Session.jsx'

const F = [['active', 'Active'], ['overstay', 'Overstay'], ['unpaid', 'Unpaid'], ['ended', 'Ended']]
let kept = { f: 'active', q: '' } // the list looks the same when you come back to it
export default function Sessions({ id }) {
  const { s } = useLot(), named = F.some(f => f[0] === id), [q, setQ] = useState(kept.q), [f0, setF0] = useState(kept.f), [add, setAdd] = useState(false)
  const f = named ? id : f0, sel = named ? '' : id, set = v => { setF0(v); kept.f = v; if (named) history.replaceState(null, '', '#/parking/sessions'), dispatchEvent(new HashChangeEvent('hashchange')) }, find = v => { setQ(v); kept.q = v }
  kept.f = f
  const hit = s.sessions.filter(x => !q || fold(x.plate).includes(fold(q)))
  const rows = hit.filter(x => q || inFilter(s, x, f)).sort((a, b) => isOpen(a) !== isOpen(b) ? (isOpen(a) ? -1 : 1) : isOpen(a) ? minutesLeft(s, a) - minutesLeft(s, b) : b.exit - a.exit)
  const time = x => !isOpen(x) ? `Out ${when(x.exit, s.clock)}` : x.atExit != null ? 'At the exit' : minutesOver(s, x) > 0 ? `${dur(minutesOver(s, x))} over` : `${dur(minutesLeft(s, x))} left`
  return <div className={'split' + (sel ? ' has-d' : '')}>
    <div className="list">
      <div className="head"><h1>Sessions</h1><button className="btn" onClick={() => setAdd(true)}><Icon d={I.plus} size={18} />Start session</button></div>
      <Find value={q} set={find} />
      {q ? <p className="found" role="status">{rows.length} of {s.sessions.length} sessions match. All states are shown.</p> : <Filters label="Show sessions" value={f} set={set} options={F.map(([k, t]) => [k, t, s.sessions.filter(x => inFilter(s, x, k)).length])} />}
      {rows.length ? <><div className="cols c-ses" aria-hidden="true"><span>Plate</span><span>Bay</span><span>Vehicle</span><span>In</span><span>Time</span><span>State</span><span>{f === 'ended' && !q ? 'Paid' : 'Due'}</span></div>
        <ul className="rows">{rows.map(x => { const b = bill(s, x), st = statusOf(s, x); return <li key={x.id}><a className="c-ses" data-row={x.id} aria-current={x.id === sel ? 'true' : undefined} href={'#/parking/sessions/' + x.id}><span className="a"><Plate p={x.plate} kind={x.plateKind} /></span><span className="bay-c"><i>Bay </i>{x.bay || 'None'}</span><span className="wide">{typeText(x)}</span><span className="wide">{x.lost ? 'No record' : clockText(x.entry)}</span><span className="t">{time(x)}</span><span className="s"><Status k={st} />{inWrongBay(x) && <Status k="wrong">Wrong bay</Status>}</span><span className="n">{inr(st === 'ended' ? b.paid : b.total)}</span></a></li> })}</ul></>
        : <Empty title={q ? 'No plate matches' : `No ${f} sessions`}>{q ? 'Check the plate, or type only the last four digits. O and 0, B and 8 are treated as the same.' : f === 'overstay' ? 'Every car is within its time. Move the clock forward to see cars run over.' : 'Nothing to show here right now.'}</Empty>}
    </div>
    {sel && <SessionDetail key={sel} x={s.sessions.find(x => x.id === sel)} back={['sessions']} backText="All sessions" />}
    {add && <StartSheet close={() => setAdd(false)} />}
  </div>
}

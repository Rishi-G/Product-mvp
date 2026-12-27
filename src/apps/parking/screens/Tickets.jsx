import { useState } from 'react'
import { ageDays, FINES, inr, TICKETS, ticketTotals, when } from '../logic.js'
import { fold } from '../plate.js'
import { Empty, Filters, Find, I, Icon, Plate, Status, useLot } from '../parts.jsx'
import TicketDetail, { TicketSheet, TSTATUS } from './Ticket.jsx'

let kept = { f: 'all', q: '' }
export default function Tickets({ id }) {
  const { s } = useLot(), [f, setF] = useState(kept.f), [q, setQ] = useState(kept.q), [add, setAdd] = useState(false), t = ticketTotals(s)
  const set = v => { setF(v); kept.f = v }, find = v => { setQ(v); kept.q = v }, order = ['disputed', 'open', 'paid', 'waived']
  const rows = s.tickets.filter(x => (f === 'all' || x.status === f) && (!q || fold(x.plate).includes(fold(q)))).sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status) || b.t - a.t)
  return <div className={'split' + (id ? ' has-d' : '')}>
    <div className="list">
      <div className="head"><h1>Tickets</h1><button className="btn" onClick={() => setAdd(true)}><Icon d={I.plus} size={18} />Issue ticket</button></div>
      <section className="ages" aria-label="Money owed on open tickets"><p><b>{inr(t.open.amount)}</b> owed on {t.open.n} open {t.open.n === 1 ? 'ticket' : 'tickets'}</p><dl>{t.ages.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{inr(v.amount)}</dd></div>)}</dl></section>
      <Find value={q} set={find} />
      <Filters label="Show tickets" value={f} set={set} options={[['all', 'All', s.tickets.length], ...Object.entries(TSTATUS).map(([k, v]) => [k, v, t[k].n])]} />
      {rows.length ? <><div className="cols c-tic" aria-hidden="true"><span>Plate</span><span>What happened</span><span>Issued</span><span>Age</span><span>State</span><span>Amount</span></div>
        <ul className="rows">{rows.map(x => <li key={x.id}><a className="c-tic" data-row={x.id} aria-current={x.id === id ? 'true' : undefined} href={'#/parking/tickets/' + x.id}><span className="a"><Plate p={x.plate} /></span><span className="k">{TICKETS[x.kind]}</span><span className="t">{when(x.t, s.clock)}</span><span className="wide">{ageDays(s, x) ? `${ageDays(s, x)} days` : 'Today'}</span><span className="s"><Status k={'t-' + x.status}>{TSTATUS[x.status]}</Status></span><span className="n">{inr(x.amount)}</span></a></li>)}</ul></>
        : <Empty title="No tickets here">{q ? 'No ticket has this plate. Try only the last four digits.' : 'Choose another filter, or issue a ticket.'}</Empty>}
      <p className="hint">Amounts: overstay {inr(s.rates.overstay)} for each hour started, wrong bay {inr(FINES.wrong_bay)}, no session {inr(FINES.no_session)}, blocking {inr(FINES.blocking)}. Paid so far {inr(t.paid.amount)}, disputed {inr(t.disputed.amount)}, waived {inr(t.waived.amount)}.</p>
    </div>
    {id && <TicketDetail key={id} t={s.tickets.find(x => x.id === id)} />}
    {add && <TicketSheet close={() => setAdd(false)} />}
  </div>
}

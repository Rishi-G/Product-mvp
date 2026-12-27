import { useState } from 'react'
import { ageDays, BAYS, BAY_KIND, byId, clockText, dur, inr, MODES, openByPlate, quote, ticketDue, TICKETS, when } from '../logic.js'
import { showPlate } from '../plate.js'
import { Back, DetailHead, Empty, Facts, Field, Form, Lines, Pick, Plate, PlateField, Reason, Sheet, Status, Timeline, useLot } from '../parts.jsx'

export const TSTATUS = { open: 'Open', paid: 'Paid', disputed: 'Disputed', waived: 'Waived' }
export function TicketSheet({ plate: first = '', kind: k0 = 'overstay', close }) {
  const { s, act } = useLot(), [kind, setKind] = useState(k0), [plate, setPlate] = useState(first ? showPlate(first) : ''), [note, setNote] = useState(''), [err, setErr] = useState({})
  const q = quote(s, kind, plate), x = openByPlate(s, plate), read = x && s.reads.find(r => r.session === x.id && r.lane === 'entry'), bay = x && byId(BAYS, x.bay)
  const submit = () => { const e = {}; if (q.problem) e.plate = q.problem; if (kind !== 'overstay' && note.trim().length < 4) e.note = 'Write what you saw. The driver can ask for it.'; setErr(e); if (!Object.keys(e).length) { act({ type: 'ticket', kind, plate, note: note.trim() }); close() } }
  return <Sheet title="Issue a ticket" close={close}><Form onSubmit={submit}>
    <PlateField value={plate} set={setPlate} error={err.plate} />
    <Pick legend="What happened" name="tk" value={kind} set={k => { setKind(k); setErr({}) }} options={Object.entries(TICKETS)} />
    {!q.problem && <div className="evi"><h3>Evidence attached</h3><ul>
      {read && <li>Entry read {read.raw || 'missing'} at {read.conf}%, {when(read.t, s.clock)}{read.by ? `, plate set by ${read.by}` : ''}</li>}
      {x && !read && <li>Session started by hand at {when(x.entry, s.clock)}</li>}
      {kind === 'overstay' && <li>Due out at {clockText(x.entry + x.booked)}, now over by {dur(s.clock - x.entry - x.booked)}, grace is {s.rates.grace} min</li>}
      {x?.bay && kind !== 'overstay' && <li>Bay {x.bay}{BAY_KIND[bay.kind] ? `, ${BAY_KIND[bay.kind]}` : ''}</li>}{!x && <li>No open session for this plate at {clockText(s.clock)}</li>}</ul></div>}
    {kind !== 'overstay' && <Field label="What you saw" error={err.note}>{a => <textarea {...a} rows="2" value={note} onChange={e => setNote(e.target.value)} />}</Field>}
    {q.problem ? !err.plate && <p className="hint">{q.problem}</p> : <><Lines rows={[[kind === 'overstay' ? `${q.hours === 1 ? '1 hour' : q.hours + ' hours'} over at ₹${(x.rates || s.rates).overstay}` : `${TICKETS[kind]}, fixed amount`, q.amount]]} total={q.amount} label="Ticket amount" />{kind === 'overstay' && <p className="hint">The ticket takes the place of the overstay charge on the session, so the driver does not pay twice.</p>}</>}
    <div className="btns"><button className="btn">{q.problem ? 'Issue ticket' : `Issue ticket for ${inr(q.amount)}`}</button></div></Form></Sheet>
}
const WHY = { waived: ['Medical emergency', 'Our mistake', 'Machine or camera fault', 'Goodwill, first time'], disputed: ['Driver says he paid', 'Driver says the time is wrong', 'Not my vehicle'], open: ['Evidence is clear', 'No proof given by the driver'] }
function WhySheet({ t, to, close }) {
  const { act } = useLot(), [why, set] = useState(''), [err, setErr] = useState('')
  const [title, button] = { waived: ['Waive this ticket', `Waive ${inr(t.amount)}`], disputed: ['Record a dispute', 'Mark as disputed'], open: ['Reject the dispute', 'Keep the ticket'] }[to]
  return <Sheet title={title} close={close}><Form onSubmit={() => { if (!why) return setErr('Give a reason. It stays on the ticket.'); act({ type: 'ticketStatus', id: t.id, status: to, reason: why }); close() }}>
    <Reason label="Reason" options={WHY[to]} set={set} error={why ? '' : err} /><p className="hint">{to === 'waived' ? 'The driver will owe nothing for this ticket.' : to === 'disputed' ? 'It will not be asked for at the exit until someone decides.' : 'The ticket is owed again.'}</p>
    <div className="btns"><button className="btn">{button}</button></div></Form></Sheet>
}
function PaySheet({ t, close }) {
  const { s, act } = useLot(), [mode, setMode] = useState('upi')
  return <Sheet title={`Take payment for ${t.id}`} close={close}><Form onSubmit={() => { act({ type: 'payTicket', id: t.id, mode }); close() }}><Lines rows={[[TICKETS[t.kind], ticketDue(s, t)]]} total={ticketDue(s, t)} label="To pay" />
    <Pick legend="How is it paid? (simulated)" name="tpay" value={mode} set={setMode} options={[['upi', MODES.upi], ['cash', MODES.cash]]} /><div className="btns"><button className="btn">Take {inr(ticketDue(s, t))}</button></div></Form></Sheet>
}
export default function TicketDetail({ t }) {
  const { s } = useLot(), [sheet, setSheet] = useState(null), close = () => setSheet(null)
  if (!t) return <aside className="detail"><Back to={['tickets']}>All tickets</Back><Empty title="This ticket is not here">It may belong to a day before the reset.</Empty></aside>
  const e = t.evidence, due = ticketDue(s, t), x = byId(s.sessions, t.session), age = ageDays(s, t), read = byId(s.reads, e.read)
  return <aside className="detail" aria-label={`Ticket ${t.id}`}>
    <Back to={['tickets']}>All tickets</Back>
    <DetailHead k={t.id} aside={<Status k={'t-' + t.status}>{TSTATUS[t.status]}</Status>}>{TICKETS[t.kind]}, {inr(t.amount)}</DetailHead>
    <p className="lead">{t.status === 'open' ? `${inr(due)} owed${age ? ` for ${age} ${age === 1 ? 'day' : 'days'}` : ' since today'}.${x && x.exit == null ? ' It will be added to the bill at the exit.' : ''}` : t.status === 'disputed' ? `Reason given: ${t.reason}.` : t.status === 'waived' ? `Waived. Reason: ${t.reason}.` : 'Paid in full.'}</p>
    {t.status === 'open' && <div className="btns"><button className="btn" onClick={() => setSheet('pay')}>Take {inr(due)}</button><button className="btn alt" onClick={() => setSheet('disputed')}>Record a dispute</button><button className="btn alt" onClick={() => setSheet('waived')}>Waive</button></div>}
    {t.status === 'disputed' && <div className="btns"><button className="btn" onClick={() => setSheet('open')}>Reject the dispute</button><button className="btn alt" onClick={() => setSheet('waived')}>Accept and waive</button></div>}
    <Facts rows={[['Ticket', t.id], ['Plate', <Plate p={t.plate} />], ['Issued', when(t.t, s.clock)], ['By', t.by]]} />
    <h3>Evidence</h3>
    <Facts rows={[e.entry != null && ['Entry', when(e.entry, s.clock)], e.over != null && ['Due out', when(e.until, s.clock)], e.over != null && ['Over by, when issued', dur(e.over)], e.bay && ['Bay', e.bay], read && ['Entry read', <a href={'#/parking/gates/' + read.id}>{read.raw || 'No plate'} at {read.conf}%</a>], e.note && ['Note', e.note]]} />
    {x && <p className="reads"><a href={'#/parking/sessions/' + x.id}>Open session {x.id}</a></p>}
    <h3>History</h3><Timeline log={t.log} now={s.clock} when={when} />
    {sheet === 'pay' && <PaySheet t={t} close={close} />}{['waived', 'disputed', 'open'].includes(sheet) && <WhySheet key={sheet} t={t} to={sheet} close={close} />}
  </aside>
}

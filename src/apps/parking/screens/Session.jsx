import { useState } from 'react'
import { go } from '../../../shared/Shell.jsx'
import { BAY_KIND, bayFits, BAYS, bestBay, bill, byId, clockText, dur, freeBays, inr, inWrongBay, isOpen, laneNow, minutesLeft, minutesOver, quote, STATUS, startProblems, statusOf, STAY, ticketDue, TICKETS, ticketsFor, when } from '../logic.js'
import { showPlate } from '../plate.js'
import { Back, BillLines, DetailHead, Empty, Facts, Field, Form, Lines, PayForm, Pick, Plate, PlateField, Sheet, Status, Timeline, typeText, useLot } from '../parts.jsx'
import { TicketSheet, TSTATUS } from './Ticket.jsx'

const bayLabel = b => b.id + (BAY_KIND[b.kind] ? `, ${BAY_KIND[b.kind]}` : '')
export function StartSheet({ close, bay: first }) {
  const { s, act } = useLot(), b0 = byId(BAYS, first)
  const [vehicle, setV] = useState(b0?.kind === 'bike' ? 'bike' : 'car'), [ev, setEv] = useState(b0?.kind === 'ev'), kind = ev && vehicle !== 'bike' ? 'ev' : 'private'
  const [plate, setPlate] = useState(''), [bay, setBay] = useState(first || bestBay(s, { type: 'car', plateKind: 'private' }) || ''), [hours, setHours] = useState('2'), [err, setErr] = useState({})
  const fit = freeBays(s).filter(b => bayFits(b, { type: vehicle, plateKind: kind }) || (b.kind === 'access' && vehicle !== 'bike'))
  const re = (v, e) => { if (!freeBays(s).some(b => b.id === bay && bayFits(b, { type: v, plateKind: e ? 'ev' : 'private' }))) setBay(bestBay(s, { type: v, plateKind: e ? 'ev' : 'private' }) || '') }
  const submit = () => { const v = { plate, vehicle, bay, hours: Number(hours), plateKind: kind }, e = startProblems(s, { ...v, type: vehicle }); setErr(e); if (!Object.keys(e).length) { act({ type: 'start', ...v }); close() } }
  return <Sheet title="Start a session" close={close}><Form onSubmit={submit}>
    <PlateField value={plate} set={setPlate} error={err.plate} hint="For example DL 03 CK 4821 or 24 BH 4417 CD." />
    <Pick legend="Vehicle" name="veh" value={vehicle} set={v => { setV(v); re(v, ev) }} options={[['car', 'Car'], ['suv', 'SUV'], ['bike', 'Two-wheeler']]} />
    {vehicle !== 'bike' && <label className="check"><input type="checkbox" checked={ev} onChange={e => { setEv(e.target.checked); re(vehicle, e.target.checked) }} /><span>Electric, green plate</span></label>}
    <div className="two"><Field label="Bay" error={err.bay}>{a => <select {...a} value={bay} onChange={e => setBay(e.target.value)}>{!fit.some(b => b.id === bay) && <option value="">No bay chosen</option>}{fit.map(b => <option key={b.id} value={b.id}>{bayLabel(b)}</option>)}</select>}</Field>
      <Field label="Expected hours" error={err.hours}>{a => <input {...a} type="text" inputMode="numeric" value={hours} onChange={e => setHours(e.target.value.replace(/\D/g, ''))} />}</Field></div>
    <div className="btns"><button className="btn">Start session</button></div></Form></Sheet>
}
function ExtendSheet({ x, close }) {
  const { act } = useLot(), [h, setH] = useState('1')
  return <Sheet title="Extend the stay" close={close}><Form onSubmit={() => { act({ type: 'extend', id: x.id, hours: Number(h) }); close() }}>
    <Pick legend="Add time" name="ext" value={h} set={setH} options={[['1', '1 hour'], ['2', '2 hours'], ['4', '4 hours']]} />
    <p className="hint">Paid until {clockText(x.entry + x.booked)} now. It will become {clockText(x.entry + x.booked + h * 60)}. The fee still follows the real time parked.</p>
    <div className="btns"><button className="btn">Extend to {clockText(x.entry + x.booked + h * 60)}</button></div></Form></Sheet>
}
function MoveSheet({ x, close }) {
  const { s, act } = useLot(), fit = freeBays(s).filter(b => bayFits(b, x)), [bay, setBay] = useState(fit.find(b => b.kind === x.plateKind)?.id || fit[0]?.id || '')
  return <Sheet title="Move to another bay" close={close}>{fit.length ? <Form onSubmit={() => { act({ type: 'move', id: x.id, bay }); close() }}>
    <Field label={`From ${x.bay} to`} hint="Only free bays that fit this vehicle are listed.">{a => <select {...a} value={bay} onChange={e => setBay(e.target.value)}>{fit.map(b => <option key={b.id} value={b.id}>{bayLabel(b)}</option>)}</select>}</Field>
    <div className="btns"><button className="btn">Move to {bay}</button></div></Form> : <p>No free bay fits this vehicle.</p>}</Sheet>
}
export default function SessionDetail({ x, back, backText }) {
  const { s, act } = useLot(), [sheet, setSheet] = useState(null), close = () => setSheet(null)
  if (!x) return <aside className="detail"><Back to={back}>{backText}</Back><Empty title="This session is not here">It may belong to a day before the reset.</Empty></aside>
  const st = statusOf(s, x), b = bill(s, x), tickets = ticketsFor(s, x), older = s.tickets.filter(t => t.plate === x.plate && t.session !== x.id && ticketDue(s, t) > 0), open = isOpen(x), inside = open && x.atExit == null, wrong = inWrongBay(x), over = minutesOver(s, x)
  const read = lane => s.reads.find(r => r.session === x.id && r.lane === lane), canTicket = inside && (!quote(s, 'overstay', x.plate).problem || (wrong && !quote(s, 'wrong_bay', x.plate).problem))
  const pays = s.payments.filter(p => p.session === x.id || p.from === x.id), receipts = [...new Set(pays.map(p => p.receipt))], stuck = laneNow(s, 'exit')
  const now = !open ? (b.feeDue > 0 ? `${inr(b.feeDue)} is still owed. ${x.owedWhy || ''}.` : 'Finished and paid.') : x.atExit != null ? 'This car is waiting at the exit camera.' : st === 'overstay' ? `Over by ${dur(over)}. It was due out at ${clockText(x.entry + x.booked)}.` : st === 'grace' ? `Time ran out ${over ? dur(over) + ' ago' : 'just now'}. Grace ends in ${dur(s.rates.grace - over)}.` : `${dur(minutesLeft(s, x))} left, until ${clockText(x.entry + x.booked)}.`
  const send = () => { act({ type: 'arrive', lane: 'exit', cond: 'clear', session: x.id }); go('parking', 'gates', 'exit') }
  const ticketBtn = c => <button className={'btn ' + c} onClick={() => setSheet('ticket')}>Issue ticket</button>
  return <aside className="detail" aria-label={`Session ${x.id}`}>
    <Back to={back}>{backText}</Back>
    <DetailHead k={x.id} aside={<Status k={st} />}><Plate p={x.plate} kind={x.plateKind} /></DetailHead>
    <p className="lead">{now}{wrong && ` This vehicle is in the wrong bay: ${x.bay} is ${(BAY_KIND[byId(BAYS, x.bay).kind] || 'for cars').replace('Reserved', 'reserved')}.`}</p>
    {inside && <div className="btns">{canTicket ? <>{ticketBtn('')}<button className="btn alt" onClick={() => setSheet('end')}>End session</button></> : <button className="btn" onClick={() => setSheet('end')}>End session</button>}
      <button className="btn alt" onClick={() => setSheet('extend')}>Extend</button><button className="btn alt" onClick={() => setSheet('move')}>Move bay</button>{!canTicket && ticketBtn('alt')}
      <button className="btn alt" onClick={send}>Send to exit camera</button></div>}
    {open && !inside && <div className="btns"><button className="btn" onClick={() => go('parking', 'gates', 'exit')}>Open the exit gate</button></div>}
    {st === 'unpaid' && <div className="btns"><button className="btn" onClick={() => setSheet('collect')}>Collect {inr(b.total)}</button></div>}
    <Facts rows={[['Session', x.id], ['Vehicle', typeText(x)], x.bay && ['Bay', x.bay], x.lost ? ['Entry', 'No record'] : ['Entry', when(x.entry, s.clock)], x.exit != null && ['Exit', when(x.exit, s.clock)], !x.lost && ['Parked for', dur((x.exit ?? x.atExit ?? s.clock) - x.entry)], !x.lost && ['Booked', dur(x.booked)], ['FASTag', x.tag ? (x.tag === x.plate ? 'Yes' : `Belongs to ${showPlate(x.tag)}`) : 'None read'], x.pass && ['Monthly pass', `${x.pass}${s.passes.find(p => p.no === x.pass) ? ', ' + s.passes.find(p => p.no === x.pass).holder : ''}`]]} />
    <h3>{open ? 'Fee so far' : 'Bill'}</h3>
    {open ? <BillLines s={s} x={x} /> : <Lines rows={x.bill.lines} total={x.bill.fee} label="Parking total" />}
    {receipts.map(r => { const p = pays.filter(q => q.receipt === r); return <div className="receipt" key={r}><h3>Receipt {r}</h3><Lines rows={p.map(q => [q.ticket ? `Ticket ${q.ticket}` : 'Parking', q.amount])} total={p.reduce((n, q) => n + q.amount, 0)} label={`Paid by ${{ upi: 'UPI', cash: 'cash', fastag: 'FASTag' }[p[0].mode]} at ${when(p[0].t, s.clock)}`} /></div> })}
    {(tickets.length > 0 || older.length > 0) && <><h3>Tickets</h3><ul className="mini-list">{[...tickets, ...older].map(t => <li key={t.id}><a href={'#/parking/tickets/' + t.id}><span>{TICKETS[t.kind]}, {inr(t.amount)}{t.session !== x.id && <small>From {when(t.t, s.clock)}</small>}</span><Status k={'t-' + t.status}>{TSTATUS[t.status]}</Status></a></li>)}</ul></>}
    <h3>Timeline</h3><Timeline log={x.log} now={s.clock} when={when} />
    {['entry', 'exit'].some(read) && <p className="reads">{['entry', 'exit'].filter(read).map(l => <a key={l} href={'#/parking/gates/' + read(l).id}>See the {l} read</a>)}</p>}
    {sheet === 'end' && <Sheet title={`End session, ${showPlate(x.plate)}`} close={close}><PayForm x={x} done={close} /></Sheet>}
    {sheet === 'collect' && <Sheet title={`Collect from ${showPlate(x.plate)}`} close={close}><PayForm x={x} done={close} /></Sheet>}
    {sheet === 'extend' && <ExtendSheet x={x} close={close} />}{sheet === 'move' && <MoveSheet x={x} close={close} />}
    {sheet === 'ticket' && <TicketSheet plate={x.plate} kind={quote(s, 'overstay', x.plate).problem && wrong ? 'wrong_bay' : 'overstay'} close={close} />}
  </aside>
}

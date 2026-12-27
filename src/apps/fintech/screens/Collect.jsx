import { useState } from 'react'
import { Check, Face, More, Num, count, date, inr } from '../../../shared/ui.jsx'
import { LOSS, addDays, addMonths, allowed, billHistory, comingUp, message, niceDate, readBills, toCall, zone } from '../logic.js'
import { short, to, useStore, useWide } from '../store.jsx'
import { ActForm, Back, Chips, Empty, Field, History, Icon, Message, Money, ReasonSheet, Search, Sheet, Split, Status, Title } from '../parts.jsx'

const COLS = ['Due this week', 'Late', 'Over 45 days', 'Over 90 days']
export const when = i => (i.late > 0 ? `${count(i.late, 'day')} late` : i.late === 0 ? 'Due today' : `Due in ${count(-i.late, 'day')}`)
const state = i => (i.off ? ['off', 'Written off'] : i.settled ? ['ok', 'Paid'] : i.nextPart ? ['ok', `Pays ${date(i.nextPart.date)}`] : i.broken ? ['bad', 'Promise broken'] : i.late > 0 ? [i.late > 45 ? 'bad' : 'warn', when(i)] : ['', when(i)])
function Token({ i, size, on }) {
  const done = i.contactedNow || i.nextPart
  return <li><a className="token" aria-current={on ? 'true' : undefined} href={to('collect', i.id)} style={{ '--d': size + 'cqw' }}>
    <span className={'tok z' + zone(i) + (size < 14 ? ' small' : '')}><b>{short(i.balance)}</b>{done && <i>{Icon.tick}</i>}</span>
    <span className="name">{i.buyer.split(' ')[0]}</span><small>{i.nextPart ? `Pays ${date(i.nextPart.date)}` : i.contactedNow ? 'Contacted' : i.late > 0 ? count(i.late, 'day') : i.late === 0 ? 'Today' : `In ${count(-i.late, 'day')}`}</small></a></li>
}
function Tokens({ open, sel }) {
  const BIG = useWide() ? 23 : 30 // the largest bill, as a share of the picture's width
  const bills = open.filter(i => i.late > -8).sort((a, b) => a.late - b.late), most = Math.max(...bills.map(i => i.balance)), size = i => Math.max(BIG / 2.7, BIG * Math.sqrt(i.balance / most))
  const cols = COLS.map((name, z) => ({ name, bills: bills.filter(i => zone(i) === z) })).filter(c => c.bills.length), cur = bills.find(i => i.id === sel)
  if (!bills.length) return null
  return <section className="card book" aria-label="Bills to act on, sized by rupees and placed by how late they are">
    <div className="field-of" style={{ gridTemplateColumns: cols.map(c => `minmax(${Math.max(20, ...c.bills.map(i => size(i) + 2.5))}cqw,1fr)`).join(' ') }}>
      {cols.map(c => <div key={c.name} className={'col' + (cur && c.bills.includes(cur) ? ' on' : '')}><h2>{c.name}</h2><ul>{c.bills.map(i => <Token key={i.id} i={i} size={size(i)} on={i.id === sel} />)}</ul></div>)}</div></section>
}
const KIND = { owed: b => !b.settled, late: b => !b.settled && b.late > 0, promised: b => !b.settled && b.parts.length > 0, paid: b => b.settled }

export default function Collect({ id }) {
  const { book, view } = useStore(), [v, set] = view('collect', { q: '', show: 'owed', sort: 'late' }), wide = useWide()
  const all = readBills(book), open = all.filter(b => !b.settled), late = open.filter(b => b.late > 0), first = toCall(book)[0]
  const sel = id || (wide ? (first ?? open[0] ?? all[0]).id : ''), cur = all.find(b => b.id === sel), q = v.q.trim().toLowerCase()
  const list = all.filter(b => KIND[v.show](b) && `${b.buyer} ${b.id} ${b.contact} ${b.amount}`.toLowerCase().includes(q)).sort((a, b) => v.show === 'paid' ? b.date.localeCompare(a.date) : v.sort === 'big' ? b.balance - a.balance : b.late - a.late)
  const clear = () => set({ q: '', show: 'owed' })
  return <Split id={sel} list={<>
    <h1 {...(!id && { 'data-head': '' })} tabIndex={-1}>Who should we call about money today?</h1>
    <p className="sub">{late.length ? `${inr(late.reduce((s, i) => s + i.balance, 0))} is late. ` : 'No bill is late. '}{first ? `Start with ${first.buyer}.` : late.length > 0 && 'Everyone has been contacted or has promised a date.'}</p>
    <Tokens open={open} sel={sel} />
    <section className="card list" aria-label="All bills"><div className="tools"><h2>All bills</h2><Search label="Search buyer, bill or amount" value={v.q} set={q => set({ q })} />
      <Chips label="Show bills" value={v.show} set={show => set({ show })} options={[['owed', 'Owed'], ['late', 'Late'], ['promised', 'Promised'], ['paid', 'Closed']].map(([k, t]) => [k, t, all.filter(KIND[k]).length])} />
      {v.show !== 'paid' && <label className="sort">Sort by<select value={v.sort} onChange={e => set({ sort: e.target.value })}><option value="late">Most late</option><option value="big">Largest amount</option></select></label>}</div>
      {list.length ? <ul className="rows">{list.map(b => { const [tone, text] = state(b); return <li key={b.id}><a data-item={b.id} href={to('collect', b.id)} aria-current={b.id === sel ? 'true' : undefined}><span><b>{b.buyer}</b><small>{b.id}, due {date(b.due)}</small></span><span className="num"><b>{inr(b.settled ? b.amount : b.balance)}</b><Status tone={tone}>{text}</Status></span></a></li> })}</ul> : <Empty clear={v.q || v.show !== 'owed' ? clear : null}>{v.q ? `No bill matches "${v.q}".` : 'No bills here.'}</Empty>}
      {list.length > 0 && v.show !== 'paid' && <p className="total"><span>{count(list.length, 'bill')}</span><b>{inr(list.reduce((s, b) => s + b.balance, 0))}</b></p>}</section></>}>
    {cur ? <Bill key={cur.id} b={cur} next={first?.id !== cur.id ? first : null} /> : <><Back href={to('collect')}>All bills</Back><Title>We cannot find bill {id}</Title><p className="sub">It may have been undone or reset.</p></>}
  </Split>
}

function Bill({ b, next }) {
  const { book, act } = useStore(), [open, setOpen] = useState(null), wide = useWide(), close = () => setOpen(null), received = b.payments.reduce((s, p) => s + p.amount, 0)
  const expect = comingUp(book, 365).filter(i => i.bill === b.id), [tone, text] = state(b)
  return <>
    {!wide && <Back href={to('collect')}>All bills</Back>}
    <div className="bill">
      <section className="slip" aria-label={`Bill ${b.id}`}>
        <div className="head"><div><Title>{b.buyer}</Title><p>{b.kind}, bill {b.id}</p></div><span className={'stamp ' + tone}>{b.settled || b.late <= 0 || b.nextPart ? text : when(b)}</span></div>
        <p className="sum">{inr(b.settled ? b.amount : b.balance)}{!b.settled && received > 0 && <small> left of {inr(b.amount)}</small>}</p>
        <dl><div><dt>Agreed</dt><dd>{b.agreement ? count(b.agreedDays ?? 45, 'day') : 'Nothing written'}</dd></div><div><dt>Law allows</dt><dd>{count(allowed(b), 'day')}</dd></div><div><dt>Due</dt><dd>{niceDate(b.due)}</dd></div><div><dt>Interest</dt><dd>{inr(b.interest)}</dd></div></dl>
        {!b.settled && <div className="btns"><button className="btn" onClick={() => setOpen('pay')}>Record payment</button><button className="btn2" onClick={() => setOpen('promise')}>{b.parts.length ? 'Change promise' : 'Agree a date'}</button><button className="btn2" onClick={() => setOpen('off')}>Write off</button></div>}
        <svg className="tear" width="100%" height="9" aria-hidden="true"><defs><pattern id="fin-tear" width="14" height="9" patternUnits="userSpaceOnUse"><path d="M0 0h14L7 9z" /></pattern></defs><rect width="100%" height="9" fill="url(#fin-tear)" /></svg>
      </section>
      <section className="panel" aria-label="What to do next">
        <div className="who"><Face look={b.look} size={48} /><p>{b.contact}<span>Accounts, {b.buyer}</span></p></div>
        <h2>{b.step}</h2><p className="why">{b.broken && `They promised ${inr(b.broken.amount)} by ${date(b.broken.date)} and it did not come. `}{b.off ? `You wrote off ${inr(b.off.amount)} on ${date(b.off.date)}. ${b.off.reason}.` : b.why}</p>
        {!b.settled && <Message text={message(b)}>{b.contactedNow ? <span className="did">{Icon.tick} Contacted {b.contacted.at(-1) === book.today ? 'today' : date(b.contacted.at(-1))}</span> : <button className="btn alt" onClick={() => act('contacted', { bill: b.id })}>Mark as contacted</button>}</Message>}
        <p className="links">{b.caseId && <a href={to('loss', b.caseId)}>See case {b.caseId} in Money loss</a>}{next && (b.contactedNow || b.settled || b.nextPart) && <a href={to('collect', next.id)}>Next to call: {next.buyer}</a>}</p>
      </section>
    </div>
    {b.parts.length > 0 && <section className="card"><h3>{b.parts.length > 1 ? 'Payment plan' : 'Promise'}</h3><ul className="history">{b.parts.map(p => <li key={p.date} className={p.state === 'kept' ? 'good' : p.state === 'broken' ? 'bad' : ''}><time dateTime={p.date}>{date(p.date)}</time><span>{inr(p.amount)}</span><Status tone={p.state === 'kept' ? 'ok' : p.state === 'broken' ? 'bad' : ''}>{p.state === 'kept' ? 'Paid' : p.state === 'broken' ? 'Not paid' : p.left < p.amount ? `${inr(p.left)} left` : 'Expected'}</Status></li>)}</ul></section>}
    {!b.settled && <p className="note flat">{expect.length ? `The cash forecast expects ${inr(expect.reduce((s, e) => s + e.amount, 0))} from this bill, ${expect.length > 1 ? 'starting ' : ''}on ${date(expect[0].date)}${expect[0].note === 'promised' ? ', as promised' : expect[0].note === 'due that day' ? '' : `, because this buyer ${expect[0].note}`}.` : 'This bill is not in the cash forecast, because no date is agreed.'}</p>}
    <History rows={billHistory(book, b)} />
    <section className="card"><h3>What was sold</h3><Lines lines={b.lines} /></section>
    <More label={`Change the facts for ${b.buyer}`}>
      <Check label="We have a written agreement" on={!!b.agreement} set={v => act('facts', { buyer: b.buyerId, agreement: v })} />
      <Check label="Buyer is on TReDS, where banks pay bills early" on={b.buyerOnTreds} set={v => act('facts', { buyer: b.buyerId, buyerOnTreds: v })} />
      <div className="fields">{b.agreement && <Num label="Days agreed in writing" value={b.agreedDays ?? 45} min={1} max={365} set={v => act('facts', { buyer: b.buyerId, agreedDays: Math.round(v) })} />}<Num label="Bank rate for all bills, % (up to 30)" value={book.rate} step={0.25} max={30} set={rate => act('facts', { rate })} /></div>
      <p className="sub">These change every bill of this buyer. They give {b.share}% of your sales. Interest is three times the bank rate, added monthly. Check the current rate.</p></More>
    <p className="foot">A planning aid, not legal or tax advice.</p>
    {open === 'pay' && <PaySheet b={b} close={close} />}{open === 'promise' && <PromiseSheet b={b} close={close} />}
    {open === 'off' && <ReasonSheet close={close} title={`Write off ${inr(b.balance)}?`} note={`You stop asking ${b.buyer} for this money. It is counted as lost in Money loss and Reports.`} options={LOSS.writeoff.reasons.accept} type="writeOff" body={{ bill: b.id }} button="Write off" />}
  </>
}
export function Lines({ lines }) {
  const { book } = useStore()
  return <table className="lines"><thead><tr><th scope="col">Item</th><th scope="col" className="num">Quantity</th><th scope="col" className="num">Rate</th><th scope="col" className="num">Amount</th></tr></thead><tbody>{lines.map(l => { const i = book.items.find(x => x.id === l.item); return <tr key={l.item}><td>{i.name}</td><td className="num">{l.qty.toLocaleString('en-IN')} {i.unit}</td><td className="num">{inr(l.rate)}</td><td className="num">{inr(l.qty * l.rate)}</td></tr> })}</tbody></table>
}
export function PaySheet({ b, close }) {
  const { book } = useStore(), [amount, setAmount] = useState(String(b.balance)), [method, setMethod] = useState('Bank transfer'), [on, setOn] = useState(book.today), [rest, setRest] = useState('later'), [why, setWhy] = useState('')
  const n = Number(amount), left = b.balance - n, ask = n > 0 && left > 0 && !b.caseId
  const check = () => n < 1 || n > b.balance ? [`Enter an amount from ₹1 to ${inr(b.balance)}.`, 'amount'] : !on || on > book.today || on < b.accepted ? [`Enter a date from ${niceDate(b.accepted)} to today.`, 'date'] : ask && rest === 'no' && !why.trim() ? ['Write the reason they gave.', 'why'] : null
  return <Sheet title={`Payment from ${b.buyer}`} close={close}><ActForm close={close} button="Save payment" check={check} make={() => ({ type: 'pay', bill: b.id, amount: n, date: on, method, refused: ask && rest === 'no' ? why.trim() : undefined })}>{err => <>
    <Field label="Amount received, ₹" err={err?.field === 'amount' && err.text} hint={left > 0 && n > 0 ? `Part payment. ${inr(left)} stays unpaid on ${b.id}.` : `${inr(b.balance)} is owed on ${b.id}.`}>{p => <Money {...p} value={amount} onChange={setAmount} />}</Field>
    <div className="two"><Field label="How it was paid">{p => <select {...p} value={method} onChange={e => setMethod(e.target.value)}>{['Bank transfer', 'UPI', 'Cheque', 'Cash'].map(m => <option key={m}>{m}</option>)}</select>}</Field>
      <Field label="Date received" err={err?.field === 'date' && err.text}>{p => <input type="date" {...p} value={on} max={book.today} min={b.accepted} onChange={e => setOn(e.target.value)} />}</Field></div>
    {ask && <fieldset className="reasons"><legend>What about the other {inr(left)}?</legend><label><input type="radio" name="rest" checked={rest === 'later'} onChange={() => setRest('later')} />Still to come</label><label><input type="radio" name="rest" checked={rest === 'no'} onChange={() => setRest('no')} />They will not pay it. Open a case in Money loss</label></fieldset>}
    {ask && rest === 'no' && <Field label="Reason they gave" err={err?.field === 'why' && err.text}>{p => <input type="text" {...p} value={why} onChange={e => setWhy(e.target.value)} />}</Field>}</>}</ActForm></Sheet>
}
function PromiseSheet({ b, close }) {
  const { book } = useStore(), [many, setMany] = useState(1), [on, setOn] = useState(addDays(book.today, 7)), each = Math.floor(b.balance / many)
  const parts = on ? Array.from({ length: many }, (_, i) => [addMonths(on, i), i === many - 1 ? b.balance - each * (many - 1) : each]) : []
  const check = () => (!on || on <= book.today ? ['Pick a date after today.', 'date'] : null)
  return <Sheet title={`Agree a date with ${b.buyer}`} close={close}><p className="sub">{inr(b.balance)} is owed. The dates you agree are added to the cash forecast.</p><ActForm close={close} check={check} button={many > 1 ? 'Save plan' : 'Save promise'} make={() => ({ type: 'promise', bill: b.id, parts })}>{err => <div className="two">
    <Field label="Number of payments">{p => <select {...p} value={many} onChange={e => setMany(Number(e.target.value))}><option value={1}>One payment</option>{[2, 3, 4, 6].map(n => <option key={n} value={n}>{n}, one each month</option>)}</select>}</Field>
    <Field label={many > 1 ? 'First payment on' : 'They will pay on'} err={err && err.text}>{p => <input type="date" {...p} value={on} min={addDays(book.today, 1)} onChange={e => setOn(e.target.value)} />}</Field>
    {many > 1 && parts.length > 0 && <ul className="plan">{parts.map(([d, a]) => <li key={d}><span>{niceDate(d)}</span><b>{inr(a)}</b></li>)}</ul>}</div>}</ActForm></Sheet>
}

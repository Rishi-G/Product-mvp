import { useState } from 'react'
import { date, inr } from '../../../shared/ui.jsx'
import { LOSS, addDays, allowed, lossMessage, lossTotals, message, niceDate, payableLeft, readBill, readCases } from '../logic.js'
import { to, useStore, useWide } from '../store.jsx'
import { ActForm, Back, Chips, Empty, Field, History, Legend, Message, Money, Parts, ReasonSheet, Search, Sheet, Split, Status, Title } from '../parts.jsx'
import { PaySheet } from './Collect.jsx'

const WORD = { open: ['bad', 'To decide'], asked: ['warn', 'Asked'], billed: ['warn', 'Billed, not paid'], recovered: ['ok', 'Recovered'], accepted: ['off', 'Lost'], dismissed: ['off', 'Not a loss'] }
const SHOW = { open: c => c.active, closed: c => !c.active, all: () => true }
export default function Loss({ id }) {
  const { book, view } = useStore(), [v, set] = view('loss', { q: '', show: 'open', type: '' }), wide = useWide()
  const all = readCases(book), t = lossTotals(book), sel = id || (wide ? all[0].id : ''), cur = all.find(c => c.id === sel), q = v.q.trim().toLowerCase()
  const list = all.filter(c => SHOW[v.show](c) && (!v.type || c.type === v.type) && `${c.who} ${c.name} ${c.id} ${c.ref}`.toLowerCase().includes(q))
  return <Split id={sel} list={<>
    <h1 {...(!id && { 'data-head': '' })} tabIndex={-1}>{t.open > 0 ? `${inr(t.open)} is leaking` : 'No open leaks'}</h1>
    <p className="sub">Found by comparing your bills, deliveries, supplier bills, bank entries and counts.</p>
    <section className="card" aria-label="Total found so far"><Parts parts={[{ key: 'good', name: 'Recovered', value: t.recovered }, { key: 'wait', name: 'Billed, not paid', value: t.waiting }, { key: 'openc', name: 'To act on', value: t.open }, { key: 'gone', name: 'Lost', value: t.lost }]} />
      <Legend items={[['good', 'Recovered', inr(t.recovered)], ...(t.waiting ? [['wait', 'Billed, not paid', inr(t.waiting)]] : []), ['openc', 'To act on', inr(t.open)], ['gone', 'Lost', inr(t.lost)]]} /></section>
    <section className="card list" aria-label="Cases"><div className="tools"><Search label="Search cases" value={v.q} set={q => set({ q })} /><Chips label="Show cases" value={v.show} set={show => set({ show })} options={[['open', 'Open'], ['closed', 'Closed'], ['all', 'All']].map(([k, n]) => [k, n, all.filter(SHOW[k]).length])} />
      <label className="sort">Kind<select value={v.type} onChange={e => set({ type: e.target.value })}><option value="">All kinds</option>{Object.entries(LOSS).map(([k, l]) => <option key={k} value={k}>{l.name}</option>)}</select></label></div>
      {list.length ? <ul className="rows">{list.map(c => <li key={c.id}><a data-item={c.id} href={to('loss', c.id)} aria-current={c.id === sel ? 'true' : undefined}><span><b>{c.name}</b><small>{c.who}, {date(c.date)}</small></span><span className="num"><b>{inr(c.active ? c.left : c.amount)}</b><Status tone={WORD[c.status][0]}>{WORD[c.status][1]}</Status></span></a></li>)}</ul> : <Empty clear={() => set({ q: '', show: 'open', type: '' })}>{v.q || v.type ? 'No case matches.' : 'No open cases. New ones appear when records do not agree.'}</Empty>}</section></>}>
    {cur ? <Case key={cur.id} c={cur} /> : <><Back href={to('loss')}>All cases</Back><Title>We cannot find case {id}</Title><p className="sub">It may have been undone or reset.</p></>}
  </Split>
}

// Two records side by side. A row marked true is where they differ.
function evidence(book, c) {
  const item = c.item && book.items.find(i => i.id === c.item), pay = c.payable && book.payables.find(p => p.id === c.payable), ls = l => l.map(x => { const i = book.items.find(y => y.id === x.item); return [i.name, `${x.qty} ${i.unit}`] })
  if (c.type === 'unbilled') { const x = book.deliveries.find(y => y.id === c.delivery), b = book.bills.find(y => y.id === x.bill); return [['Delivery ' + x.id, [['Accepted', niceDate(x.date)], ...ls(x.lines), ['Worth', inr(c.amount)]]], b ? ['Bill ' + b.id, [['Raised', niceDate(b.date)], ...ls(b.lines), ['Total', inr(b.amount)]]] : ['Bill', null, 'No bill was ever raised for this delivery']] }
  if (c.type === 'double') { const a = book.payables.find(p => p.id === c.first), r = p => [['Date', niceDate(p.date)], ...ls(p.lines), ['Total', inr(p.amount)], ['Goods received', p.goods ? 'Yes' : 'No', !p.goods], ['Payment', payableLeft(book, p) > 0 ? `Due ${date(p.due)}` : p.cut ? 'Refused' : 'Paid']]; return [['Bill ' + a.id, r(a)], ['Bill ' + pay.id, r(pay)]] }
  if (c.type === 'rate') { const l = pay.lines.find(x => x.item === c.item), q = [['Item', item.name], ['Quantity', `${l.qty} ${item.unit}`]]; return [['Agreed rate', [...q, ['Rate', inr(item.cost)], ['Should cost', inr(item.cost * l.qty)]]], ['Bill ' + pay.id, [...q, ['Rate', inr(l.rate), true], ['Charged', inr(l.rate * l.qty), true]]]] }
  if (c.type === 'bank') { const e = book.cash.find(x => x.id === c.entry); return [['Account terms', [['Charge', e.label], ['Allowed', e.agreed ? inr(e.agreed) : 'Not listed']]], ['Bank entry', [['Date', niceDate(e.date)], ['Charge', e.label], ['Taken', inr(-e.amount), true]]]] }
  if (c.type === 'stock') return [['Stock book', [['Item', item.name], ['Should be', `${c.was} ${item.unit}`], ['Cost each', inr(item.cost)]]], ['Count on ' + date(c.date), [['Item', item.name], ['Counted', `${c.was - c.short} ${item.unit}`, true], ['Missing', `${c.short} ${item.unit}`, true]]]]
  const b = readBill(book, book.bills.find(x => x.id === c.bill)), got = b.payments.reduce((s, p) => s + p.amount, 0), last = b.payments.at(-1)
  return [['Bill ' + b.id, [['Raised', niceDate(b.date)], ['Total', inr(b.amount)]]], ['Money received', [['Last payment', last ? niceDate(last.date) : 'None'], ['Received', inr(got), got < b.amount], ...(b.balance ? [['Still unpaid', inr(b.balance), true]] : [])]]]
}
const DUE = { asked: 'Waiting for an answer' }
function advice(book, c) {
  if (c.status === 'recovered') return ['Money recovered', c.saved ? `${inr(c.saved)} was not paid out.` : `${inr(c.back)} is back in cash.`]
  if (c.status === 'accepted') return ['Counted as lost', `${c.reason}.`]
  if (c.status === 'dismissed') return ['Not a loss', `${c.reason}.`]
  if (c.type === 'unbilled') { const x = book.deliveries.find(y => y.id === c.delivery), days = allowed(book.buyers[x.buyer]); return c.status === 'billed' ? ['Collect it like any other bill', c.back ? `${inr(c.back)} has come in on ${c.bill}. ${inr(c.left)} is still to come.` : `Nothing has come in on ${c.bill} yet. It is now in Collect and in your cash forecast.`] : ['Raise the bill now', `The goods were accepted on ${date(x.date)}, so payment falls due on ${date(addDays(x.date, days))}. Every day you wait is a day lost.`] }
  if (c.type === 'double') return ['Do not pay the second bill', 'The lines are the same and only one delivery arrived. Refusing takes it out of your cash forecast.']
  if (c.type === 'short') return [DUE[c.status] ?? 'Ask for the rest, or accept it', `They kept back ${inr(c.left)}. Reason given: ${c.reason.toLowerCase()}.`]
  if (c.type === 'stock') return ['Look for it, then decide', 'Check the shelves and the last few deliveries before you call it lost.']
  if (c.type === 'rate') return c.canStop ? ['Pay only the agreed rate', 'This bill is not paid yet, so you can still correct it.'] : [DUE[c.status] ?? 'Ask for the difference', 'The bill is already paid, so ask for the money or a credit note.']
  return [DUE[c.status] ?? 'Ask the bank to reverse it', 'This charge is not in your account terms.']
}
function Case({ c }) {
  const { book, act } = useStore(), wide = useWide(), [open, setOpen] = useState(null), close = () => setOpen(null), [head, why] = advice(book, c), bill = c.bill && readBill(book, book.bills.find(b => b.id === c.bill))
  const text = c.type === 'short' ? message(bill) : lossMessage(book, c), asks = ['rate', 'bank', 'short'].includes(c.type) && !c.canStop, R = LOSS[c.type].reasons
  const rows = [{ date: c.date, text: `Found, ${inr(c.amount)}`, bad: true }, ...(c.asked ? [{ date: c.asked, text: 'Asked for the money' }] : []), ...(c.type === 'unbilled' && c.bill ? [{ date: bill.date, text: `Bill ${c.bill} raised` }] : []), ...book.cash.filter(e => e.case === c.id).map(e => ({ date: e.date, text: `${inr(e.amount)} came back, ${e.method}`, good: true })), ...(c.closed ? [{ date: c.closed, text: c.saved ? `Refused, ${inr(c.saved)} not paid` : WORD[c.status][1] + (c.reason && c.status !== 'recovered' ? `. ${c.reason}` : '') }] : [])].sort((a, b) => b.date.localeCompare(a.date))
  return <>
    {!wide && <Back href={to('loss')}>All cases</Back>}
    <div className="case-head"><div><Title>{c.name}</Title><p className="sub">{c.who}, case {c.id}</p></div><div className="num"><b className="sum">{inr(c.amount)}</b><Status tone={WORD[c.status][0]}>{WORD[c.status][1]}</Status></div></div>
    <div className="evidence">{evidence(book, c).map(([title, list, none]) => <section key={title} className={list ? 'slip2' : 'slip2 none'}><h2>{title}</h2>{list ? <dl>{list.map(([k, val, hot]) => <div key={k} className={hot ? 'hot' : ''}><dt>{k}</dt><dd>{val}</dd></div>)}</dl> : <p>{none}</p>}</section>)}</div>
    <section className="panel" aria-label="What to do next"><h2>{head}</h2><p className="why">{why}</p>
      {c.active && <>{c.status === 'billed' ? <div className="btns"><a className="btn gold" href={to('collect', c.bill)}>Open bill {c.bill}</a></div>
        : c.type === 'unbilled' ? <div className="btns"><button className="btn gold" onClick={() => act('raise', { case: c.id })}>Raise bill for {inr(c.amount)}</button></div>
        : c.canStop ? <div className="btns"><button className="btn gold" onClick={() => act('stop', { case: c.id })}>{c.type === 'double' ? `Refuse bill ${c.payable}` : `Pay ${inr(c.left)} less`}</button></div>
        : c.type === 'stock' ? <div className="btns"><button className="btn gold" onClick={() => setOpen('found')}>We found it</button><button className="btn alt" onClick={() => setOpen('back')}>Someone paid for it</button></div>
        : <Message text={text}>{c.status === 'open' ? <button className="btn alt" onClick={() => act('ask', { case: c.id })}>Mark as asked</button> : <button className="btn alt" onClick={() => setOpen('back')}>Record money back</button>}</Message>}
        <p className="links">{asks && c.status === 'open' && <button onClick={() => setOpen('back')}>Record money back</button>}{c.status !== 'billed' && <><button onClick={() => setOpen('accept')}>Accept as lost</button>{c.type !== 'stock' && <button onClick={() => setOpen('dismiss')}>Not a loss</button>}</>}</p></>}
      {c.type === 'short' && <p className="links"><a href={to('collect', c.bill)}>Open bill {c.bill}</a></p>}{c.type === 'stock' && <p className="links"><a href={to('stock', c.item)}>See this item in Stock</a></p>}</section>
    <History rows={rows} />
    {open === 'accept' && <ReasonSheet close={close} title={`Accept ${inr(c.left)} as lost?`} note={c.bill ? 'The rest of the bill is written off too.' : 'It is added to money lost in Reports.'} options={R.accept} type="accept" body={{ case: c.id }} button="Accept as lost" />}
    {open === 'dismiss' && <ReasonSheet close={close} title="Not a loss?" note="The case is closed and its amount is not counted." options={R.dismiss} type="dismiss" body={{ case: c.id }} button="Close case" />}
    {open === 'found' && <ReasonSheet close={close} title={`Put ${c.short} back into stock?`} note="The stock book goes up again and nothing is counted as lost." options={['Found in another place', ...R.dismiss]} type="dismiss" body={{ case: c.id }} button="Put back" />}
    {open === 'back' && (c.type === 'short' ? <PaySheet b={bill} close={close} /> : <BackSheet c={c} close={close} />)}
  </>
}
function BackSheet({ c, close }) {
  const { book } = useStore(), [amount, setAmount] = useState(String(c.left)), [method, setMethod] = useState('Bank transfer'), [on, setOn] = useState(book.today), n = Number(amount)
  const check = () => n < 1 || n > c.left ? [`Enter an amount from ₹1 to ${inr(c.left)}.`, 'amount'] : !on || on > book.today || on < c.date ? [`Enter a date from ${niceDate(c.date)} to today.`, 'date'] : null
  return <Sheet title={`Money back from ${c.type === 'stock' ? 'whoever paid' : c.type === 'bank' ? 'the bank' : c.who}`} close={close}><ActForm close={close} check={check} button="Save money back" make={() => ({ type: 'back', case: c.id, amount: n, date: on, method })}>{err => <>
    <Field label="Amount received, ₹" err={err?.field === 'amount' && err.text} hint={`${inr(c.left)} is still open in this case.`}>{p => <Money {...p} value={amount} onChange={setAmount} />}</Field>
    <div className="two"><Field label="How it came back">{p => <select {...p} value={method} onChange={e => setMethod(e.target.value)}>{['Bank transfer', 'UPI', 'Cheque', 'Cash'].map(m => <option key={m}>{m}</option>)}</select>}</Field><Field label="Date received" err={err?.field === 'date' && err.text}>{p => <input type="date" {...p} value={on} min={c.date} max={book.today} onChange={e => setOn(e.target.value)} />}</Field></div></>}</ActForm></Sheet>
}

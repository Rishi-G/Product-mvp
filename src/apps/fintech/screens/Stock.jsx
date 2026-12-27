import { useState } from 'react'
import { count, date, inr } from '../../../shared/ui.jsx'
import { STATUS, addDays, forecast, itemHistory, niceDate, readStock, tryOut } from '../logic.js'
import { to, useStore, useWide } from '../store.jsx'
import { ActForm, Back, Chips, Empty, Field, Money, QtyChart, Search, Sheet, Split, Status, Title } from '../parts.jsx'

export const TONE = { low: 'bad', healthy: 'ok', slow: 'warn', dead: 'off' }
const ORDER = ['low', 'dead', 'slow', 'healthy'], num = n => n.toLocaleString('en-IN')
export const lasts = i => (i.left === null ? 'No sale in 90 days' : i.left > 365 ? 'Over a year left' : `${count(i.left, 'day')} left`)
export default function Stock({ id }) {
  const { book, view } = useStore(), [v, set] = view('stock', { q: '', show: 'all' }), wide = useWide()
  const all = readStock(book).sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || (a.left ?? 1e9) - (b.left ?? 1e9)), low = all.filter(i => i.status === 'low'), need = low.filter(i => !i.onOrder), sel = id || (wide ? all[0].id : ''), cur = all.find(i => i.id === sel), q = v.q.trim().toLowerCase()
  const list = all.filter(i => (v.show === 'all' || i.status === v.show) && `${i.name} ${i.supplierName}`.toLowerCase().includes(q)), stuck = all.filter(i => ['slow', 'dead'].includes(i.status)).reduce((s, i) => s + i.value, 0)
  return <Split id={sel} list={<>
    <h1 {...(!id && { 'data-head': '' })} tabIndex={-1}>{need.length ? `${count(need.length, 'item')} to reorder now` : 'Nothing to reorder today'}</h1>
    <p className="sub">Stock is worth {inr(all.reduce((s, i) => s + i.value, 0))} at cost. {inr(stuck)} of it is slow or dead.</p>
    <section className="card list" aria-label="All items"><div className="tools"><Search label="Search items or supplier" value={v.q} set={q => set({ q })} /><Chips label="Show items" value={v.show} set={show => set({ show })} options={[['all', 'All', all.length], ...ORDER.map(s => [s, STATUS[s], all.filter(i => i.status === s).length])]} /></div>
      {list.length ? <ul className="rows stockrows">{list.map(i => <li key={i.id}><a data-item={i.id} href={to('stock', i.id)} aria-current={i.id === sel ? 'true' : undefined}><span><b>{i.name}</b><small>{num(i.qty)} {i.unit}, {inr(i.value)}</small></span><span className="num"><Status tone={TONE[i.status]}>{STATUS[i.status]}</Status><small>{i.onOrder ? `${num(i.onOrder)} on order` : lasts(i)}</small></span></a></li>)}</ul> : <Empty clear={() => set({ q: '', show: 'all' })}>No item matches.</Empty>}</section></>}>
    {cur ? <Item key={cur.id} i={cur} /> : <><Back href={to('stock')}>All stock</Back><Title>We cannot find this item</Title></>}
  </Split>
}
const TYPE = { out: 'Sent', in: 'Received', count: 'Count', found: 'Found' }
function Item({ i }) {
  const { book, act } = useStore(), wide = useWide(), [open, setOpen] = useState(null), [all, setAll] = useState(false), close = () => setOpen(null), rows = itemHistory(book, i.id), shown = all ? rows : rows.slice(0, 6), cases = book.cases.filter(c => c.item === i.id && c.type === 'stock' && c.status === 'open')
  const say = i.onOrder ? `${num(i.onOrder)} ${i.unit} on order` : { low: `Order ${num(i.suggest)} ${i.unit} now`, healthy: 'Enough for now', slow: 'Do not buy more yet', dead: 'Clear this stock' }[i.status]
  const why = i.onOrder ? `Expected ${date(i.orders[0].arrives)} from ${i.supplierName}.` : { low: `${lasts(i)}, and ${i.supplierName} takes ${i.lead} days. This order covers about 30 days of sales after it arrives.`, healthy: `You sell about ${num(Math.round(i.perDay * 30))} ${i.unit} a month.`, slow: `At the present pace it takes ${i.left > 365 ? 'over a year' : count(i.left, 'day')} to sell. ${inr(i.value)} is tied up here.`, dead: `Nothing sold in 90 days. ${inr(i.value)} is tied up. Offer it at a discount or return it to ${i.supplierName}.` }[i.status]
  return <>
    {!wide && <Back href={to('stock')}>All stock</Back>}
    <div className="case-head"><div><Title>{i.name}</Title><p className="sub">{i.supplierName}, {inr(i.cost)} per {i.unit}</p></div><Status tone={TONE[i.status]}>{STATUS[i.status]}</Status></div>
    <section className="card"><dl className="trio"><div><dt>In store</dt><dd>{num(i.qty)} {i.unit}</dd></div><div><dt>Value at cost</dt><dd>{inr(i.value)}</dd></div><div><dt>Will last</dt><dd>{i.left === null ? 'No sales' : i.left > 365 ? 'Over a year' : count(i.left, 'day')}</dd></div></dl><QtyChart rows={rows} unit={i.unit} from={book.start} today={book.today} /></section>
    <section className="panel" aria-label="What to do next"><h2>{say}</h2><p className="why">{why}</p><div className="btns">
      {i.onOrder ? <button className="btn gold" onClick={() => act('arrived', { order: i.orders[0].id })}>Goods have arrived</button> : i.status === 'low' ? <button className="btn gold" onClick={() => setOpen('order')}>Order stock</button> : null}
      <button className={'btn ' + (i.onOrder || i.status === 'low' ? 'alt' : 'gold')} onClick={() => setOpen('count')}>Count stock</button>{i.status === 'healthy' && !i.onOrder && <button className="btn alt" onClick={() => setOpen('order')}>Order stock</button>}</div>
      {cases.map(c => <p className="links" key={c.id}><a href={to('loss', c.id)}>{c.short} {i.unit} missing, case {c.id}</a></p>)}</section>
    <section className="card"><h3>Movements</h3>{rows.length ? <table className="moves"><thead><tr><th scope="col">Date</th><th scope="col">What</th><th scope="col" className="num">Change</th><th scope="col" className="num">In store</th></tr></thead><tbody>{shown.map(m => { const d = m.type === 'out' && book.deliveries.find(x => x.id === m.ref), p = m.type === 'in' && book.payables.find(x => x.id === m.ref); return <tr key={m.n} className={m.type === 'count' && m.qty < 0 ? 'bad' : ''}><td>{date(m.date)}</td><td>{d ? (d.bill ? <a href={to('collect', d.bill)}>{book.buyers[d.buyer].buyer}</a> : book.buyers[d.buyer].buyer) : p ? p.label : m.type === 'count' ? 'Stock count' : 'Found again'}<small>{TYPE[m.type]}{d || p ? `, ${m.ref}${d && !d.bill ? ', no bill' : ''}` : ''}</small></td><td className="num">{m.qty > 0 ? '+' : ''}{num(m.qty)}</td><td className="num">{num(m.after)}</td></tr> })}</tbody></table> : <p className="sub">Nothing has moved since {niceDate(book.start)}.</p>}
      {rows.length > 6 && <button className="btn2" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${rows.length}`}</button>}</section>
    {open === 'count' && <CountSheet i={i} close={close} />}{open === 'order' && <OrderSheet i={i} close={close} />}
  </>
}
function CountSheet({ i, close }) {
  const [n, set] = useState(''), gap = n === '' ? null : Number(n) - i.qty
  return <Sheet title={`Count ${i.name}`} close={close}><ActForm close={close} button="Save count" check={() => (n === '' ? ['Enter what you counted. Enter 0 if there is none.'] : null)} make={() => ({ type: 'count', item: i.id, counted: Number(n) })}>{err => <>
    <Field label={`Counted in the store, ${i.unit}`} err={err?.text}>{p => <Money {...p} value={n} onChange={set} />}</Field>
    <dl className="compare" aria-live="polite"><div><dt>Stock book says</dt><dd>{num(i.qty)}</dd></div><div className={gap < 0 ? 'hot' : ''}><dt>Difference</dt><dd>{gap === null ? 'Not counted yet' : gap === 0 ? 'None' : `${gap > 0 ? '+' : ''}${num(gap)}, ${inr(Math.abs(gap) * i.cost)}`}</dd></div></dl>
    {gap < 0 && <p className="sub">Saving corrects the stock book and opens a case in Money loss.</p>}</>}</ActForm></Sheet>
}
function OrderSheet({ i, close }) {
  const { book } = useStore(), [n, set] = useState(String(i.suggest || '')), q = Number(n), now = forecast(book).low, then = q > 0 ? forecast(tryOut(book, { type: 'order', item: i.id, qty: q })).low : now
  return <Sheet title={`Order ${i.name}`} close={close}><p className="sub">{i.supplierName} delivers by {date(addDays(book.today, i.lead))}. You pay by {date(addDays(book.today, i.terms))}.</p><ActForm close={close} button="Save order" make={() => ({ type: 'order', item: i.id, qty: q })}>{err => <>
    <Field label={`Quantity, ${i.unit}`} err={err?.text} hint={i.suggest ? `We suggest ${num(i.suggest)}, from your last 90 days of sales.` : undefined}>{p => <Money {...p} value={n} onChange={set} />}</Field>
    <dl className="compare" aria-live="polite"><div><dt>This order costs</dt><dd>{inr(q * i.cost)}</dd></div><div className={then.balance < 0 ? 'hot' : ''}><dt>Lowest cash becomes</dt><dd>{inr(then.balance)} on {date(then.date)}</dd></div></dl>
    {then.balance < 0 && <p className="err">Cash runs short with this order. Order less, or agree payment dates in Collect first.</p>}<p className="hint">The order is only noted here. Nothing is sent to the supplier.</p></>}</ActForm></Sheet>
}

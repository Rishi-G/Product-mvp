import { count, inr } from '../../../shared/ui.jsx'
import { CSV, STATUS, ZONES, lossReport, monthName, owedByAge, salesByMonth, stockReport } from '../logic.js'
import { to, useStore } from '../store.jsx'
import { Chips, Icon, Legend, MonthChart, Parts, Rs } from '../parts.jsx'
import { TONE } from './Stock.jsx'

const NAME = { sales: 'Billed and received', owed: 'Who owes you', stock: 'Stock value', loss: 'Money lost and recovered' }
const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0)
function Report({ id, says, months, children }) {
  const { book } = useStore()
  const save = () => { const a = document.createElement('a'), url = URL.createObjectURL(new Blob(['\ufeff' + CSV[id](book, months)], { type: 'text/csv;charset=utf-8' })); a.href = url; a.download = `dueright-${id}-${book.today}.csv`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000) }
  return <section className="card report" aria-labelledby={'r-' + id}><header><h2 id={'r-' + id}>{NAME[id]}</h2><button className="btn2" onClick={save} aria-label={`Download ${NAME[id]} as CSV`}>{Icon.down}CSV</button></header><p className="says">{says}</p>{children}</section>
}
export default function Reports() {
  const { book, view } = useStore(), [v, set] = view('reports', { months: 6 }), n = v.months, period = n === 1 ? 'this month' : `in the last ${n} months`
  const s = salesByMonth(book, n), billed = s.reduce((a, m) => a + m.billed, 0), received = s.reduce((a, m) => a + m.received, 0), o = owedByAge(book), k = stockReport(book), l = lossReport(book, n), slow = k.stuck.reduce((a, i) => a + i.value, 0), diff = received - billed
  return <>
    <h1 data-head tabIndex={-1}>How the business is doing</h1>
    <Chips label="Period" value={n} set={months => set({ months })} options={[[1, 'This month'], [3, '3 months'], [6, '6 months']]} />
    <div className="reports">
      <Report id="sales" months={n} says={`You billed ${inr(billed)} ${period} and received ${inr(received)}. ${diff < 0 ? `That is ${inr(-diff)} less coming in than going onto bills.` : `That is ${inr(diff)} more than you billed, because older bills were paid.`}`}>
        <Legend items={[['billed', 'Billed'], ['received', 'Received']]} />{n > 1 && <MonthChart rows={s} name={monthName} />}
        <table><thead><tr><th scope="col">Month</th><th scope="col" className="num">Billed</th><th scope="col" className="num">Received</th><th scope="col" className="num">Difference</th></tr></thead><tbody>{[...s].reverse().map(m => <tr key={m.month}><td>{monthName(m.month)}</td><td className="num"><Rs n={m.billed} /></td><td className="num"><Rs n={m.received} /></td><td className="num"><Rs n={m.received - m.billed} sign /></td></tr>)}</tbody><tfoot><tr><th scope="row">Total</th><td className="num"><Rs n={billed} /></td><td className="num"><Rs n={received} /></td><td className="num"><Rs n={diff} sign /></td></tr></tfoot></table></Report>
      <Report id="owed" says={o.total ? `Buyers owe you ${inr(o.total)} today. ${pct(o.late, o.total)}% of it is late, and ${o.rows[0].buyer} alone owes ${inr(o.rows[0].total)}.` : 'Nobody owes you money today.'}>
        <Legend items={ZONES.map((z, i) => ['z' + i, z, inr(o.ages[i])])} />
        <table className="bars"><thead><tr><th scope="col">Buyer</th><th scope="col"><span className="sr">By age</span></th><th scope="col" className="num">Owes</th></tr></thead><tbody>{o.rows.map(r => <tr key={r.id}><td>{r.buyer}</td><td><Parts of={o.rows[0].total} parts={r.ages.map((x, i) => ({ key: 'z' + i, name: ZONES[i], value: x }))} /><span className="sr">{r.ages.map((x, i) => (x ? `${ZONES[i]} ${inr(x)}. ` : '')).join('')}</span></td><td className="num"><Rs n={r.total} /></td></tr>)}</tbody><tfoot><tr><th scope="row">Total</th><td /><td className="num"><Rs n={o.total} /></td></tr></tfoot></table></Report>
      <Report id="stock" says={`Your store holds ${inr(k.total)} of goods today. ${inr(slow)}, or ${pct(slow, k.total)}%, is in items that sell slowly or not at all.`}>
        <Parts parts={['healthy', 'low', 'slow', 'dead'].map(x => ({ key: 's-' + x, name: STATUS[x], value: k.by.find(b => b.status === x).value }))} /><Legend items={['healthy', 'low', 'slow', 'dead'].map(x => { const b = k.by.find(y => y.status === x); return ['s-' + x, `${STATUS[x]}, ${count(b.items, 'item')}`, inr(b.value)] })} />
        <table><thead><tr><th scope="col">Slow and dead items</th><th scope="col">Status</th><th scope="col" className="num">Value</th></tr></thead><tbody>{k.stuck.map(i => <tr key={i.id}><td><a href={to('stock', i.id)}>{i.name}</a></td><td><span className={'st ' + TONE[i.status]}>{STATUS[i.status]}</span></td><td className="num"><Rs n={i.value} /></td></tr>)}</tbody><tfoot><tr><th scope="row">Total</th><td /><td className="num"><Rs n={slow} /></td></tr></tfoot></table></Report>
      <Report id="loss" months={n} says={l.found ? `${inr(l.found)} of leaks were found ${period}. ${inr(l.recovered)} is saved, ${inr(l.lost)} is lost for good and ${inr(l.open + l.waiting)} can still be saved.` : `No leaks were found ${period}.`}>
        <Parts parts={[{ key: 'good', name: 'Saved', value: l.recovered }, { key: 'openc', name: 'Still open', value: l.open + l.waiting }, { key: 'gone', name: 'Lost', value: l.lost }]} /><Legend items={[['good', 'Saved'], ['openc', 'Still open'], ['gone', 'Lost']]} />
        <table className="tight"><thead><tr><th scope="col">Kind</th><th scope="col" className="num">Found</th><th scope="col" className="num">Saved</th><th scope="col" className="num">Open</th><th scope="col" className="num">Lost</th></tr></thead><tbody>{l.rows.map(r => <tr key={r.type}><td>{r.name}</td><td className="num"><Rs n={r.found} /></td><td className="num"><Rs n={r.recovered} /></td><td className="num"><Rs n={r.open} /></td><td className="num"><Rs n={r.lost} /></td></tr>)}</tbody><tfoot><tr><th scope="row">Total</th><td className="num"><Rs n={l.found} /></td><td className="num"><Rs n={l.recovered} /></td><td className="num"><Rs n={l.open + l.waiting} /></td><td className="num"><Rs n={l.lost} /></td></tr></tfoot></table>
        <p className="hint">The period uses the date a leak was found. Who owes you and Stock value always show today.</p></Report>
    </div></>
}

import { useState } from 'react'
import { inr, date } from '../../../shared/ui.jsx'
import { cashNow, doFirst, forecast } from '../logic.js'
import { short, to, useStore } from '../store.jsx'
import { CashChart, Icon } from '../parts.jsx'

export default function Today() {
  const { book } = useStore(), f = forecast(book), cash = cashNow(book), first = doFirst(book), [all, setAll] = useState(false)
  const drops = f.low.balance < cash, rows = f.items.reduce((l, i) => [...l, { ...i, after: (l.at(-1)?.after ?? cash) + i.amount }], []), shown = all ? rows : rows.slice(0, 6)
  return <>
    <h1 data-head tabIndex={-1}>{!drops ? 'Cash stays above what you have today' : f.low.balance < 0 ? <>Cash runs short by {inr(-f.low.balance)} on {date(f.low.date)}</> : <>Cash drops to {inr(f.low.balance)} on {date(f.low.date)}</>}</h1>
    <p className="sub">If buyers pay as promised, or as they usually do.</p>
    <div className="today">
      <section className="card" aria-label="Cash for the next 30 days">
        <dl className="trio"><div><dt>In bank now</dt><dd>{inr(cash)}</dd></div><div><dt><i className="k in" />Coming in</dt><dd>{inr(f.into)}</dd></div><div><dt><i className="k out" />Going out</dt><dd>{inr(f.out)}</dd></div></dl>
        <CashChart f={f} />
        {f.unsure > 0 && <p className="note">Not counted: {inr(f.unsure)} of late bills with no agreed date. <a href={to('collect')}>Ask for dates</a></p>}
      </section>
      <section className="panel first" aria-label="Do these first"><h2>Do these first</h2>
        {first.length ? <ol>{first.map(i => <li key={i.kind + i.id}><a href={to(...i.at)}><span className={'coin ' + i.kind}>{short(i.rupees)}</span><span><b>{i.title}</b><small>{i.why}</small></span>{Icon.next}</a></li>)}</ol> : <p>Nothing is urgent. Every late bill, leak and low item has been dealt with.</p>}
        {first.length > 0 && <p className="fine">The coin shows the rupees at stake. For stock, it is the sales you could miss.</p>}
      </section>
      <section className="card coming" aria-label="Every payment in the forecast"><h2>Coming in and going out</h2>
        <table><thead><tr><th scope="col">Date</th><th scope="col">Who</th><th scope="col" className="num">Amount</th><th scope="col" className="num wide">Cash after</th></tr></thead>
          <tbody>{shown.map((i, n) => <tr key={n}><td>{date(i.date)}</td><td>{i.bill ? <a href={to('collect', i.bill)}>{i.what}</a> : i.what}<small>{i.note}</small></td><td className={'num ' + (i.amount > 0 ? 'plus' : '')}>{i.amount > 0 ? '+' : '-'}{inr(Math.abs(i.amount))}</td><td className="num wide">{inr(i.after)}</td></tr>)}</tbody></table>
        {rows.length > 6 && <button className="btn2" onClick={() => setAll(!all)} aria-expanded={all}>{all ? 'Show fewer' : `Show all ${rows.length}`}</button>}
      </section>
    </div></>
}

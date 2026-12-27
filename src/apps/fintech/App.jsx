import { useState } from 'react'
import { assess, allowed, message } from './logic.js'
import { invoices as seed, TODAY } from './data.js'
import { axis, segments, label } from './bars.js'
import { Finding, Swatch, Num, Row, Check, DetailTitle, inr, count } from '../../shared/ui.jsx'
export default function App() {
  const [list, setList] = useState(seed), [rate, setRate] = useState(6.25), [sel, setSel] = useState('INV-041')
  const all = list.map(i => assess(i, TODAY, rate)).sort((a, b) => b.late - a.late), cur = all.find(i => i.id === sel)
  const late = all.filter(i => i.late > 0), patch = p => setList(list.map(i => i.id === sel ? { ...i, ...p } : i))
  const msg = message(cur), [copied, setCopied] = useState('')
  const copy = () => navigator.clipboard.writeText(msg).then(() => setCopied(msg), () => setCopied('failed'))
  const ax = axis(all, TODAY), at = n => ({ left: (n / ax.max) * 100 + '%' })
  return <>
    <Finding>{inr(late.reduce((s, i) => s + i.amount, 0))} is overdue on {late.length} of {all.length} invoices, with {inr(late.reduce((s, i) => s + i.interest, 0))} interest so far.</Finding>
    <div className="layout">
      <section><h2>Invoices on {TODAY}</h2>
        <p className="key"><Swatch kind="solid">Solid</Swatch> is days allowed, <Swatch kind="gap">hatched</Swatch> is days late and <Swatch kind="empty">outlined</Swatch> is days left.</p>
        <div className="axis" aria-hidden="true">{ax.ticks.map(t => <span key={t.at} style={at(t.at)}>{t.name}</span>)}<span className="now" style={at(ax.now)}>Today</span></div>
        <ul className="rows">{all.map(i => <Row key={i.id} on={i.id === sel} click={() => setSel(i.id)} title={i.buyer} sub={`${i.id}, ${inr(i.amount)}, due ${i.due}`} result={i.late > 0 ? `${count(i.late, 'day')} late` : `${count(-i.late, 'day')} left`} bar={{ segs: segments(i, TODAY, ax.start), max: ax.max, mark: ax.now, label: label(i) }} />)}</ul></section>
      <section className="detail"><DetailTitle>{cur.step}</DetailTitle><p>{cur.why}</p>
        <p className="quiet">{cur.agreement ? `${cur.agreedDays ?? 45} days agreed, ${allowed(cur)} allowed by law.` : 'No written agreement, so 15 days are allowed.'} Due <span className="nowrap">{cur.due}</span>.</p><p className="quiet">Interest at three times the bank rate: {inr(cur.interest)}</p>
        <h3>Message to send</h3><textarea readOnly rows={8} value={msg} aria-label="Message to send" /><div className="actions"><button onClick={copy}>{copied === msg ? 'Copied' : 'Copy message'}</button></div>{copied === 'failed' && <p className="quiet" role="status">Copying was blocked. Select the text above instead.</p>}
        <p className="quiet">A planning aid, not legal or tax advice.</p></section>
      <section><h2>Change the situation</h2><p className="quiet">{cur.id}, {cur.buyer}</p>
        <div className="checks"><Check label="Written agreement exists" on={!!cur.agreement} set={v => patch({ agreement: v })} /><Check label="Buyer is on a TReDS platform" on={cur.buyerOnTreds} set={v => patch({ buyerOnTreds: v })} /></div>
        <div className="fields">{cur.agreement && <Num label="Days agreed in writing" value={cur.agreedDays ?? 45} min={1} set={v => patch({ agreedDays: v })} />}<Num label="Buyer's share of your sales %" value={cur.share} max={100} set={v => patch({ share: v })} /></div>
        <h3>Assumption for every invoice</h3><div className="fields"><Num label="Bank rate % (check the current one)" value={rate} set={setRate} step={0.25} /></div></section>
    </div></>
}

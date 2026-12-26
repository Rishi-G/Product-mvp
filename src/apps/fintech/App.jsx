import { useState } from 'react'
import { assess } from './logic.js'
import { invoices as seed, TODAY } from './data.js'
import { Stat, Tag, Num, Row, Check, inr } from '../../shared/ui.jsx'
export default function App() {
  const [list, setList] = useState(seed), [rate, setRate] = useState(6), [sel, setSel] = useState('INV-041')
  const all = list.map(i => assess(i, TODAY, rate)).sort((a, b) => b.late - a.late), cur = all.find(i => i.id === sel)
  const late = all.filter(i => i.late > 0), patch = p => setList(list.map(i => i.id === sel ? { ...i, ...p } : i))
  const msg = cur.late > 0 ? `Hello, invoice ${cur.id} for ${inr(cur.amount)} was due on ${cur.due} and is now ${cur.late} days late. Interest worked out so far is ${inr(cur.interest)}. Could you confirm a payment date this week?` : `Hello, a quick note that invoice ${cur.id} for ${inr(cur.amount)} is due on ${cur.due}. Please tell us if anything is missing at your end.`
  return <>
    <div className="stats"><Stat label="Overdue" value={inr(late.reduce((s, i) => s + i.amount, 0))} tone="bad" /><Stat label="Interest so far" value={inr(late.reduce((s, i) => s + i.interest, 0))} /><Stat label="Late invoices" value={`${late.length} of ${all.length}`} /></div>
    <div className="split"><section><h2>Invoices on {TODAY}</h2>{all.map(i => <Row key={i.id} on={i.id === sel} click={() => setSel(i.id)} title={i.buyer} sub={`${i.id}, ${inr(i.amount)}, due ${i.due}`} right={<Tag tone={i.late > 45 ? 'bad' : i.late > 0 ? 'warn' : 'good'}>{i.late > 0 ? `${i.late} days late` : `${-i.late} days left`}</Tag>} />)}
      <h3>Assumption</h3><div className="fields"><Num label="Bank rate % (check the current one)" value={rate} set={setRate} step={0.25} /></div></section>
    <section><h2>{cur.step}</h2><p>{cur.why}</p><p className="muted">Interest at three times the bank rate: {inr(cur.interest)}</p>
      <h3>Change the situation</h3><div className="fields"><Num label="Buyer's share of your sales %" value={cur.share} set={v => patch({ share: Math.min(100, v) })} /></div><Check label="Written agreement exists" on={!!cur.agreement} set={v => patch({ agreement: v })} /><Check label="Buyer is on a TReDS platform" on={cur.buyerOnTreds} set={v => patch({ buyerOnTreds: v })} />
      <h3>Message to send</h3><textarea readOnly rows={5} value={msg} aria-label="Message to send" /><p className="muted">A planning aid, not legal or tax advice.</p></section></div></>
}

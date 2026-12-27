import { useState } from 'react'
import { assess, allowed, message } from './logic.js'
import { invoices as seed, TODAY } from './data.js'
import { Stat, Tag, Num, Row, Check, inr } from '../../shared/ui.jsx'
export default function App() {
  const [list, setList] = useState(seed), [rate, setRate] = useState(6.25), [sel, setSel] = useState('INV-041')
  const all = list.map(i => assess(i, TODAY, rate)).sort((a, b) => b.late - a.late), cur = all.find(i => i.id === sel)
  const late = all.filter(i => i.late > 0), patch = p => setList(list.map(i => i.id === sel ? { ...i, ...p } : i))
  const msg = message(cur), [copied, setCopied] = useState('')
  const copy = () => navigator.clipboard.writeText(msg).then(() => setCopied(msg), () => setCopied('failed'))
  return <>
    <div className="stats"><Stat label="Overdue" value={inr(late.reduce((s, i) => s + i.amount, 0))} tone="bad" /><Stat label="Interest so far" value={inr(late.reduce((s, i) => s + i.interest, 0))} /><Stat label="Late invoices" value={`${late.length} of ${all.length}`} /></div>
    <div className="split"><section><h2>Invoices on {TODAY}</h2>{all.map(i => <Row key={i.id} on={i.id === sel} click={() => setSel(i.id)} title={i.buyer} sub={`${i.id}, ${inr(i.amount)}, due ${i.due}`} right={<Tag tone={i.late > 45 ? 'bad' : i.late > 0 ? 'warn' : 'good'}>{i.late > 0 ? `${i.late} days late` : `${-i.late} days left`}</Tag>} />)}
      <h3>Assumption</h3><div className="fields"><Num label="Bank rate % (check the current one)" value={rate} set={setRate} step={0.25} /></div></section>
    <section><h2 data-detail tabIndex={-1}>{cur.step}</h2><p>{cur.why}</p><p className="muted">{cur.agreement ? `${cur.agreedDays ?? 45} days agreed, ${allowed(cur)} allowed by law.` : 'No written agreement, so 15 days are allowed.'} Due {cur.due}.</p><p className="muted">Interest at three times the bank rate: {inr(cur.interest)}</p>
      <h3>Change the situation</h3><div className="fields"><Num label="Buyer's share of your sales %" value={cur.share} max={100} set={v => patch({ share: v })} />{cur.agreement && <Num label="Days agreed in writing" value={cur.agreedDays ?? 45} min={1} set={v => patch({ agreedDays: v })} />}</div><Check label="Written agreement exists" on={!!cur.agreement} set={v => patch({ agreement: v })} /><Check label="Buyer is on a TReDS platform" on={cur.buyerOnTreds} set={v => patch({ buyerOnTreds: v })} />
      <h3>Message to send</h3><textarea readOnly rows={6} value={msg} aria-label="Message to send" /><div className="actions"><button onClick={copy}>{copied === msg ? 'Copied' : 'Copy message'}</button></div>{copied === 'failed' && <p className="muted" role="status">Copying was blocked. Select the text above instead.</p>}<p className="muted">A planning aid, not legal or tax advice.</p></section></div></>
}

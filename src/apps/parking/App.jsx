import { useState } from 'react'
import { auditAll, FLAGS } from './logic.js'
import { shifts } from './data.js'
import { Stat, Tag, Num, Row, inr } from '../../shared/ui.jsx'
export default function App() {
  const [rates, setRates] = useState({ firstHour: 40, perHour: 20, cap: 200 })
  const [sel, setSel] = useState('S2 evening')
  const [done, setDone] = useState({})
  const res = auditAll(shifts, rates), cur = res.find(r => r.id === sel)
  const sum = k => res.reduce((s, r) => s + r[k], 0)
  const key = i => cur.id + i.type + i.plate, open = cur.issues.filter(i => !done[key(i)]).length
  const set = k => v => setRates({ ...rates, [k]: v })
  return <>
    <div className="stats"><Stat label="Should have been collected" value={inr(sum('due'))} /><Stat label="Recorded as paid" value={inr(sum('paid'))} /><Stat label="Leak found" value={inr(sum('leak'))} tone="bad" /></div>
    <div className="split"><section><h2>Shifts, biggest leak first</h2>
      {res.map(r => <Row key={r.id} on={r.id === sel} click={() => setSel(r.id)} title={r.id} sub={`${r.site}, ${r.vehicles} vehicles`} right={<Tag tone={r.leak ? 'bad' : 'good'}>{r.leak ? inr(r.leak) : 'Clean'}</Tag>} />)}
      <h3>Tariff</h3><div className="fields"><Num label="First hour ₹" value={rates.firstHour} set={set('firstHour')} step={5} /><Num label="Each next hour ₹" value={rates.perHour} set={set('perHour')} step={5} /><Num label="Day cap ₹" value={rates.cap} set={set('cap')} step={10} /></div></section>
    <section><h2 data-detail tabIndex={-1}>{cur.id}: {cur.issues.length && !open ? 'all checked' : `${open} to check`}</h2><p className="muted">{cur.attendant}. A flag is a question to ask, not proof of theft.</p>
      {cur.issues.length === 0 && <p className="empty">Gate, tickets and payments agree for this shift.</p>}
      {cur.issues.map((i, n) => { const k = key(i); return <div className={'item' + (done[k] ? ' off' : '')} key={k + n}><div><b>{FLAGS[i.type]}</b><small>{i.plate !== '-' ? i.plate + ', ' : ''}ref {i.ref}{i.loss ? ', ' + inr(i.loss) : ''}</small></div><button className="ghost" onClick={() => setDone({ ...done, [k]: !done[k] })}>{done[k] ? 'Reopen' : 'Mark checked'}</button></div> })}
    </section></div></>
}

import { useState } from 'react'
import { auditAll, FLAGS } from './logic.js'
import { shifts } from './data.js'
import { segments, cashGap, width, finding } from './bars.js'
import { Finding, Swatch, Num, Row, DetailTitle, inr } from '../../shared/ui.jsx'
export default function App() {
  const [rates, setRates] = useState({ firstHour: 40, perHour: 20, cap: 200 })
  const [sel, setSel] = useState('S2 evening')
  const [done, setDone] = useState({})
  const res = auditAll(shifts, rates), cur = res.find(r => r.id === sel)
  const sum = k => res.reduce((s, r) => s + r[k], 0)
  const key = i => cur.id + i.type + i.plate, open = cur.issues.filter(i => !done[key(i)]).length
  const set = k => v => setRates({ ...rates, [k]: v })
  const drawn = Object.fromEntries(shifts.map(s => [s.id, { segs: segments(s, rates), cash: cashGap(s) }]))
  const max = Math.max(...Object.values(drawn).map(d => width(d.segs))), cash = Object.values(drawn).reduce((s, d) => s + d.cash, 0)
  const label = r => `${inr(r.paid)} recorded as paid of ${inr(r.due)} due${drawn[r.id].cash ? `, ${inr(drawn[r.id].cash)} of the cash not handed over` : ''}, ${inr(r.leak)} missing in total`
  return <>
    <Finding>{finding(res)}, out of {inr(sum('due'))} that should have been collected.</Finding>
    <div className="layout">
      <section><h2>Shifts, biggest leak first</h2>
        <p className="key">Each block is a vehicle, as wide as the rupees due. <Swatch kind="solid">Solid</Swatch> was paid and <Swatch kind="gap">hatched</Swatch> is missing.</p>
        <ul className="rows">{res.map(r => <Row key={r.id} on={r.id === sel} click={() => setSel(r.id)} title={r.id} sub={`${r.site}, ${r.vehicles} vehicles`} result={r.leak ? `${inr(r.leak)} missing` : 'Nothing missing'} bar={{ segs: drawn[r.id].segs, max, label: label(r) }} />)}</ul>
        <p className="quiet foot">{inr(sum('paid'))} is recorded as paid.{cash > 0 && ` ${inr(cash)} of that was cash never handed over, shown as a last hatched block on its shift.`}</p></section>
      <section className="detail"><DetailTitle>{cur.id}: {cur.issues.length && !open ? 'all checked' : `${open} to check`}</DetailTitle>
        <p className="quiet">{cur.attendant}. A flag is a question to ask, not proof of theft.</p>
        {cur.issues.length === 0 && <p>Gate, tickets and payments agree for this shift.</p>}
        <ul className="lines">{cur.issues.map((i, n) => { const k = key(i); return <li className={done[k] ? 'done' : ''} key={k + n}><div><b>{FLAGS[i.type]}</b><small>{i.plate !== '-' ? i.plate + ', ' : ''}{i.ref === '-' ? 'no ticket number' : i.type === 'cash_gap' ? i.ref : 'ticket ' + i.ref}{i.loss ? ', ' + inr(i.loss) : ''}</small></div><button className="plain" onClick={() => setDone({ ...done, [k]: !done[k] })}>{done[k] ? 'Reopen' : 'Mark checked'}</button></li> })}</ul></section>
      <section><h2>Tariff</h2><div className="fields"><Num label="First hour ₹" value={rates.firstHour} set={set('firstHour')} step={5} /><Num label="Each next hour ₹" value={rates.perHour} set={set('perHour')} step={5} /><Num label="Day cap ₹" value={rates.cap} set={set('cap')} step={10} /></div></section>
    </div></>
}

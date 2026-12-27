import { useState } from 'react'
import { gate, LEVELS } from './logic.js'
import { agents as seed } from './data.js'
import { byLevel, segments, label, result, finding } from './bars.js'
import { Finding, Swatch, Num, Row, Check, DetailTitle, inr } from '../../shared/ui.jsx'
export default function App() {
  const [list, setList] = useState(seed), [sel, setSel] = useState('Refund agent')
  const cur = list.find(a => a.id === sel), g = gate(cur), patch = p => setList(list.map(a => a.id === sel ? { ...a, ...p } : a))
  const max = Math.max(...LEVELS.map(l => l.needs.length)), over = list.filter(a => gate(a).overspend).length
  return <>
    <Finding>{finding(list)}.</Finding>
    <div className="layout">
      <section><h2>Launch gate</h2>
        <p className="key">Each block is a control the agent needs. The more it may do alone, the longer its bar. <Swatch kind="solid">Solid</Swatch> is in place and <Swatch kind="gap">hatched</Swatch> is missing.</p>
        <ul className="rows">{byLevel(list).map(a => { const x = gate(a); return <Row key={a.id} on={a.id === sel} click={() => setSel(a.id)} title={a.id} sub={`Level ${x.level.id}: ${x.level.name}`} result={result(a)} bar={{ segs: segments(a), max, label: label(a) }} /> })}</ul>
        <p className="quiet foot">Together they cost {inr(list.reduce((s, a) => s + a.monthlyCost, 0))} a month. {over === 0 ? 'None costs' : `${over} of them ${over === 1 ? 'costs' : 'cost'}`} more than {over > 1 ? 'they return' : 'it returns'}.</p></section>
      <section className="detail"><DetailTitle>{cur.id}: {g.decision}</DetailTitle><p>{g.level.text}.</p>
        {g.overspend && <p><b>It costs {inr(cur.monthlyCost - cur.monthlyValue)} a month more than it returns.</b></p>}
        <h3>Controls this level needs</h3><div className="checks">{g.level.needs.map(n => <Check key={n} need label={n} on={cur.controls.includes(n)} set={on => patch({ controls: on ? [...cur.controls, n] : cur.controls.filter(x => x !== n) })} />)}</div>
        {g.lower && <p className="foot">{g.lower}</p>}</section>
      <section><h2>What the agent may do</h2><p className="quiet">{cur.id}. Levels run from 1 ({LEVELS[0].name}) to 4 ({LEVELS[3].name}).</p>
        <div className="checks"><Check label="Acts without asking" on={cur.actsAlone} set={v => patch({ actsAlone: v })} />{cur.actsAlone ? <Check label="Its actions can be undone" on={cur.reversible} set={v => patch({ reversible: v })} /> : <Check label="Prepares work for a person to approve" on={cur.producesWork} set={v => patch({ producesWork: v })} />}</div>
        <div className="fields"><Num label="Cost per month ₹" value={cur.monthlyCost} step={1000} set={v => patch({ monthlyCost: v })} /><Num label="Value per month ₹" value={cur.monthlyValue} step={1000} set={v => patch({ monthlyValue: v })} /></div></section>
    </div></>
}

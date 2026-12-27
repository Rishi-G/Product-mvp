import { useState } from 'react'
import { gate, LEVELS } from './logic.js'
import { agents as seed } from './data.js'
import { Stat, Tag, Num, Row, Check, Meter, inr } from '../../shared/ui.jsx'
const T = { Go: 'good', 'Fix first': 'warn', Stop: 'bad' }
export default function App() {
  const [list, setList] = useState(seed), [sel, setSel] = useState('Refund agent')
  const cur = list.find(a => a.id === sel), g = gate(cur), patch = p => setList(list.map(a => a.id === sel ? { ...a, ...p } : a))
  return <>
    <div className="stats"><Stat label="Ready to launch" value={`${list.filter(a => gate(a).decision === 'Go').length} of ${list.length}`} /><Stat label="Monthly cost" value={inr(list.reduce((s, a) => s + a.monthlyCost, 0))} /><Stat label="Costing more than they return" value={list.filter(a => gate(a).overspend).length} tone="warn" /></div>
    <div className="split"><section><h2>Launch gate</h2>{list.map(a => { const x = gate(a); return <Row key={a.id} on={a.id === sel} click={() => setSel(a.id)} title={a.id} sub={`Level ${x.level.id}: ${x.level.name}`} right={<Tag tone={T[x.decision]}>{x.decision}</Tag>} /> })}
      <h3>What the agent may do</h3><Check label="Acts without asking" on={cur.actsAlone} set={v => patch({ actsAlone: v })} />{cur.actsAlone ? <Check label="Its actions can be undone" on={cur.reversible} set={v => patch({ reversible: v })} /> : <Check label="Prepares work for a person to approve" on={cur.producesWork} set={v => patch({ producesWork: v })} />}
      <div className="fields"><Num label="Cost per month ₹" value={cur.monthlyCost} step={1000} set={v => patch({ monthlyCost: v })} /><Num label="Value per month ₹" value={cur.monthlyValue} step={1000} set={v => patch({ monthlyValue: v })} /></div></section>
    <section><h2 data-detail tabIndex={-1}>{cur.id}: {g.decision}</h2><Meter value={g.ready} label="Controls in place" /><p>{g.level.text}.</p>
      <h3>Controls this level needs</h3>{g.level.needs.map(n => <Check key={n} label={n} on={cur.controls.includes(n)} set={on => patch({ controls: on ? [...cur.controls, n] : cur.controls.filter(x => x !== n) })} />)}
      {g.overspend && <div className="note bad">It costs {inr(cur.monthlyCost - cur.monthlyValue)} a month more than it returns.</div>}{g.lower && <div className="note">{g.lower}</div>}<p className="muted">Levels run from 1 ({LEVELS[0].name}) to 4 ({LEVELS[3].name}).</p></section></div></>
}

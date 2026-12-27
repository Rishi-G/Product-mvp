import { useState } from 'react'
import { rank, PROOF, PROOF_LABEL } from './logic.js'
import { role as r0, candidates as c0 } from './data.js'
import { segments, segment, label, finding } from './bars.js'
import { Finding, Swatch, Bar, Num, Row, DetailTitle } from '../../shared/ui.jsx'
export default function App() {
  const [role, setRole] = useState(r0), [list, setList] = useState(c0), [sel, setSel] = useState('Candidate 1')
  const all = rank(list, role), cur = all.find(c => c.id === sel)
  const setProof = (s, v) => setList(list.map(c => c.id === sel ? { ...c, proof: { ...c.proof, [s]: v } } : c))
  const gap = all.some(c => c.claimed > c.proven)
  const heaviest = Math.max(...role.skills.map(s => s.weight))
  return <>
    <Finding>{finding(all)}{gap ? `, the widest gap among ${all.length} candidates` : ''} for {role.title}.</Finding>
    <div className="layout">
      <section><h2>Ranked by proof</h2>
        <p className="key">Each block is a skill, wider if it matters more. <Swatch kind="solid">Solid</Swatch> is proven, <Swatch kind="gap">hatched</Swatch> is claimed without full proof and <Swatch kind="empty">outlined</Swatch> is not mentioned.</p>
        <ul className="rows">{all.map(c => <Row key={c.id} on={c.id === sel} click={() => setSel(c.id)} title={c.id} sub={`Claims ${c.claimed}%`} result={`${c.proven}% proven`} bar={{ segs: segments(c, role), label: label(c, role) }} />)}</ul>
        <p className="quiet foot">Everyone stays on the list. A person decides who moves on.</p></section>
      <section className="detail"><DetailTitle>{cur.id}: {cur.proven}% proven</DetailTitle>
        <h3>Ask next</h3><p className="ask">{cur.ask}</p>
        <h3>Proof on file</h3><ul className="lines">{role.skills.map(s => { const p = cur.proof[s.name] || 'none', id = 'proof-' + s.name.replace(/\W/g, ''); return <li key={s.name}><label htmlFor={id}><b>{s.name}</b></label><select id={id} value={p} onChange={e => setProof(s.name, e.target.value)}>{Object.keys(PROOF).map(x => <option key={x} value={x}>{PROOF_LABEL[x]}</option>)}</select><Bar segs={[segment(p, s.weight)]} max={heaviest} label={`${Math.round(PROOF[p] * 100)}% proven`} /></li> })}</ul></section>
      <section><h2>How much each skill matters</h2><div className="fields">{role.skills.map((s, i) => <Num key={s.name} label={s.name} value={s.weight} min={1} max={5} set={v => setRole({ ...role, skills: role.skills.map((x, j) => j === i ? { ...x, weight: v } : x) })} />)}</div>
        <h3>How much each proof counts</h3><p>{Object.keys(PROOF).filter(p => p !== 'none').map(p => `${PROOF_LABEL[p]} ${PROOF[p] * 100}%`).join(', ')}.</p></section>
    </div></>
}

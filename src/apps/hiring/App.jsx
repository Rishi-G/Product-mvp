import { useState } from 'react'
import { rank, PROOF, PROOF_LABEL } from './logic.js'
import { role as r0, candidates as c0 } from './data.js'
import { Stat, Tag, Num, Row, Meter } from '../../shared/ui.jsx'
export default function App() {
  const [role, setRole] = useState(r0), [list, setList] = useState(c0), [sel, setSel] = useState('Candidate 1')
  const all = rank(list, role), cur = all.find(c => c.id === sel)
  const setProof = (s, v) => setList(list.map(c => c.id === sel ? { ...c, proof: { ...c.proof, [s]: v } } : c))
  return <>
    <div className="stats"><Stat label="Role" value={role.title} /><Stat label="Candidates" value={all.length} /><Stat label="Biggest gap, claimed to proven" value={Math.max(...all.map(c => c.claimed - c.proven)) + ' pts'} tone="warn" /></div>
    <div className="split"><section><h2>Ranked by proof</h2>{all.map(c => <Row key={c.id} on={c.id === sel} click={() => setSel(c.id)} title={c.id} sub={`Claims ${c.claimed}%`} right={<Tag tone={c.proven >= 60 ? 'good' : c.proven >= 35 ? 'warn' : ''}>{c.proven}% proven</Tag>} />)}<p className="muted">Everyone stays on the list. A person decides who moves on.</p>
      <h3>How much each skill matters</h3><div className="fields">{role.skills.map((s, i) => <Num key={s.name} label={s.name} value={s.weight} min={1} max={5} set={v => setRole({ ...role, skills: role.skills.map((x, j) => j === i ? { ...x, weight: v } : x) })} />)}</div></section>
    <section><h2 data-detail tabIndex={-1}>{cur.id}: {cur.proven}% proven</h2><Meter value={cur.proven} label="Proven" /><div className="note"><b>Ask next. </b>{cur.ask}</div>
      <h3>Proof on file</h3>{role.skills.map(s => <label className="field line" key={s.name}><span>{s.name}</span><select value={cur.proof[s.name] || 'none'} onChange={e => setProof(s.name, e.target.value)}>{Object.keys(PROOF).map(p => <option key={p} value={p}>{PROOF_LABEL[p]}</option>)}</select></label>)}</section></div></>
}

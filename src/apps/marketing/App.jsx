import { useState } from 'react'
import { audit, fixes, FIELDS } from './logic.js'
import { facts as f0, answers as a0 } from './data.js'
import { Stat, Tag, Row } from '../../shared/ui.jsx'
const LABEL = { name: 'Business name', phone: 'Phone', area: 'Area', hours: 'Opening hours', service: 'Main service' }
export default function App() {
  const [facts, setFacts] = useState(f0), [ans, setAns] = useState(a0), [sel, setSel] = useState(1)
  const res = ans.map(a => audit(facts, a.text)), cur = res[sel], todo = fixes(res)
  return <>
    <div className="stats"><Stat label="Answers that name you" value={`${res.filter(r => r.seen).length} of ${res.length}`} /><Stat label="Wrong facts found" value={res.flatMap(r => r.rows).filter(r => r.state === 'wrong').length} tone="bad" /><Stat label="First fix" value={todo[0] ? LABEL[todo[0].field] : 'None'} /></div>
    <div className="split"><section><h2>What assistants say</h2>{ans.map((a, i) => <Row key={a.source} on={i === sel} click={() => setSel(i)} title={a.source} sub={res[i].score == null ? 'Add your business name first' : res[i].seen ? 'Names your business' : 'Does not name you'} right={<Tag tone={res[i].score >= 80 ? 'good' : res[i].score ? 'warn' : res[i].score == null ? '' : 'bad'}>{res[i].score ?? 'Not checked'}</Tag>} />)}
      <h3 data-detail tabIndex={-1}>{ans[sel].source} said</h3><label className="field"><span>Paste a real answer here</span><textarea rows={5} value={ans[sel].text} onChange={e => setAns(ans.map((a, i) => i === sel ? { ...a, text: e.target.value } : a))} /></label>
      <div className="chips">{cur.rows.map(r => <Tag key={r.field} tone={r.state === 'right' ? 'good' : r.state === 'wrong' ? 'bad' : ''}>{LABEL[r.field]}: {r.state}</Tag>)}</div></section>
    <section><h2>Fix in this order</h2>{todo.length ? <ol className="todo">{todo.map(t => <li key={t.field}>{t.text}</li>)}</ol> : <p className="empty">Nothing to fix in the facts that were checked.</p>}
      <h3>Your confirmed facts</h3><div className="fields">{FIELDS.map(k => <label className="field" key={k}><span>{LABEL[k]}</span><input value={facts[k]} onChange={e => setFacts({ ...facts, [k]: e.target.value })} /></label>)}</div></section></div></>
}

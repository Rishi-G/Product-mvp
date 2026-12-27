import { useState } from 'react'
import { audit, fixes, pieces, FIELDS } from './logic.js'
import { facts as f0, answers as a0 } from './data.js'
import { LABEL, segments, label, result, finding } from './bars.js'
import { Finding, Swatch, Row, DetailTitle } from '../../shared/ui.jsx'
const KIND = { right: 'solid', wrong: 'gap', absent: 'empty' }
const Piece = ({ p }) => p.state === 'right' ? <u>{p.text}</u> : p.state === 'wrong' ? <mark title={`Wrong: ${LABEL[p.field].toLowerCase()}`}>{p.text}</mark> : p.text
export default function App() {
  const [facts, setFacts] = useState(f0), [ans, setAns] = useState(a0), [sel, setSel] = useState(1)
  const res = ans.map(a => audit(facts, a.text)), cur = res[sel], todo = fixes(res)
  return <>
    <Finding>{finding(res)}.</Finding>
    <div className="layout">
      <section><h2>What assistants say</h2>
        <p className="key">Each block is one of your facts. <Swatch kind="solid">Solid</Swatch> is right, <Swatch kind="gap">hatched</Swatch> is wrong and <Swatch kind="empty">outlined</Swatch> is absent.</p>
        <ul className="rows">{ans.map((a, i) => <Row key={a.source} on={i === sel} click={() => setSel(i)} title={a.source} sub={res[i].score == null ? 'Add your business name first' : res[i].seen ? 'Names your business' : 'Does not name you'} result={result(res[i])} bar={{ segs: segments(res[i]), max: FIELDS.length, label: label(res[i]) }} />)}</ul></section>
      <section className="detail"><DetailTitle>{ans[sel].source} said</DetailTitle>
        <p className="said-text">{pieces(facts, ans[sel].text).map((p, i) => <Piece key={i} p={p} />)}</p>
        <ul className="lines facts">{cur.rows.map(r => <li key={r.field}><span>{LABEL[r.field]}</span>{KIND[r.state] ? <Swatch kind={KIND[r.state]}>{r.state}</Swatch> : <span className="quiet">{r.state}</span>}</li>)}</ul>
        <p className="quiet">{cur.score == null ? 'Add your business name to get a score.' : `Score: ${cur.score} of 100${cur.seen ? '' : ', because the answer does not name you'}.`}</p>
        <label className="field"><h3 id="paste">Paste a real answer here</h3><textarea rows={5} aria-labelledby="paste" value={ans[sel].text} onChange={e => setAns(ans.map((a, i) => i === sel ? { ...a, text: e.target.value } : a))} /></label></section>
      <section><h2>Fix in this order</h2>{todo.length ? <ol className="why">{todo.map(t => <li key={t.field}>{t.text}</li>)}</ol> : <p>Nothing to fix in the facts that were checked.</p>}
        <h3>Your confirmed facts</h3><div className="fields wide">{FIELDS.map(k => <label className="field" key={k}><span>{LABEL[k]}</span><input value={facts[k]} onChange={e => setFacts({ ...facts, [k]: e.target.value })} /></label>)}</div></section>
    </div></>
}

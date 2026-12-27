import { useState } from 'react'
import { check, clock, LIMIT } from './logic.js'
import { claims as seed, NOW } from './data.js'
import { papers, segments, reach, result, label } from './bars.js'
import { Finding, Swatch, Row, Check, DetailTitle, count } from '../../shared/ui.jsx'
export default function App() {
  const [claims, setClaims] = useState(seed), [sel, setSel] = useState('C-201')
  const cur = claims.find(c => c.id === sel), r = check(cur), t = clock(cur, NOW)
  const patch = p => setClaims(claims.map(c => c.id === sel ? { ...c, ...p } : c))
  const unsent = claims.filter(c => c.sentAt == null), sent = claims.filter(c => c.sentAt != null)
  const enhance = cur.stage === 'final' && cur.bill > cur.approved
  const blocked = unsent.filter(c => !check(c).ready).length, late = claims.filter(c => clock(c, NOW).state === 'late').length
  const max = reach(claims, NOW)
  const row = c => <Row key={c.id} on={c.id === sel} click={() => setSel(c.id)} title={`${c.id}, ${c.patient}`} sub={c.stage === 'final' ? 'Final bill' : 'Pre-authorisation'} result={result(c, NOW)} bar={{ segs: segments(c, NOW), max, mark: c.sentAt == null ? null : 1, label: label(c, NOW) }} />
  return <>
    <Finding>Of {count(claims.length, 'open claim')}, {blocked} {blocked === 1 ? 'is' : 'are'} not ready to send and {late} {late === 1 ? 'is' : 'are'} past the insurer's time limit.</Finding>
    <div className="layout">
      <section><h2>Claims desk</h2>
        {unsent.length > 0 && <><h3>Waiting to be sent</h3><p className="key">Each block is a paper the claim needs. <Swatch kind="solid">Solid</Swatch> is ready and <Swatch kind="gap">hatched</Swatch> is missing.</p><ul className="rows">{unsent.map(row)}</ul></>}
        {sent.length > 0 && <><h3>With the insurer</h3><p className="key"><Swatch kind="solid">Solid</Swatch> is time used, the line is the insurer's limit and <Swatch kind="gap">hatched</Swatch> is time past it.</p><ul className="rows">{sent.map(row)}</ul></>}</section>
      <section className="detail"><DetailTitle>{cur.id} readiness: {r.score} of 100</DetailTitle>
        <p className="quiet">{label(cur, NOW)}.</p>
        {r.risks.length > 0 && <><h3>Why it may come back</h3><ul className="why">{r.risks.map(x => <li key={x.text}>{x.level === 'stop' ? <b>{x.text}</b> : x.text}</li>)}</ul></>}
        <h3>Papers</h3><div className="checks">{papers(cur).map(d => <Check key={d} need label={d} on={cur.docs.includes(d)} disabled={cur.sentAt != null} set={on => patch({ docs: on ? [...cur.docs, d] : cur.docs.filter(x => x !== d) })} />)}</div>
        <div className="actions">{enhance && cur.sentAt == null && <button className="plain" onClick={() => patch({ approved: cur.bill })}>Record enhanced approval</button>}
          {cur.sentAt == null ? <button disabled={!r.ready} onClick={() => patch({ sentAt: NOW })}>{r.ready ? 'Mark as sent, start clock' : 'Fix the items in bold to send'}</button> : <p>Sent. {t.left < 0 ? 'The time limit has passed: call the insurer desk with the claim number.' : 'The clock is running.'}</p>}</div></section>
      <section><h2>Time limits</h2><p>The insurer has {LIMIT.preauth} minutes to answer a pre-authorisation and {LIMIT.final} minutes for a final bill.</p></section>
    </div></>
}

import { useState } from 'react'
import { check, clock, DOCS } from './logic.js'
import { claims as seed, NOW } from './data.js'
import { Stat, Tag, Row, Check, Meter } from '../../shared/ui.jsx'
const TONE = { late: 'bad', soon: 'warn', 'on time': 'good', 'not sent': '' }
export default function App() {
  const [claims, setClaims] = useState(seed), [sel, setSel] = useState('C-201')
  const cur = claims.find(c => c.id === sel), r = check(cur), t = clock(cur, NOW)
  const patch = p => setClaims(claims.map(c => c.id === sel ? { ...c, ...p } : c))
  const unsent = claims.filter(c => c.sentAt == null)
  const enhance = cur.stage === 'final' && cur.bill > cur.approved
  return <>
    <div className="stats"><Stat label="Claims open" value={claims.length} /><Stat label="Not ready to send" value={unsent.filter(c => !check(c).ready).length} tone="warn" /><Stat label="Insurer past its limit" value={claims.filter(c => clock(c, NOW).state === 'late').length} tone="bad" /></div>
    <div className="split"><section><h2>Claims desk</h2>{claims.map(c => { const k = clock(c, NOW), q = check(c); return <Row key={c.id} on={c.id === sel} click={() => setSel(c.id)} title={`${c.id}, ${c.patient}`} sub={c.stage === 'final' ? 'Final bill' : 'Pre-authorisation'} right={k.left == null ? <Tag tone={q.ready ? 'good' : 'warn'}>{q.ready ? 'Ready' : 'Fix first'}</Tag> : <Tag tone={TONE[k.state]}>{k.left < 0 ? `${-k.left} min late` : `${k.left} min left`}</Tag>} /> })}</section>
    <section><h2 data-detail tabIndex={-1}>{cur.id} readiness: {r.score}</h2><Meter value={r.score} label="Readiness" />
      <h3>Papers</h3>{DOCS[cur.stage].filter(d => d !== 'Implant sticker' || cur.implant).map(d => <Check key={d} label={d} on={cur.docs.includes(d)} disabled={cur.sentAt != null} set={on => patch({ docs: on ? [...cur.docs, d] : cur.docs.filter(x => x !== d) })} />)}
      {r.risks.length > 0 && <h3>Why it may come back</h3>}{r.risks.map(x => <div className={'note ' + (x.level === 'stop' ? 'bad' : 'warn')} key={x.text}>{x.text}</div>)}
      <div className="actions">{enhance && cur.sentAt == null && <button className="ghost" onClick={() => patch({ approved: cur.bill })}>Record enhanced approval</button>}
      {cur.sentAt == null ? <button disabled={!r.ready} onClick={() => patch({ sentAt: NOW })}>{r.ready ? 'Mark as sent, start clock' : 'Fix the red items to send'}</button> : <p className="muted">Sent. {t.left < 0 ? 'The time limit has passed: call the insurer desk with the claim number.' : 'The clock is running.'}</p>}</div>
    </section></div></>
}

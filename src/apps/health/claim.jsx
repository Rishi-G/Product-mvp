import { count, inr } from '../../shared/ui.jsx'
import { go } from '../../shared/Shell.jsx'
import { REASON_NOTE, STAGES, estimateSplit, first, grouped, nextMoment, papersFor, when } from './logic.js'
import { useStore } from './store.jsx'
import { Paper } from './parts.jsx'

const SHEET = ['query', 'enhance', 'collect'], ACT = { attach: 'attach', send: 'send', late: 'call', chase: 'call', close: 'close' }
export function useDo(v) {
  const { act, open } = useStore(), k = v.next.key
  return () => (SHEET.includes(k) ? open({ kind: k, id: v.id }) : k === 'refused' ? go('health', 'rejections', v.id) : act(ACT[k], { id: v.id, doc: v.next.doc }))
}
// What to do with this claim now. The only filled button in the detail.
export function Next({ v, children }) {
  const { act, open } = useStore(), run = useDo(v), jump = nextMoment(v, v.now), n = v.next
  return <section className="panel next" aria-label="Next step"><h2>{n.title}</h2>{v.question && n.key === 'query' ? <blockquote>{n.text}</blockquote> : <p className="why">{n.text}</p>}
    {v.stage === 'final' && !v.req && v.check.risks.filter(r => r.level === 'warn').map(r => <p className="aside" key={r.text}>{r.text}</p>)}
    <div className="btns">{n.do && <button className="btn" onClick={run}>{n.do}</button>}
      {n.key === 'ward' && <><button className="btn alt" onClick={() => open({ kind: 'enhance', id: v.id })}>Ask for more cover</button><button className="btn alt" onClick={() => act('close', { id: v.id })}>Going home early</button></>}
      {!n.do && jump != null && <button className="btn alt" onClick={() => act('tick', { to: jump })}>Skip to {when(jump, v.now)}</button>}{children}</div>
    {!n.do && jump != null && <p className="fine">Skipping moves the simulated clock for every claim.</p>}</section>
}
export function Steps({ v }) {
  const i = STAGES.findIndex(s => s[0] === v.stage)
  return <ol className="steps" aria-label="Stage">{STAGES.map(([k, name], n) => <li key={k} className={n < i && (k !== 'enhance' || v.requests.some(r => r.kind === 'enhance')) ? 'past' : n === i ? 'now' : ''} aria-current={n === i ? 'step' : undefined}><span>{name}</span></li>)}</ol>
}
export function Papers({ v }) {
  const { act } = useStore(), need = papersFor(v), locked = v.sentAt != null || v.cleared != null || !!v.dispute || ['settled', 'approved'].includes(v.stage), must = need.filter(d => d !== REASON_NOTE), has = must.filter(d => v.docs.includes(d)).length
  return <section className="card"><h3>{v.stage === 'preauth' ? 'Papers for pre-approval' : 'Papers for the final bill'}</h3><p className="hint">{locked ? 'Locked, because they are sent.' : has === must.length ? 'All needed papers are attached. Tap one to take it out.' : `${has} of ${must.length} attached. Tap a paper to attach it, simulated.`}</p>
    <ul className="papers">{need.map(d => <Paper key={d} name={d} on={v.docs.includes(d)} optional={d === REASON_NOTE} locked={locked} tap={() => act('attach', { id: v.id, doc: d })} />)}</ul></section>
}
const pct = (a, b) => Math.max(0, Math.min(100, (100 * a) / b))
export function Bill({ v }) {
  const s = v.sum, max = Math.max(s.ask, v.approved, 1) * 1.02, free = v.approved - s.ask
  return <section className="card"><h3>Bill{v.closedAt == null ? ' so far' : ''} against approval</h3>
    <dl className="pair"><div><dt>Insurer's part</dt><dd>{inr(s.ask)}</dd></div><div><dt>Approved</dt><dd>{inr(v.approved)}</dd></div><div className={free < 0 ? 'bad' : ''}><dt>{free < 0 ? 'Not approved yet' : 'Still free'}</dt><dd>{inr(Math.abs(free))}</dd></div></dl>
    <div className="gauge" aria-hidden="true"><i className="in" style={{ width: pct(Math.min(s.ask, v.approved), max) + '%' }} />{free < 0 && <i className="over" style={{ left: pct(v.approved, max) + '%', width: pct(-free, max) + '%' }} />}<b style={{ left: pct(v.approved, max) + '%' }} /></div>
    <table><thead><tr><th scope="col">Charge</th><th scope="col" className="num">Amount</th></tr></thead><tbody>{grouped(v.lines).map(l => <tr key={l.name}><td>{l.name}{l.kind === 'room' && <small>{count(l.n, 'day')} at {inr(v.rate)}, policy allows {inr(v.policy.cap)}</small>}{l.kind === 'nopay' && <small>Not covered by the policy</small>}</td><td className="num">{inr(l.amount)}</td></tr>)}</tbody><tfoot><tr><th scope="row">Total bill</th><td className="num">{inr(s.total)}</td></tr></tfoot></table>
    {v.closedAt == null && <p className="hint">Charges come from the hospital billing system, simulated.</p>}</section>
}
export function Pays({ v }) {
  const s = v.sum, rows = [[s.nopay, 'Items the policy does not cover', 'Gloves and kits'], [s.roomOver, 'Room above the limit', `${inr(v.rate - v.policy.cap)} a day for ${count(s.nights, 'day')}`], [s.copay, `${v.policy.copay}% co-pay`, 'On the covered part of the bill'], [s.overSum, 'Above the cover left', `${inr(v.policy.left)} was left in the policy`]].filter(r => r[0])
  return <section className="card"><h3>What the family pays{v.closedAt == null ? ' so far' : ''}</h3>{rows.length ? <table><tbody>{rows.map(([n, t, w]) => <tr key={t}><td>{t}<small>{w}</small></td><td className="num">{inr(n)}</td></tr>)}</tbody><tfoot><tr><th scope="row">{first(v)}'s family pays</th><td className="num">{inr(s.patient)}</td></tr></tfoot></table> : <p className="hint">Nothing. The policy covers the whole bill.</p>}{v.patientPaid > 0 && <p className="paid">Paid on {when(v.leftAt, v.now)}</p>}</section>
}
export function Expect({ v }) { const e = estimateSplit(v); return <p className="hint">Estimate {inr(v.estimate)}: insurer {inr(e.ask)}, family about {inr(e.patient)}.</p> }
export function Received({ v }) {
  if (v.cleared == null) return null
  const d = v.dispute, rows = [['Approved', v.cleared], ...v.payments.map(p => [p.appeal ? 'Received after appeal' : 'Received', p.amount, when(p.at, v.now)]), ...(d?.kind === 'short' && !d.result ? [['Held back', d.amount, 'See Rejections']] : []), ...(d?.result?.lost ? [['Lost', d.result.lost, d.result.why]] : []), ...(v.held?.part === 'bank' ? [['Still to come', v.held.amount, 'Bank entries are simulated']] : [])]
  return <section className="card"><h3>Money from {v.insurerName}</h3><table><tbody>{rows.map(([t, n, w], i) => <tr key={i}><td>{t}{w && <small>{w}</small>}</td><td className="num">{inr(n)}</td></tr>)}</tbody></table></section>
}

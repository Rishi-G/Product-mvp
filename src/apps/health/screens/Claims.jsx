import { inr } from '../../../shared/ui.jsx'
import { HELD, INSURERS, STAGES } from '../logic.js'
import { to, useStore, useWide } from '../store.jsx'
import { Back, Bed, Empty, Head, History, Icon, Lost, Pick, Search, Split, St } from '../parts.jsx'
import { Bill, Expect, Next, Papers, Pays, Received, Steps } from '../claim.jsx'

const WHO = { '': 'Anyone', us: 'Us', insurer: 'The insurer', bank: 'The bank', ward: 'The ward', done: 'No one, closed' }
export default function Claims({ id }) {
  const { list, view } = useStore(), [f, set] = view('claims', { q: '', stage: '', ins: '', who: '', held: '' }), wide = useWide(), q = f.q.trim().toLowerCase(), cur = list.find(v => v.id === id)
  const base = list.filter(v => (!f.ins || v.insurer === f.ins) && (!f.who || v.side === f.who) && (!f.held || v.held?.part === f.held) && `${v.patient} ${v.id} ${v.policy.no} ${v.treat}`.toLowerCase().includes(q)), rows = base.filter(v => !f.stage || v.stage === f.stage)
  const clear = () => set({ q: '', stage: '', ins: '', who: '', held: '' }), table = useWide('(min-width:1100px)')
  const top = <><h1 {...(!id && { 'data-head': '' })} tabIndex={-1}>Claims</h1>
    <div className="stages" role="group" aria-label="Show stage">{STAGES.map(([k, n]) => <button key={k} aria-pressed={f.stage === k} onClick={() => set({ stage: f.stage === k ? '' : k })}><b>{base.filter(v => v.stage === k).length}</b><span>{n}</span></button>)}</div></>
  const tools = <div className="tools"><Search label="Search patient, claim or policy" value={f.q} set={q => set({ q })} /><div className="picks"><Pick label="Insurer" value={f.ins} set={ins => set({ ins })} options={[['', 'All'], ...Object.entries(INSURERS).map(([k, i]) => [k, i.name])]} /><Pick label="Waiting on" value={f.who} set={who => set({ who })} options={Object.entries(WHO)} /></div>{f.held && <button className="btn2 only" onClick={() => set({ held: '' })}>Only money in "{HELD.find(h => h[0] === f.held)[1]}"{Icon.close}<span className="sr">, remove this filter</span></button>}</div>
  const none = <Empty clear={clear}>No claim matches.</Empty>
  // Claims that wait on us come first, then the newest.
  rows.sort((a, b) => (a.next.rank ?? 99) - (b.next.rank ?? 99))
  const cards = <ul className="rows">{rows.map(v => <li key={v.id}><a data-item={v.id} href={to('claims', v.id)} aria-current={v.id === id ? 'true' : undefined}><Bed v={v} size={52} /><span className="grow"><b>{v.patient}</b><small>{v.id}, {v.insurerName}</small></span><span className="end"><b>{v.sum.total ? inr(v.sum.total) : ''}</b><St tone={v.next.tone}>{v.next.word}</St></span></a></li>)}</ul>
  if (wide && !id && !table) return <div className="listing">{top}<section className="card list">{tools}{rows.length ? cards : none}</section></div>
  if (wide && !id) return <div className="listing">{top}<section className="card list">{tools}{rows.length ? <table className="grid"><thead><tr>{['Patient', 'Insurer', 'Stage', 'Status'].map(h => <th key={h} scope="col">{h}</th>)}{['Bill', 'Approved', 'Held up'].map(h => <th key={h} scope="col" className="num">{h}</th>)}</tr></thead><tbody>{rows.map(v => <tr key={v.id}><td><span className="cell"><Bed v={v} size={44} /><span><a data-item={v.id} href={to('claims', v.id)}>{v.patient}</a><small>{v.id}, {v.treat}</small></span></span></td><td>{v.insurerName}</td><td>{STAGES.find(s => s[0] === v.stage)[1]}</td><td><St tone={v.next.tone}>{v.next.word}</St></td><td className="num">{v.sum.total ? inr(v.sum.total) : 'Not started'}</td><td className="num">{v.cleared ?? v.approved ? inr(v.cleared ?? v.approved) : 'None'}</td><td className="num">{v.held ? inr(v.held.amount) : '₹0'}</td></tr>)}</tbody><tfoot><tr><th scope="row" colSpan="4">{rows.length} claims</th><td className="num">{inr(rows.reduce((s, v) => s + v.sum.total, 0))}</td><td /><td className="num">{inr(rows.reduce((s, v) => s + (v.held?.amount ?? 0), 0))}</td></tr></tfoot></table> : none}</section></div>
  return <Split id={id} list={<>{top}<section className="card list">{tools}{rows.length ? cards : none}</section></>}>
    {cur ? <Claim v={cur} key={cur.id} /> : <Lost id={id} back={to('claims')} name="All claims" />}
  </Split>
}
function Claim({ v }) {
  const pre = v.stage === 'preauth', now = v.stage === 'final'
  return <><Back href={to('claims')}>All claims</Back><Head v={v}>{v.id}, {v.treat}. {v.insurerName}, policy {v.policy.no}</Head><Steps v={v} />
    <Next v={v}>{v.dispute && v.next.key !== 'refused' && <a className="btn alt" href={to('rejections', v.id)}>Open the case</a>}</Next>
    {(pre || now) && <Papers v={v} />}
    {v.lines.length > 0 ? <><Bill v={v} /><Pays v={v} /><Received v={v} /></> : pre && <section className="card"><h3>Cost</h3><Expect v={v} /></section>}
    {!pre && !now && v.closedAt != null && <Papers v={v} />}
    <History v={v} /></>
}

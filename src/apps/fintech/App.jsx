import './app.css'
import { useEffect, useRef, useState } from 'react'
import { assess, allowed, message, niceDate } from './logic.js'
import { invoices as seed, TODAY } from './data.js'
import { Num, Check, More, Face, inr, count, showDetail } from '../../shared/ui.jsx'

const ZONES = ['Not due', 'Late', 'Over 45 days', 'Over 90 days']
const zone = i => (i.late > 90 ? 3 : i.late > 45 ? 2 : i.late > 0 ? 1 : 0)
const short = n => (n >= 1e5 ? `₹${+(n / 1e5).toFixed(2)}L` : `₹${Math.round(n / 1e3)}k`)
const when = i => (i.late > 0 ? `${count(i.late, 'day')} late` : i.late === 0 ? 'Due today' : `Due in ${count(-i.late, 'day')}`)
const BIG = 30 // the largest bill, as a share of the picture's width
const Tick = () => <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500" fill="none" stroke="currentColor" strokeWidth="3.400" strokeLinecap="round" strokeLinejoin="round" /></svg>

function Token({ i, size, on, done, pick }) {
  return <li><button className="token" aria-pressed={on} onClick={pick} aria-label={`${i.buyer}, ${inr(i.amount)}, ${when(i)}${done ? ', contacted' : ''}`} style={{ '--d': size + 'cqw' }}>
    <span className={'coin z' + zone(i) + (size < 16 ? ' small' : '')}><b>{short(i.amount)}</b>{done && <i><Tick /></i>}</span>
    <span className="name">{i.buyer.split(' ')[0]}</span><small>{done ? 'Contacted' : i.late > 0 ? count(i.late, 'day') : i.late === 0 ? 'Today' : `In ${count(-i.late, 'day')}`}</small></button></li>
}
export default function App() {
  const [list, setList] = useState(seed), [rate, setRate] = useState(6.25), [sel, setSel] = useState('INV-041'), [done, setDone] = useState([])
  const [copied, setCopied] = useState(null), words = useRef(null)
  const head = useRef(null), acted = useRef(false)
  // When the pressed button goes away, keep keyboard focus in the panel.
  useEffect(() => { if (acted.current && document.activeElement === document.body) head.current.focus({ preventScroll: true }); acted.current = true })
  const all = list.map(i => assess(i, TODAY, rate)).sort((a, b) => a.late - b.late), cur = all.find(i => i.id === sel)
  const late = all.filter(i => i.late > 0), most = Math.max(...all.map(i => i.amount)), size = i => BIG * Math.sqrt(i.amount / most)
  // Start with the late bill that is costing the most and has not been contacted yet.
  const start = late.filter(i => !done.includes(i.id)).sort((a, b) => b.interest - a.interest || b.amount - a.amount)[0]
  const cols = ZONES.map((name, z) => ({ name, bills: all.filter(i => zone(i) === z) }))
  const patch = p => setList(list.map(i => (i.id === sel ? { ...i, ...p } : i)))
  const pick = id => { setSel(id); setCopied(null); showDetail() }
  const msg = message(cur), isDone = done.includes(sel), state = copied?.msg === msg ? copied.ok : null
  const copy = async () => {
    try { await navigator.clipboard.writeText(msg); setCopied({ msg, ok: true }) } catch {
      getSelection().selectAllChildren(words.current); setCopied({ msg, ok: false })
    }
  }
  return <>
    <h1>Who should we call about money today?</h1>
    <p className="sub">{late.length ? `${inr(late.reduce((s, i) => s + i.amount, 0))} is late. ` : 'No bill is late. '}{start ? `Start with ${start.buyer}.` : late.length > 0 && 'You have contacted them all.'}</p>
    <div className="desk">
      <section className="card book" aria-label="Unpaid bills, sized by rupees and placed by how late they are">
        <div className="field-of" style={{ gridTemplateColumns: cols.map(c => `minmax(${Math.max(20, ...c.bills.map(i => size(i) + 3.5))}cqw,1fr)`).join(' ') }}>
          {cols.map((c, z) => <div key={c.name} className={'col' + (zone(cur) === z ? ' on' : '')}><h2>{c.name}</h2><ul>{c.bills.map(i => <Token key={i.id} i={i} size={size(i)} on={i.id === sel} done={done.includes(i.id)} pick={() => pick(i.id)} />)}</ul></div>)}
        </div></section>
      <div className="bill" data-detail>
        <section className="slip" aria-label={`Bill ${cur.id}`}>
          <div className="head"><p><b>{cur.buyer}</b><span>{cur.kind}, {cur.id}</span></p><span className={'stamp' + (cur.late > 0 ? '' : ' ok')}>{when(cur)}</span></div>
          <p className="sum">{inr(cur.amount)}</p>
          <dl><div><dt>Agreed</dt><dd>{cur.agreement ? count(cur.agreedDays ?? 45, 'day') : 'Nothing written'}</dd></div><div><dt>Law allows</dt><dd>{count(allowed(cur), 'day')}</dd></div><div><dt>Due</dt><dd>{niceDate(cur.due)}</dd></div><div><dt>Interest</dt><dd>{inr(cur.interest)}</dd></div></dl>
          <svg className="tear" width="100%" height="9" aria-hidden="true"><defs><pattern id="fin-tear" width="14" height="9" patternUnits="userSpaceOnUse"><path d="M0 0h14L7 9z" /></pattern></defs><rect width="100%" height="9" fill="url(#fin-tear)" /></svg>
        </section>
        <section className="panel" aria-label="What to do next">
          <div className="who"><Face look={cur.look} size={48} /><p>{cur.contact}<span>Accounts, {cur.buyer}</span></p></div>
          <div aria-live="polite"><h2 ref={head} tabIndex={-1}>{cur.step}</h2><p className="why">{cur.why}</p></div>
          <p className="msg" ref={words}>{msg}</p>
          <div className="btns"><button className="btn" onClick={copy}>{state ? <><Tick /> Copied</> : 'Copy message'}</button>
            <button className="btn alt" aria-pressed={isDone} onClick={() => setDone(isDone ? done.filter(x => x !== sel) : [...done, sel])}>{isDone ? 'Undo contacted' : 'Mark as contacted'}</button>
            {isDone && start && <button className="btn next" onClick={() => pick(start.id)}>Next: {start.buyer}</button>}</div>
          <p className="said" role="status">{state === false ? 'Copying is blocked here. The message is selected, so copy it from your keyboard or menu.' : state ? 'Copied. Paste it into WhatsApp or email.' : ''}</p>
        </section>
      </div>
    <More label={`Change the facts for ${cur.buyer}`}>
      <Check label="We have a written agreement" on={!!cur.agreement} set={v => patch({ agreement: v })} />
      <Check label="Buyer is on TReDS, where banks pay bills early" on={cur.buyerOnTreds} set={v => patch({ buyerOnTreds: v })} />
      <div className="fields" key={sel}>{cur.agreement && <Num label="Days agreed in writing" value={cur.agreedDays ?? 45} min={1} max={365} set={v => patch({ agreedDays: Math.round(v) })} />}
        <Num label="Buyer's share of your sales, %" value={cur.share} max={100} set={v => patch({ share: v })} />
        <Num label="Bank rate for all bills, % (up to 30)" value={rate} step={0.25} max={30} set={setRate} /></div>
      <p className="sub">Interest is three times the bank rate, added monthly. Check the current rate.</p>
    </More></div>
    <p className="foot">A planning aid, not legal or tax advice.</p>
  </>
}

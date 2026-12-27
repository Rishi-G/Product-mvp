import './app.css'
import { useEffect, useRef, useState } from 'react'
import { check, clock, DOCS, LIMIT } from './logic.js'
import { claims as seed, NOW } from './data.js'
import { Face, count, inr, showDetail } from '../../shared/ui.jsx'

const papers = c => DOCS[c.stage].filter(d => d !== 'Implant sticker' || c.implant)
const first = c => c.patient.split(' ')[0]
const low = s => s[0].toLowerCase() + s.slice(1)
const over = c => (c.stage === 'final' ? Math.max(0, c.bill - c.approved) : 0)
const time = m => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`

const at = (turn, r) => { const a = turn * 2 * Math.PI; return `${(60 + r * Math.sin(a)).toFixed(2)} ${(60 - r * Math.cos(a)).toFixed(2)}` }
// A line round the ring from one turn to another. grow lets it spiral outward past the limit.
const arc = (from, to, r = 47, grow = 0) => { const n = Math.max(2, Math.ceil((to - from) * 60)); return 'M' + Array.from({ length: n + 1 }, (_, i) => at(from + ((to - from) * i) / n, r + (grow * i) / n)).join('L') }

// Before sending: one arc for each needed paper. After sending: a clock that breaks out of the circle when late.
export function Ring({ claim: c, now = NOW }) {
  if (c.sentAt == null) {
    const need = papers(c), gap = 0.022
    return <g className="ring">{need.map((d, i) => { const has = c.docs.includes(d); return <path key={d} className={has ? 'in' : 'open'} d={arc(i / need.length + gap, (i + 1) / need.length - gap)} /> })}</g>
  }
  const used = (now - c.sentAt) / LIMIT[c.stage]
  return <g className="ring"><circle className="track" cx="60" cy="60" r="47" />
    {used > 0 && <path className="in" d={arc(0, Math.min(1, used))} />}
    {used > 1 && <path className="late" d={arc(0.015, Math.min(0.9, used - 1), 48, 9)} />}
    <path className="limit" d="M60 6v14" /></g>
}
const ICON = {
  tick: <path d="M6 12.500l4 4L18 8" />, warn: <path d="M12 6v7M12 17.500v.1" />, clock: <path d="M12 7v5.500l3.500 2" />,
  phone: <path d="M8 6.500c-2 1-1.500 4 1 7s5.500 4.500 7.500 3l.5-1.500-3-1.800-1.300 1c-1.500-.7-2.500-2-3-3.400l1.200-1.100L9.500 6.500z" />,
  lock: <path d="M7 11.500h10v7H7zM9 11.500V9a3 3 0 016 0v2.500" />, plus: <path d="M12 7v10M7 12h10" />, chat: <path d="M6 7h12v8h-6l-3.500 3v-3H6z" />,
}
const Icon = ({ name, size = 22 }) => <svg className="ico" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">{ICON[name]}</svg>

function state(c) {
  const { left } = clock(c, NOW), r = check(c), n = r.missing.length
  if (left != null) return left < 0 ? [c.called ? 'Late, called' : `${-left} min late`, c.called ? 'phone' : 'warn', true] : [`${left} min left`, 'clock', false]
  if (r.ready) return ['Ready to send', 'tick', false]
  if (n && over(c)) return [`${n + 1} things to fix`, 'warn', true]
  return [n ? `${count(n, 'paper')} missing` : 'Bill too high', 'warn', true]
}
function Patient({ c, on, pick }) {
  const [text, icon, bad] = state(c)
  return <li><button className="patient" aria-pressed={on} onClick={pick}>
    <span className="bed"><svg viewBox="0 0 120 120" aria-hidden="true"><Ring claim={c} /></svg><Face look={c.look} size="100%" /><i className={bad ? 'bad' : ''}><Icon name={icon} /></i></span>
    <b>{first(c)}</b><span className={'state' + (bad ? ' bad' : '')}>{text}</span></button></li>
}
const LINES = { 'Policy card': 'M12 33h20M12 39h12', 'Photo ID': 'M12 44h24M28 27h9M28 33h9', 'Cost estimate': 'M12 25h12M12 33h12M12 41h12M31 25h6M31 33h6M31 41h6', 'Final bill': 'M12 25h12M12 33h12M12 41h12M31 25h6M31 33h6M31 41h6', 'Pharmacy bill': 'M24 23v13M17.500 29.500h13M12 44h24', 'Investigation reports': 'M10 34h7l4-9 6 17 4-8h7', 'Implant sticker': 'M12 25h24v12H12zM16 28v6M20 28v6M25 28v6M31 28v6M12 44h16' }
function Paper({ name, on, locked, tap }) {
  return <li><button className={'paper' + (on ? ' on' : '')} aria-pressed={on} disabled={locked} onClick={tap}>
    <span className="sheet"><svg viewBox="0 0 48 56" aria-hidden="true"><path className="page" d="M6 2h26l12 12v36a4 4 0 01-4 4H6a4 4 0 01-4-4V6a4 4 0 014-4z" />{on && <><path className="fold" d="M32 2v8a4 4 0 004 4h8z" /><path className="ink" d={LINES[name] ?? 'M12 25h24M12 33h24M12 41h15'} />{name === 'Photo ID' && <circle className="ink" cx="18" cy="29" r="5.500" />}</>}</svg>
      <i><Icon name={on ? (locked ? 'lock' : 'tick') : 'plus'} size={20} /></i></span>
    <b>{name}</b><small>{on ? (locked ? 'Sent' : 'Attached') : 'Missing'}</small></button></li>
}

export default function App() {
  const [claims, setClaims] = useState(seed), [sel, setSel] = useState('C-201'), [undo, setUndo] = useState(null)
  const head = useRef(null), acted = useRef(false)
  // When the pressed button goes away, keep keyboard focus in the panel.
  useEffect(() => { if (acted.current && document.activeElement === document.body) head.current.focus({ preventScroll: true }); acted.current = true })
  const cur = claims.find(c => c.id === sel), r = check(cur), t = clock(cur, NOW), sent = cur.sentAt != null
  const ours = claims.filter(c => c.sentAt == null), theirs = claims.filter(c => c.sentAt != null)
  const late = theirs.filter(c => clock(c, NOW).state === 'late').length
  const pick = id => { setSel(id); setUndo(null); showDetail() }
  const patch = (p, note) => { setUndo(note ? claims : null); setClaims(claims.map(c => (c.id === sel ? { ...c, ...p } : c))) }
  const toggle = d => patch({ docs: cur.docs.includes(d) ? cur.docs.filter(x => x !== d) : [...cur.docs, d] })
  const miss = r.missing[0], more = over(cur), who = first(cur), nextUp = ours.find(c => c.id !== sel)

  let title, text, main
  if (sent && t.left < 0) {
    title = cur.called ? `Call noted at ${time(NOW)}` : 'Call the insurer desk'
    text = `Their ${LIMIT[cur.stage]} minute limit passed ${-t.left} minutes ago. ${cur.called ? 'They still owe an answer on' : 'Quote claim number'} ${cur.id}.`
    main = !cur.called && ['Log the call', () => patch({ called: true }, true)]
  } else if (sent) {
    title = undo ? 'Sent, the clock is running' : 'Nothing to do yet'; text = `The insurer has ${t.left} of ${LIMIT[cur.stage]} minutes left to answer on ${cur.id}.`
  } else if (miss) {
    const rest = r.missing.slice(1).map(d => `attach the ${low(d)}`)
    if (more) rest.push(`ask the insurer to approve ${inr(more)} more`)
    title = `Attach the ${low(miss)}`; text = rest.length ? `Then ${rest.join(', and ')}.` : 'Then this claim can go.'
    main = [`Attach ${low(miss)}`, () => toggle(miss)]
  } else if (more) {
    title = `Ask for ${inr(more)} more`; text = `The bill is ${inr(cur.bill)} but only ${inr(cur.approved)} is approved. Get the enhanced approval before you send.`
    main = ['Record enhanced approval', () => patch({ approved: cur.bill }, true)]
  } else {
    title = 'Send this claim now'; text = `All papers are in. The insurer then has ${LIMIT[cur.stage]} minutes to answer.`
    main = ['Send and start the clock', () => patch({ sentAt: NOW }, true)]
  }
  if (!main && nextUp) main = [`Next: ${first(nextUp)}`, () => pick(nextUp.id)]
  const notes = r.risks.filter(x => x.level === 'warn')
  const group = (list, title, line) => list.length > 0 && <section><h2>{title}</h2><p>{line}</p><ul className={'beds n' + list.length}>{list.map(c => <Patient key={c.id} c={c} on={c.id === sel} pick={() => pick(c.id)} />)}</ul></section>
  return <>
    <h1>Which patient is waiting on us?</h1>
    <p className="sub">{ours.length ? `${count(ours.length, 'claim')} to finish` : 'Every claim is sent'}{late ? `, ${late} late at the insurer` : ', none late at the insurer'}</p>
    <div className="desk">
      <div className="card ward">{group(ours, 'With us', 'One arc for each paper')}{group(theirs, 'With the insurer', 'The ring is their time limit')}</div>
      <div className="claim" data-detail>
        <section className="panel" aria-label={`Next step for ${cur.patient}`}>
          <div className="who"><Face look={cur.look} size={44} /><p><b>{cur.patient}</b><span>{cur.stage === 'final' ? 'Final bill' : 'Approval before treatment'}, {cur.id}</span></p></div>
          <div aria-live="polite"><h2 ref={head} tabIndex={-1}>{title}</h2><p>{text}</p></div>
          {(main || undo) && <div className="btns">{main && <button className="btn" onClick={main[1]}>{main[0]}</button>}
            {undo && <button className="btn alt" onClick={() => { setClaims(undo); setUndo(null) }}>Undo</button>}</div>}
          {notes.length > 0 && <ul className="notes" aria-label="Good to sort out">{notes.map(n => <li key={n.text}><Icon name="chat" />{n.text}</li>)}</ul>}
        </section>
        <section className="card"><h2>{who}'s papers</h2><p className="hint">{sent ? 'Locked, because the claim is sent.' : r.missing.length ? `${papers(cur).length - r.missing.length} of ${papers(cur).length} attached. Tap a paper to change it.` : 'All attached. Tap a paper to take it out.'}</p>
          <ul className="papers">{papers(cur).map(d => <Paper key={d} name={d} on={cur.docs.includes(d)} locked={sent} tap={() => toggle(d)} />)}</ul></section>
      </div>
    </div>
    <p className="foot">Paperwork help only, no medical advice. Time limits: {LIMIT.preauth} minutes before treatment, {LIMIT.final} for a final bill.</p>
  </>
}

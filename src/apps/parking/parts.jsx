import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { go } from '../../shared/Shell.jsx'
import { bill, inr, MODES, passProblem, STATUS, statusOf, TYPES } from './logic.js'
import { showPlate } from './plate.js'

export const Store = createContext(null)
export const useLot = () => useContext(Store) // { s, act }

/* ---------- vehicles from above ---------- */
export const PAINT = ['#e4533f', '#f1f2ee', '#3f7fe0', '#2f9d78', '#b9c1c9', '#8c5fd3', '#ef8a3c', '#5fb8c9']
const BODY = [
  'M10 10Q11 3 22 3T34 10L36 24V66Q36 75 28 75H16Q8 75 8 66V24Z',
  'M9 12Q10 2 22 2T35 12L36 26V68Q36 78 27 78H17Q8 78 8 68V26Z',
  'M8 9Q8 3 15 3H29Q36 3 36 9V70Q36 77 30 77H14Q8 77 8 70Z',
]
// One vehicle from above, nose up.
export function Car({ n = 0, type }) {
  const paint = PAINT[n % PAINT.length], van = type ? type === 'suv' : n % 3 === 2, body = van ? 2 : type ? n % 2 : n % 3
  if (type === 'bike') return <g><rect x="19" y="8" width="6" height="16" rx="3" fill="#0f1317" stroke="#8c969f" /><rect x="19" y="56" width="6" height="17" rx="3" fill="#0f1317" stroke="#8c969f" /><path d="M9 26q13-7 26 0" fill="none" stroke="#d5dade" strokeWidth="3" strokeLinecap="round" /><path d="M16 22h12l2 14-3 24H17l-3-24z" fill={paint} /><rect x="17" y="38" width="10" height="21" rx="4" fill="#1d2a36" /><path d="M19 15h6v4h-6z" fill="#fff6cf" /></g>
  return <g>
    <path d="M4 27l5-3v5l-4 1zM40 27l-5-3v5l4 1z" fill={paint} /><path d={BODY[body]} fill={paint} />
    <path d="M12 7l4-2v3l-5 3zM32 7l-4-2v3l5 3z" fill="#fff6cf" /><path d="M10 72h6v3h-4zM34 72h-6v3h4z" fill="#a31621" />
    <path d={van ? 'M11 21Q22 15 33 21L31 30H13Z' : 'M11 27Q22 20 33 27L30 36H14Z'} fill="#1d2a36" />
    <path d={van ? 'M13 71H31L30 66H14Z' : 'M12 67Q22 71 32 67L30 59H14Z'} fill="#1d2a36" />
    <path d={van ? 'M10 33l2 1v29l-2 2zM34 33l-2 1v29l2 2z' : 'M10 33l3 5v18l-3 6zM34 33l-3 5v18l3 6z'} fill="#1d2a36" />
    <path d={van ? 'M16 34v29M28 34v29' : 'M16 12q6-3 12 0'} fill="none" stroke="#1d2a36" strokeOpacity=".3" strokeWidth="1.500" strokeLinecap="round" />
  </g>
}
export const CarTop = ({ v }) => <svg className="car" viewBox="0 0 44 80" aria-hidden="true"><Car n={v.paint} type={v.type} /></svg>

/* ---------- the camera picture: a vehicle from the front, with its real plate ---------- */
const PLATE = { private: ['#fff', '#14181c'], taxi: ['#ffc629', '#14181c'], ev: ['#1f7a45', '#fff'] }
export function CameraView({ r }) {
  const paint = PAINT[r.paint % PAINT.length], [bg, ink] = PLATE[r.plateKind] || PLATE.private, tall = r.type === 'suv'
  const chars = [...r.actual], cw = 13.4, w = chars.length * cw + 16, x0 = 160 - w / 2, y0 = r.type === 'bike' ? 130 : 128
  const label = r.raw ? `Simulated camera picture. The camera read ${[...r.raw].map(c => c === '?' ? 'unclear' : c).join(' ')}.` : 'Simulated camera picture. The camera read no plate.'
  return <svg className="cam" preserveAspectRatio="xMidYMax slice" viewBox="0 0 320 180" role="img" aria-label={label}>
    <rect width="320" height="180" fill="#454c53" /><path d="M0 62H320V180H0Z" fill="#383e45" /><path d="M44 180L96 62M276 180L224 62" stroke="#eef0ec" strokeWidth="3" />
    {r.type === 'bike' ? <g>
      <rect x="146" y="96" width="28" height="82" rx="12" fill="#14181c" /><path d="M96 58q30-16 64-12 34-4 64 12" fill="none" stroke="#cfd5da" strokeWidth="6" strokeLinecap="round" />
      <path d="M124 54q36-18 72 0l-8 62h-56z" fill={paint} /><circle cx="160" cy="76" r="15" fill="#fff6cf" /><path d="M100 40l-8 14M220 40l8 14" stroke="#cfd5da" strokeWidth="5" strokeLinecap="round" />
    </g> : <g>
      <path d="M74 158h34v16q0 4-4 4H78q-4 0-4-4zM212 158h34v16q0 4-4 4h-26q-4 0-4-4z" fill="#14181c" />
      <path d={tall ? 'M92 20q68-10 136 0l14 52H78z' : 'M100 30q60-10 120 0l20 44H80z'} fill={paint} /><path d={tall ? 'M100 27q60-8 120 0l10 41H90z' : 'M107 37q53-8 106 0l14 35H93z'} fill="#1d2a36" />
      <path d="M78 71H60q-4 0-3 5l3 7h18zM242 71h18q4 0 3 5l-3 7h-18z" fill={paint} />
      <path d={tall ? 'M66 74q94-10 188 0l4 84q0 6-6 6H68q-6 0-6-6z' : 'M70 76q90-12 180 0l8 82q0 6-6 6H68q-6 0-6-6z'} fill={paint} />
      <path d="M74 90l36 6-3 16H75zM246 90l-36 6 3 16h32z" fill="#fff6cf" /><path d="M120 97h80l-5 20h-70z" fill="#1d2a36" /><path d="M125 104h70M127 110h66" stroke="#59646e" strokeWidth="2" />
    </g>}
    <rect x={x0} y={y0} width={w} height="30" rx="4" fill={bg} stroke="#14181c" strokeWidth="1.500" />
    {chars.map((c, i) => <text key={i} x={x0 + 8 + cw * (i + .5)} y={y0 + 22} textAnchor="middle" fontSize="20" fontWeight="700" fill={ink}>{c}</text>)}
    {r.cond === 'dirty' && r.weak.map(i => <path key={i} transform={`translate(${x0 + 8 + cw * (i + .5)} ${y0 + 15})`} d="M-9-6q4-8 11-6 9 1 8 9 1 9-7 11-9 3-12-5-3-5 0-9z" fill="#7a5a3a" fillOpacity=".62" />)}
    {r.cond === 'dirty' && <path d="M76 150q16-10 30-2 10 6 4 14H72zM216 160q8-14 24-12l8 14z" fill="#7a5a3a" fillOpacity=".8" />}
    {r.cond === 'none' && <ellipse cx="160" cy={y0 + 15} rx={w / 2 + 14} ry="26" fill="#fffbe6" fillOpacity=".72" />}
    <path d={`M${x0 - 8} ${y0 + 2}v-9h12M${x0 + w + 8} ${y0 + 2}v-9h-12M${x0 - 8} ${y0 + 28}v9h12M${x0 + w + 8} ${y0 + 28}v9h-12`} fill="none" stroke="#ffc629" strokeWidth="2.500" />
  </svg>
}
// The plate exactly as the camera read it, one box for each character. Doubtful ones are marked.
export function ReadCells({ r }) {
  if (!r.raw) return <p className="cells none">No plate read</p>
  return <p className="cells"><span className="sr">{[...r.raw].map((c, i) => c === '?' ? 'unclear' : r.weak.includes(i) ? c + ' doubtful' : c).join(' ')}</span>{[...r.raw].map((c, i) => <span key={i} aria-hidden="true" className={r.weak.includes(i) ? 'weak' : ''}>{c}</span>)}</p>
}
export function Barrier({ open }) {
  return <span className={'barrier' + (open ? ' open' : '')}><svg width="46" height="34" viewBox="0 0 46 34" aria-hidden="true"><rect x="3" y="12" width="8" height="21" rx="2" fill="#1b1f23" /><g className="arm"><rect x="6" y="14" width="38" height="6" rx="2" fill="#ffc629" /><path d="M15 14h6l-3 6h-6zM28 14h6l-3 6h-6z" fill="#1b1f23" /></g></svg>{open ? 'Barrier open' : 'Barrier closed'}</span>
}

/* ---------- small pieces ---------- */
export const Icon = ({ d, size = 20, w = 2.2 }) => <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" /></svg>
export const I = { tick: 'M5 12.500l4.500 4.500L19 7.500', cross: 'M6 6l12 12M18 6L6 18', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', menu: 'M5 7h14M5 12h14M5 17h14', plus: 'M12 5v14M5 12h14', differ: 'M5 9h14M5 15h14M15 4L9 20', ticket: 'M4 7h16v4a2 2 0 000 4v3H4v-3a2 2 0 000-4z' }
export const Plate = ({ p, kind }) => <span className={'plate ' + (kind || '')}>{showPlate(p)}</span>
export const Status = ({ k, children }) => <span className={'st st-' + k}>{children || STATUS[k]}</span>
export const Facts = ({ rows }) => <dl className="facts">{rows.filter(Boolean).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
export const Lines = ({ rows, total, label = 'Total' }) => <table className="lines"><tbody>{rows.map(([k, v], i) => <tr key={i}><th scope="row">{k}</th><td>{v < 0 ? '−' + inr(-v) : inr(v)}</td></tr>)}</tbody>{total != null && <tfoot><tr><th scope="row">{label}</th><td>{inr(total)}</td></tr></tfoot>}</table>
export const Empty = ({ title, children }) => <div className="empty"><b>{title}</b><p>{children}</p></div>
export const Back = ({ to, children }) => <button className="back" onClick={() => go('parking', ...to)}><Icon d={I.back} size={18} />{children}</button>
export const Filters = ({ label, options, value, set }) => <div className="chips" role="group" aria-label={label}>{options.map(([k, text, n]) => <button key={k} aria-pressed={k === value} onClick={() => set(k)}>{text}{n != null && <span>{n}</span>}</button>)}</div>
export const Find = ({ value, set, label = 'Search by plate' }) => <label className="find"><span className="sr">{label}</span><Icon d="M11 4a7 7 0 100 14 7 7 0 000-14zM16.500 16.500L21 21" /><input type="search" placeholder={label} autoComplete="off" spellCheck="false" value={value} onChange={e => set(e.target.value)} /></label>

export function Field({ label, error, hint, children }) {
  const id = useId()
  return <div className={'fld' + (error ? ' bad' : '')}><label htmlFor={id}>{label}</label>{children({ id, 'aria-invalid': !!error || undefined, 'aria-describedby': error || hint ? id + 'h' : undefined })}{(error || hint) && <p id={id + 'h'} className={error ? 'err' : 'hint'}>{error || hint}</p>}</div>
}
export const PlateField = ({ label = 'Number plate', value, set, error, hint, ...rest }) => <Field label={label} error={error} hint={hint}>{a => <input {...a} {...rest} className="pin" type="text" inputMode="text" autoCapitalize="characters" autoComplete="off" spellCheck="false" maxLength={16} value={value} onChange={e => set(e.target.value.toUpperCase())} />}</Field>
export function Pick({ legend, options, value, set, name, error }) {
  return <fieldset className="pick"><legend>{legend}</legend><div>{options.map(([k, text, off]) => <label key={k} className={k === value ? 'on' : ''}><input type="radio" name={name} value={k} checked={k === value} disabled={off} onChange={() => set(k)} /><span>{text}</span></label>)}</div>{error && <p className="err">{error}</p>}</fieldset>
}
// A reason from a short list, or the person's own words. Gives back plain text, '' until complete.
export function Reason({ label, options, set, error }) {
  const [k, setK] = useState(''), [own, setOwn] = useState('')
  return <><Field label={label} error={k === 'own' ? '' : error}>{a => <select {...a} value={k} onChange={e => { setK(e.target.value); set(e.target.value === 'own' ? own.trim() : e.target.value) }}><option value="">Choose a reason</option>{options.map(o => <option key={o}>{o}</option>)}<option value="own">Something else</option></select>}</Field>
    {k === 'own' && <Field label="Write the reason" error={error}>{a => <input {...a} type="text" value={own} onChange={e => { setOwn(e.target.value); set(e.target.value.trim()) }} />}</Field>}</>
}
// Moves focus to the first field that has a problem.
export const focusBad = root => requestAnimationFrame(() => root?.querySelector('.bad input,.bad select,.bad textarea,[aria-invalid] input')?.focus())
export function Form({ onSubmit, children, className = '' }) {
  const ref = useRef(null)
  return <form ref={ref} noValidate className={'form ' + className} onSubmit={e => { e.preventDefault(); onSubmit(); focusBad(ref.current) }}>{children}</form>
}

export function Sheet({ title, close, children }) {
  const ref = useRef(null), id = useId()
  useLayoutEffect(() => {
    const d = ref.current
    if (!d.open) d.showModal()
    d.querySelector('h2').focus()
    return () => { d.close(); requestAnimationFrame(() => { if (!document.activeElement || document.activeElement === document.body) document.querySelector('.detail h2')?.focus() }) }
  }, [])
  return <dialog ref={ref} className="sheet" aria-labelledby={id} onCancel={e => { e.preventDefault(); close() }} onClick={e => { if (e.target === ref.current) close() }}>
    <div className="sheet-in"><header><h2 id={id} tabIndex={-1}>{title}</h2><button className="ib" aria-label="Close" onClick={close}><Icon d={I.cross} /></button></header>{children}</div></dialog>
}
// Heading of a detail. It takes focus when the detail opens, so a keyboard or screen reader lands in the right place.
export function DetailHead({ children, aside, k }) {
  const ref = useRef(null)
  useEffect(() => { ref.current?.focus({ preventScroll: true }) }, [k])
  return <header className="d-head"><h2 ref={ref} tabIndex={-1}>{children}</h2>{aside}</header>
}
export const Timeline = ({ log, now, when }) => <ol className="time">{log.map((l, i) => <li key={i}><time>{when(l.t, now)}</time><span>{l.text}</span></li>)}</ol>

/* ---------- the bill and the payment, used at the exit and in a session ---------- */
export const BillLines = ({ s, x }) => { const b = bill(s, x); return <Lines rows={[...b.lines, ...b.tickets.map(t => [`Ticket ${t.id}, ${{ overstay: 'overstay', wrong_bay: 'wrong bay', blocking: 'blocking', no_session: 'no session' }[t.kind]}`, bill(s, x) && t.amount - s.payments.reduce((n, p) => n + (p.ticket === t.id ? p.amount : 0), 0)]), b.paid > 0 && ['Already paid', -b.paid]].filter(Boolean)} total={b.total} label={b.total ? 'To pay' : 'Nothing to pay'} /> }
export function PayForm({ x, atGate, done }) {
  const { s, act } = useLot(), b = bill(s, x), open = statusOf(s, x) !== 'unpaid'
  const [mode, setMode] = useState('upi'), [text, setText] = useState(null), [why, setWhy] = useState(''), [no, setNo] = useState(''), [err, setErr] = useState({})
  const amount = text === null ? b.total : Number(text), short = b.total > 0 && text !== null && text !== '' && amount < b.total, end = atGate ? ' and open barrier' : open ? ' and end session' : ''
  const submit = () => {
    if (mode === 'pass' && b.total) { const p = passProblem(s, no, x.id); setErr({ no: p }); if (!p) { act({ type: 'usePass', id: x.id, no: no.trim().toUpperCase() }); setMode('upi'); setText(null) } return }
    const e = {}
    if (b.total) {
      if (mode === 'fastag' && !x.tag) e.mode = 'No FASTag was read on this vehicle. Choose UPI or cash.'
      if (text === '' || !Number.isInteger(amount) || amount < 0) e.amount = 'Type the amount in whole rupees.'
      else if (amount > b.total) e.amount = `Only ${inr(b.total)} is due. Give the change back and type ${b.total}.`
      else if (short && !why) e.why = `Say why ${inr(b.total - amount)} is not being paid.`
    }
    setErr(e)
    if (Object.keys(e).length) return
    act({ type: 'pay', id: x.id, mode: mode === 'pass' ? 'cash' : mode, amount: b.total ? amount : 0, reason: why }); done?.()
  }
  return <Form onSubmit={submit}>
    <BillLines s={s} x={x} />
    {b.total > 0 && <>
      <Pick legend="How is it paid? (simulated)" name={'mode' + x.id} value={mode} set={m => { setMode(m); setErr({}) }} options={[...Object.entries(MODES), ...(open && !x.pass && !x.lost ? [['pass', 'Pass']] : [])]} error={err.mode} />
      {mode === 'pass' ? <PlateField label="Monthly pass number" value={no} set={setNo} error={err.no} hint="A pass covers the parking fee, not overstay or tickets. Sample: P-207." />
        : <Field label="Amount received, ₹" error={err.amount}>{a => <input {...a} type="text" inputMode="numeric" value={text ?? b.total} onChange={e => setText(e.target.value.replace(/[^\d.]/g, ''))} />}</Field>}
      {mode !== 'pass' && short && <Reason label={`Why is ${inr(b.total - amount)} not paid?`} options={['UPI payment failed', 'Driver has no money now', 'Driver disputes the fee', 'Manager agreed to collect later']} set={setWhy} error={err.why} />}
    </>}
    <div className="btns"><button className="btn">{!b.total ? (atGate ? 'Open barrier' : 'End session') : mode === 'pass' ? 'Apply pass' : amount > 0 || text === '' ? `Take ${inr(amount || 0)}${end}` : atGate ? 'Let out unpaid' : 'End unpaid'}</button>
      {b.total > 0 && !short && mode !== 'pass' && open && <button type="button" className="btn alt" onClick={() => setText('0')}>Driver cannot pay</button>}</div>
  </Form>
}
export const typeText = v => ({ ev: 'Electric ', taxi: 'Taxi, ' }[v.plateKind] || '') + (v.plateKind === 'private' || !v.plateKind ? TYPES[v.type] : v.type === 'suv' ? 'SUV' : TYPES[v.type].toLowerCase())

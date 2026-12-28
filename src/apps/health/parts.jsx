import { useId, useLayoutEffect, useRef, useState } from 'react'
import { Face } from '../../shared/ui.jsx'
import { refuse, ring, when } from './logic.js'
import { useStore, useWide } from './store.jsx'

const I = ({ children, s = 24, w = 2 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
export const Icon = {
  desk: <I><circle cx="12" cy="12" r="8.500" /><path d="M12 7v5.500l3.500 2" /></I>,
  admissions: <I><circle cx="10" cy="8" r="3.500" /><path d="M4 19.500c0-4 2.500-6 6-6 1.500 0 2.800.4 3.800 1.100M18 14v6M15 17h6" /></I>,
  claims: <I><path d="M6 3.500h8.500L19 8v12.500H6zM14 3.500V8.500h5M9.500 13h6M9.500 16.500h6" /></I>,
  rejections: <I><path d="M20 12a8 8 0 1 1-2.500-5.800M20 4v4.500h-4.500M12 8v4.500M12 15.800v.1" /></I>,
  reports: <I><path d="M5 20V11M12 20V4M19 20v-6" /></I>,
  back: <I s={20}><path d="M15 5l-7 7 7 7" /></I>, next: <I s={18}><path d="M9 5l7 7-7 7" /></I>, tick: <I s={18} w={2.6}><path d="M5 12.500l4.500 4.500L19 7.500" /></I>, warn: <I s={18} w={2.6}><path d="M12 5.500v8M12 18v.1" /></I>, stop: <I s={18} w={2.6}><path d="M7 7l10 10M17 7L7 17" /></I>,
  close: <I s={20}><path d="M6 6l12 12M18 6L6 18" /></I>, menu: <I s={22}><path d="M5 7h14M5 12h14M5 17h14" /></I>, down: <I s={18}><path d="M12 4v11M7 11l5 5 5-5M5 20h14" /></I>, plus: <I s={18} w={2.6}><path d="M12 5v14M5 12h14" /></I>, lock: <I s={18} w={2.4}><path d="M6.500 11h11v8h-11zM9 11V8.500a3 3 0 016 0V11" /></I>,
}

// ---------- The ring ----------
const at = (turn, r) => { const a = turn * 2 * Math.PI; return `${(60 + r * Math.sin(a)).toFixed(2)} ${(60 - r * Math.cos(a)).toFixed(2)}` }
// A line round the ring from one turn to another. grow lets it spiral outward past the limit.
const arc = (from, to, r = 47, grow = 0) => { const n = Math.max(2, Math.ceil((to - from) * 60)); return 'M' + Array.from({ length: n + 1 }, (_, i) => at(from + ((to - from) * i) / n, r + (grow * i) / n)).join('L') }
// Papers: one arc each. Time and approval: a line that breaks out of the circle when it passes the limit.
export function Ring({ v }) {
  const r = ring(v)
  if (r.type === 'papers') { const n = r.has.length, gap = 0.022; return <g className="ring">{r.has.map((x, i) => <path key={i} className={x ? 'in' : 'open'} d={arc(i / n + gap, (i + 1) / n - gap)} />)}</g> }
  if (r.type === 'full') return <g className="ring"><circle className="in" cx="60" cy="60" r="47" /></g>
  return <g className="ring"><circle className="track" cx="60" cy="60" r="47" />
    {r.used > 0 && <path className={r.type === 'paused' ? 'in paused' : 'in'} d={arc(0, Math.min(0.999, r.used))} />}
    {r.used > 1 && <path className="late" d={arc(0.015, Math.min(0.9, r.used - 1), 48, 9)} />}<path className="limit" d="M60 6v14" /></g>
}
export const Bed = ({ v, size = 56 }) => <span className="bed" style={{ width: size, height: size }}><svg viewBox="0 0 120 120" aria-hidden="true"><Ring v={v} /></svg><Face look={v.look} size={Math.round(size * 0.68)} /></span>

// ---------- Small pieces ----------
export const Back = ({ href, children }) => <a className="back" href={href}>{Icon.back}{children}</a>
export const St = ({ tone, children }) => <span className={'st ' + tone}>{children}</span>
export const Empty = ({ children, clear }) => <div className="empty"><p>{children}</p>{clear && <button className="btn2" onClick={clear}>Clear search and filters</button>}</div>
export const Chips = ({ label, options, value, set, cls = '' }) => <div className={'chips ' + cls} role="group" aria-label={label}>{options.map(([id, text, n]) => <button key={id} aria-pressed={value === id} onClick={() => set(id)}>{text}{n !== undefined && <span>{n}</span>}</button>)}</div>
export const Search = ({ label, value, set }) => <label className="search"><span className="sr">{label}</span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.500" /><path d="M16 16l4 4" /></svg><input type="search" placeholder={label} value={value} onChange={e => set(e.target.value)} /></label>
export const Pick = ({ label, value, set, options }) => { const id = useId(); return <div className="pick"><label htmlFor={id}>{label}</label><select id={id} value={value} onChange={e => set(e.target.value)}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></div> }
// List on the left and detail on the right on a wide screen. On a phone, one or the other.
export function Split({ id, list, children }) {
  const wide = useWide()
  if (!wide) return id ? <div className="detail">{children}</div> : <div className="listing">{list}</div>
  return <div className="split"><div className="listing">{list}</div><section className="detail" key={id} aria-label="Details">{children}</section></div>
}
export function Title({ children }) { const H = useWide() ? 'h2' : 'h1'; return <H className="title" data-head tabIndex={-1}>{children}</H> }
export function Lost({ id, back, name }) { return <><Back href={back}>{name}</Back><Title>We cannot find {id}</Title><p className="sub">It may have been undone or reset.</p></> }
export function Head({ v, right, children }) { return <header className="case-head"><Bed v={v} size={72} /><div><Title>{v.patient}</Title><p className="sub">{children}</p></div>{right}</header> }
export const History = ({ v }) => <section className="card"><h3>What has happened</h3><ul className="history">{[...v.log].reverse().map((h, n) => <li key={n} className={h.tone}><time>{when(h.at, v.now)}</time><span>{h.text}</span></li>)}</ul></section>
export const Checks = ({ list }) => <ul className="checks">{list.map(e => <li key={e.name} className={e.level}><i>{Icon[{ ok: 'tick', warn: 'warn', stop: 'stop' }[e.level]]}</i><p><b>{e.name}</b><span>{e.text}</span></p></li>)}</ul>

const LINES = { 'Photo ID': 'M12 44h24M28 27h9M28 33h9', 'Investigation reports': 'M10 34h7l4-9 6 17 4-8h7', 'Implant sticker': 'M12 25h24v12H12zM16 28v6M20 28v6M25 28v6M31 28v6M12 44h16', 'Pharmacy bill': 'M24 23v13M17.500 29.500h13M12 44h24' }
export function Paper({ name, on, locked, optional, tap }) {
  return <li><button type="button" className={'paper' + (on ? ' on' : optional ? ' opt' : '')} aria-pressed={on} disabled={locked} onClick={tap}>
    <span className="sheet-pic"><svg viewBox="0 0 48 56" aria-hidden="true"><path className="page" d="M6 2h26l12 12v36a4 4 0 01-4 4H6a4 4 0 01-4-4V6a4 4 0 014-4z" />{on && <><path className="fold" d="M32 2v8a4 4 0 004 4h8z" /><path className="ink" d={LINES[name] ?? 'M12 25h24M12 33h24M12 41h15'} />{name === 'Photo ID' && <circle className="ink" cx="18" cy="29" r="5.500" />}</>}</svg><i>{locked ? Icon.lock : on ? Icon.tick : Icon.plus}</i></span>
    <b>{name}</b><small>{locked ? (on ? 'Sent' : 'Not sent') : on ? 'Attached' : optional ? 'Add if you have it' : 'Missing'}</small></button></li>
}

// ---------- Dialogs and forms ----------
export function Sheet({ title, close, children }) {
  const ref = useRef(null), id = useId()
  useLayoutEffect(() => { const el = ref.current; el.showModal(); return () => el.close() }, [])
  return <dialog ref={ref} className="sheet" aria-labelledby={id} onCancel={e => { e.preventDefault(); close() }} onClick={e => e.target === ref.current && close()}>
    <div className="sheet-in"><header><h2 id={id}>{title}</h2><button className="icon" aria-label="Close" onClick={close}>{Icon.close}</button></header>{children}</div></dialog>
}
// A form that tries its change first, so a wrong entry gets a message and nothing moves.
export function ActForm({ make, button, close, children }) {
  const { state, act } = useStore(), [err, setErr] = useState(null), form = useRef(null)
  const send = e => {
    e.preventDefault(); const a = make(), bad = refuse(state, a)
    if (bad) { setErr({ text: bad[0], field: bad[1] }); requestAnimationFrame(() => (form.current.querySelector('[aria-invalid=true]') ?? form.current.querySelector('input,textarea,button')).focus()); return }
    close(); act(a.type, a)
  }
  const at = f => (err?.field === f ? err.text : null)
  return <form ref={form} noValidate onSubmit={send} onChange={() => err && setErr(null)}>{children(at, () => setErr(null))}{err && !err.field && <p className="err" role="alert">{err.text}</p>}
    <div className="btns"><button className="btn">{button}</button><button type="button" className="btn2" onClick={close}>Cancel</button></div></form>
}
export function Field({ label, err, hint, children }) {
  const id = useId()
  return <div className="field"><label htmlFor={id}>{label}</label>{children({ id, 'aria-invalid': err ? true : undefined, 'aria-describedby': err || hint ? id + 'h' : undefined })}{(err || hint) && <p id={id + 'h'} className={err ? 'err' : 'hint'}>{err || hint}</p>}</div>
}
export const Money = p => <input type="text" inputMode="numeric" autoComplete="off" {...p} onChange={e => p.onChange(e.target.value.replace(/[^\d]/g, ''))} />
export function Reason({ legend = 'Reason', options, value, set, err }) { const id = useId(); return <fieldset className="reasons" aria-describedby={err ? id : undefined}><legend>{legend}</legend>{options.map(o => <label key={o}><input type="radio" name={id} checked={value === o} onChange={() => set(o)} aria-invalid={err ? true : undefined} />{o}</label>)}{err && <p id={id} className="err">{err}</p>}</fieldset> }

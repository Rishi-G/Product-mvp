import { useId, useLayoutEffect, useRef, useState } from 'react'
import { Face } from '../../shared/ui.jsx'
import { PROOF, refuse } from './logic.js'
import { useStore, useWide } from './store.jsx'

const I = ({ children, s = 24 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
export const Icon = {
  today: <I><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600L7 7M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400" /></I>,
  jobs: <I><path d="M4 8h16v11H4zM9 8V5h6v3M4 13h16" /></I>,
  candidates: <I><circle cx="9" cy="8.500" r="3.500" /><path d="M3 19c0-3.500 2.500-5.500 6-5.500s6 2 6 5.500M16 5.500a3.200 3.200 0 0 1 0 6M18 14.500c2 .8 3 2.400 3 4.500" /></I>,
  interviews: <I><path d="M4 6h16v14H4zM4 10.500h16M8.500 3.500V7M15.500 3.500V7" /></I>,
  reports: <I><path d="M5 20V11M12 20V4M19 20v-6" /></I>,
  back: <I s={20}><path d="M15 5l-7 7 7 7" /></I>, next: <I s={18}><path d="M9 5l7 7-7 7" /></I>, tick: <I s={18}><path d="M5 12.500l4.500 4.500L19 7.500" /></I>, close: <I s={20}><path d="M6 6l12 12M18 6L6 18" /></I>, menu: <I s={22}><path d="M5 7h14M5 12h14M5 17h14" /></I>, down: <I s={18}><path d="M12 4v11M7 11l5 5 5-5M5 20h14" /></I>, plus: <I s={18}><path d="M12 5v14M5 12h14" /></I>,
}

// The proof icons, the language of the whole product.
const line = { fill: 'none', stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round' }
const MARK = {
  demo: <path d="M8 5.500v13l11-6.500z" fill="currentColor" />,
  reference: <path d="M5 12.500l4.500 4.500L19 7.500" {...line} strokeWidth="2.6" />,
  link: <path d="M10 14l4-4M9 9.500L7 11.500a3.500 3.500 0 005 5l1.500-1.500M15 14.500l2-2a3.500 3.500 0 00-5-5L10.500 9" {...line} strokeWidth="2.200" />,
  claim: <path d="M6 7h12v8h-6l-3.500 3v-3H6z" {...line} strokeWidth="2" />,
  none: <path d="M8.500 12h7" {...line} strokeWidth="2" />,
}
export const KINDS = Object.keys(PROOF).reverse()
export const KEY = { demo: 'Shown live', reference: 'Reference', link: 'Work link', claim: 'Only claimed', none: 'Not mentioned' }
export const Proof = ({ kind }) => <span className={'proof ' + kind}><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">{MARK[kind]}</svg></span>
export const worth = p => `${Math.round(PROOF[p] * 100)}%`
export const Strip = ({ p, skills }) => <span className="strip" aria-hidden="true">{skills.map(s => <i key={s.name} className={p.proof[s.name]} style={{ flexGrow: s.weight }} />)}</span>

// The shared drawing has six people. Tone changes shirt, background and glasses so more people can be told apart.
const TONES = [null, ['#7a4b10', '#fdeab8', 1], ['#12606e', '#cdeef4', 0], ['#4a3f8f', '#dcd9f7', 1]]
export function Person({ p, size = 44 }) {
  const t = TONES[p.tone ?? 0]
  return <span className="person" style={{ width: size, height: size, ...(t && { '--bg': t[1] }) }}><Face look={p.look} size={size} />{t && <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true"><path d="M12 104c2-20 17-26 30-26q8 10 16 0c13 0 28 6 30 26z" fill={t[0]} />{t[2] ? <g fill="none" stroke="#20161a" strokeWidth="2"><circle cx="42" cy="50" r="6.500" /><circle cx="58" cy="50" r="6.500" /><path d="M48.500 50h3" /></g> : null}</svg>}</span>
}

export const Back = ({ href, children }) => <a className="back" href={href}>{Icon.back}{children}</a>
export const St = ({ tone = '', children }) => <span className={'st ' + tone}>{children}</span>
export const Empty = ({ children, clear, action }) => <div className="empty"><p>{children}</p>{clear && <button className="btn2" onClick={clear}>Clear search and filters</button>}{action}</div>
export const Chips = ({ label, options, value, set }) => <div className="chips" role="group" aria-label={label}>{options.map(([id, text, n]) => <button key={id} aria-pressed={value === id} onClick={() => set(id)}>{text}{n !== undefined && <span>{n}</span>}</button>)}</div>
export const Search = ({ label, value, set }) => <label className="search"><span className="sr">{label}</span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.500" /><path d="M16 16l4 4" /></svg><input type="search" placeholder={label} value={value} onChange={e => set(e.target.value)} /></label>
export const Pick = ({ label, value, set, options }) => { const id = useId(); return <div className="pick"><label htmlFor={id}>{label}</label><select id={id} value={value} onChange={e => set(e.target.value)}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></div> }

export function Split({ id, list, children }) {
  const wide = useWide()
  if (!wide) return id ? <div className="detail">{children}</div> : <div className="listing">{list}</div>
  return <div className="split"><div className="listing">{list}</div><section className="detail" key={id} aria-label="Details">{children}</section></div>
}
export function Title({ children, top }) { const H = useWide() && !top ? 'h2' : 'h1'; return <H className="title" data-head tabIndex={-1}>{children}</H> }

export function Sheet({ title, close, children }) {
  const ref = useRef(null), id = useId()
  useLayoutEffect(() => { const el = ref.current; el.showModal(); return () => el.close() }, [])
  return <dialog ref={ref} className="sheet" aria-labelledby={id} onCancel={e => { e.preventDefault(); close() }} onClick={e => e.target === ref.current && close()}>
    <div className="sheet-in"><header><h2 id={id}>{title}</h2><button className="icon" aria-label="Close" onClick={close}>{Icon.close}</button></header>{children}</div></dialog>
}
// Tries the change on the book first, so a mistake gets a message beside the field and nothing moves.
export function ActForm({ make, button, close, children }) {
  const { book, act } = useStore(), [err, setErr] = useState(null), form = useRef(null)
  const send = e => {
    e.preventDefault(); const a = make(), bad = refuse(book, a)
    if (bad) { setErr(bad); requestAnimationFrame(() => (form.current.querySelector('[aria-invalid=true]') ?? form.current.querySelector('input,select,textarea'))?.focus()); return }
    close?.(); act(a.type, a)
  }
  const of = field => (err?.field === field ? err.text : undefined)
  return <form ref={form} noValidate onSubmit={send} onChange={() => err && setErr(null)}>{children(of)}{err && !err.field && <p className="err" role="alert">{err.text}</p>}
    <div className="btns"><button className="btn">{button}</button>{close && <button type="button" className="btn2" onClick={close}>Cancel</button>}</div></form>
}
export function Field({ label, err, hint, children }) {
  const id = useId()
  return <div className="field"><label htmlFor={id}>{label}</label>{children({ id, 'aria-invalid': err ? true : undefined, 'aria-describedby': err || hint ? id + 'h' : undefined })}{(err || hint) && <p id={id + 'h'} className={err ? 'err' : 'hint'}>{err || hint}</p>}</div>
}
export function Radios({ legend, options, value, set, err }) {
  const n = useId()
  return <fieldset className="radios"><legend>{legend}</legend>{options.map(([v, text, note]) => <label key={v}><input type="radio" name={n} checked={value === v} onChange={() => set(v)} aria-invalid={err ? true : undefined} aria-describedby={err ? n + 'e' : undefined} /><span>{text}{note && <small>{note}</small>}</span></label>)}{err && <p className="err" id={n + 'e'}>{err}</p>}</fieldset>
}
// A ready message. If the browser blocks copying, the text is selected instead.
export function Message({ text }) {
  const [did, setDid] = useState(null), ref = useRef(null), ok = did?.text === text ? did.ok : null
  const copy = async () => { try { await navigator.clipboard.writeText(text); setDid({ text, ok: true }) } catch { getSelection().selectAllChildren(ref.current); setDid({ text, ok: false }) } }
  return <div className="message"><p className="msg" ref={ref}>{text}</p><button type="button" className="btn2" onClick={copy}>{ok ? <>{Icon.tick} Copied</> : 'Copy message'}</button><p className="said" role="status">{ok === false ? 'Copying is blocked here. The message is selected, so copy it from your keyboard or menu.' : ok ? 'Paste it into email or chat.' : ''}</p></div>
}
export const Dots = ({ n, of = 5, label }) => <span className="dots"><span className="sr">{label}</span>{Array.from({ length: of }, (_, i) => <i key={i} className={i < n ? 'on' : ''} />)}</span>

import { useId, useLayoutEffect, useRef, useState } from 'react'
import { LABEL, list, pieces, refuse, rivals, wrongValues } from './logic.js'
import { useStore, useWide } from './store.jsx'

const I = ({ children, s = 24, w = 2 }) => <svg className="ic" width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
const TICK = <path d="M5 12.500l4.500 4.500L19 7.500" />, CROSS = <path d="M7 7l10 10M17 7L7 17" />, DASH = <path d="M6 12h12" />
export const Icon = {
  today: <I><path d="M4 11l8-7 8 7v9h-5.500v-5.500h-5V20H4z" /></I>, answers: <I><path d="M5 5h14a1.500 1.500 0 0 1 1.500 1.500v8A1.500 1.500 0 0 1 19 16h-7l-5 4v-4H5a1.500 1.500 0 0 1-1.500-1.500v-8A1.500 1.500 0 0 1 5 5zM8 10.500h8" /></I>,
  listings: <I><path d="M12 21s-6.500-6-6.500-11a6.500 6.500 0 0 1 13 0c0 5-6.500 11-6.500 11z" /><circle cx="12" cy="10" r="2.300" /></I>, reviews: <I><path d="M12 4l2.500 5.200 5.700.8-4.100 4 1 5.700L12 17l-5.100 2.700 1-5.700-4.100-4 5.700-.8z" /></I>,
  report: <I><path d="M6 3.500h8.500L19 8v12.500H6zM9.500 17v-3M12.500 17v-6M15.500 17v-4" /></I>,
  back: <I s={20} w={2.4}><path d="M15 5l-7 7 7 7" /></I>, next: <I s={18}><path d="M9 5l7 7-7 7" /></I>, close: <I s={20}>{CROSS}</I>, menu: <I s={22}><path d="M5 7h14M5 12h14M5 17h14" /></I>, down: <I s={18}><path d="M12 4v11M7 11l5 5 5-5M5 20h14" /></I>, plus: <I s={18} w={2.4}><path d="M12 5v14M5 12h14" /></I>,
  paste: <I s={20}><path d="M8 5H6v15h12V5h-2M9 3h6v4H9zM12 10.500v6M9 13.500h6" /></I>, print: <I s={18}><path d="M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7z" /></I>, tick: <I s={18} w={2.6}>{TICK}</I>,
}
const MARK = { tick: TICK, cross: CROSS, dash: DASH, right: TICK, wrong: CROSS, missing: DASH }
export const Mark = ({ d, size = 16 }) => <I s={size} w={3.4}>{MARK[d]}</I>
const WORD = { right: 'Right', wrong: 'Wrong', missing: 'Missing' }
export const State = ({ s, word }) => <span className={'state ' + s}><Mark d={s} size={14} />{word || WORD[s]}</span>
export const Back = ({ href, children }) => <a className="back" href={href}>{Icon.back}{children}</a>
export const Empty = ({ children, clear }) => <div className="empty"><p>{children}</p>{clear && <button className="btn2" onClick={clear}>Clear search and filters</button>}</div>
export const Chips = ({ label, options, value, set }) => <div className="chips" role="group" aria-label={label}>{options.map(([id, text, n]) => <button key={id} aria-pressed={value === id} onClick={() => set(id)}>{text}{n !== undefined && <span>{n}</span>}</button>)}</div>
export const Search = ({ label, value, set }) => <label className="search"><span className="sr">{label}</span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.500" /><path d="M16 16l4 4" /></svg><input type="search" placeholder={label} value={value} onChange={e => set(e.target.value)} /></label>
export const Stars = ({ n }) => <span className="stars"><svg width="84" height="16" viewBox="0 0 105 20" aria-hidden="true">{[0, 1, 2, 3, 4].map(i => <path key={i} transform={`translate(${i * 21} 0)`} d="M10 1.500l2.600 5.500 6 .8-4.400 4.200 1.100 6L10 15.100 4.700 18l1.100-6L1.400 7.800l6-.8z" className={i < n ? 'on' : ''} />)}</svg><span className="sr">{n} of 5 stars</span></span>
export function Title({ children }) { const H = useWide() ? 'h2' : 'h1'; return <H className="title" data-head tabIndex={-1}>{children}</H> }

// List on the left and detail on the right on a wide screen. On a phone, one or the other.
export function Split({ id, screen, list, children }) {
  const wide = useWide()
  if (!wide) return id ? <div className="detail">{children}</div> : <div className="listing">{list}</div>
  return <div className={'split ' + screen}><div className="listing">{list}</div><section className="detail" key={id} aria-label="Details">{children}</section></div>
}

// An answer or a review with its facts marked in the sentence.
export function Said({ shop, facts, text, seen }) {
  const ps = pieces(facts, text, wrongValues(shop, facts)), others = seen ? [] : rivals(shop, text)
  const plain = t => others.length ? t.split(new RegExp(`(${others.map(o => o.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`)).map((x, i) => others.includes(x) ? <b key={i} className="rival">{x}</b> : x) : t
  return <p className="said">{ps.map((p, i) => {
    if (p.state === 'right') return <span key={i} className="right">{p.text.replace(/\S+$/, '')}<span className="keep">{p.text.match(/\S*$/)[0]}<Mark d="tick" size={15} /></span><span className="sr"> (right)</span></span>
    if (p.state !== 'wrong') return <span key={i}>{plain(p.text)}</span>
    const last = !(ps[i + 1]?.state === 'wrong' && ps[i + 1].field === p.field)
    return <span key={i}><span className="sr"> wrong: </span><del>{p.text}</del>{last && <> <ins><span className="sr">should be </span>{facts[p.field]}</ins></>}</span>
  })}</p>
}
export const missingText = v => 'Not mentioned: ' + list(v.rows.filter(r => r.state === 'absent').map(r => LABEL[r.field].toLowerCase()))

// A dialog. The browser keeps focus inside, closes on Escape and gives focus back.
export function Sheet({ title, close, children }) {
  const ref = useRef(null), id = useId()
  useLayoutEffect(() => { const el = ref.current; el.showModal(); return () => el.close() }, [])
  return <dialog ref={ref} className="sheet" aria-labelledby={id} onCancel={e => { e.preventDefault(); close() }} onClick={e => e.target === ref.current && close()}>
    <div className="sheet-in"><header><h2 id={id}>{title}</h2><button className="icon" aria-label="Close" onClick={close}>{Icon.close}</button></header>{children}</div></dialog>
}
// A form that tries its change first, so a wrong value gets a message beside the field and nothing moves.
export function ActForm({ make, button, close, children, extra }) {
  const { book, act } = useStore(), [err, setErr] = useState(null), form = useRef(null)
  const send = e => {
    e.preventDefault(); const a = make(), no = refuse(book, a)
    if (no) { setErr({ text: no.message, field: no.field }); requestAnimationFrame(() => (form.current.querySelector('[aria-invalid=true]') ?? form.current.querySelector('input,textarea,select')).focus()); return }
    close?.(); act(a.type, a)
  }
  const of = f => (err && err.field === f ? err.text : undefined)
  return <form ref={form} noValidate onSubmit={send} onInput={() => err && setErr(null)}>{children(of)}{err?.field === 'none' && <p className="err" role="alert">{err.text}</p>}
    <div className="btns"><button className="btn">{button}</button>{extra}{close && <button type="button" className="btn2" onClick={close}>Cancel</button>}</div></form>
}
export function Field({ label, err, hint, children }) {
  const id = useId()
  return <div className="field"><label htmlFor={id}>{label}</label>{children({ id, 'aria-invalid': err ? true : undefined, 'aria-describedby': err || hint ? id + 'h' : undefined })}{(err || hint) && <p id={id + 'h'} className={err ? 'err' : 'hint'}>{err || hint}</p>}</div>
}
export const Reason = ({ options, value, set, err }) => <fieldset className="reasons"><legend>Reason</legend>{options.map(o => <label key={o}><input type="radio" name="reason" checked={value === o} onChange={() => set(o)} aria-invalid={err ? true : undefined} />{o}</label>)}{err && <p className="err">{err}</p>}</fieldset>
export function useCopy() {
  const [ok, set] = useState(null)
  return [ok, async (text, el) => { try { await navigator.clipboard.writeText(text); set(true) } catch { el?.select(); set(false) } }, () => set(null)]
}
// Right and wrong facts at each check. The same numbers are in the table under the report.
export function Checks({ rows }) {
  const [ref, w] = useWidth(), H = 176, base = H - 26, max = Math.max(...rows.map(r => r.right + r.wrong), 1), k = (base - 22) / max, slot = w / rows.length, bw = Math.min(34, slot * 0.62)
  return <figure className="chart" ref={ref} style={{ height: H }}>{w > 0 && <svg viewBox={`0 0 ${w} ${H}`} width="100%" height={H} role="img" aria-label={`Facts in answers at each weekly check. ${rows.map(r => `${r.label}: ${r.right} right, ${r.wrong} wrong`).join('. ')}.`}>
    <path d={`M0 ${base}H${w}`} className="zero" />{rows.map((r, i) => { const x = slot * (i + 0.5) - bw / 2, g = r.right * k, b = r.wrong * k; return <g key={r.label}><rect x={x} y={base - g} width={bw} height={g} rx="3" fill="#157347" />{b > 0 && <rect x={x} y={base - g - b - 2} width={bw} height={b} rx="3" fill="#e0437c" />}<text x={x + bw / 2} y={base - g + 16} textAnchor="middle" className="in">{r.right}</text>{b > 0 && <text x={x + bw / 2} y={base - g - b - 7} textAnchor="middle" className="bad">{r.wrong}</text>}<text x={x + bw / 2} y={H - 7} textAnchor="middle">{(i === rows.length - 1 || (rows.length - 1 - i) % (slot < 44 ? 2 : 1) === 0) && r.label}</text></g> })}</svg>}</figure>
}
function useWidth() {
  const ref = useRef(null), [w, set] = useState(0)
  useLayoutEffect(() => { const o = new ResizeObserver(([e]) => set(Math.round(e.contentRect.width))); set(ref.current.clientWidth); o.observe(ref.current); return () => o.disconnect() }, [])
  return [ref, w]
}

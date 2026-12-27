import { useId, useLayoutEffect, useRef, useState } from 'react'
import { inr, date } from '../../shared/ui.jsx'
import { refuse } from './logic.js'
import { short, useStore, useWide } from './store.jsx'

const I = ({ children, s = 24 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
export const Icon = {
  today: <I><path d="M4 19V5M4 19h16M7 15l4-5 3 3 5-7" /></I>, collect: <I><circle cx="12" cy="12" r="8.500" /><path d="M9 8h6M9 11h6M13.500 8c0 4-4.500 3-4.500 3l4.500 5" /></I>,
  loss: <I><path d="M12 3.500s6 6.300 6 10.500a6 6 0 0 1-12 0c0-4.200 6-10.500 6-10.500z" /></I>, stock: <I><path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8" /></I>, reports: <I><path d="M5 20V11M12 20V4M19 20v-6" /></I>,
  back: <I s={20}><path d="M15 5l-7 7 7 7" /></I>, next: <I s={18}><path d="M9 5l7 7-7 7" /></I>, tick: <I s={18}><path d="M5 12.500l4.500 4.500L19 7.500" /></I>, close: <I s={20}><path d="M6 6l12 12M18 6L6 18" /></I>, menu: <I s={22}><path d="M5 7h14M5 12h14M5 17h14" /></I>, down: <I s={18}><path d="M12 4v11M7 11l5 5 5-5M5 20h14" /></I>,
}
export const Back = ({ href, children }) => <a className="back" href={href}>{Icon.back}{children}</a>
export const Status = ({ tone, children }) => <span className={'st ' + tone}>{children}</span>
export const Empty = ({ children, clear }) => <div className="empty"><p>{children}</p>{clear && <button className="btn2" onClick={clear}>Clear search and filters</button>}</div>

// One choice out of a few, as buttons in a row.
export const Chips = ({ label, options, value, set }) => <div className="chips" role="group" aria-label={label}>{options.map(([id, text, n]) => <button key={id} aria-pressed={value === id} onClick={() => set(id)}>{text}{n !== undefined && <span>{n}</span>}</button>)}</div>
export const Search = ({ label, value, set }) => <label className="search"><span className="sr">{label}</span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.500" /><path d="M16 16l4 4" /></svg><input type="search" placeholder={label} value={value} onChange={e => set(e.target.value)} /></label>

// List on the left and detail on the right on a wide screen. On a phone, one or the other.
export function Split({ id, list, children }) {
  const wide = useWide()
  if (!wide) return id ? <div className="detail">{children}</div> : <div className="listing">{list}</div>
  return <div className="split"><div className="listing">{list}</div><section className="detail" key={id} aria-label="Details">{children}</section></div>
}
export function Title({ children }) { const H = useWide() ? 'h2' : 'h1'; return <H className="title" data-head tabIndex={-1}>{children}</H> }

// A dialog. The browser keeps focus inside, closes on Escape and gives focus back.
export function Sheet({ title, close, children }) {
  const ref = useRef(null), id = useId()
  useLayoutEffect(() => { const el = ref.current; el.showModal(); return () => el.close() }, [])
  return <dialog ref={ref} className="sheet" aria-labelledby={id} onCancel={e => { e.preventDefault(); close() }} onClick={e => e.target === ref.current && close()}>
    <div className="sheet-in"><header><h2 id={id}>{title}</h2><button className="icon" aria-label="Close" onClick={close}>{Icon.close}</button></header>{children}</div></dialog>
}
// A form that tries its change on the book first, so a wrong number gets a message and nothing moves.
export function ActForm({ make, button, close, children, check }) {
  const { book, act } = useStore(), [err, setErr] = useState(null), form = useRef(null)
  const send = e => {
    e.preventDefault(); const a = make(), bad = check?.() ?? [refuse(book, a)]
    if (bad?.[0]) { setErr({ text: bad[0], field: bad[1] }); requestAnimationFrame(() => (form.current.querySelector('[aria-invalid=true]') ?? form.current.querySelector('input,select')).focus()); return }
    close(); act(a.type, a)
  }
  return <form ref={form} noValidate onSubmit={send} onChange={() => err && setErr(null)}>{typeof children === 'function' ? children(err) : children}
    <div className="btns"><button className="btn">{button}</button><button type="button" className="btn2" onClick={close}>Cancel</button></div></form>
}
export function Field({ label, err, hint, children }) {
  const id = useId()
  return <div className="field"><label htmlFor={id}>{label}</label>{children({ id, 'aria-invalid': err ? true : undefined, 'aria-describedby': err || hint ? id + 'h' : undefined })}{(err || hint) && <p id={id + 'h'} className={err ? 'err' : 'hint'}>{err || hint}</p>}</div>
}
export const Money = p => <input type="text" inputMode="numeric" autoComplete="off" {...p} onChange={e => p.onChange(e.target.value.replace(/[^\d]/g, ''))} />
export const Reason = ({ options, value, set, err }) => <fieldset className="reasons"><legend>Reason</legend>{options.map(o => <label key={o}><input type="radio" name="reason" checked={value === o} onChange={() => set(o)} aria-invalid={err ? true : undefined} />{o}</label>)}{err && <p className="err">{err}</p>}</fieldset>
export function ReasonSheet({ title, note, options, type, body, button, close }) {
  const [reason, set] = useState('')
  return <Sheet title={title} close={close}><p className="sub">{note}</p><ActForm close={close} button={button} make={() => ({ type, ...body, reason })}>{err => <Reason options={options} value={reason} set={set} err={err?.text} />}</ActForm></Sheet>
}

// A ready message with a copy button. If the browser blocks copying, the text is selected instead.
export function Message({ text, children }) {
  const [did, setDid] = useState(null), ref = useRef(null), state = did?.text === text ? did.ok : null
  const copy = async () => { try { await navigator.clipboard.writeText(text); setDid({ text, ok: true }) } catch { getSelection().selectAllChildren(ref.current); setDid({ text, ok: false }) } }
  return <><p className="msg" ref={ref}>{text}</p><div className="btns"><button className="btn gold" onClick={copy}>{state ? <>{Icon.tick} Copied</> : 'Copy message'}</button>{children}</div>
    <p className="said" role="status">{state === false ? 'Copying is blocked here. The message is selected, so copy it from your keyboard or menu.' : state ? 'Copied. Paste it into WhatsApp or email.' : ''}</p></>
}
export function History({ rows, title = 'History' }) {
  return <section className="card"><h3>{title}</h3><ul className="history">{rows.map((h, n) => <li key={n} className={h.bad ? 'bad' : h.good ? 'good' : ''}><time dateTime={h.date}>{date(h.date)}</time><span>{h.text}</span></li>)}</ul></section>
}

// Full rupees where there is room, short ones on the narrowest phones.
export const Rs = ({ n, sign }) => { const s = sign ? (n >= 0 ? '+' : '-') : ''; return <><span className="full">{s}{inr(sign ? Math.abs(n) : n)}</span><span className="brief">{s}{short(sign ? Math.abs(n) : n)}</span></> }

// ---------- Charts ----------
export function useWidth() {
  const ref = useRef(null), [w, set] = useState(0)
  useLayoutEffect(() => { const o = new ResizeObserver(([e]) => set(Math.round(e.contentRect.width))); set(ref.current.clientWidth); o.observe(ref.current); return () => o.disconnect() }, [])
  return [ref, w]
}
const nice = max => { const p = 10 ** Math.floor(Math.log10(max || 1)); return [1, 2, 2.5, 5, 10].map(k => k * p).find(k => max / k <= 3) ?? 10 * p }
const barPath = (x, w, y0, y1) => { const h = Math.abs(y1 - y0), r = Math.min(4, h, w / 2), s = y1 < y0 ? 1 : -1; return `M${x} ${y0}V${y1 + s * r}Q${x} ${y1} ${x + r} ${y1}H${x + w - r}Q${x + w} ${y1} ${x + w} ${y1 + s * r}V${y0}Z` }
// Cash in the bank as a line, and what comes in and goes out below it, on one time axis.
export function CashChart({ f }) {
  const [ref, w] = useWidth(), [at, setAt] = useState(null), wide = w > 560
  const L = 44, R = 14, top = 12, H1 = wide ? 170 : 128, gap = 38, H2 = wide ? 84 : 66, H = top + H1 + gap + H2 + 24
  const n = f.days.length, step = (w - L - R) / (n - 1), x = i => L + i * step
  const hi = Math.max(...f.days.map(d => d.balance), 1), lo = Math.min(0, f.low.balance), tick = nice(hi - lo), y = v => top + H1 - ((v - lo) / (hi - lo)) * H1
  const inMax = Math.max(...f.days.map(d => d.into), 1), outMax = Math.max(...f.days.map(d => d.out), 1), k = H2 / (inMax + outMax), y0 = top + H1 + gap + inMax * k
  const line = f.days.map((d, i) => (i ? `H${x(i)}V${y(d.balance)}` : `M${x(0)} ${y(d.balance)}`)).join('')
  const li = f.days.indexOf(f.low), lx = x(li), ly = y(f.low.balance), end = lx > w - 100 ? 'end' : lx < 100 ? 'start' : 'middle', bw = Math.min(14, step * 0.7)
  const ticks = []; for (let v = Math.ceil(lo / tick) * tick; v <= hi; v += tick) ticks.push(v)
  const move = e => { const b = ref.current.getBoundingClientRect(); setAt(Math.max(0, Math.min(n - 1, Math.round((e.clientX - b.left - L) / step)))) }
  const d = at !== null && f.days[at]
  return <figure className="chart" ref={ref} style={{ height: H }} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)}>
    {w > 0 && <svg width={w} height={H} role="img" aria-label={`Cash in bank for the next 30 days. It starts at ${inr(f.days[0].balance)}, is lowest at ${inr(f.low.balance)} on ${date(f.low.date)} and ends at ${inr(f.end.balance)}. Every payment is listed below.`}>
      {ticks.map(v => <g key={v}><path className={v === 0 ? 'zero' : 'grid'} d={`M${L} ${y(v)}H${w - R}`} /><text x={L - 7} y={y(v) + 4} textAnchor="end">{v === 0 ? '₹0' : short(v)}</text></g>)}
      <path d={`${line}V${y(lo)}H${L}Z`} fill="#a02d44" opacity=".1" /><path d={line} className="cashline" />
      {f.days.map((c, i) => <g key={c.date}>{c.into > 0 && <path d={barPath(x(i) - bw / 2, bw, y0 - 1, y0 - 1 - c.into * k)} fill="#0b8a6a" />}{c.out > 0 && <path d={barPath(x(i) - bw / 2, bw, y0 + 1, y0 + 1 + c.out * k)} fill="#c9431a" />}</g>)}
      <path className="zero" d={`M${L} ${y0}H${w - R}`} />
      {f.days.map((c, i) => i % (w < 420 ? 10 : 5) === 0 && <text key={c.date} x={x(i)} y={H - 5} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}>{date(c.date)}</text>)}
      <circle cx={lx} cy={ly} r="7" className="lowdot" /><text className="lowtext" x={lx + (end === 'start' ? -4 : end === 'end' ? 4 : 0)} y={Math.max(ly + 24, y(lo) + 19)} textAnchor={end}>Lowest {inr(f.low.balance)}, {date(f.low.date)}</text>
      {d && <><path className="cross" d={`M${x(at)} ${top}V${H - 22}`} /><circle cx={x(at)} cy={y(d.balance)} r="4.500" fill="#a02d44" stroke="#fff" strokeWidth="2" /></>}
    </svg>}
    {d && <div className="tip" style={{ left: Math.max(4, Math.min(w - 158, x(at) - 77)) }}><span>{date(d.date)}</span><b>{inr(d.balance)}</b> in bank{d.into > 0 && <p><i className="k in" />{inr(d.into)} in</p>}{d.out > 0 && <p><i className="k out" />{inr(d.out)} out</p>}</div>}
  </figure>
}
export function MonthChart({ rows, name }) {
  const [ref, w] = useWidth(), [at, setAt] = useState(null), L = 44, H = 190, base = H - 24, max = Math.max(...rows.flatMap(r => [r.billed, r.received]), 1), tick = nice(max), y = v => base - (v / max) * (base - 12), slot = (w - L) / rows.length, bw = Math.min(24, slot * 0.32)
  const ticks = []; for (let v = 0; v <= max; v += tick) ticks.push(v)
  const r = at !== null && rows[at]
  return <figure className="chart" ref={ref} style={{ height: H }} onPointerLeave={() => setAt(null)}>{w > 0 && <svg width={w} height={H} role="img" aria-label="Billed and received by month. The same numbers are in the table below.">
    {ticks.map(v => <g key={v}><path className={v ? 'grid' : 'zero'} d={`M${L} ${y(v)}H${w}`} /><text x={L - 7} y={y(v) + 4} textAnchor="end">{v ? short(v) : '₹0'}</text></g>)}
    {rows.map((m, i) => { const c = L + slot * (i + 0.5); return <g key={m.month}>{m.billed > 0 && <path d={barPath(c - bw - 1, bw, base, y(m.billed))} fill="#a02d44" />}{m.received > 0 && <path d={barPath(c + 1, bw, base, y(m.received))} fill="#d98e00" />}<text x={c} y={H - 5} textAnchor="middle">{name(m.month)}</text><rect x={L + slot * i} y="0" width={slot} height={H} fill="transparent" onPointerEnter={() => setAt(i)} onPointerDown={() => setAt(i)} /></g> })}</svg>}
    {r && <div className="tip" style={{ left: Math.max(4, Math.min(w - 158, L + slot * (at + 0.5) - 77)) }}><span>{name(r.month)}</span><p><i className="k billed" />{inr(r.billed)} billed</p><p><i className="k received" />{inr(r.received)} received</p></div>}</figure>
}
export function QtyChart({ rows, unit, from, today }) {
  const [ref, w] = useWidth(), H = 120, L = 40, R = 10, pts = [...rows].reverse(), max = Math.max(...pts.flatMap(p => [p.after, p.after - p.qty]), 1), tick = nice(max), t = d => Date.parse(d), x = d => L + ((t(d) - t(from)) / (t(today) - t(from))) * (w - L - R), y = v => H - 22 - (v / max) * (H - 34)
  const first = pts.length ? pts[0].after - pts[0].qty : 0, line = `M${L} ${y(first)}` + pts.map(p => `H${x(p.date)}V${y(p.after)}`).join('') + `H${w - R}`
  const ticks = []; for (let v = 0; v <= max; v += tick) ticks.push(v)
  return <figure className="chart" ref={ref} style={{ height: H }}>{w > 0 && <svg width={w} height={H} role="img" aria-label={`Quantity from ${date(from)} to today. Every movement is listed below.`}>
    {ticks.map(v => <g key={v}><path className={v ? 'grid' : 'zero'} d={`M${L} ${y(v)}H${w - R}`} /><text x={L - 6} y={y(v) + 4} textAnchor="end">{v.toLocaleString('en-IN')}</text></g>)}<path d={line} className="cashline" />
    {pts.filter(p => p.type === 'count' && p.qty < 0).map(p => <circle key={p.n} cx={x(p.date)} cy={y(p.after)} r="5" className="lowdot"><title>{`Count on ${date(p.date)}: ${-p.qty} ${unit} short`}</title></circle>)}
    <text x={L} y={H - 4}>{date(from)}</text><text x={w - R} y={H - 4} textAnchor="end">Today</text></svg>}</figure>
}
// Parts of a whole in one row. The legend beside it carries the names and amounts.
export const Parts = ({ parts, of }) => { const all = of ?? parts.reduce((s, p) => s + p.value, 0); return <div className="parts" aria-hidden="true">{parts.filter(p => p.value > 0).map(p => <i key={p.key} className={p.key} style={{ flexGrow: p.value }} title={`${p.name}: ${inr(p.value)}`} />)}{all > parts.reduce((s, p) => s + p.value, 0) && <i style={{ flexGrow: all - parts.reduce((s, p) => s + p.value, 0), background: 'none' }} />}</div> }
export const Legend = ({ items }) => <ul className="legend">{items.map(([key, name, value]) => <li key={key}><i className={'k ' + key} /><span>{name}</span>{value !== undefined && <b>{value}</b>}</li>)}</ul>

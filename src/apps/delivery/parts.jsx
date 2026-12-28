import { useId, useLayoutEffect, useRef, useState } from 'react'
import { LEVEL_SHORT, STATE, levelFor, refuse, when } from './logic.js'
import { Robot, SIGN } from './robots.jsx'
import { to, useStore, useWide } from './store.jsx'

export const Icon = ({ d, size = 22, w = 2 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
export const I = {
  today: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', agents: 'M7 9h10a2 2 0 012 2v6a2 2 0 01-2 2H7a2 2 0 01-2-2v-6a2 2 0 012-2zM12 9V5M9.500 14h.01M14.500 14h.01M2.500 13v2M21.500 13v2', reviews: 'M9 4h6v3H9zM9 5.500H6V20h12V5.500h-3M9 13.500l2 2 4-4', live: 'M3 12h4l3-7 4 14 3-7h4', money: 'M7 5h10M7 9.500h10M9 5c6 0 6 9 0 9H7l7 6',
  back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', cross: 'M6 6l12 12M18 6L6 18', tick: 'M5 12.500l4.500 4.500L19 7.500', pause: 'M9 6v12M15 6v12', eye: 'M12 7v5.500l3.500 2M12 3.500a8.500 8.500 0 100 17 8.500 8.500 0 000-17z', plus: 'M12 5v14M5 12h14', down: 'M12 4v11M7 11l5 5 5-5M5 20h14', dash: 'M6 12h12',
}
const TONE = { live: ['#146c43', '#fff', I.tick], review: ['#ffc44d', '#3a2500', I.eye], paused: ['#d3c8ff', '#2a176f', I.pause], stopped: ['#bf1f33', '#fff', I.cross], Go: SIGN.Go, 'Not yet': SIGN['Not yet'], Stop: SIGN.Stop, Keep: ['#146c43', '#fff', I.tick], Fix: ['#ffc44d', '#3a2500', I.dash], 'No data': ['#ece7fb', '#4b3d85', I.dash], High: ['#bf1f33', '#fff', I.cross], Medium: ['#ffc44d', '#3a2500', I.dash], Low: ['#ece7fb', '#4b3d85', I.dash] }
export const Sign = ({ is, children }) => <span className="sign" style={{ background: TONE[is][0], color: TONE[is][1] }}><Icon d={TONE[is][2]} size={13} w={3.600} />{children ?? STATE[is] ?? is}</span>
export const Bot = ({ a, size = 44 }) => <svg className="bot" width={size} height={size * 1.05} viewBox="0 0 80 84" aria-hidden="true"><Robot look={a.look} state={{ live: 'Go', stopped: 'Stop' }[a.status]} /></svg>
export const St = ({ tone, children }) => <span className={'st ' + tone}>{children}</span>
export const Back = ({ href, children }) => <a className="back" href={href}><Icon d={I.back} size={20} />{children}</a>
export const Empty = ({ children, clear }) => <div className="empty"><p>{children}</p>{clear && <button className="btn2" onClick={clear}>Clear search and filters</button>}</div>
export const Chips = ({ label, options, value, set }) => <div className="chips" role="group" aria-label={label}>{options.map(([id, text, n]) => <button key={id} aria-pressed={value === id} onClick={() => set(id)}>{text}{n !== undefined && <span>{n}</span>}</button>)}</div>
export const Search = ({ label, value, set }) => <label className="search"><span className="sr">{label}</span><Icon d="M11 4.500a6.500 6.500 0 100 13 6.500 6.500 0 000-13M16 16l4 4" size={18} w={2.200} /><input type="search" placeholder={label} value={value} onChange={e => set(e.target.value)} /></label>
export function Split({ id, list, children }) {
  if (!useWide()) return id ? <div className="detail">{children}</div> : <div className="listing">{list}</div>
  return <div className="split"><div className="listing">{list}</div><section className="detail" key={id} aria-label="Details">{children}</section></div>
}
export function Title({ children }) { const H = useWide() ? 'h2' : 'h1'; return <H className="title" data-head tabIndex={-1}>{children}</H> }

// The staircase. Height is trust: the higher the step, the more an agent does alone.
export function Stairs({ list, at, compact, pick }) {
  const tall = 84, rise = i => (compact ? 34 + i * 20 : 58 + i * 33), on = [1, 2, 3, 4].map(l => list.filter(a => levelFor(a) === l))
  const height = compact ? rise(3) + 66 : Math.max(...on.map((s, i) => rise(i) + s.length * tall), rise(3) + tall) + 10
  return <div className={'stairs' + (compact ? ' compact' : '')} style={{ height: `calc(${height}px * var(--k))` }}>
    {LEVEL_SHORT.map((t, i) => { const [a, b] = t.split(', '); return <div key={t} className={`step s${i + 1}` + (at === i + 1 ? ' on' : '')} style={{ height: `calc(${rise(i)}px * var(--k))`, left: `${i * 25}%` }}><b>{a}</b>{b && <span>{b}</span>}</div> })}
    {on.flatMap((s, i) => s.map((a, n) => {
      const style = { left: `${i * 25}%`, bottom: `calc(${rise(i) + n * tall}px * var(--k))`, height: `calc(${compact ? 62 : tall}px * var(--k))` }
      return compact ? <div key={a.id} className="agent" style={style}><Bot a={a} /></div>
        : <a key={a.id} className="agent" href={pick(a)} style={style}><Bot a={a} /><Sign is={a.status} /><b>{a.short}</b><span className="sr">, {LEVEL_SHORT[i]}</span></a>
    }))}
  </div>
}
// A road barrier: up for Go, half way for Not yet, down for Stop.
export function Barrier({ state }) {
  return <svg className="barrier" viewBox="0 0 150 104" role="img" aria-label={`Gate ${{ Go: 'open', 'Not yet': 'half open', Stop: 'closed' }[state]}`}>
    <path d="M4 100h142" stroke="#8f74f3" strokeWidth="4" strokeLinecap="round" /><rect x="112" y="50" width="24" height="48" rx="6" fill="#8f74f3" />
    <g style={{ transform: `rotate(${{ Go: 64, 'Not yet': 32, Stop: 0 }[state]}deg)`, transformOrigin: '124px 58px', transition: 'transform .3s' }}><rect x="28" y="51" width="106" height="14" rx="7" fill="#fff" /><path d="M38 51h14v14H38zM66 51h14v14H66zM94 51h14v14H94z" fill={{ Go: '#3fbf7f', 'Not yet': '#ffc44d', Stop: '#ee5266' }[state]} /></g>
    <circle cx="124" cy="58" r="8" fill="#2a176f" stroke="#fff" strokeWidth="3" /></svg>
}

// A dialog. The browser keeps focus inside, closes on Escape and gives focus back.
export function Sheet({ title, close, children }) {
  const ref = useRef(null), id = useId()
  useLayoutEffect(() => { const el = ref.current; el.showModal(); return () => el.close() }, [])
  return <dialog ref={ref} className="sheet" aria-labelledby={id} onCancel={e => { e.preventDefault(); close() }} onClick={e => e.target === ref.current && close()}>
    <div className="sheet-in"><header><h2 id={id}>{title}</h2><button type="button" className="icon" aria-label="Close" onClick={close}><Icon d={I.cross} size={20} /></button></header>{children}</div></dialog>
}
// Tries its change first, so a wrong answer gets a message beside the field and nothing moves.
export function ActForm({ make, button, close, children, after, danger, extra }) {
  const { book, act } = useStore(), [err, setErr] = useState(null), form = useRef(null)
  const send = next => {
    const a = make(), bad = refuse(book, a)
    if (bad) { setErr({ text: bad[0], field: bad[1] }); requestAnimationFrame(() => (form.current.querySelector('[aria-invalid=true]') ?? form.current.querySelector('input,select,textarea'))?.focus()); return }
    act(a.type, a); (next ?? close)()
  }
  const of = field => (err?.field === field ? err.text : undefined)
  return <form ref={form} noValidate onSubmit={e => { e.preventDefault(); send(after) }} onChange={() => err && setErr(null)}>{children(of)}{err && !err.field && <p className="err" role="alert">{err.text}</p>}
    <div className="btns"><button className={'btn' + (danger ? ' red' : '')}>{button}</button>{extra && <button type="button" className="btn2" onClick={() => send()}>{extra}</button>}<button type="button" className="btn2" onClick={close}>Cancel</button></div></form>
}
export function Field({ label, err, hint, children }) {
  const id = useId()
  return <div className="field"><label htmlFor={id}>{label}</label>{children({ id, 'aria-invalid': err ? true : undefined, 'aria-describedby': err || hint ? id + 'h' : undefined })}{(err || hint) && <p id={id + 'h'} className={err ? 'err' : 'hint'}>{err || hint}</p>}</div>
}
export const Text = ({ label, value, set, err, hint, ...p }) => <Field label={label} err={err} hint={hint}>{a => <input {...a} {...p} value={value} onChange={e => set(e.target.value)} />}</Field>
export const Area = ({ label, value, set, err, hint, rows = 3 }) => <Field label={label} err={err} hint={hint}>{a => <textarea {...a} rows={rows} value={value} onChange={e => set(e.target.value)} />}</Field>
export const Rupees = ({ label, value, set, err, hint }) => <Field label={label + ', ₹'} err={err} hint={hint}>{a => <input {...a} type="text" inputMode="numeric" autoComplete="off" value={value} onChange={e => set(e.target.value.replace(/[^\d]/g, ''))} />}</Field>
export const Person = ({ label, value, set, err, hint, list, none }) => <Field label={label} err={err} hint={hint}>{a => <select {...a} value={value ?? ''} onChange={e => set(e.target.value)}>{none && <option value="">Choose a person</option>}{list.map(p => <option key={p.id} value={p.id}>{p.name}, {p.role.toLowerCase()}</option>)}</select>}</Field>
export function Radios({ legend, options, value, set, err }) {
  const name = useId()
  return <fieldset className="radios"><legend>{legend}</legend>{options.map(o => { const [id, text, more, off] = Array.isArray(o) ? o : [o, o]; return <label key={id} className={off ? 'off' : ''}><input type="radio" name={name} checked={value === id} disabled={off} onChange={() => set(id)} aria-invalid={err ? true : undefined} /><span>{text}{more && <small>{more}</small>}</span></label> })}{err && <p className="err">{err}</p>}</fieldset>
}
export const WHY = { pause: ['We are changing something it uses', 'Its answers look wrong', 'Checking its cost'], stop: ['It made a mistake', 'It costs more than it returns', 'We no longer need it'], refuse: ['The amount is wrong', 'The text is wrong', 'Not the right time', 'A person will do it'], back: ['Too little detail', 'It was not tried in practice', 'The link does not match'] }
export function ReasonSheet({ title, text, options, make, button, close, danger }) {
  const [reason, set] = useState('')
  return <Sheet title={title} close={close}><p className="sub">{text}</p><ActForm close={close} button={button} danger={danger} make={() => ({ ...make, reason })}>{of => <Radios legend="Reason" options={options} value={reason} set={set} err={of('reason')} />}</ActForm></Sheet>
}
export function SwitchSheet({ a, mode, close }) {
  const { book } = useStore(), n = book.asks.filter(x => x.agent === a.id && x.status === 'waiting').length
  return <ReasonSheet title={mode === 'pause' ? `Pause ${a.name}?` : `Stop ${a.name}?`} close={close} danger={mode === 'stop'} options={WHY[mode]} make={{ type: mode, agent: a.id }} button={mode === 'pause' ? 'Pause it' : 'Stop it'}
    text={mode === 'pause' ? 'It stops working now. You can start it again at any time.' : `It stops working now${n ? ` and ${n} waiting ${n === 1 ? 'action is' : 'actions are'} cancelled` : ''}. It can come back only through a new review.`} />
}
export function History({ rows, title }) {
  const { book } = useStore()
  return <section className="card"><h3>{title}</h3><ol className="history">{rows.map((h, n) => <li key={n} className={h.tone || ''}><time>{when(h.at)}</time><span>{h.text}<small>{h.by === null ? 'Recorded by itself' : book.people.find(p => p.id === h.by)?.name}</small></span></li>)}</ol></section>
}
// Cost and return on one scale, with the numbers beside them.
export const Bars = ({ cost, value, max }) => <span className="bars" aria-hidden="true"><i className="c" style={{ width: `${(100 * cost) / max}%` }} /><i className="v" style={{ width: `${(100 * value) / max}%` }} /></span>
export const Meter = ({ share, label }) => <div className="meter" role="img" aria-label={label}><i className={share >= 0.8 ? 'hot' : ''} style={{ width: `${Math.min(100, share * 100)}%` }} /></div>
export const AgentLink = ({ a }) => <a href={to('agents', a.id)}>{a.name}</a>

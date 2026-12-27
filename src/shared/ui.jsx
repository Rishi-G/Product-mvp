import { useState } from 'react'
export const inr = n => '₹' + Math.round(n).toLocaleString('en-IN')
export const Stat = ({ label, value, tone }) => <div className={'stat ' + (tone || '')}><span>{label}</span><strong>{value}</strong></div>
export const Tag = ({ tone, children }) => <span className={'tag ' + (tone || '')}>{children}</span>
// Keeps what the user types until they leave the field, so clearing it and typing a new number works.
export function Num({ label, value, set, step = 1, min = 0, max = Infinity }) {
  const [text, setText] = useState(null)
  const type = e => { const t = e.target.value, n = Number(t); setText(t); if (t !== '' && n >= min && n <= max) set(n) }
  return <label className="field"><span>{label}</span><input type="number" inputMode="decimal" value={text ?? value} step={step} min={min} max={Number.isFinite(max) ? max : undefined} onChange={type} onBlur={() => setText(null)} /></label>
}
export const Check = ({ label, on, set, disabled }) => <label className="check"><input type="checkbox" checked={on} disabled={disabled} onChange={e => set(e.target.checked)} /><span>{label}</span></label>
export const Meter = ({ value, label }) => <div className="meter" role="img" aria-label={`${label}: ${value}%`}><i style={{ width: value + '%' }} /></div>
// On a phone the detail sits below the list, so choosing a row moves the page to it.
const showDetail = () => { if (matchMedia('(max-width:760px)').matches) requestAnimationFrame(() => { const el = document.querySelector('[data-detail]'); el?.focus({ preventScroll: true }); el?.scrollIntoView({ block: 'start' }) }) }
export const Row = ({ on, click, title, sub, right }) => <button className="row" aria-pressed={on} onClick={() => { click(); showDetail() }}><span><b>{title}</b><small>{sub}</small></span><span className="right">{right}</span></button>

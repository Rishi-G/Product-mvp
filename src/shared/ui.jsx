import { useState } from 'react'
export const inr = n => '₹' + Math.round(n).toLocaleString('en-IN')
export const count = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`

// The one drawing every product shares. segs: { w, solid, gap } where w is in the units of max,
// and solid and gap are shares of the segment from 0 to 1. What is left is drawn as an outline.
// A segment with blank: true only takes up space. mark draws a line at that position.
export function Bar({ segs, max, label, mark }) {
  const total = max || segs.reduce((s, x) => s + x.w, 0) || 1, pct = n => n * 100 + '%'
  return <span className="bar" role="img" aria-label={label}>
    {segs.map((s, i) => {
      if (!(s.w > 0)) return null
      const solid = Math.min(1, s.solid || 0), gap = Math.min(1 - solid, s.gap || 0), empty = 1 - solid - gap
      return <span className="seg" key={i} style={{ width: pct(s.w / total) }}>{!s.blank && <>
        {solid > 0 && <i className="solid" style={{ width: pct(solid) }} />}
        {gap > 0.0001 && <i className="gap" style={{ width: pct(gap) }} />}
        {empty > 0.0001 && <i className="empty" style={{ width: pct(empty) }} />}</>}</span>
    })}
    {mark != null && <span className="mark" style={{ left: pct(mark / total) }} />}
  </span>
}
export const Swatch = ({ kind, children }) => <span className="nowrap"><span className={'swatch ' + kind} aria-hidden="true" />{children}</span>
export const Finding = ({ children }) => <p className="finding">{children}</p>

// Keeps what the user types until they leave the field, so clearing it and typing a new number works.
export function Num({ label, value, set, step = 1, min = 0, max = Infinity }) {
  const [text, setText] = useState(null)
  const type = e => { const t = e.target.value, n = Number(t); setText(t); if (t !== '' && n >= min && n <= max) set(n) }
  return <label className="field"><span>{label}</span><input type="number" inputMode="decimal" value={text ?? value} step={step} min={min} max={Number.isFinite(max) ? max : undefined} onChange={type} onBlur={() => setText(null)} /></label>
}
// need: an unticked box is a gap, so it is hatched and says so.
export const Check = ({ label, on, set, disabled, need }) => <label className={'check' + (need ? ' need' : '')}><input type="checkbox" checked={on} disabled={disabled} onChange={e => set(e.target.checked)} /><span>{label}</span>{need && !on && <em>Missing</em>}</label>

// On a phone the detail sits below the list, so choosing a row moves the page to it.
const showDetail = () => { if (matchMedia('(max-width:859px)').matches) requestAnimationFrame(() => { const el = document.querySelector('[data-detail]'); el?.focus({ preventScroll: true }); el?.scrollIntoView({ block: 'start' }) }) }
export const Row = ({ on, click, title, sub, result, bar }) => <li><button className="row" aria-pressed={on} onClick={() => { click(); showDetail() }}><b>{title}</b><span className="result">{result}</span>{sub && <span className="sub">{sub}</span>}<Bar {...bar} /></button></li>
export const DetailTitle = ({ children }) => <h2 data-detail tabIndex={-1}>{children}</h2>

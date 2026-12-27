import { useState } from 'react'
export const inr = n => '₹' + Math.round(n).toLocaleString('en-IN')
export const count = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`
export const date = s => new Date(s + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })

// Keeps what the user types until they leave the field, so clearing it and typing a new number works.
export function Num({ label, value, set, step = 1, min = 0, max = 1e8 }) {
  const [text, setText] = useState(null)
  const type = e => { const t = e.target.value, n = Number(t); setText(t); if (t !== '' && n >= min && n <= max) set(n) }
  return <label className="field"><span>{label}</span><input type="number" inputMode="decimal" value={text ?? value} step={step} min={min} max={max} onChange={type} onBlur={() => setText(null)} /></label>
}
export const Check = ({ label, on, set, disabled }) => <label className="check"><input type="checkbox" checked={on} disabled={disabled} onChange={e => set(e.target.checked)} /><span>{label}</span></label>
// Settings most visitors will not need, folded away.
export const More = ({ label, children }) => <details className="more"><summary>{label}</summary>{children}</details>

// On a phone the detail can sit below what was tapped. Call after a choice; it moves only if the detail is out of view.
export function showDetail() {
  requestAnimationFrame(() => {
    const el = document.querySelector('[data-detail]')
    if (el && el.getBoundingClientRect().top > innerHeight * 0.75) el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' })
  })
}

// Drawn people for sample names. look 0 to 5.
const HAIR = [
  <path d="M27 60c-4-26 4-42 24-42 18 0 28 14 23 42-3-12-7-20-14-24-10 2-20 4-27 2-4 5-5 13-6 22z" />,
  <path d="M28 42c-2-18 8-26 23-26s24 9 21 27c-4-8-8-12-10-13-8 4-24 4-30 1-2 3-3 6-4 11z" />,
  <><path d="M28 44c-3-20 9-29 22-29s26 8 22 29c-2-6-4-9-8-12-9-1-20-1-28 0-4 3-6 6-8 12z" /><path d="M31 54c0 18 9 25 19 25s19-7 19-25c-3 6-6 8-9 8-6-2-14-2-20 0-3 0-6-2-9-8z" /></>,
  <><path d="M24 62c-6-30 6-46 26-46s32 16 26 46c0 6-4 9-8 9V48c-9-3-17-8-22-15-2 8-8 12-14 14v24c-4 0-8-3-8-9z" /><circle cx="50" cy="12" r="9" /></>,
  <path d="M28 46c-6-22 8-32 24-31 16 0 26 12 20 31-1-9-5-13-9-15-4 3-9 1-13-1-5 5-13 4-16 4-3 3-5 7-6 12z" />,
  <path d="M22 78c2-10-2-22 2-36 3-16 13-26 26-26s23 10 26 26c4 14 0 26 2 36-5 3-9 2-12 0 4-10 4-22 2-32-8-1-18-5-23-11-3 7-9 10-13 11-2 10-2 22 2 32-3 2-7 3-12 0z" />,
]
const LOOK = [['#c98d63', '#2a1712', '#e4572e', '#ffd9c7'], ['#a86f49', '#17120f', '#2f5dd0', '#cfe0ff'], ['#d49b72', '#241712', '#1f8a70', '#c9f0e2'], ['#b97b52', '#1b0f0d', '#8a3ffc', '#e5d6ff'], ['#c4875c', '#4a4644', '#b3541e', '#ffe7b8'], ['#d6a07a', '#2b1a14', '#c2256b', '#ffd3e4']]
export function Face({ look = 0, size = 48 }) {
  const [skin, hair, top, bg] = LOOK[look % 6]
  return <svg className="face" width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" style={{ background: bg }}>
    <path d="M12 104c2-20 18-26 38-26s36 6 38 26z" fill={top} /><rect x="42" y="62" width="16" height="22" rx="8" fill={skin} /><ellipse cx="50" cy="48" rx="20" ry="24" fill={skin} />
    <g fill={hair}>{HAIR[look % 6]}</g><circle cx="42.5" cy="50" r="2" fill="#24150f" /><circle cx="57.5" cy="50" r="2" fill="#24150f" />
    <path d="M44 60q6 5 12 0" stroke={look % 6 === 2 ? '#f3d9c6' : '#24150f'} strokeWidth="1.8" fill="none" strokeLinecap="round" /></svg>
}

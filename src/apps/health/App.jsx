import './app.css'
import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react'
import { Shell, go, useRoute } from '../../shared/Shell.jsx'
import { all, badges, hm, reducer, start } from './logic.js'
import { NOW, makeClaims } from './data.js'
import { Store, to, useStore, useWide } from './store.jsx'
import { Icon } from './parts.jsx'
import { Sheets } from './sheets.jsx'
import Desk from './screens/Desk.jsx'
import Admissions from './screens/Admissions.jsx'
import Claims from './screens/Claims.jsx'
import Rejections from './screens/Rejections.jsx'
import Reports from './screens/Reports.jsx'

const SCREENS = { desk: Desk, admissions: Admissions, claims: Claims, rejections: Rejections, reports: Reports }
function Aside() {
  const { state, act, clearViews } = useStore(), ref = useRef(null)
  const run = (type, a) => { act(type, a); ref.current.open = false; ref.current.querySelector('summary').focus() }
  useEffect(() => { const f = e => { const m = ref.current; if (m.open && (e.key === 'Escape' || (e.type === 'pointerdown' && !m.contains(e.target)))) { m.open = false; if (e.key) m.querySelector('summary').focus() } }; addEventListener('keydown', f); addEventListener('pointerdown', f); return () => { removeEventListener('keydown', f); removeEventListener('pointerdown', f) } }, [])
  return <><span className="clock" role="group" aria-label="Simulated clock"><time><span className="sr">Time now </span>{hm(state.now)}</time><button onClick={() => act('tick', { min: 15 })}>+15 min<span className="sr">, move time forward</span></button><button onClick={() => act('tick', { min: 60 })}>+1 h<span className="sr">, move time forward</span></button></span>
    <details className="menu" ref={ref}><summary aria-label="More options">{Icon.menu}</summary><div><p>Ketakivan Hospital and its patients are invented. The clock, insurers, billing and bank are simulated. Paperwork help only, not medical advice. Nothing is saved or sent.</p>
      <button disabled={!state.past} onClick={() => run('undo')}>Undo last change</button><button onClick={() => { run('reset', { claims: makeClaims(), now: NOW }); clearViews(); go('health', 'desk') }}>Reset sample data</button></div></details></>
}
function Said() {
  const { state, act } = useStore(), { said } = state, [hold, setHold] = useState(false)
  useEffect(() => { if (!said || hold) return; const t = setTimeout(() => act('hush'), 12000); return () => clearTimeout(t) }, [said, hold])
  return <div className="toast-at" onPointerEnter={() => setHold(true)} onPointerLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}>
    <div role="status">{said && <div className="toast" key={said.n}><p>{said.text}</p>{said.link && <a href={to(...said.link)} onClick={() => act('hush')}>Open</a>}{said.undo && <button onClick={() => act('undo')}>Undo</button>}<button className="icon" aria-label="Dismiss" onClick={() => act('hush')}>{Icon.close}</button></div>}</div></div>
}
export default function App() {
  const [state, dispatch] = useReducer(reducer, null, () => start(makeClaims(), NOW)), route = useRoute(), wide = useWide()
  const [views, setViews] = useState({}), [sheet, open] = useState(null) // views: search, filters and drafts, kept while you look elsewhere
  const screen = SCREENS[route.screen] ? route.screen : 'desk', id = route.id, View = SCREENS[screen], list = useMemo(() => all(state), [state])
  const store = useMemo(() => ({ state, list, open, clearViews: () => setViews({}), act: (type, a) => dispatch({ ...a, type, ...(type === 'tick' && { id }) }), view: (k, d) => [{ ...d, ...views[k] }, p => setViews(v => ({ ...v, [k]: p && { ...v[k], ...p } }))] }), [state, list, views, id])
  // Choosing an item on a wide screen keeps the list where it was. Going back returns to the same place.
  const last = useRef({ screen, id, y: {} }), wideNow = useRef(wide); wideNow.current = wide
  useLayoutEffect(() => { const f = () => { const l = last.current; if (!l.id) l.y[l.screen] = scrollY }; addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f) }, [])
  useLayoutEffect(() => {
    const was = last.current; if (was.screen === screen && was.id === id) return
    const same = was.screen === screen, y = same && !id ? was.y[screen] ?? 0 : same && was.id && wideNow.current ? scrollY : 0
    last.current = { screen, id, y: was.y }
    requestAnimationFrame(() => scrollTo(0, y)) // after main.jsx has moved the page to the top
    if (document.activeElement === document.body) ((same && !id && was.id && document.querySelector(`[data-item="${CSS.escape(was.id)}"]`)) || document.querySelector('[data-head]'))?.focus({ preventScroll: true })
  }, [screen, id])
  // If the button that was pressed is gone after a change, focus moves to the heading of what changed.
  useEffect(() => { if (state.n) requestAnimationFrame(() => { if (document.activeElement === document.body) document.querySelector('[data-head]')?.focus({ preventScroll: true }) }) }, [state.n])
  const b = badges(list), tab = (k, label) => ({ id: k, label, icon: Icon[k], badge: b[k] }), on = sheet && list.find(v => v.id === sheet.id)
  return <Store.Provider value={store}><Shell id="health" name="ClaimReady" screen={screen} aside={<Aside />} tabs={[tab('desk', 'Desk'), tab('admissions', 'Admissions'), tab('claims', 'Claims'), tab('rejections', 'Rejections'), tab('reports', 'Reports')]}><View id={id} key={screen} /></Shell>{on && <Sheets kind={sheet.kind} v={on} close={() => open(null)} />}<Said /></Store.Provider>
}
App.full = true

import './app.css'
import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react'
import { Shell, useRoute } from '../../shared/Shell.jsx'
import { addMins, badges, nextWorkday, reducer, start, timeOf, weekday } from './logic.js'
import { makeBook } from './data.js'
import { Store, to, useStore, useWide } from './store.jsx'
import { Icon } from './parts.jsx'
import { Sheets } from './sheets.jsx'
import Today from './screens/Today.jsx'
import Jobs from './screens/Jobs.jsx'
import Candidates from './screens/Candidates.jsx'
import Interviews from './screens/Interviews.jsx'
import Reports from './screens/Reports.jsx'

const SCREENS = { today: Today, jobs: Jobs, candidates: Candidates, interviews: Interviews, reports: Reports }
function Menu() {
  const { state, book, act } = useStore(), ref = useRef(null)
  const run = (type, a) => { act(type, a); ref.current.open = false; ref.current.querySelector('summary').focus() }
  useEffect(() => { const f = e => { const m = ref.current; if (m.open && (e.key === 'Escape' || (e.type === 'pointerdown' && !m.contains(e.target)))) { m.open = false; if (e.key) m.querySelector('summary').focus() } }; addEventListener('keydown', f); addEventListener('pointerdown', f); return () => { removeEventListener('keydown', f); removeEventListener('pointerdown', f) } }, [])
  return <><time className="clock" dateTime={book.now}><span className="date">{weekday(book.now)}, </span>{timeOf(book.now)}</time><details className="menu" ref={ref}><summary aria-label="More options">{Icon.menu}</summary><div>
    <p>{book.company}, an invented company with sample people. The clock is simulated. Nothing is saved or sent.</p>
    <button onClick={() => run('clock', { to: addMins(book.now, 60) })}>Move clock on 1 hour</button><button onClick={() => run('clock', { to: nextWorkday(book.now) + 'T10:00' })}>Go to next working day</button>
    <button disabled={!state.past.length} onClick={() => run('undo')}>Undo last change</button><button onClick={() => run('reset', { book: makeBook() })}>Reset sample data</button></div></details></>
}
function Said() {
  const { state, act } = useStore(), { said } = state, [hold, setHold] = useState(false)
  useEffect(() => { if (!said || hold) return; const t = setTimeout(() => act('hush'), 12000); return () => clearTimeout(t) }, [said, hold])
  return <div className="toast-at" onPointerEnter={() => setHold(true)} onPointerLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}>
    <div role="status">{said && <div className="toast" key={said.n}><p>{said.text}</p>{said.link && <a href={to(...said.link)} onClick={() => act('hush')}>Open</a>}{said.undo && <button onClick={() => act('undo')}>Undo</button>}<button className="icon" aria-label="Dismiss" onClick={() => act('hush')}>{Icon.close}</button></div>}</div></div>
}
export default function App() {
  const [state, dispatch] = useReducer(reducer, null, () => start(makeBook())), route = useRoute(), wide = useWide()
  const [views, setViews] = useState({}), [sheet, open] = useState(null) // views: search, filters and drafts, kept while you look elsewhere
  const screen = SCREENS[route.screen] ? route.screen : 'today', id = route.id, View = SCREENS[screen]
  const store = useMemo(() => ({ state, book: state.book, open, act: (type, a) => dispatch({ ...a, type }), view: (k, d) => [{ ...d, ...views[k] }, p => setViews(v => ({ ...v, [k]: p && { ...v[k], ...p } }))] }), [state, views])
  // Choosing an item on a wide screen keeps the list where it was. Going back on a phone returns to the same place.
  const last = useRef({ screen, id, y: {} }), wideNow = useRef(wide); wideNow.current = wide
  const key = (s, i) => (s === 'candidates' && (!i || i === 'stages' || i.startsWith('board-')) ? s + (i === 'stages') : !i ? s : null)
  useLayoutEffect(() => { const f = () => { const l = last.current, k = key(l.screen, l.id); if (k) l.y[k] = scrollY }; addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f) }, [])
  useLayoutEffect(() => {
    const was = last.current; if (was.screen === screen && was.id === id) return
    const same = was.screen === screen, k = key(screen, id), keep = same && (k || (wideNow.current && screen !== 'candidates'))
    const y = keep ? (k ? was.y[k] ?? 0 : scrollY) : 0
    last.current = { screen, id, y: was.y }
    requestAnimationFrame(() => scrollTo(0, y)) // after main.jsx has moved the page to the top
    if (document.activeElement === document.body) ((same && k && was.id && document.querySelector(`[data-item="${CSS.escape(was.id)}"]`)) || document.querySelector('[data-head]'))?.focus({ preventScroll: true })
  }, [screen, id])
  // If the button that was pressed is gone after a change, focus moves to the heading of what changed.
  useEffect(() => { if (state.n) requestAnimationFrame(() => { if (document.activeElement === document.body) document.querySelector('[data-head]')?.focus({ preventScroll: true }) }) }, [state.n])
  const b = badges(state.book), tab = (k, label) => ({ id: k, label, icon: Icon[k], badge: b[k] })
  return <Store.Provider value={store}><Shell id="hiring" name="ProofHire" screen={screen} aside={<Menu />} tabs={[tab('today', 'Today'), tab('jobs', 'Jobs'), tab('candidates', 'Candidates'), tab('interviews', 'Interviews'), tab('reports', 'Reports')]}><View id={id} key={screen} /></Shell>{sheet && <Sheets {...sheet} close={() => open(null)} />}<Said /></Store.Provider>
}
App.full = true

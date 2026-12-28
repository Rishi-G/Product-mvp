import './app.css'
import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react'
import { Shell, useRoute } from '../../shared/Shell.jsx'
import { badges, day, reducer, shopOf, start } from './logic.js'
import { makeBook } from './data.js'
import { Store, to, useStore, useWide } from './store.jsx'
import { Icon } from './parts.jsx'
import Today from './screens/Today.jsx'
import Answers from './screens/Answers.jsx'
import Listings from './screens/Listings.jsx'
import Reviews from './screens/Reviews.jsx'
import Report from './screens/Report.jsx'

const SCREENS = { today: Today, answers: Answers, listings: Listings, reviews: Reviews, report: Report }
function Menu() {
  const { state, act } = useStore(), ref = useRef(null)
  const run = (type, a) => { act(type, a); ref.current.open = false; ref.current.querySelector('summary').focus() }
  useEffect(() => { const f = e => { const m = ref.current; if (m.open && (e.key === 'Escape' || (e.type === 'pointerdown' && !m.contains(e.target)))) { m.open = false; if (e.key) m.querySelector('summary').focus() } }; addEventListener('keydown', f); addEventListener('pointerdown', f); return () => { removeEventListener('keydown', f); removeEventListener('pointerdown', f) } }, [])
  return <details className="menu" ref={ref}><summary aria-label="More options">{Icon.menu}</summary><div>
    <p>Three invented businesses with sample data. Today is {day(state.book.today)} here. Nothing is saved or sent.</p>
    <button disabled={!state.past.length} onClick={() => run('undo')}>Undo last change</button><button onClick={() => run('reset', { book: makeBook() })}>Reset sample data</button></div></details>
}
function Switch({ screen }) {
  const { book, act } = useStore()
  return <label className="switch"><span className="sr">Business</span><select value={book.cur} onChange={e => { act('shop', { id: e.target.value }); location.hash = to(screen) }}>{Object.values(book.shops).map(s => <option key={s.id} value={s.id}>{s.facts.name}</option>)}</select></label>
}
function Toast() {
  const { state, act } = useStore(), { said } = state, [hold, setHold] = useState(false)
  useEffect(() => { if (!said || hold) return; const t = setTimeout(() => act('hush'), 12000); return () => clearTimeout(t) }, [said, hold])
  return <div className="toast-at" onPointerEnter={() => setHold(true)} onPointerLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}>
    <div role="status">{said && <div className="toast" key={said.n}><p>{said.text}</p>{said.link && <a href={to(...said.link)}>Open</a>}{said.undo && <button onClick={() => act('undo')}>Undo</button>}<button className="icon" aria-label="Dismiss" onClick={() => act('hush')}>{Icon.close}</button></div>}</div></div>
}
export default function App() {
  const [state, dispatch] = useReducer(reducer, null, () => start(makeBook())), route = useRoute(), wide = useWide(), { book } = state
  const [views, setViews] = useState({}) // search and filters of each list, kept while you look at a detail
  const screen = SCREENS[route.screen] ? route.screen : 'today', id = route.id, View = SCREENS[screen], shop = shopOf(book)
  const store = useMemo(() => ({ state, book, shop, today: book.today, act: (type, a) => dispatch({ ...a, type }), view: (k, d) => { const key = book.cur + k; return [{ ...d, ...views[key] }, p => setViews(v => ({ ...v, [key]: { ...v[key], ...p } }))] } }), [state, views])
  // Choosing an item on a wide screen keeps the list where it was. Going back on a phone returns to the same place.
  const last = useRef({ screen, id, y: {} }), wideNow = useRef(wide); wideNow.current = wide
  useLayoutEffect(() => {
    const f = () => { const l = last.current; if (!l.id || wideNow.current) l.y[l.screen] = scrollY }
    addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f)
  }, [])
  useLayoutEffect(() => {
    const was = last.current, same = was.screen === screen
    if (same && was.id === id) return
    last.current = { screen, id, y: was.y }
    const y = same && (wideNow.current || !id) ? was.y[screen] ?? 0 : 0
    requestAnimationFrame(() => scrollTo(0, y)) // after main.jsx has moved the page to the top
    if (document.activeElement === document.body) ((same && !id && was.id && document.querySelector(`[data-item="${CSS.escape(was.id)}"]`)) || document.querySelector('[data-head]'))?.focus({ preventScroll: true })
  }, [screen, id])
  // If the button that was pressed is gone after a change, focus moves to the heading of what changed.
  useEffect(() => { if (state.n) requestAnimationFrame(() => { if (document.activeElement === document.body) document.querySelector('[data-head]')?.focus({ preventScroll: true }) }) }, [state.n])
  const b = badges(shop, book.today), tab = (k, label) => ({ id: k, label, icon: Icon[k], badge: b[k] })
  return <Store.Provider value={store}><Shell id="marketing" name="AnswerCheck" screen={screen} aside={<>{screen !== 'today' && <Switch screen={screen} />}<Menu /></>} tabs={[tab('today', 'Today'), tab('answers', 'AI answers'), tab('listings', 'Listings'), tab('reviews', 'Reviews'), tab('report', 'Report')]}><View id={id} key={screen + book.cur} /></Shell><Toast /></Store.Provider>
}
App.full = true

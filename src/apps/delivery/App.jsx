import './app.css'
import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react'
import { Shell, useRoute } from '../../shared/Shell.jsx'
import { Face } from '../../shared/ui.jsx'
import { badges, dayText, person, reducer, start, timeText } from './logic.js'
import { makeBook } from './data.js'
import { Store, to, useStore, useWide } from './store.jsx'
import { I, Icon } from './parts.jsx'
import Today from './screens/Today.jsx'
import Agents from './screens/Agents.jsx'
import Reviews from './screens/Reviews.jsx'
import Live from './screens/Live.jsx'
import Money from './screens/Money.jsx'

const SCREENS = { today: Today, agents: Agents, reviews: Reviews, live: Live, money: Money }
function Menu() {
  const { state, book, act } = useStore(), ref = useRef(null), me = book.people.find(p => p.id === book.me)
  const run = (type, a) => { act(type, a); ref.current.open = false; ref.current.querySelector('summary').focus() }
  useEffect(() => { const f = e => { const m = ref.current; if (m.open && (e.key === 'Escape' || (e.type === 'pointerdown' && !m.contains(e.target)))) { m.open = false; if (e.key) m.querySelector('summary').focus() } }; addEventListener('keydown', f); addEventListener('pointerdown', f); return () => { removeEventListener('keydown', f); removeEventListener('pointerdown', f) } }, [])
  return <details className="menu" ref={ref}><summary aria-label={`You are ${me.name}. Open menu`}><Face look={me.look} size={36} /></summary><div>
    <b>You are {me.name}</b><p>Switch person to see the other side of an approval.</p>
    <ul>{book.people.filter(p => p.id !== book.me).map(p => <li key={p.id}><button onClick={() => run('person', { id: p.id })}><Face look={p.look} size={32} /><span>{p.name}<small>{p.role}</small></span></button></li>)}</ul>
    <button disabled={!state.past.length} onClick={() => run('undo')}>Undo last change</button><button onClick={() => run('reset', { book: makeBook() })}>Reset sample data</button>
    <p>Kelvandi Home is an invented furniture shop. The agents, tests and clock are simulated, and nothing is saved or sent. About a day after a new agent starts acting alone, it makes one mistake, so you can try an incident.</p></div></details>
}
function Said() {
  const { state, act } = useStore(), { said } = state, [hold, setHold] = useState(false)
  useEffect(() => { if (!said || hold) return; const t = setTimeout(() => act('hush'), 12000); return () => clearTimeout(t) }, [said, hold])
  return <div className="toast-at" onPointerEnter={() => setHold(true)} onPointerLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}>
    <div role="status">{said && <div className="toast" key={said.n}><p>{said.text}</p>{said.link && <a href={to(...said.link)}>Open</a>}{said.undo && <button onClick={() => act('undo')}>Undo</button>}<button className="icon" aria-label="Dismiss" onClick={() => act('hush')}><Icon d={I.cross} size={20} /></button></div>}</div></div>
}
export default function App() {
  const [state, dispatch] = useReducer(reducer, null, () => start(makeBook())), route = useRoute(), wide = useWide(), { book } = state
  const [views, setViews] = useState({}) // search and filters of each list, kept while you look at a detail
  const screen = SCREENS[route.screen] ? route.screen : 'today', id = route.id, View = SCREENS[screen]
  const store = useMemo(() => ({ state, book, act: (type, a) => dispatch({ ...a, type }), view: (k, d) => [{ ...d, ...views[k] }, p => setViews(v => ({ ...v, [k]: { ...v[k], ...p } }))] }), [state, views])
  // Choosing an item on a wide screen keeps the list where it was. Going back on a phone returns to the same place.
  const last = useRef({ screen, id, y: {} }), wideNow = useRef(wide); wideNow.current = wide
  useLayoutEffect(() => {
    const f = () => { const l = last.current; if (!l.id || wideNow.current) l.y[l.screen] = scrollY }
    addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f)
  }, [])
  useLayoutEffect(() => {
    const was = last.current, same = was.screen === screen; if (same && was.id === id) return
    last.current = { screen, id, y: was.y }
    const y = same && (wideNow.current || !id) ? was.y[screen] ?? 0 : 0
    requestAnimationFrame(() => scrollTo(0, y)) // after main.jsx has moved the page to the top
    if (document.activeElement === document.body) ((same && !id && was.id && document.querySelector(`[data-item="${CSS.escape(was.id)}"]`)) || document.querySelector('[data-head]'))?.focus({ preventScroll: true })
  }, [screen, id])
  // If the pressed button is gone after a change, focus moves to the next step, or to the heading.
  useEffect(() => { if (state.n) requestAnimationFrame(() => { if (document.activeElement === document.body) (document.querySelector('[data-next]') ?? document.querySelector('[data-head]'))?.focus({ preventScroll: true }) }) }, [state.n])
  const b = badges(book), tab = (k, label) => ({ id: k, label, icon: <Icon d={I[k]} size={23} />, badge: b[k] })
  return <Store.Provider value={store}><Shell id="delivery" name="AgentGate" screen={screen} tabs={[tab('today', 'Today'), tab('agents', 'Agents'), tab('reviews', 'Reviews'), tab('live', 'Live'), tab('money', 'Money')]}
    aside={<><span className="clock" role="group" aria-label="Simulated clock"><time><b>{timeText(book.clock)}</b>{dayText(book.clock)}</time>{[[1, '+1 h'], [24, '+1 day']].map(([h, t]) => <button key={h} onClick={() => act(dispatch, h)}>{t}<span className="sr">, move time forward</span></button>)}</span><Menu /></>}><View id={id} key={screen} /></Shell><Said /><span className="sr">Signed in as {person(book, book.me)}</span></Store.Provider>
}
const act = (dispatch, hours) => dispatch({ type: 'tick', hours })
App.full = true

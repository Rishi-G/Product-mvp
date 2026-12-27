import './app.css'
import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { Shell, go, useRoute } from '../../shared/Shell.jsx'
import { badges, clockText, reducer } from './logic.js'
import { seed } from './data.js'
import { I, Icon, Store } from './parts.jsx'
import Live from './screens/Live.jsx'
import Gates from './screens/Gates.jsx'
import Sessions from './screens/Sessions.jsx'
import Tickets from './screens/Tickets.jsx'
import Money from './screens/Money.jsx'

const SCREENS = { live: Live, gates: Gates, sessions: Sessions, tickets: Tickets, money: Money }
const TABS = [['live', 'Live', 'M4 5h16v14H4zM9.300 5v14M14.700 5v14'], ['gates', 'Gates', 'M4 20V9h4v11M8 11l13-3v4L8 14'], ['sessions', 'Sessions', 'M12 4a8 8 0 100 16 8 8 0 000-16zM12 8v4.500l3 2'], ['tickets', 'Tickets', I.ticket], ['money', 'Money', 'M7 5h10M7 9h10M8 5c7 0 7 8 0 8h-1l7 6']]

function Menu({ act }) {
  const [open, set] = useState(false), ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const f = e => { if (e.key === 'Escape') { set(false); ref.current.querySelector('button').focus() } else if (e.type === 'pointerdown' && !ref.current.contains(e.target)) set(false) }
    addEventListener('keydown', f); addEventListener('pointerdown', f)
    return () => { removeEventListener('keydown', f); removeEventListener('pointerdown', f) }
  }, [open])
  return <div className="menu" ref={ref}><button className="ib" aria-expanded={open} aria-label="Menu" onClick={() => set(!open)}><Icon d={I.menu} /></button>
    {open && <div className="pop"><p>Sample data. The cameras, the clock and the payments are simulated, and nothing is saved or sent.</p><button className="btn alt" onClick={() => { act({ type: 'reset', state: seed() }); set(false); go('parking', 'live') }}>Reset sample data</button></div>}</div>
}
// The last result, with Undo. It stays until closed, replaced or 12 seconds have passed.
function Note({ s, act }) {
  const n = s.note, hold = useRef(false)
  useEffect(() => { if (!n) return; const t = setInterval(() => hold.current || act({ type: 'hush' }), 12000); return () => clearInterval(t) }, [n])
  return <div className={'note' + (n ? ' on' : '')} onMouseEnter={() => { hold.current = true }} onMouseLeave={() => { hold.current = false }} onFocus={() => { hold.current = true }} onBlur={() => { hold.current = false }}>
    <p role="status">{n?.text}</p>{n && <div>{n.to && <button onClick={() => { hold.current = false; go('parking', ...n.to.go); act({ type: 'hush' }) }}>{n.to.label}</button>}{s.undo && <button onClick={() => { hold.current = false; act({ type: 'undo' }) }}>Undo</button>}<button className="ib" aria-label="Close message" onClick={() => { hold.current = false; act({ type: 'hush' }) }}><Icon d={I.cross} size={18} /></button></div>}</div>
}
export default function App() {
  const [s, act] = useReducer(reducer, null, seed), { screen, id } = useRoute(), store = useMemo(() => ({ s, act }), [s])
  const at = SCREENS[screen] ? screen : 'live', Screen = SCREENS[at], b = badges(s), last = useRef(null)
  // A barrier closes by itself a few seconds after the vehicle has gone through.
  for (const lane of ['entry', 'exit']) useEffect(() => { if (s.gates[lane].open) { const t = setTimeout(() => act({ type: 'closeBarrier', lane }), 6000); return () => clearTimeout(t) } }, [s.gates[lane]])
  // Back from a detail: put focus on the row it was opened from.
  useEffect(() => { if (!id && last.current?.at === at && last.current.id) document.querySelector(`[data-row="${CSS.escape(last.current.id)}"]`)?.focus(); last.current = { at, id } }, [at, id])
  return <Store.Provider value={store}>
    <Shell id="parking" name="LotLedger" screen={at} tabs={TABS.map(([id, label, d]) => ({ id, label, icon: <Icon d={d} size={23} w={2} />, badge: b[id] }))}
      aside={<><span className="clock" role="group" aria-label="Simulated clock"><time><span className="sr">Time in the lot </span>{clockText(s.clock)}</time><button onClick={() => act({ type: 'tick', min: 15 })}>+15 min<span className="sr">, move time forward</span></button><button onClick={() => act({ type: 'tick', min: 60 })}>+1 h<span className="sr">, move time forward</span></button></span><Menu act={act} /></>}>
      {/\d|tariff/.test(id) && <h1 className="sr narrow">{TABS.find(t => t[0] === at)[1]}</h1>}<Screen id={id} key={at} />
    </Shell>
    <Note s={s} act={act} />
  </Store.Provider>
}
App.full = true

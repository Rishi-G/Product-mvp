import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './fonts.css'
import './style.css'
import Parking from './apps/parking/App.jsx'
import Health from './apps/health/App.jsx'
import Fintech from './apps/fintech/App.jsx'
import Hiring from './apps/hiring/App.jsx'
import Marketing from './apps/marketing/App.jsx'
import Delivery from './apps/delivery/App.jsx'
import ParkingMini from './apps/parking/Mini.jsx'
import HealthMini from './apps/health/Mini.jsx'
import FintechMini from './apps/fintech/Mini.jsx'
import HiringMini from './apps/hiring/Mini.jsx'
import MarketingMini from './apps/marketing/Mini.jsx'
import DeliveryMini from './apps/delivery/Mini.jsx'
export const APPS = [
  ['parking', 'LotLedger', 'Parking', 'Run a paid lot: gates, plate reads, sessions, tickets and money.', Parking, ParkingMini],
  ['health', 'ClaimReady', 'Healthcare', 'Catch what will bounce a cashless claim before it is sent.', Health, HealthMini],
  ['fintech', 'DueRight', 'Fintech', 'See where the money is: cash, late bills, losses and stock.', Fintech, FintechMini],
  ['hiring', 'ProofHire', 'Recruitment', 'Rank people by proof of skill, not by a polished resume.', Hiring, HiringMini],
  ['marketing', 'AnswerCheck', 'Marketing', 'See what AI assistants get wrong about a local business.', Marketing, MarketingMini],
  ['delivery', 'AgentGate', 'Project delivery', 'Decide which AI agents are safe to launch.', Delivery, DeliveryMini],
]
function Root() {
  const read = () => location.hash.slice(2).split('/')[0]
  const [at, setAt] = useState(read)
  useEffect(() => { const f = () => { setAt(read()); scrollTo(0, 0) }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const app = APPS.find(a => a[0] === at)
  useEffect(() => { document.title = app ? `${app[1]}, ${app[2]} MVP` : 'Six product MVPs, Rishi Gautam' }, [app])
  if (!app) return <main className="home">
    <header><h1>Six tools for problems people already have</h1><p>Designed by Rishi Gautam, product design lead. Each one opens and works. Try any of them.</p></header>
    <nav aria-label="Tools"><ul className="tiles">{APPS.map(([id, name, field, line, , Mini]) => <li key={id}><a className={'tile t-' + id} href={'#/' + id}><small>{field}</small><b>{name}</b><p>{line}</p><span className="open">Open {name}</span><Mini /></a></li>)}</ul></nav>
    <p className="foot">All names, plates, patients and amounts are sample data.</p></main>
  const View = app[4]
  if (View.full) return <main className={'x-' + app[0]}><View /></main>
  return <main className={'app x-' + app[0]}><div className="wrap">
    <div className="top"><a href="#/"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>All tools</a><b>{app[1]}</b></div>
    <View /><p className="foot">{app[3]} Sample data. Nothing you change is saved or sent.</p></div></main>
}
createRoot(document.getElementById('root')).render(<Root />)

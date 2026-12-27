import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'
import Parking from './apps/parking/App.jsx'
import Health from './apps/health/App.jsx'
import Fintech from './apps/fintech/App.jsx'
import Hiring from './apps/hiring/App.jsx'
import Marketing from './apps/marketing/App.jsx'
import Delivery from './apps/delivery/App.jsx'
export const APPS = [
  ['parking', 'LotLedger', 'Parking', 'Find the money that left the lot without being recorded.', Parking],
  ['health', 'ClaimReady', 'Healthcare', 'Catch what will bounce a cashless claim before it is sent.', Health],
  ['fintech', 'DueRight', 'Fintech', 'Collect late invoices without losing the buyer.', Fintech],
  ['hiring', 'ProofHire', 'Recruitment', 'Rank people by proof of skill, not by a polished resume.', Hiring],
  ['marketing', 'AnswerCheck', 'Marketing', 'See what AI assistants get wrong about a local business.', Marketing],
  ['delivery', 'AgentGate', 'Project delivery', 'Decide which AI agents are safe to launch.', Delivery],
]
function Root() {
  const read = () => location.hash.slice(2)
  const [at, setAt] = useState(read)
  useEffect(() => { const f = () => { setAt(read()); scrollTo(0, 0) }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const app = APPS.find(a => a[0] === at)
  useEffect(() => { document.title = app ? `${app[1]}, ${app[2]} MVP` : 'Six product MVPs, Rishi Gautam' }, [app])
  if (!app) return <main className="home"><header><p className="who">Rishi Gautam, product design lead</p><h1>Six industries, six gaps, six working products</h1></header>
    <nav aria-label="Products">{APPS.map(([id, name, field, line]) => <a key={id} href={'#/' + id} className={'card c-' + id}><small>{field}</small><b>{name}</b><span>{line}</span></a>)}</nav><footer>All names, plates, patients and amounts are sample data.</footer></main>
  const View = app[4]
  return <main className={'app c-' + app[0]}><header><a className="back" href="#/">All products</a><h1>{app[1]}</h1><p>{app[3]}</p></header><View /><footer>Sample data. Nothing you change is saved or sent.</footer></main>
}
createRoot(document.getElementById('root')).render(<Root />)

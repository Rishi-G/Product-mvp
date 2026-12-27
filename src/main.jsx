import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './fonts.css'
import './style.css'
import { Bar, Swatch } from './shared/ui.jsx'
import Parking from './apps/parking/App.jsx'
import Health from './apps/health/App.jsx'
import Fintech from './apps/fintech/App.jsx'
import Hiring from './apps/hiring/App.jsx'
import Marketing from './apps/marketing/App.jsx'
import Delivery from './apps/delivery/App.jsx'
import { summary as parking } from './apps/parking/bars.js'
import { summary as health } from './apps/health/bars.js'
import { summary as fintech } from './apps/fintech/bars.js'
import { summary as hiring } from './apps/hiring/bars.js'
import { summary as marketing } from './apps/marketing/bars.js'
import { summary as delivery } from './apps/delivery/bars.js'
export const APPS = [
  ['parking', 'LotLedger', 'Parking', 'Find the money that left the lot without being recorded.', Parking, parking],
  ['health', 'ClaimReady', 'Healthcare', 'Catch what will bounce a cashless claim before it is sent.', Health, health],
  ['fintech', 'DueRight', 'Fintech', 'Collect late invoices without losing the buyer.', Fintech, fintech],
  ['hiring', 'ProofHire', 'Recruitment', 'Rank people by proof of skill, not by a polished resume.', Hiring, hiring],
  ['marketing', 'AnswerCheck', 'Marketing', 'See what AI assistants get wrong about a local business.', Marketing, marketing],
  ['delivery', 'AgentGate', 'Project delivery', 'Decide which AI agents are safe to launch.', Delivery, delivery],
]
function HomeRow({ id, name, field, summary }) {
  const { finding, bar } = summary()
  return <li><a href={'#/' + id}><span className="name"><b>{name}</b> <span className="quiet field-name">{field}</span></span><Bar {...bar} /><span className="said">{finding}</span></a></li>
}
function Root() {
  const read = () => location.hash.slice(2)
  const [at, setAt] = useState(read)
  useEffect(() => { const f = () => { setAt(read()); scrollTo(0, 0) }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const app = APPS.find(a => a[0] === at)
  useEffect(() => { document.title = app ? `${app[1]}, ${app[2]} MVP` : 'Six product MVPs, Rishi Gautam' }, [app])
  if (!app) return <main className="home">
    <header><h1>Six tools that show what the record leaves out</h1>
      <p>Rishi Gautam, product design lead</p>
      <p>In every bar, <Swatch kind="solid">solid</Swatch> is what the record contains and <Swatch kind="gap">hatched</Swatch> is the gap.</p></header>
    <nav aria-label="Products"><ul className="index">{APPS.map(([id, name, field, , , summary]) => <HomeRow key={id} {...{ id, name, field, summary }} />)}</ul></nav>
    <footer><p>All names, plates, patients and amounts are sample data.</p></footer></main>
  const View = app[4]
  return <main className="app"><header><a className="back" href="#/">All products</a><h1>{app[1]}</h1></header><View />
    <footer><p>{app[3]}</p><p>Sample data. Nothing you change is saved or sent.</p></footer></main>
}
createRoot(document.getElementById('root')).render(<Root />)

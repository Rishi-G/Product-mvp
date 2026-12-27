import './app.css'
import { useEffect, useRef, useState } from 'react'
import { rank, PROOF, PROOF_LABEL } from './logic.js'
import { role as r0, candidates as c0 } from './data.js'
import { Face, More, Num, count, showDetail } from '../../shared/ui.jsx'

const line = { fill: 'none', stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round' }
const ICON = {
  demo: <path d="M8 5.5v13l11-6.500z" fill="currentColor" />,
  reference: <path d="M5 12.500l4.500 4.500L19 7.500" {...line} strokeWidth="2.6" />,
  link: <path d="M10 14l4-4M9 9.500L7 11.500a3.500 3.500 0 005 5l1.500-1.500M15 14.500l2-2a3.500 3.500 0 00-5-5L10.500 9" {...line} strokeWidth="2.2" />,
  claim: <path d="M6 7h12v8h-6l-3.500 3v-3H6z" {...line} strokeWidth="2" />,
  none: <path d="M8.500 12h7" {...line} strokeWidth="2" />,
}
export const Proof = ({ kind }) => <span className={'proof ' + kind}><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">{ICON[kind]}</svg></span>
const KINDS = Object.keys(PROOF).reverse()
const worth = p => `${Math.round(PROOF[p] * 100)}%`
const first = c => c.id.split(' ')[0]
const proofOf = (c, s) => c.proof[s.name] || 'none'
// logic.js picks the skill to ask about. This says it the way you would say it to the person.
const spoken = c => {
  const g = c.gaps[0]
  if (!g) return c.ask
  return g.proof === 'none' ? `Have you ${g.doing}? It may only be missing from your resume.` : `Tell me about one ${g.topic} decision you made. What went wrong, and what did you change?`
}

function Picker({ person, skill, choose, close }) {
  const ref = useRef()
  useEffect(() => { ref.current.showModal() }, [])
  return <dialog ref={ref} className="picker" aria-labelledby="picker-title" onClose={close} onClick={e => e.target === ref.current && ref.current.close()}>
    <div><div className="who"><Face look={person.look} size={44} /><h2 id="picker-title">What proof does {first(person)} have for {skill.name.toLowerCase()}?</h2></div>
      <ul>{KINDS.map(k => { const on = proofOf(person, skill) === k; return <li key={k}><button aria-pressed={on} autoFocus={on} onClick={() => { choose(k); ref.current.close() }}><Proof kind={k} /><b>{PROOF_LABEL[k]}</b><span>{k === 'none' ? 'Counts for nothing' : `Counts ${worth(k)}`}</span></button></li> })}</ul>
      <button className="cancel" onClick={() => ref.current.close()}>Cancel</button></div>
  </dialog>
}

export default function App() {
  const [role, setRole] = useState(r0), [list, setList] = useState(c0), [sel, setSel] = useState(null)
  const [pick, setPick] = useState(null), [open, setOpen] = useState(() => matchMedia('(min-width:900px)').matches), [asks, setAsks] = useState([])
  const all = rank(list, role), cur = all.find(c => c.id === sel) || all[0], name = first(cur)
  const q = spoken(cur), added = asks.some(a => a.id === cur.id && a.q === q)
  const choose = c => { setSel(c.id); showDetail() }
  const setProof = (s, v) => setList(list.map(c => c.id === cur.id ? { ...c, proof: { ...c.proof, [s]: v } } : c))
  const drop = (id, text) => setAsks(asks.filter(a => a.id !== id || a.q !== text))
  const cellId = s => 'cell-' + s.name.replace(/\W/g, '')
  const closePicker = () => { const id = cellId(pick); setPick(null); requestAnimationFrame(() => document.getElementById(id)?.focus()) }
  const editPicker = s => { setSel(cur.id); setPick(s) }
  return <>
    <h1>Who has shown it, not just said it?</h1>
    <p className="sub">{role.title}, {count(all.length, 'candidate')}</p>
    <div className="layout">
      <div className="board">
        <table>
          <caption className="sr">Proof behind each skill, best proven person first</caption>
          <thead><tr><td />{all.map(c => { const on = c === cur; return <th key={c.id} scope="col" className={on ? 'on' : ''}><button aria-pressed={on} aria-label={c.id} onClick={() => choose(c)}><Face look={c.look} size={50} />{first(c)}</button></th> })}</tr></thead>
          <tbody>{role.skills.map(s => <tr key={s.name}><th scope="row">{s.name}</th>{all.map(c => {
            const on = c === cur, p = proofOf(c, s)
            return <td key={c.id} className={on ? 'on' : ''}>{on
              ? <button id={cellId(s)} aria-haspopup="dialog" aria-label={`${PROOF_LABEL[p]}. Change ${first(c)}'s proof for ${s.name.toLowerCase()}`} onClick={() => editPicker(s)}><Proof kind={p} /></button>
              : <button tabIndex={-1} aria-label={`${PROOF_LABEL[p]}. Choose ${first(c)}`} onClick={() => choose(c)}><Proof kind={p} /></button>}</td>
          })}</tr>)}</tbody>
          <tfoot><tr><th scope="row">Proven</th>{all.map(c => <td key={c.id} className={c === cur ? 'on' : ''}><button tabIndex={-1} aria-label={`${c.proven}% proven. Choose ${first(c)}`} onClick={() => choose(c)}>{c.proven}%</button></td>)}</tr></tfoot>
        </table>
        <ul className="key" aria-label="What the icons mean">{KINDS.map(k => <li key={k}><Proof kind={k} />{{ demo: 'Shown live', reference: 'Reference', link: 'Work link', claim: 'Only claimed', none: 'Not mentioned' }[k]}</li>)}</ul>
      </div>
      <div className="side">
        <section className="panel" data-detail aria-label={`Next step for ${name}`}>
          <h2>Ask {name} next</h2><p className="q">{q}</p>
          <div className="btns">
            {cur.gaps.length > 0 && <button className="btn" aria-pressed={added} onClick={() => added ? drop(cur.id, q) : setAsks([...asks, { id: cur.id, look: cur.look, q }])}>{added ? 'Added to interview' : 'Add to interview'}{added && <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">{ICON.reference}</svg>}</button>}
            <button className="btn alt" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide proof' : 'See proof'}</button>
          </div>
        </section>
        {open && <section className="card file"><h2>{name}'s proof on file</h2><p className="sub">Mentions {cur.claimed}% of what the role needs. {cur.proven}% is proven.</p>
          <ul>{role.skills.map(s => { const p = proofOf(cur, s); return <li key={s.name}><Proof kind={p} /><div><b>{s.name}</b><span>{PROOF_LABEL[p]}{p === 'none' ? '' : `, counts ${worth(p)}`}</span></div><button className="quiet" aria-label={`Change proof for ${s.name.toLowerCase()}`} onClick={() => editPicker(s)}>Change</button></li> })}</ul></section>}
        {asks.length > 0 && <section className="card asks"><h2>Interview list</h2>
          <ul>{asks.map(a => <li key={a.id + a.q}><Face look={a.look} size={40} /><div><b>{a.id}</b><span>{a.q}</span></div><button className="quiet" aria-label={`Remove question for ${a.id}`} onClick={() => drop(a.id, a.q)}>Remove</button></li>)}</ul></section>}
        <p className="promise">Everyone stays on the list. A person decides who moves on.</p>
        <More label="How much each skill matters"><p className="sub">From 1, nice to have, to 5, essential.</p><div className="fields">{role.skills.map((s, i) => <Num key={s.name} label={s.name} value={s.weight} min={1} max={5} set={v => setRole({ ...role, skills: role.skills.map((x, j) => j === i ? { ...x, weight: v } : x) })} />)}</div></More>
        <p className="sr" role="status">{`${name} is ${cur.proven}% proven. ${count(asks.length, 'question')} on the interview list.`}</p>
      </div>
    </div>
    {pick && <Picker person={cur} skill={pick} choose={k => setProof(pick.name, k)} close={closePicker} />}
  </>
}

import './app.css'
import { useRef, useState } from 'react'
import { gate, LEVELS } from './logic.js'
import { agents as seed } from './data.js'
import { Robot, SIGN } from './Mini.jsx'
import { More, Num, count, inr, showDetail } from '../../shared/ui.jsx'

const STEP = [['Suggests', ''], ['Drafts', ''], ['Acts', '(can undo)'], ['Acts', '(cannot undo)']]
const GATE = { Go: 'open', 'Not yet': 'half open', Stop: 'closed' }
const word = a => { const d = gate(a).decision; return d === 'Fix first' ? 'Not yet' : d }
// Each control: what to do about it, why, and its icon.
const TODO = {
  'Named owner': ['Name an owner for this agent', 'One person has to answer for what it does.', 'M12 12a4 4 0 100-8 4 4 0 000 8zM4.500 20c.5-4 3.500-6 7.500-6s7 2 7.500 6'],
  'Success measure': ['Decide how you will know it works', 'Pick one number to check every month.', 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 16a4 4 0 100-8 4 4 0 000 8zM12 12h.01'],
  'Human approval': ['Have a person approve each item', 'Nothing leaves until someone says yes.', 'M7 11v9H4v-9zM7 12l4-8c2 0 3 1 2.500 3L13 10h6l-1.500 8q-.5 2-2.500 2H7'],
  'Activity log': ['Keep a log of everything it does', 'You need it to find out what went wrong.', 'M6 3h12v18H6zM9.500 8h5M9.500 12h5M9.500 16h3'],
  'Undo plan': ['Write down how to undo its mistakes', 'It acts before anyone checks.', 'M9 5L4 10l5 5M4 10h10a5 5 0 010 10h-3'],
  'Cost limit': ['Set a monthly spending limit', 'It can run up a bill while no one is looking.', 'M7 5h10M7 9.500h10M9 5c6 0 6 9 0 9H7l7 6'],
  'Stop switch': ['Add a switch that stops it at once', 'Its actions cannot be taken back.', 'M12 3v9M7 6.500a8 8 0 1010 0'],
  'Incident drill': ['Practise what to do when it goes wrong', 'Its actions cannot be taken back.', 'M5 20h14M7 20v-7a5 5 0 0110 0v7M12 4V2.500M4.500 7l1 1M19.500 7l-1 1'],
}
function advice(control, level) {
  if (level === 4 && control === 'Human approval') return ['Have a person approve the risky ones', 'It acts alone on the rest.']
  if (level === 4 && control === 'Undo plan') return ['Plan how to put its mistakes right', 'Its actions cannot be taken back, so agree on the repair now.']
  return TODO[control]
}
const Icon = ({ d, size = 22, w = 2 }) => <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" /></svg>
const Sign = ({ state }) => <span className="sign" style={{ background: SIGN[state][0], color: SIGN[state][1] }}><Icon d={SIGN[state][2]} size={14} w={3.6} />{state}</span>

// A road barrier: up for Go, half way for Not yet, down for Stop.
function Barrier({ state }) {
  const turn = { Go: 64, 'Not yet': 32, Stop: 0 }[state]
  return <svg className="barrier" viewBox="0 0 150 104" role="img" aria-label={`Gate ${GATE[state]}`}>
    <path d="M4 100h142" stroke="#8f74f3" strokeWidth="4" strokeLinecap="round" /><rect x="112" y="50" width="24" height="48" rx="6" fill="#8f74f3" />
    <g style={{ transform: `rotate(${turn}deg)`, transformOrigin: '124px 58px', transition: 'transform .3s' }}><rect x="28" y="51" width="106" height="14" rx="7" fill="#fff" /><path d="M38 51h14v14H38zM66 51h14v14H66zM94 51h14v14H94z" fill={state === 'Go' ? '#3fbf7f' : state === 'Stop' ? '#ee5266' : '#ffc44d'} /></g>
    <circle cx="124" cy="58" r="8" fill="#2a176f" stroke="#fff" strokeWidth="3" /></svg>
}

export default function App() {
  const [list, setList] = useState(seed), [sel, setSel] = useState('Refund agent'), [undo, setUndo] = useState(null)
  const costs = useRef(null)
  const cur = list.find(a => a.id === sel), g = gate(cur), state = word(cur), level = g.level.id
  const edit = p => list.map(a => a.id === sel ? { ...a, ...p } : a)
  const patch = p => { setList(edit(p)); setUndo(null) }
  // Changes made from the panel can be taken back.
  const act = (p, text) => { setUndo({ list, sel, text }); setList(edit(p)) }
  const has = c => cur.controls.includes(c), next = g.missing[0], say = next && advice(next, level)
  const other = list.find(a => a.id !== sel && word(a) !== 'Go'), n = s => list.filter(a => word(a) === s).length
  const openCosts = () => { const d = costs.current.querySelector('details'); d.open = true; d.querySelector('input').focus() }

  // --k makes the whole staircase larger on wide screens.
  const px = n => `calc(${n}px * var(--k))`
  const onStep = LEVELS.map(l => list.filter(a => gate(a).level.id === l.id))
  const crowd = Math.max(...onStep.map(s => s.length)) > 1, tall = crowd ? 84 : 106
  const rise = i => 58 + i * 35
  const height = Math.max(...onStep.map((s, i) => rise(i) + s.length * tall), rise(3) + tall) + 14
  const Switch = ({ label, on, k }) => <button className="switch" role="switch" aria-checked={on} onClick={() => patch({ [k]: !on })}><span>{label}</span><i>{on ? 'Yes' : 'No'}</i></button>

  return <>
    <h1>How far can we trust each AI agent?</h1>
    <p className="sub">{[['Go', 'can go live'], ['Not yet', 'not yet'], ['Stop', 'must stop']].filter(([s]) => n(s)).map(([s, t]) => `${n(s)} ${t}`).join(', ')}</p>
    <div className="cols">
      <section className="stage" aria-label="Agents on the steps of trust">
        <div className="stairs" style={{ height: px(height) }}>
          <div className="beam" style={{ left: `${(level - 1) * 25}%` }} />
          {STEP.map(([a, b], i) => <div key={i} className={`step s${i + 1}`} style={{ height: px(rise(i)), left: `${i * 25}%` }}><b>{a}</b>{b && <span>{b}</span>}</div>)}
          {list.map(a => { const l = gate(a).level, s = word(a), at = onStep[l.id - 1].indexOf(a)
            return <button key={a.id} className={'agent' + (crowd ? ' small' : '')} aria-pressed={a.id === sel} aria-label={`${a.id}: ${s}. Step ${l.id}, ${l.name}`} onClick={() => { setSel(a.id); showDetail() }} style={{ left: `${(l.id - 1) * 25}%`, bottom: px(rise(l.id - 1) + at * tall), height: px(tall) }}>
              <svg viewBox="0 0 80 84" aria-hidden="true"><Robot id={a.id} state={s} /></svg><Sign state={s} /><b>{a.short}</b></button> })}
        </div>
        <div className="may"><h2>What may the {cur.id.toLowerCase()} do?</h2>
          <div><Switch label="Acts without asking" on={cur.actsAlone} k="actsAlone" />{cur.actsAlone ? <Switch label="Can be undone" on={cur.reversible} k="reversible" /> : <Switch label="Prepares work" on={cur.producesWork} k="producesWork" />}</div></div>
      </section>

      <section className="panel" data-detail aria-label="What to do next">
        <div className="phead"><div><p className="who">{cur.id}</p><Sign state={state} /></div><Barrier state={state} /></div>
        <div aria-live="polite">{next ? <><h2>{say[0]}</h2><p>{say[1]}{g.missing.length > 1 && ` Then ${g.missing.length - 1} more to do.`}{g.overspend && ` It also costs ${inr(cur.monthlyCost)} a month and returns ${inr(cur.monthlyValue)}.`}</p></>
          : g.overspend ? <><h2>It costs {inr(cur.monthlyCost)} a month and returns {inr(cur.monthlyValue)}</h2><p>Close the gap of {inr(cur.monthlyCost - cur.monthlyValue)} before it goes live.</p></>
          : <><h2>It is ready to go live</h2><p>Every control is in place and it returns {inr(cur.monthlyValue)} for {inr(cur.monthlyCost)} a month.</p></>}</div>
        <div className="btns">
          {next ? <button className="btn" onClick={() => act({ controls: [...cur.controls, next] }, `${next} is done.`)}>Mark as done</button>
            : g.overspend ? <button className="btn" onClick={openCosts}>Change the costs</button>
            : other && <button className="btn" onClick={() => setSel(other.id)}>Check {other.short.toLowerCase()} next</button>}
          {g.lower && <button className="btn alt" onClick={() => act({ actsAlone: false, producesWork: true }, `${cur.id} moved down to Drafts.`)}>Move down to Drafts</button>}
        </div>
        {undo?.sel === sel && <p className="undo" role="status"><span>{undo.text}</span><button onClick={() => { setList(undo.list); setSel(undo.sel); setUndo(null) }}>Undo</button></p>}
      </section>

      <section className="controls"><div className="chead"><h2>{g.missing.length ? `${count(g.level.needs.length, 'control')} for this step` : 'All controls in place'}</h2><span>{g.level.needs.length - g.missing.length} of {g.level.needs.length} done</span></div>
        <p className="sub">{level === 4 ? 'It acts alone, but a person approves the risky ones.' : g.level.text + '.'}</p>
        <div className="tiles4">{g.level.needs.map(c => <button key={c} aria-pressed={has(c)} onClick={() => patch({ controls: has(c) ? cur.controls.filter(x => x !== c) : [...cur.controls, c] })}><Icon d={TODO[c][2]} size={26} /><b>{c}</b><span><Icon d={has(c) ? SIGN.Go[2] : SIGN.Stop[2]} size={14} w={3.4} />{has(c) ? 'In place' : 'Missing'}</span></button>)}</div></section>

      <div ref={costs}><More label="What it costs and returns"><p className="sub">{cur.id}, each month</p>
        <div className="fields"><Num key={sel + 'c'} label="Costs (₹)" value={cur.monthlyCost} step={1000} set={v => patch({ monthlyCost: v })} /><Num key={sel + 'v'} label="Returns (₹)" value={cur.monthlyValue} step={1000} set={v => patch({ monthlyValue: v })} /></div>
        <p className="sub">All {list.length} agents together cost {inr(list.reduce((s, a) => s + a.monthlyCost, 0))} a month and return {inr(list.reduce((s, a) => s + a.monthlyValue, 0))}.</p></More></div>
    </div></>
}

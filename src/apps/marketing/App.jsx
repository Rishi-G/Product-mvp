import './app.css'
import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { audit, fixes, pieces, FIELDS } from './logic.js'
import { facts as f0, answers as a0, question as q0 } from './data.js'
import { Bot } from './Mini.jsx'
import { Face, More, count } from '../../shared/ui.jsx'

const LABEL = { name: 'Clinic name', phone: 'Phone', area: 'Area', hours: 'Opening hours', service: 'Main service' }
const HARM = { phone: 'customers call the wrong number', hours: 'customers come at the wrong time' }
const ICON = { tick: 'M5 12.500l4.500 4.500L19 7.500', cross: 'M7 7l10 10M17 7L7 17', dash: 'M6 12h12' }
const Icon = ({ d, size = 16 }) => <svg className="ic" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d={ICON[d]} fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1)
const of = (r, state) => r.rows.filter(x => x.state === state)

// What one assistant got, in a few words.
function verdict(r, text) {
  if (!text.trim()) return { word: 'No answer yet', icon: 'dash', mood: 'out' }
  if (r.score == null) return { word: 'Add your name', icon: 'dash', mood: 'out' }
  if (!r.seen) return { word: 'Never names you', icon: 'cross', mood: 'out' }
  const wrong = of(r, 'wrong').length, gone = of(r, 'absent').length
  if (wrong) return { word: `${wrong} wrong`, icon: 'cross', mood: 'wrong' }
  return gone ? { word: `${gone} missing`, icon: 'dash', mood: 'out' } : { word: 'All right', icon: 'tick', mood: 'good' }
}

// Other clinics in an answer: two or more capitalised words, one of them a word clinics use.
const NAMES = /\p{Lu}[\p{L}\p{M}'’]*(?:\s+(?:&\s+)?\p{Lu}[\p{L}\p{M}'’]*)+/gu
const rivals = text => [...new Set((text.match(NAMES) || []).map(n => n.replace(/^(Try|The|Visit|Call|Popular|Best|Book|Top)\s+/, '')).filter(n => n.includes(' ') && /dental|dentist|clinic|tooth|teeth|smile|hospital|molar|orthodon/i.test(n)))]

function Said({ facts, text, seen }) {
  const ps = pieces(facts, text), others = seen ? [] : rivals(text)
  const plain = t => others.length ? t.split(new RegExp(`(${others.map(o => o.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`)).map((x, i) => others.includes(x) ? <b key={i} className="rival">{x}</b> : x) : t
  return <p className="said">{ps.map((p, i) => {
    if (p.state === 'right') return <span key={i} className="right">{p.text.replace(/\S+$/, '')}<span className="keep">{p.text.match(/\S*$/)[0]}<Icon d="tick" size={15} /></span><span className="sr"> (right)</span></span>
    if (p.state !== 'wrong') return <span key={i}>{plain(p.text)}</span>
    const last = !(ps[i + 1]?.state === 'wrong' && ps[i + 1].field === p.field)
    return <span key={i}><span className="sr"> wrong: </span><del>{p.text}</del>{last && <> <ins><span className="sr">should be </span>{facts[p.field]}</ins></>}</span>
  })}</p>
}

// Why a fix comes now: who says what, and what it does to customers.
function reason(field, res, ans, facts) {
  const wrong = [], gone = [], heard = new Set()
  res.forEach((r, i) => {
    const s = r.rows.find(x => x.field === field).state
    if (!ans[i].text.trim()) return
    if (s === 'absent') gone.push(ans[i].source)
    if (s === 'wrong') { wrong.push(ans[i].source); pieces(facts, ans[i].text).filter(p => p.field === field && p.state === 'wrong').forEach(p => heard.add(p.text.trim())) }
  })
  if (wrong.length) return `${list(wrong)} ${wrong.length > 1 ? 'say' : 'says'} ${list([...heard])}, so ${HARM[field]}.`
  return field === 'name' ? `${list(gone)} never ${gone.length > 1 ? 'name' : 'names'} you, so customers hear about other clinics.` : `Missing from ${list(gone)}.`
}

export default function App() {
  const [facts, setFacts] = useState(f0), [ans, setAns] = useState(a0), [sel, setSel] = useState(1)
  const [question, setQuestion] = useState(q0), [done, setDone] = useState([]), [open, setOpen] = useState(false)
  const box = useRef(null), factsRef = useRef(null)
  const res = ans.map(a => audit(facts, a.text)), cur = res[sel], text = ans[sel].text, blank = !text.trim()
  const todo = fixes(res.filter((_, i) => ans[i].text.trim())), left = todo.filter(t => !done.includes(t.field)), fixed = todo.length - left.length
  const next = left[0], last = done.filter(f => todo.some(t => t.field === f)).at(-1), gone = of(cur, 'absent')
  const write = t => setAns(ans.map((a, i) => i === sel ? { ...a, text: t } : a))
  const paste = () => { flushSync(() => setOpen(true)); box.current.focus({ preventScroll: true }); box.current.select(); box.current.scrollIntoView({ block: 'center' }) }
  const openFacts = () => { const d = factsRef.current.querySelector('details'); d.open = true; d.querySelector('input').focus() }
  const wrongSomewhere = f => res.some(r => r.rows.some(x => x.field === f && x.state === 'wrong'))
  const advice = t => t.field === 'phone' && !wrongSomewhere('phone') ? 'Show your phone number as text on the website and in every directory.' : t.text
  const checked = cur.rows.filter(r => r.state !== 'not checked').length

  return <>
    <h1>What is AI telling your customers?</h1>
    <p className="sub">{facts.name.trim() || 'Your clinic'}, on {count(ans.length, 'AI assistant')}</p>
    <div className="cols">
      <section className="chat" aria-label="What each assistant says">
        <div className="bots" role="group" aria-label="Choose an assistant">{ans.map((a, i) => {
          const v = verdict(res[i], a.text)
          return <button key={a.source} aria-pressed={i === sel} onClick={() => setSel(i)}><Bot kind={i} mood={v.mood} /><b>{a.source}</b><span className={'v ' + v.mood}><Icon d={v.icon} size={14} />{'\u00a0' + v.word}</span></button>
        })}</div>
        <div className="thread">
          <div className="ask"><p><span className="sr">A customer asks: </span>{question.trim() || 'Which dentist should I go to?'}</p><Face look={3} size={38} /></div>
          <div className="reply"><Bot kind={sel} mood={verdict(cur, text).mood} size={38} />
            <div className="bubble">
              <span className="sr">{ans[sel].source} answers: </span>
              {blank ? <p>No answer here yet. Paste what this assistant told you.</p> : <Said facts={facts} text={text} seen={cur.seen || cur.score == null} />}
              {!blank && cur.score != null && !cur.seen && <p className="never"><Icon d="cross" size={18} /><span><b>{facts.name} is never named.</b> {rivals(text).length ? `Customers hear about ${list(rivals(text))} instead.` : 'Customers will not hear about you here.'}</span></p>}
              {!blank && cur.seen && gone.length > 0 && <p className="gone"><Icon d="dash" size={16} />Missing: {list(gone.map(g => LABEL[g.field].toLowerCase()))}</p>}
              {!blank && cur.seen && !gone.length && !of(cur, 'wrong').length && <p className="gone good"><Icon d="tick" size={16} />{checked === 1 ? 'The fact checked is right' : `All ${checked} facts are right`}</p>}
            </div></div>
        </div>
        {open ? <div className="paste"><label htmlFor="ac-paste">What did {ans[sel].source} say?</label>
          <textarea id="ac-paste" ref={box} rows={4} value={text} placeholder="Paste the answer here" onChange={e => write(e.target.value)} />
          <div className="btns"><button className="btn" onClick={() => setOpen(false)}>Done</button>
            {text !== a0[sel].text && <button className="btn soft" onClick={() => write(a0[sel].text)}>Use the sample again</button>}</div></div>
          : <button className="composer" onClick={paste}><span>Paste a real answer</span><i><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5H6v15h12V5h-2M9 3h6v4H9zM12 10.500v6M9 13.500h6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></i></button>}
      </section>

      <div className="side">
        <section className="panel" aria-label="What to fix">
          <div className="phead"><h2>{next ? (fixed ? 'Fix this next' : 'Fix this first') : cur.score == null ? 'One thing first' : todo.length ? 'All fixed' : 'Nothing to fix'}</h2>{todo.length > 0 && <span role="status">{fixed} of {todo.length} fixed</span>}</div>
          {todo.length > 0 && <div className="prog" aria-hidden="true">{todo.map((t, i) => <i key={t.field} className={i < fixed ? 'on' : ''} />)}</div>}
          {next ? <><p className="do">{advice(next)}</p><p className="why">{reason(next.field, res, ans, facts)}</p></>
            : <p className="do">{cur.score == null ? 'Add your clinic name so the answers can be checked.' : todo.length ? 'Ask the assistants again in a few weeks and paste the new answers here.' : ans.some(a => a.text.trim()) ? 'The facts that were checked are right everywhere.' : 'Paste an answer to see what needs fixing.'}</p>}
          <div className="btns">
            {next ? <button className="btn" onClick={() => setDone([...done.filter(f => f !== next.field), next.field])}>Mark as fixed</button>
              : cur.score == null ? <button className="btn" onClick={openFacts}>Add your name</button>
              : !open && <button className="btn" onClick={paste}>Paste a new answer</button>}
            {last && <button className="btn alt" onClick={() => setDone(done.filter(f => f !== last))}>Undo {LABEL[last].toLowerCase()}</button>}
          </div>
        </section>
        <div ref={factsRef}><More label="Your clinic's five facts"><p className="sub">Answers are checked against these. Leave one empty to skip it.</p>
          <div className="fields">{FIELDS.map(k => <label className="field" key={k}><span>{LABEL[k]}</span><input value={facts[k]} onChange={e => setFacts({ ...facts, [k]: e.target.value })} /></label>)}
            <label className="field full"><span>Question a customer asks</span><input value={question} onChange={e => setQuestion(e.target.value)} /></label></div></More></div>
        {todo.length > 0 && <More label="All fixes in order"><ol className="all">{todo.map(t => { const s = done.includes(t.field) ? 'Fixed' : t === next ? 'Now' : 'Later'; return <li key={t.field}><span>{advice(t)}</span><b className={s === 'Fixed' ? 'ok' : ''}>{s === 'Fixed' && <Icon d="tick" size={14} />}{s}</b></li> })}</ol></More>}
      </div>
    </div></>
}

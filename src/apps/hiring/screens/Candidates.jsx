import { useEffect, useRef, useState } from 'react'
import { count, showDetail } from '../../../shared/ui.jsx'
import { go } from '../../../shared/Shell.jsx'
import { PROOF_LABEL, SOURCES, STAGE, STAGES, board, first, lower, people, person, roleOf, turn } from '../logic.js'
import { to, useStore, useWide } from '../store.jsx'
import { Empty, Icon, KEY, KINDS, Person, Pick, Proof, Search, Strip } from '../parts.jsx'
import Detail from './Person.jsx'

const Views = ({ at, role }) => <nav className="views" aria-label="Ways to see candidates"><a href={to('candidates', ...(role ? ['board-' + role] : []))} aria-current={at === 'board' ? 'page' : undefined}>Proof board</a><a href={to('candidates', 'stages')} aria-current={at === 'stages' ? 'page' : undefined}>Stages</a></nav>

// The heart of the product: faces across, skills down, one icon for each kind of proof.
function Board({ role }) {
  const { book, act, open, view } = useStore(), wide = useWide('(min-width:1100px)'), [v, set] = view('board-' + role.id, { sel: null }), all = board(book, role.id)
  if (!all.length) return <div className="card"><Empty action={<button className="btn" onClick={() => open({ kind: 'add', role: role.id })}>Add candidate</button>}>Nobody has applied for {role.title} yet. The board fills up as you add people.</Empty></div>
  const per = wide ? 6 : 4, cur = all.find(c => c.id === v.sel) ?? all[0], page = Math.floor(all.indexOf(cur) / per), list = all.slice(page * per, page * per + per), name = first(cur)
  const gap = cur.gaps[0], added = gap && cur.asks.includes(gap.name), choose = c => { set({ sel: c.id }); showDetail() }, tab = n => set({ sel: all[(page + n) * per].id }), blanks = Array.from({ length: page ? per - list.length : Math.max(0, Math.min(4, per) - list.length) })
  return <div className="layout">
    <div className="board"><table>
      <caption className="sr">Proof behind each skill, best proven person first</caption>
      <thead><tr><td />{list.map(c => { const on = c === cur; return <th key={c.id} scope="col" className={on ? 'on' : ''}><button aria-pressed={on} aria-label={`${c.name}, ${STAGE[c.stage]}`} onClick={() => choose(c)}><Person p={c} size={50} /><span>{first(c)}</span>{['notnow', 'joined'].includes(c.stage) && <small>{STAGE[c.stage]}</small>}</button></th> })}{blanks.map((_, i) => <td key={i} />)}</tr></thead>
      <tbody>{role.skills.map(s => <tr key={s.name}><th scope="row">{s.name}</th>{list.map(c => {
        const on = c === cur, p = c.proof[s.name]
        return <td key={c.id} className={on ? 'on' : ''}>{on
          ? <button aria-haspopup="dialog" aria-label={`${PROOF_LABEL[p]}. Add proof of ${lower(s.name)} for ${first(c)}`} onClick={() => open({ kind: 'proof', id: c.id, skill: s.name })}><Proof kind={p} /></button>
          : <button tabIndex={-1} aria-label={`${PROOF_LABEL[p]}. Choose ${first(c)}`} onClick={() => choose(c)}><Proof kind={p} /></button>}</td>
      })}{blanks.map((_, i) => <td key={i} />)}</tr>)}</tbody>
      <tfoot><tr><th scope="row">Proven</th>{list.map(c => <td key={c.id} className={c === cur ? 'on' : ''}><button tabIndex={-1} aria-label={`${c.proven}% proven. Choose ${first(c)}`} onClick={() => choose(c)}>{c.proven}%</button></td>)}{blanks.map((_, i) => <td key={i} />)}</tr></tfoot>
    </table>
      {all.length > per && <div className="pager"><button className="btn2" disabled={!page} onClick={() => tab(-1)}>{Icon.back}Higher</button><span>{page * per + 1} to {page * per + list.length} of {all.length}</span><button className="btn2" disabled={(page + 1) * per >= all.length} onClick={() => tab(1)}>Lower{Icon.next}</button></div>}
      <ul className="key" aria-label="What the icons mean">{KINDS.map(k => <li key={k}><Proof kind={k} />{KEY[k]}</li>)}</ul></div>
    <div className="side">
      <section className="panel" data-detail aria-label={`Next step for ${name}`}><h2>{gap ? `Ask ${name} next` : name}</h2><p className="q">{cur.ask}</p>
        <div className="btns">{gap && <button className="btn" aria-pressed={!!added} onClick={() => act('question', { person: cur.id, skill: gap.name })}>{added ? <>Added to interview{Icon.tick}</> : 'Add to interview'}</button>}<a className={'btn' + (gap ? ' alt' : '')} href={to('candidates', cur.id)}>See proof</a></div></section>
      <p className="promise">Everyone stays on the list. A person decides who moves on.</p>
      <p className="promise"><a href={to('jobs', 'edit-' + role.id)}>Change skills and how much they matter</a></p>
      <p className="sr" role="status">{`${name} is ${cur.proven}% proven.`}</p>
    </div></div>
}
const useList = () => {
  const { book, view } = useStore(), [v, set] = view('cands', { q: '', role: '', source: '', us: false }), q = v.q.toLowerCase().trim()
  const all = people(book, v.role).map(p => ({ ...p, turn: turn(book, p) })), list = all.filter(p => (!v.source || p.source === v.source) && (!v.us || p.turn.who === 'us') && `${p.name} ${p.roleTitle} ${p.claims.join(' ')}`.toLowerCase().includes(q))
  return { v, set, all, list, clear: () => set({ q: '', role: '', source: '', us: false }), filtered: !!(q || v.role || v.source || v.us) }
}
const Wait = ({ t }) => <small className={'turn ' + t.who}>{t.text}{t.who === 'us' && t.days > 0 && !/\d days?/.test(t.text) ? `, ${count(t.days, 'day')}` : ''}</small>
function Stages() {
  const { book, act, open } = useStore(), wide = useWide('(min-width:1100px)'), { v, set, all, list, clear, filtered } = useList(), [over, setOver] = useState(null), drag = useRef(null)
  const drop = stage => { const p = drag.current; setOver(null); drag.current = null; if (!p || p.stage === stage) return; if (stage === 'notnow' && !['joined'].includes(p.stage)) return open({ kind: 'aside', id: p.id }); if (stage === 'offer' && p.stage === 'decision') return open({ kind: 'offer', id: p.id }); if (['applied', 'proof', 'interview', 'decision'].includes(stage) && !['offer', 'joined'].includes(p.stage)) return act('move', { person: p.id, stage }); open({ kind: 'move', id: p.id }) }
  const group = s => list.filter(p => p.stage === s).sort((a, b) => (b.turn.who === 'us') - (a.turn.who === 'us') || b.turn.days - a.turn.days)
  return <>
    <div className="tools"><Search label="Search name or skill" value={v.q} set={q => set({ q })} /><Pick label="Role" value={v.role} set={role => set({ role })} options={[['', 'All roles'], ...book.roles.map(r => [r.id, r.title])]} /><Pick label="Source" value={v.source} set={source => set({ source })} options={[['', 'All sources'], ...SOURCES.map(s => [s, s])]} /><button className="toggle" aria-pressed={v.us} onClick={() => set({ us: !v.us })}>Waiting on us <span>{all.filter(p => p.turn.who === 'us').length}</span></button></div>
    <p className="sr" role="status">{count(list.length, 'person', 'people')} shown</p>
    {!list.length ? <div className="card"><Empty clear={filtered ? clear : undefined}>{filtered ? 'Nobody matches these filters.' : 'Nobody is on the list yet.'}</Empty></div>
      : wide ? <div className="kanban">{STAGES.map(s => { const g = group(s); return <section key={s} className={over === s ? 'over' : ''} aria-labelledby={'k-' + s} onDragOver={e => { e.preventDefault(); if (over !== s) setOver(s) }} onDrop={e => { e.preventDefault(); drop(s) }}><h2 id={'k-' + s}>{STAGE[s]} <span>{g.length}</span></h2>
        <ul>{g.map(p => <li key={p.id} draggable onDragStart={e => { drag.current = p; e.dataTransfer.setData('text/plain', p.name); e.dataTransfer.effectAllowed = 'move' }} onDragEnd={() => { drag.current = null; setOver(null) }}><a data-item={p.id} href={to('candidates', p.id)}><span className="pair"><Person p={p} size={34} /><b className="pct">{p.proven}%<span className="sr"> proven</span></b></span><b>{p.name}</b>{!v.role && <small>{p.roleTitle}</small>}<Strip p={p} skills={roleOf(book, p.role).skills} /><Wait t={p.turn} /></a>{p.stage !== 'joined' && <button className="quiet" aria-label={`Move ${p.name}`} onClick={() => open({ kind: 'move', id: p.id })}>Move</button>}</li>)}</ul></section> })}</div>
      : <div className="stagelist">{STAGES.map(s => { const g = group(s); return g.length > 0 && <section key={s} className="card list" aria-labelledby={'k-' + s}><h2 id={'k-' + s}>{STAGE[s]} <span>{g.length}</span></h2><People list={g} skills={p => roleOf(book, p.role).skills} /></section> })}</div>}</>
}
const People = ({ list, cur, skills }) => <ul className="rows faces">{list.map(p => <li key={p.id}><a data-item={p.id} href={to('candidates', p.id)} aria-current={cur === p.id ? 'true' : undefined}><Person p={p} size={44} /><span><b>{p.name}</b><small>{p.roleTitle}</small><Wait t={p.turn} /></span><span className="end"><b>{p.proven}%</b>{skills ? <Strip p={p} skills={skills(p)} /> : <small>proven</small>}</span></a></li>)}</ul>
function Side({ id }) {
  const { book } = useStore(), { list, v, set } = useList(), me = person(book, id), box = useRef(null)
  useEffect(() => { const a = box.current.querySelector('[aria-current]'), s = box.current.closest('.listing'); if (a && s.scrollHeight > s.clientHeight) s.scrollTop = a.offsetTop - s.clientHeight / 2 }, [id])
  const shown = list.some(p => p.id === id) || v.q ? list : [...list, { ...me, turn: turn(book, me) }] // the open person stays in view whatever the filter says
  return <div className="card list" ref={box}><Search label="Search name or skill" value={v.q} set={q => set({ q })} />{shown.length ? <People list={[...shown].sort((a, b) => STAGES.indexOf(a.stage) - STAGES.indexOf(b.stage) || b.turn.days - a.turn.days)} cur={id} /> : <Empty clear={() => set({ q: '' })}>Nobody matches "{v.q}".</Empty>}</div>
}

export default function Candidates({ id }) {
  const { book, open, view } = useStore(), wide = useWide('(min-width:1100px)'), [b, setB] = view('board', { role: 'senior-product-designer' })
  const list = !id || id === 'stages' || id.startsWith('board-')
  if (!list) {
    if (!person(book, id)) return <><a className="back" href={to('candidates', 'stages')}>{Icon.back}All candidates</a><h1 data-head tabIndex={-1}>Not found</h1><p className="sub">This person is not on the list any more.</p></>
    return wide ? <div className="split narrow"><aside className="listing" aria-label="Candidates"><Side id={id} /></aside><section className="detail" aria-label="Details" key={id}><Detail id={id} /></section></div> : <div className="detail" key={id}><Detail id={id} /></div>
  }
  const stages = id === 'stages', role = roleOf(book, id.startsWith('board-') ? id.slice(6) : b.role) ?? book.roles[0], n = book.people.filter(p => p.role === role.id).length
  return <>
    <div className="head top-row"><Views at={stages ? 'stages' : 'board'} role={role.id} /><button className="btn2" onClick={() => open({ kind: 'add', role: stages ? undefined : role.id })}>{Icon.plus}<span>Add<span className="more-word"> candidate</span></span></button></div>
    <h1 data-head tabIndex={-1}>{stages ? `${count(book.people.length, 'person', 'people')} on the list` : 'Who has shown it, not just said it?'}</h1>
    {stages ? <Stages /> : <><div className="rolepick"><Pick label="Role" value={role.id} set={r => { setB({ role: r }); go('hiring', 'candidates', 'board-' + r) }} options={book.roles.map(r => [r.id, r.title])} /><span>{count(n, 'candidate')}</span></div><Board role={role} key={role.id} /></>}</>
}

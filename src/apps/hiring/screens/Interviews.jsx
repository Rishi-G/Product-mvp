import { PROOF_LABEL, SCORE, VERDICT, compare, dayOf, days, first, interviews, lower, names, plural, readInterview, roleOf, timeOf, visibleCards, weekday, when, whenIn } from '../logic.js'
import { to, useStore, useWide } from '../store.jsx'
import { ActForm, Back, Chips, Dots, Empty, Field, Icon, Person, Proof, Radios, Search, Split, St, Title } from '../parts.jsx'
import { CANCEL } from '../sheets.jsx'

const Status = ({ i }) => <St tone={{ booked: '', now: 'go', due: 'bad', done: 'ok', cancelled: 'off' }[i.status]}>{{ booked: 'Booked', now: 'On now', due: `${plural(i.left.length, 'scorecard')} due`, done: 'Scorecards in', cancelled: 'Cancelled' }[i.status]}</St>
const SCORES = [4, 3, 2, 1, 0]
function Card({ i, me }) {
  const { book, view } = useStore(), skills = roleOf(book, i.p.role).skills, [d, set] = view(`card-${i.id}-${me}`, { scores: {}, verdict: '', note: '' })
  return <ActForm button="Send in scorecard" make={() => ({ type: 'card', id: i.id, by: me, ...d })}>{err => <>
    <div className="grade" role="group" aria-label="Score each skill you covered">{skills.map(s => <Field key={s.name} label={s.name} err={s === skills[0] ? err('scores') : undefined}>{f => <select {...f} value={d.scores[s.name] ?? 0} onChange={e => set({ scores: { ...d.scores, [s.name]: +e.target.value } })}>{SCORES.map(n => <option key={n} value={n}>{n ? `${n}, ${SCORE[n].toLowerCase()}` : SCORE[0]}</option>)}</select>}</Field>)}</div>
    <Field label="What did you see or hear?" err={err('note')} hint="One or two facts. Others read this after they send in their own.">{f => <textarea {...f} rows={3} value={d.note} onChange={e => set({ note: e.target.value })} />}</Field>
    <Radios legend="What would you do?" options={Object.entries(VERDICT)} value={d.verdict} set={verdict => set({ verdict })} err={err('verdict')} /></>}</ActForm>
}
const Score = ({ n }) => <span className={'mark' + (n ? '' : ' nil')}>{n > 0 && <Dots n={n} of={4} label="" />}{SCORE[n]}</span>
function Compare({ i, who }) {
  const { book, act } = useStore(), c = compare(book, i), all = !i.left.length
  return <>
    <table className="cmp"><caption className="sr">Scores side by side</caption><thead><tr><th scope="col">Skill</th>{who.map(w => <th key={w} scope="col">{first(book.team[w])}</th>)}</tr></thead>
      <tbody>{c.rows.map(r => <tr key={r.skill} className={all && r.apart ? 'apart' : ''}><th scope="row">{r.skill}{all && r.apart && <small>Far apart. Talk about it.</small>}</th>{who.map(w => <td key={w}><Score n={i.cards[w].scores[r.skill] ?? 0} /></td>)}</tr>)}
        <tr><th scope="row">Would do</th>{who.map(w => <td key={w}><b>{VERDICT[i.cards[w].verdict]}</b></td>)}</tr></tbody></table>
    <ul className="notes">{who.map(w => <li key={w}><p>{i.cards[w].note}</p><small>{book.team[w].name}</small></li>)}</ul>
    {all && c.live.length > 0 && !i.cancelled && <div className="live"><h2>Shown live in this interview?</h2><p className="sub">Everyone gave 3 or more. If {first(i.p)} really showed it, put it on the proof board.</p>{c.live.map(r => <button key={r.skill} className="btn2" onClick={() => act('addProof', { person: i.person, skill: r.skill, kind: 'demo', what: `Shown to ${names(i.with.map(w => first(book.team[w])))} in the interview` })}>{Icon.plus}{r.skill}</button>)}</div>}</>
}
function Cards({ i }) {
  const { book, act, view } = useStore(), [v, set] = view('who', { me: book.me }), me = i.with.includes(v.me) || v.me === book.me ? v.me : book.me, seen = visibleCards(i, me), mine = i.with.includes(me) && !i.cards[me], all = !i.left.length, started = book.now >= i.start, seers = [...new Set([book.me, ...i.with])]
  return <section className="card cards"><div className="head"><h2>Scorecards</h2><small>{i.with.length - i.left.length} of {i.with.length} in</small></div>
    <ul className="team">{i.with.map(w => <li key={w}><Person p={book.team[w]} size={36} /><span>{book.team[w].name}</span><St tone={i.cards[w] ? 'ok' : started ? 'bad' : ''}>{i.cards[w] ? 'In' : 'Not in yet'}</St></li>)}</ul>
    {!all && !started && <div className="wait"><p>Scorecards open when the interview starts, {whenIn(book.now, i.start)}.</p><button className="btn2" onClick={() => act('clock', { to: i.start })}>Move the sample clock to {timeOf(i.start)}</button></div>}
    {!all && started && <><div className="as"><p>See this as</p><Chips label="See this as" value={me} set={x => set({ me: x })} options={seers.map(w => [w, `${first(book.team[w])}${w === book.me ? ' (you)' : ''}`])} /><p className="hint">Simulated. In real use each person signs in and sees only their own view.</p></div>
      {mine ? <Card key={me} i={i} me={me} /> : seen.length ? <><Compare i={i} who={seen} /><p className="hint">Waiting for {names(i.left.map(w => first(book.team[w])))}.</p></> : <p className="shut">Scores stay hidden until everyone has sent in their own, so nobody is swayed. Waiting for {names(i.left.map(w => first(book.team[w])))}.</p>}</>}
    {all && <Compare i={i} who={i.with} />}</section>
}
function Detail({ i }) {
  const { book, act, open } = useStore(), p = i.p, on = i.status === 'booked' || i.status === 'now', each = Math.floor((i.mins - 10) / i.kit.length)
  return <>
    <Back href={to('interviews')}>All interviews</Back>
    <header className="who"><Person p={p} size={64} /><div><Title>{p.name}</Title><p className="sub">{when(book.now, i.start)} to {timeOf(i.end)}. {i.place}</p><p className="sub small">{p.roleTitle}. {p.proven}% proven.</p></div><Status i={i} /></header>
    {i.cancelled && <p className="alert">Cancelled. {i.cancelled}.</p>}
    {i.status === 'done' && p.stage === 'decision' && <a className="btn wide" href={to('candidates', p.id)}>Decide on {first(p)}</a>}
    {i.status !== 'cancelled' && i.left.length < i.with.length && <Cards i={i} />}
    <section className="panel kit" aria-labelledby="kit"><h2 id="kit">Interview kit</h2><p className="sub">{on ? 'Ask about what is not proven yet.' : 'What was planned.'} About {each} minutes each, with 10 minutes for their questions.</p>
      <ol>{i.kit.map(k => <li key={k.skill}><div className="for"><Proof kind={k.proof} /><b>{k.skill}</b><span>{PROOF_LABEL[k.proof]}{k.picked ? ', picked by you' : ''}</span></div><p className="q">{k.q}</p><p className="listen">Listen for: {k.listen}</p>{i.status !== 'cancelled' && <label className="check"><input type="checkbox" checked={i.asked.includes(k.skill)} onChange={() => act('asked', { id: i.id, skill: k.skill })} /><span>Asked<span className="sr"> about {lower(k.skill)}</span></span></label>}</li>)}</ol></section>
    {i.status !== 'cancelled' && i.left.length === i.with.length && <Cards i={i} />}
    <div className="btns">{i.status !== 'cancelled' && i.left.length === i.with.length && <><button className="btn2" onClick={() => open({ kind: 'book', interview: i.id })}>Change time</button><button className="btn2" onClick={() => open({ kind: 'reason', title: `Cancel ${first(p)}'s interview?`, note: `${when(book.now, i.start)}. ${first(p)} stays in the Interview stage and needs a new time.`, options: CANCEL, button: 'Cancel interview', action: { type: 'cancel', id: i.id } })}>Cancel interview</button></>}<a className="btn2" href={to('candidates', p.id)}>Open {first(p)}'s page</a></div></>
}
export default function Interviews({ id }) {
  const { book, open, view } = useStore(), wide = useWide(), [v, set] = view('ints', { q: '', show: '' }), all = interviews(book)
  const IS = { next: i => ['booked', 'now'].includes(i.status), due: i => i.status === 'due', past: i => ['done', 'cancelled'].includes(i.status) }, n = k => all.filter(IS[k]).length, show = v.show || (n('next') || !n('due') ? 'next' : 'due')
  const list = all.filter(IS[show]).filter(i => `${i.p.name} ${i.p.roleTitle} ${i.with.map(w => book.team[w].name).join(' ')}`.toLowerCase().includes(v.q.toLowerCase().trim())); if (show === 'past') list.reverse()
  const found = book.interviews.find(i => i.id === id), cur = found ? readInterview(book, found) : wide && !id ? list[0] : null, dayList = [...new Set(list.map(i => dayOf(i.start)))]
  const rows = <><div className="head"><h1 data-head={id ? undefined : true} tabIndex={-1}>Interviews</h1><button className="btn" onClick={() => open({ kind: 'book' })}>{Icon.plus}Book</button></div>
    <div className="card list"><Search label="Search candidate or interviewer" value={v.q} set={q => set({ q })} /><Chips label="Show" value={show} set={s => set({ show: s })} options={[['next', 'Coming up', n('next')], ['due', 'Scorecards due', n('due')], ['past', 'Past', n('past')]]} />
      {list.length ? dayList.map(d => <section key={d}><h2 className="day">{days(book.now, d) === 0 ? 'Today' : weekday(d)}</h2><ul className="rows faces">{list.filter(i => dayOf(i.start) === d).map(i => <li key={i.id}><a data-item={i.id} href={to('interviews', i.id)} aria-current={cur?.id === i.id ? 'true' : undefined}><b className="hour">{timeOf(i.start)}</b><span><b>{i.p.name}</b><small>With {names(i.with.map(w => first(book.team[w])))}</small></span><span className="end"><Status i={i} /></span></a></li>)}</ul></section>) : <Empty clear={v.q ? () => set({ q: '' }) : undefined}>{v.q ? `Nothing here matches "${v.q}".` : { next: 'No interviews are booked.', due: 'Every scorecard is in.', past: 'No past interviews.' }[show]}</Empty>}</div></>
  return <Split id={id} list={rows}>{cur ? <Detail i={cur} /> : id ? <><Back href={to('interviews')}>All interviews</Back><Title>Not found</Title><p className="sub">This interview is not on the list any more.</p></> : null}</Split>
}

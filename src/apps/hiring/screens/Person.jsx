import { useState } from 'react'
import { OFFER, PROOF_LABEL, STAGE, asideMessage, first, interviews, lakh, lower, names, offerMessage, offerOf, person, place, roleOf, shortDate, turn, when } from '../logic.js'
import { to, useStore } from '../store.jsx'
import { ActForm, Back, Field, Icon, Message, Person, Proof, St, Title, worth } from '../parts.jsx'
import { NO_REASON, TAKE_OFF } from '../sheets.jsx'

export const TONE = { applied: '', proof: '', interview: 'go', decision: 'warn', offer: 'go', joined: 'ok', notnow: 'off' }
// What to do now, with one main button.
function Next({ p, t }) {
  const { book, act, open } = useStore(), name = first(p), o = offerOf(book, p.id), sheet = (kind, x) => () => open({ kind, id: p.id, ...x })
  const said = [<button key="y" className="btn" onClick={() => act('reply', { person: p.id, answer: 'accepted' })}>{name} said yes</button>, <button key="n" className="btn alt" onClick={sheet('reason', { title: `Why did ${name} say no?`, options: NO_REASON, button: 'Record the no', action: { type: 'reply', person: p.id, answer: 'declined' } })}>{name} said no</button>]
  const last = interviews(book, p.id).filter(i => i.status === 'done').at(-1), asideBtn = <button key="s" className="btn alt" onClick={sheet('aside')}>Set aside</button>, bookBtn = c => <button key="b" className={'btn ' + c} onClick={sheet('book')}>Book interview</button>
  const NEXT = {
    ask: [t.days >= 5 && p.stage === 'proof' ? `Remind ${name}` : `Ask ${name} for proof`, `${p.claimed}% of what the role needs is mentioned. ${p.proven}% is proven.`, [<button key="a" className="btn" onClick={sheet('ask')}>{p.stage === 'proof' && p.requests.length ? 'Send a reminder' : 'Ask for proof'}</button>, bookBtn('alt')]],
    proof: [`Waiting for ${name}`, `${t.text}. When something arrives, add it here.`, [<button key="p" className="btn" onClick={sheet('proof')}>Add proof</button>, bookBtn('alt')]],
    book: ['Book the interview', p.gaps.length ? `The kit will ask about ${names(p.gaps.slice(0, 2).map(g => lower(g.name)))} first.` : 'Every skill has real proof. The interview can go deeper.', [bookBtn('')]],
    cards: [t.who === 'us' ? 'Scorecards are missing' : t.text, t.who === 'us' ? t.text : 'The questions come from the missing proof.', [<a key="c" className="btn" href={to('interviews', t.to)}>{t.who === 'us' ? 'Open scorecards' : 'Open interview kit'}</a>]],
    decide: [`Decide on ${name}`, `${p.proven}% proven, ${place(book, p.id).at} of ${place(book, p.id).of} on the board. The numbers help, you decide.`, [<button key="o" className="btn" onClick={sheet('offer')}>Make an offer</button>, last ? <a key="c" className="btn alt" href={to('interviews', last.id)}>Compare scorecards</a> : null, asideBtn]],
    reply: [t.who === 'us' ? 'The reply is late' : `Waiting for ${name}`, t.text + '.', said],
    join: t.act !== 'join' ? null : t.who === 'us' ? [`Did ${name} join?`, `${name} said yes to ${lakh(o.pay)} a year, starting ${shortDate(o.starts)}.`, [<button key="j" className="btn" onClick={() => act('joined', { person: p.id })}>Yes, {name} joined</button>, <button key="d" className="btn alt" onClick={sheet('reason', { title: `Why did ${name} not join?`, options: NO_REASON, button: 'Record it', action: { type: 'dropped', person: p.id } })}>Did not join</button>]] : [`${name} said yes`, `Starts ${shortDate(o?.starts ?? book.now)}. Stay in touch until then.`, [<button key="d" className="btn alt" onClick={sheet('reason', { title: `Why will ${name} not join?`, options: NO_REASON, button: 'Record it', action: { type: 'dropped', person: p.id } })}>Will not join</button>]],
    tell: [`Tell ${name}`, 'A clear and kind message, soon, is better than silence.', [<button key="t" className="btn" onClick={() => act('told', { person: p.id })}>I have told {name}</button>, <button key="b" className="btn alt" onClick={() => act('back', { person: p.id })}>Bring back</button>]],
    back: ['Set aside for now', `${name} is still on the list. ${p.aside?.reason === 'declined' ? `${name} said no to the offer.` : 'You can bring them back at any time.'}`, [<button key="b" className="btn" onClick={() => act('back', { person: p.id })}>Bring back</button>]],
    aside: ['The role is filled', `${name} is still waiting. Tell them, or raise the number of openings.`, [<button key="s" className="btn" onClick={sheet('aside')}>Set aside with a message</button>]],
  }[t.act] ?? [`${name} has joined`, 'Nothing is left to do here.', []]
  const free = !['offer', 'joined', 'notnow'].includes(p.stage)
  return <section className="panel next" aria-labelledby="p-next"><h2 id="p-next">{NEXT[0]}</h2><p className="q">{NEXT[1]}</p>{t.act === 'tell' && <Message text={asideMessage(book, p, p.aside.reason)} />}{t.act === 'reply' && <details className="fold"><summary>See the offer message</summary><Message text={offerMessage(book, p, o)} /></details>}<div className="btns">{NEXT[2]}</div>
    {free && <div className="links-row"><button onClick={sheet('move')}>Move stage</button>{!['decide', 'aside'].includes(t.act) && <button onClick={sheet('aside')}>Set aside</button>}</div>}</section>
}
function Note({ id }) {
  const { book } = useStore(), [text, set] = useState(''), p = person(book, id)
  return <section className="card"><h2>Notes</h2>{p.notes.length > 0 && <ul className="notes">{[...p.notes].reverse().map((n, i) => <li key={i}><p>{n.text}</p><small>{first(book.team[n.by])}, {shortDate(n.at)}</small></li>)}</ul>}
    <ActForm key={p.notes.length} button="Save note" make={() => ({ type: 'note', person: id, text })}>{err => <Field label="New note" err={err('text')} hint="Write about the work, not the person.">{f => <textarea {...f} rows={2} value={text} onChange={e => set(e.target.value)} />}</Field>}</ActForm></section>
}
export default function Detail({ id }) {
  const { book, open } = useStore(), p = person(book, id), role = roleOf(book, p.role), t = turn(book, p), rank = place(book, id), meets = interviews(book, id), o = offerOf(book, id), name = first(p)
  return <>
    <Back href={to('candidates', 'stages')}>All candidates</Back>
    <header className="who"><Person p={p} size={72} /><div><Title top>{p.name}</Title><p className="sub"><a href={to('candidates', 'board-' + role.id)}>{role.title}</a></p><p className="sub small">{p.source}. {p.portfolio ? 'Public portfolio.' : 'No public portfolio.'}</p></div><div className="score"><b>{p.proven}%</b><small>proven, {rank.at} of {rank.of}</small><St tone={TONE[p.stage]}>{STAGE[p.stage]}</St></div></header>
    <Next p={p} t={t} />
    <section className="card file"><div className="head"><h2>Proof on file</h2><button className="btn2" onClick={() => open({ kind: 'proof', id })}>{Icon.plus}Add proof</button></div>
      <ul>{role.skills.map(s => { const k = p.proof[s.name], files = p.proofs.filter(f => f.skill === s.name).reverse(); return <li key={s.name}><Proof kind={k} /><div><b>{s.name}</b><span>{PROOF_LABEL[k]}{k === 'none' ? '' : `, counts ${worth(k)}`}. Weight {s.weight}.</span>{p.claims.includes(s.name) && k !== 'claim' && <span>Also on the resume.</span>}
        {files.map(f => <p key={f.id} className="on-file"><span><b>{PROOF_LABEL[f.kind]}</b> {f.what}, {shortDate(f.at)}</span><button className="quiet" aria-label={`Take off ${lower(PROOF_LABEL[f.kind])} for ${lower(s.name)}`} onClick={() => open({ kind: 'reason', title: 'Take this proof off?', note: `${s.name}. ${f.what}`, options: TAKE_OFF, button: 'Take off', action: { type: 'dropProof', person: id, proof: f.id } })}>Take off</button></p>)}</div>
        {!files.length && <button className="quiet" aria-label={`Add proof of ${lower(s.name)}`} onClick={() => open({ kind: 'proof', id, skill: s.name })}>Add</button>}</li> })}</ul><p className="hint">Links are sample text and do not open.</p></section>
    {(meets.length > 0 || o) && <section className="card"><h2>Interviews and offer</h2><ul className="links">{meets.map(i => <li key={i.id}><a href={to('interviews', i.id)}><span><b>{when(book.now, i.start)}</b><small>With {names(i.with.map(w => first(book.team[w])))}</small></span><St tone={{ booked: 'go', now: 'go', due: 'bad', done: 'ok', cancelled: 'off' }[i.status]}>{{ booked: 'Booked', now: 'On now', due: 'Scorecard due', done: 'Scorecards in', cancelled: 'Cancelled' }[i.status]}</St>{Icon.next}</a></li>)}
      {o && <li className="plain"><span><b>{lakh(o.pay)} a year</b><small>Sent {shortDate(o.sent)}, reply by {shortDate(o.replyBy)}, start {shortDate(o.starts)}{o.why ? `. Outside the range: ${o.why}` : ''}{o.reason ? `. ${o.reason}` : ''}</small></span><St tone={{ waiting: 'warn', accepted: 'ok' }[o.status] ?? 'off'}>{OFFER[o.status]}</St></li>}</ul></section>}
    <div className="pairs"><Note id={id} /><section className="card"><h2>What has happened</h2><ol className="history">{p.log.map((l, i) => ({ ...l, i })).reverse().map(l => <li key={l.i}><time dateTime={l.at}>{shortDate(l.at)}</time><span>{l.text}</span></li>)}</ol></section></div></>
}

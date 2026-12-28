import { useState } from 'react'
import { Face, count } from '../../../shared/ui.jsx'
import { BOTS, LABEL, addDays, answerTally, answersOf, asking, day, days, latest, list, namedInstead, read, verdict, why, whyNot } from '../logic.js'
import { to, usePick, useStore } from '../store.jsx'
import { ActForm, Back, Field, Icon, Mark, Said, Sheet, Split, Title, missingText } from '../parts.jsx'
import { Bot } from '../Mini.jsx'

const at = (shop, check, q, bot) => { const a = answersOf(shop, check).find(x => x.q === q && x.bot === bot); return a && read(shop, check, a) }
export default function Answers({ id }) {
  const { shop, today, act } = useStore(), [add, setAdd] = useState(false), check = latest(shop), t = answerTally(shop), qs = asking(shop), bad = q => BOTS.reduce((n, _, b) => n + (at(shop, check, q.id, b)?.wrong ? 1 : 0), 0)
  const sel = usePick('answers', id, (qs.find(bad) || qs[0]).id), cur = qs.find(q => q.id === sel), others = namedInstead(shop), next = addDays(check.date, 7), due = days(today, next), top = Math.max(t.named, ...others.map(o => o.times), 1)
  return <Split id={sel} screen="answers" list={<>
    <h1 {...(!id && { 'data-head': '' })} tabIndex={-1}>{t.bad ? `${t.bad} of ${t.answers} answers have a wrong fact` : `No wrong facts in ${count(t.answers, 'answer')}`}</h1>
    <section className="card due" aria-label="Weekly check"><div><b>Checked {day(check.date)}</b><p>{due > 0 ? `Next check in ${count(due, 'day')}.` : 'The next check is due.'} Simulated here: the assistants read your sample listings.</p></div><button className="btn" onClick={() => act('check')}>Run weekly check</button></section>
    <section className="card list" aria-label="Questions"><div className="lhead"><h2>Questions customers ask</h2><button className="btn2" onClick={() => setAdd(true)}>{Icon.plus}Add</button></div>
      <ul className="rows qs">{qs.map(q => { const vs = BOTS.map((_, b) => at(shop, check, q.id, b)), n = bad(q), out = vs.filter(v => v && !v.seen).length; return <li key={q.id}><a data-item={q.id} href={to('answers', q.id)} aria-current={q.id === sel ? 'true' : undefined}><span><b>{q.text}</b><small>{!vs.some(Boolean) ? 'Not asked yet' : [n && `${count(n, 'answer')} wrong`, out && `${out} without your name`].filter(Boolean).join(', ') || 'All right'}</small></span><span className="faces">{vs.map((v, b) => <Bot key={b} kind={b} mood={verdict(v).mood} size={30} />)}</span></a></li> })}</ul></section>
    <section className="card" aria-label="Who gets named"><h2>Named in {t.named} of {t.asked} answers</h2>{t.asked < t.answers && <p className="hint">Questions that already say your name are not counted.</p>}
      <ul className="share"><li className="you"><span>{shop.facts.name}</span><i style={{ '--w': t.named / top }} /><b>{t.named}</b></li>{others.map(o => <li key={o.name}><span>{o.name}</span><i style={{ '--w': o.times / top }} /><b>{o.times}</b></li>)}</ul></section>
    {add && <AddQuestion close={() => setAdd(false)} />}</>}>
    {cur ? <Question key={cur.id} q={cur} /> : <><Back href={to('answers')}>All questions</Back><Title>We cannot find this question</Title><p className="sub">It may have been removed or belong to another business.</p></>}
  </Split>
}
function AddQuestion({ close }) {
  const { shop } = useStore(), [text, set] = useState('')
  return <Sheet title="Add a question" close={close}><ActForm close={close} button="Add question" make={() => ({ type: 'question', text })}>{err => <Field label="What would a customer ask?" err={err('text')} hint={`Leave your name out to see if assistants think of you. For example: Best ${shop.kind} for families in ${shop.city}?`}>{p => <input {...p} type="text" autoComplete="off" value={text} onChange={e => set(e.target.value)} />}</Field>}</ActForm></Sheet>
}
function Question({ q }) {
  const { shop, view, act } = useStore(), now = latest(shop), vs = BOTS.map((_, b) => at(shop, now, q.id, b))
  const start = Math.max(0, vs.findIndex(v => v?.wrong) >= 0 ? vs.findIndex(v => v?.wrong) : vs.findIndex(v => v && !v.seen))
  const [s, set] = view('q' + q.id, { bot: start }), [paste, setPaste] = useState(false), [date, setDate] = useState(null)
  const check = shop.checks.find(c => c.date === date) || now, old = check !== now, v = at(shop, check, q.id, s.bot), mood = verdict(v), past = shop.checks.slice(-6)
  const pick = bot => { set({ bot }) }
  return <><Back href={to('answers')}>All questions</Back><Title>{q.text}</Title>
    <section className="chat" aria-label="What each assistant says">
      <div className="bots" role="group" aria-label="Choose an assistant">{BOTS.map((name, b) => { const x = verdict(at(shop, check, q.id, b)); return <button key={b} aria-pressed={b === s.bot} onClick={() => pick(b)}><Bot kind={b} mood={x.mood} /><b>{name}</b><span className={'v ' + (x.mood === 'good' && x.icon === 'dash' ? 'part' : x.mood)}><Mark d={x.icon} size={14} />{' ' + x.word}</span></button> })}</div>
      <div className="thread">
        <div className="ask"><p><span className="sr">A customer asks: </span>{q.text}</p><Face look={3} size={38} /></div>
        <div className="reply"><Bot kind={s.bot} mood={mood.mood} size={38} /><div className="bubble"><span className="sr">{BOTS[s.bot]} answers: </span>
          {v ? <Said shop={shop} facts={v.facts} text={v.text} seen={v.seen} /> : <p>No answer yet. It is asked at the next weekly check, or you can paste one now.</p>}
          {v && !v.seen && <p className="gone"><Mark d="cross" />{shop.facts.name} is not named</p>}
          {v && v.missing > 0 && <p className="gone"><Mark d="dash" />{missingText(v)}</p>}
          <p className="stamp">{v?.pasted ? 'Pasted by you' : v ? `Checked ${day(check.date)}` : ''}</p></div></div>
      </div>
      <div className="weeks"><h2>{BOTS[s.bot]} over time</h2><ol>{past.map(c => { const x = verdict(at(shop, c, q.id, s.bot)); return <li key={c.date}><button aria-pressed={c === check} onClick={() => setDate(c === now ? null : c.date)} className={'w ' + (x.icon === 'dash' && x.mood === 'good' ? 'part' : x.mood)}><Mark d={x.icon} size={18} /><small>{day(c.date)}</small><span className="sr">{x.word}</span></button></li> })}</ol></div>
      {!old && <button className="composer" onClick={() => setPaste(true)}><span>Paste a real answer</span><i>{Icon.paste}</i></button>}
    </section>
    {old ? <section className="panel"><h2>This is an older answer</h2><p className="why">It is checked against the facts you had confirmed that week.</p><div className="btns"><button className="btn" onClick={() => setDate(null)}>Show the latest answer</button></div></section> : v && <Cause q={q} v={v} bot={s.bot} check={check} />}
    {q.own && <button className="link" onClick={() => { act('stop', { id: q.id }); location.hash = to('answers') }}>Remove this question</button>}
    {paste && <Paste q={q} bot={s.bot} close={() => setPaste(false)} />}</>
}
function Paste({ q, bot, close }) {
  const [text, set] = useState('')
  return <Sheet title={`What did ${BOTS[bot]} say?`} close={close}><p className="sub">Ask it: {q.text}</p><ActForm close={close} button="Check this answer" make={() => ({ type: 'paste', q: q.id, bot, text })}>{err => <Field label="Answer" err={err('text')} hint="It replaces this week's answer until the next check.">{p => <textarea {...p} rows={6} value={text} onChange={e => set(e.target.value)} />}</Field>}</ActForm></Sheet>
}
// Why the answer is wrong, and where to put it right.
function Cause({ q, v, bot, check }) {
  const { shop, act } = useStore(), ws = why(shop, check, v), run = <button className="btn" onClick={() => act('check')}>Run weekly check</button>
  if (ws.length) {
    const on = [...new Set(ws.flatMap(w => w.on))]
    return <section className="panel"><h2>{on.length ? 'Where this comes from' : 'Fixed, waiting for the next check'}</h2>
      <ul className="causes">{ws.map(w => <li key={w.field}><b>{LABEL[w.field]}: {list(w.says)}</b><span>{w.on.length ? `${list(w.on.map(l => l.title))} ${w.on.length === 1 ? 'shows' : 'show'} the same.` : 'No listing shows this now.'}</span></li>)}</ul>
      <div className="btns">{on.length ? on.map((l, i) => <a key={l.id} className={'btn' + (i ? ' alt' : '')} href={to('listings', l.id)}>Open {l.title}</a>) : run}</div></section>
  }
  if (!v.seen) {
    const { listing, fields } = whyNot(shop, bot, q)
    return <section className="panel"><h2>Why you may be left out</h2>{fields.length
      ? <><p className="why">{listing.title} does not match your facts on {list(fields.map(f => LABEL[f].toLowerCase()))}. The question is about that.</p><div className="btns"><a className="btn" href={to('listings', listing.id)}>Open {listing.title}</a></div></>
      : fixedSince(shop, bot, q) ? <><p className="why">{listing.title} covers this question now. The next check may name you.</p><div className="btns">{run}</div></>
      : <p className="why">{listing.title} is right, so nothing here is broken. A clear page on {shop.facts.service} and more honest reviews can help. Nobody can promise a place in an answer.</p>}</section>
  }
  return <section className="panel ok"><h2>Nothing to fix here</h2><p className="why">{v.missing ? 'What it says is right. It just leaves some facts out, which is common in short answers.' : 'Every fact in this answer is right.'}</p></section>
}
const fixedSince = (shop, bot, q) => shop.tough !== `${bot} ${q.id}`

import { useState } from 'react'
import { count } from '../../../shared/ui.jsx'
import { answerTally, answersOf, byBot, day, issues, latest, listingTally, rating, read, waiting } from '../logic.js'
import { to, useStore } from '../store.jsx'
import { Icon, Mark, Said, Stars } from '../parts.jsx'
import { Bot } from '../Mini.jsx'

const GLYPH = { muskaan: <path d="M8 4c2 0 2.500 1 4 1s2-1 4-1c3 0 4 2.500 3.500 5.500C19 13 17.500 20 16 20s-1.500-5-4-5-2.500 5-4 5-3-7-3.500-10.500C4 6.500 5 4 8 4z" />, gulmohar: <path d="M5 20h14v-8H5zM5 16c2 2 3 0 4.700 0s2.600 2 4.600 0 3 1 4.700 0M12 12V8M12 5v.5" />, seekh: <path d="M12 7c-2-2-5-2.500-8-2.500V18c3 0 6 .5 8 2.500 2-2 5-2.500 8-2.500V4.500c-3 0-6 .5-8 2.500zM12 7v13" /> }
const KIND = { listing: Icon.listings, review: Icon.reviews, check: Icon.answers }
const Move = ({ a, b, word }) => <dd className="sm">{a === b ? 'Same as' : `${Math.abs(a - b)} ${a > b ? 'more than' : 'fewer than'}`} the {word} before</dd>
export default function Today() {
  const { book, shop, today, act } = useStore(), [all, setAll] = useState(false)
  const t = answerTally(shop), l = listingTally(shop, today), todo = issues(shop, today), r = rating(shop), wait = waiting(shop).length, now = latest(shop), was = shop.checks.at(-2)
  const worst = answersOf(shop, now).map(a => read(shop, now, a)).sort((a, b) => b.wrong - a.wrong || a.seen - b.seen)[0], q = shop.questions.find(x => x.id === worst.q), shown = all ? todo : todo.slice(0, 4)
  return <>
    <div className="shops" role="group" aria-label="Your businesses">{Object.values(book.shops).map(s => { const n = issues(s, today).length; return <button key={s.id} aria-pressed={s.id === shop.id} onClick={() => act('shop', { id: s.id })}><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.900" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">{GLYPH[s.id]}</svg><b>{s.facts.name}</b><small>{n ? `${n} to do` : 'All done'}</small></button> })}</div>
    <h1 data-head tabIndex={-1}>{t.wrong ? `AI assistants tell customers ${count(t.wrong, 'wrong fact')}` : l.need ? `Answers are right, but ${count(l.need, 'listing')} ${l.need === 1 ? 'needs' : 'need'} fixing` : 'Customers hear the right facts'}</h1>
    <p className="sub">{shop.facts.name}, last checked {day(now.date)}</p>
    <div className="today">
      <section className="panel first" aria-label="Fix first"><h2>{todo.length ? 'Fix first' : 'Nothing to fix'}</h2>
        {todo.length ? <ol>{shown.map(i => <li key={i.kind + i.id}><a href={to(...i.at)}><span className="disc">{KIND[i.kind]}</span><span><b>{i.title}</b><small>{i.why}</small></span>{Icon.next}</a></li>)}</ol> : <p>Every listing matches, every review has a reply and no answer is wrong. Run the next weekly check when it is due.</p>}
        {todo.length > 4 && <button className="btn alt" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${todo.length}`}</button>}
      </section>
      <section className="card glance" aria-label="At a glance">
        <div className="trio">{byBot(shop).map(b => <a key={b.bot} href={to('answers')}><Bot kind={b.bot} mood={b.wrong ? 'wrong' : b.named ? 'good' : 'out'} size={52} /><b>{b.name}</b><span className={b.wrong ? 'bad' : 'ok'}>{b.stated ? `${b.right} of ${b.stated} facts right` : 'Never names you'}</span></a>)}</div>
        <dl className="figures">
          <div><dt>On listings</dt><dd>{l.right} of {l.total}</dd><dd className="sm">facts right</dd></div>
          <div><dt>Rating</dt><dd>{r.value.toFixed(1)}</dd><dd className="sm">{count(r.count, 'review')}, {wait} waiting</dd></div>
          <div><dt>Calls last week</dt><dd>{now.calls}</dd><Move a={now.calls} b={was.calls} word="week" /></div>
          <div><dt>Direction requests</dt><dd>{now.directions}</dd><Move a={now.directions} b={was.directions} word="week" /></div>
        </dl>
      </section>
      <section className="card hear" aria-label="What a customer hears"><h2>{worst.wrong ? 'What a customer hears today' : 'A typical answer today'}</h2>
        <div className="ask"><p><span className="sr">A customer asks: </span>{q.text}</p></div>
        <div className="reply"><Bot kind={worst.bot} mood={worst.wrong ? 'wrong' : worst.seen ? 'good' : 'out'} size={38} /><div className="bubble"><Said shop={shop} facts={shop.facts} text={worst.text} seen={worst.seen} />{!worst.seen && <p className="gone"><Mark d="cross" />You are not named</p>}</div></div>
        <a className="more-link" href={to('answers', q.id)}>See every answer to this question</a>
      </section>
    </div></>
}

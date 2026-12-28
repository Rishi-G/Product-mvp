import { useRef, useState } from 'react'
import { Face, count } from '../../../shared/ui.jsx'
import { askText, day, days, doubts, draftReply, heard, list, monthName, rating, reviewState, shownOn, themeName, themes, tooPrivate, unfair, waiting, wrongValues, THEMES } from '../logic.js'
import { to, usePick, useStore } from '../store.jsx'
import { ActForm, Back, Chips, Empty, Field, Icon, Mark, Reason, Said, Search, Sheet, Split, Stars, Title, useCopy } from '../parts.jsx'

const SHOW = [['waiting', 'Needs reply'], ['replied', 'Replied'], ['flagged', 'Reported'], ['all', 'All']]
const START = { q: '', show: 'waiting', theme: '' }
export default function Reviews({ id }) {
  const { shop, today, view } = useStore(), [v, set] = view('reviews', START), wait = waiting(shop), r = rating(shop), q = v.q.trim().toLowerCase()
  const is = k => x => k === 'all' || reviewState(x) === k, order = (a, b) => (v.show === 'waiting' ? a.stars - b.stars || a.date.localeCompare(b.date) : b.date.localeCompare(a.date))
  const rows = shop.reviews.filter(x => is(v.show)(x) && (!v.theme || x.theme === v.theme) && `${x.who} ${x.text} ${x.site}`.toLowerCase().includes(q)).sort(order)
  const sel = usePick('reviews', id, rows[0]?.id || 'themes'), cur = shop.reviews.find(x => x.id === sel), ask = shop.visits.filter(x => !x.asked).length
  return <Split id={sel} screen="reviews" list={<>
    <h1 {...(!id && { 'data-head': '' })} tabIndex={-1}>{wait.length ? `${count(wait.length, 'review')} ${wait.length === 1 ? 'needs' : 'need'} a reply` : 'Every review has a reply'}</h1>
    <p className="sub">Rated {r.value.toFixed(1)} from {count(r.count, 'review')}</p>
    <div className="ways"><a href={to('reviews', 'ask')} data-item="ask" aria-current={sel === 'ask' ? 'true' : undefined}><b>Ask for reviews</b><small>{ask ? `${count(ask, 'customer')} not asked yet` : 'Everyone is asked'}</small></a><a href={to('reviews', 'themes')} data-item="themes" aria-current={sel === 'themes' ? 'true' : undefined}><b>Themes</b><small>What people talk about</small></a></div>
    <section className="card list" aria-label="Reviews"><div className="tools"><Search label="Search reviews" value={v.q} set={x => set({ q: x })} /><Chips label="Show reviews" value={v.show} set={show => set({ show })} options={SHOW.map(([k, n]) => [k, n, shop.reviews.filter(is(k)).length])} />
      <label className="sort">Theme<select value={v.theme} onChange={e => set({ theme: e.target.value })}><option value="">All themes</option>{Object.keys(THEMES).map(k => <option key={k} value={k}>{themeName(shop, k)}</option>)}</select></label></div>
      {rows.length ? <ul className="rows">{rows.map(x => { const s = reviewState(x), n = days(x.date, today); return <li key={x.id}><a data-item={x.id} href={to('reviews', x.id)} aria-current={x.id === sel ? 'true' : undefined}><span><b>{x.who}</b><Stars n={x.stars} /><small className="cut">{x.text}</small></span><span className="num"><small>{themeName(shop, x.theme)}</small>{s === 'waiting' ? <span className={'pill' + (n > 5 || x.stars < 3 ? ' hot' : '')}>Waiting {count(n, 'day')}</span> : <span className="pill quiet">{s === 'replied' ? 'Replied' : 'Reported'}</span>}</span></a></li> })}</ul> : <Empty clear={v.q || v.theme || v.show !== 'waiting' ? () => set(START) : undefined}>{v.q || v.theme ? 'No review matches.' : v.show === 'waiting' ? 'Nothing is waiting. New reviews come in with the weekly check.' : 'Nothing here yet.'}</Empty>}</section></>}>
    {sel === 'ask' ? <Ask /> : sel === 'themes' ? <Themes /> : cur ? <Review key={cur.id} r={cur} /> : <><Back href={to('reviews')}>All reviews</Back><Title>We cannot find this review</Title><p className="sub">It may have been undone or belong to another business.</p></>}
  </Split>
}
const REASONS = ['Names or promotes another business', 'Same text posted more than once', 'We have no record of this person', 'Abuse or private information']
function Review({ r }) {
  const { shop, today, act } = useStore(), s = reviewState(r), [text, set] = useState(() => r.reply?.text || draftReply(shop, r)), [edit, setEdit] = useState(false), [flag, setFlag] = useState(false), odd = doubts(shop, r)
  const others = wrongValues(shop), from = r.stars < 4 ? ['phone', 'hours', 'area'].flatMap(f => heard(shop.facts, r.text, f, others).flatMap(x => shownOn(shop, f, x))) : [], src = [...new Set(from)], next = waiting(shop).filter(x => x.id !== r.id).sort((a, b) => a.stars - b.stars)[0], hush = tooPrivate(shop, text)
  return <><Back href={to('reviews')}>All reviews</Back>
    <section className="card rev" aria-label="Review"><header><Face look={r.look} size={48} /><div><Title>{r.who}</Title><p><Stars n={r.stars} /> {day(r.date)}, {r.site}</p></div></header>
      {r.theme === 'info' && src.length ? <Said shop={shop} facts={shop.facts} text={r.text} seen /> : <p className="said">{r.text}</p>}<p className="hint">{themeName(shop, r.theme)}{r.fromAsk ? '. Written after you asked for an honest review' : ''}</p></section>
    {src.length > 0 && <section className="card note"><Mark d="wrong" size={18} /><p><b>{list(src.map(l => l.title))} still {src.length === 1 ? 'shows' : 'show'} the wrong details.</b> Fix {src.length === 1 ? 'it' : 'them'}, or more people will write this.</p><div>{src.map(l => <a key={l.id} href={to('listings', l.id)}>Open {l.title}</a>)}</div></section>}
    {odd.length > 0 && s !== 'flagged' && <section className="card note"><Mark d="missing" size={18} /><p><b>This review may not be real.</b> {odd.join(' ')} Look at it before you decide.</p><div><button className="link" onClick={() => setFlag(true)}>Report it</button></div></section>}
    {s === 'flagged' ? <section className="panel"><h2>Reported on {day(r.flag.date)}</h2><p className="why">{r.flag.reason}. The review site decides. Until then the review stays public and counts in your rating.</p><div className="btns"><button className="btn alt" onClick={() => act('unflag', { id: r.id })}>Withdraw the report</button></div></section>
      : s === 'replied' && !edit ? <section className="panel"><h2>Your reply, {day(r.reply.date)}</h2><p className="msg">{r.reply.text}</p><div className="btns">{next && <a className="btn" href={to('reviews', next.id)}>Next: {next.who}</a>}<button className="btn alt" onClick={() => { set(r.reply.text); setEdit(true) }}>Edit reply</button></div></section>
      : <section className="card"><h2>Reply in public</h2><p className="hint">{r.reply ? 'Your new text replaces the old one.' : `A draft for this review. ${count(days(r.date, today), 'day')} waiting. Change anything before you post.`}</p>
        <ActForm button={r.reply ? 'Save reply' : 'Post reply'} close={r.reply ? () => setEdit(false) : undefined} make={() => ({ type: 'reply', id: r.id, text })} extra={!r.reply && text !== draftReply(shop, r) && <button type="button" className="btn2" onClick={() => set(draftReply(shop, r))}>Use the draft again</button>}>{err => <Field label="Your reply" err={err('text')} hint={hush || 'Simulated: it is not posted to a real site.'}>{p => <textarea {...p} rows={6} value={text} onChange={e => set(e.target.value)} />}</Field>}</ActForm></section>}
    {s === 'waiting' && !odd.length && <button className="link" onClick={() => setFlag(true)}>Report as suspicious</button>}
    {flag && <Flag r={r} close={() => setFlag(false)} />}</>
}
function Flag({ r, close }) {
  const [reason, set] = useState('')
  return <Sheet title={`Report the review by ${r.who}`} close={close}><p className="sub">Report only what breaks the site's rules. A bad review from a real customer needs a reply, not a report.</p><ActForm close={close} button="Report review" make={() => ({ type: 'flag', id: r.id, reason })}>{err => <Reason options={REASONS} value={reason} set={set} err={err('reason')} />}</ActForm></Sheet>
}
function Themes() {
  const { shop, today, view } = useStore(), t = themes(shop, today), [, set] = view('reviews', START), max = Math.max(...t.rows.flatMap(r => r.by.map(b => b.good + b.bad)), 1), low = t.rows[0]
  return <><Back href={to('reviews')}>All reviews</Back><Title>What people talk about</Title><p className="sub">{low && low.avg < 3.5 ? `${low.name} pulls the rating down most, at ${low.avg.toFixed(1)} stars on average.` : 'No theme stands out as a problem.'}</p>
    <section className="card"><ul className="key"><li><i className="kg" />4 or 5 stars</li><li><i className="kb" />3 stars or fewer</li></ul><table className="themes"><thead><tr><th scope="col">Theme</th>{t.months.map(m => <th key={m} scope="col">{monthName(m)}</th>)}<th scope="col" className="num">Average</th></tr></thead>
      <tbody>{t.rows.map(r => <tr key={r.id}><th scope="row"><a href={to('reviews')} onClick={() => set({ theme: r.id, show: 'all', q: '' })}>{r.name}</a></th>{r.by.map(b => <td key={b.month}>{b.good + b.bad ? <span className="dots" aria-hidden="true">{[...Array(b.good)].map((_, i) => <i key={'g' + i} className="kg" />)}{[...Array(b.bad)].map((_, i) => <i key={'b' + i} className="kb" />)}</span> : <span className="none" aria-hidden="true">0</span>}<span className="sr">{b.good} good, {b.bad} not good</span></td>)}<td className="num"><b>{r.avg.toFixed(1)}</b></td></tr>)}</tbody></table><p className="hint">Each dot is one review. Open a theme to read them.</p></section></>
}
function Ask() {
  const { shop } = useStore(), [who, setWho] = useState(null), left = shop.visits.filter(v => !v.asked).length
  return <><Back href={to('reviews')}>All reviews</Back><Title>Ask for an honest review</Title><p className="sub">Ask every recent customer the same way, happy or not. Never offer anything in return.</p>
    <section className="card list"><ul className="rows plain">{shop.visits.map(v => <li key={v.id}><Face look={v.look} size={40} /><span><b>{v.name}</b><small>{v.what}</small></span>{v.asked ? <span className="pill quiet">{v.wrote ? 'Wrote a review' : `Asked ${day(v.asked)}`}</span> : <button className="btn2" onClick={() => setWho(v)}>Ask<span className="sr"> {v.name}</span></button>}</li>)}</ul></section>
    <p className="hint pad">{left ? 'Reviews from people you ask arrive with a later weekly check.' : 'Everyone here has been asked once. Once is enough.'}</p>{who && <AskSheet v={who} close={() => setWho(null)} />}</>
}
function AskSheet({ v, close }) {
  const { shop } = useStore(), [text, set] = useState(() => askText(shop, v)), [ok, copy, clear] = useCopy(), box = useRef(null), no = unfair(text, 'ask')
  return <Sheet title={`Ask ${v.name}`} close={close}><p className="sub">Copy the message, send it from your own phone, then mark it here.</p>
    <ActForm close={close} button="Mark as asked" make={() => ({ type: 'asked', id: v.id, text })} extra={<button type="button" className="btn2" disabled={!!no} onClick={() => copy(text, box.current)}>{ok ? 'Copied' : 'Copy message'}</button>}>{err => <><Field label="Message" err={err('text') || no}>{p => <textarea {...p} ref={box} rows={6} value={text} onChange={e => { set(e.target.value); clear() }} />}</Field><p className="hint" role="status">{ok === false ? 'Copying is blocked here. The message is selected, so copy it from your keyboard or menu.' : ok ? 'Copied. Paste it into your messaging app.' : ''}</p></>}</ActForm></Sheet>
}

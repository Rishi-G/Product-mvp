import { useState } from 'react'
import { count } from '../../../shared/ui.jsx'
import { BOTS, FIELDS, LABEL, addDays, compare, day, hoursInputs, hoursText, listingTally, nextDays, shownOn, toFix, latest, answersOf, read, why } from '../logic.js'
import { to, usePick, useStore, useWide } from '../store.jsx'
import { ActForm, Back, Field, Icon, Mark, Sheet, Split, State, Title } from '../parts.jsx'

const HEAD = { name: 'Name', phone: 'Phone', area: 'Area', hours: 'Hours', service: 'Service', photos: 'Photos', special: 'Special days' }
const worst = rows => (rows.some(r => r.state === 'wrong') ? 'wrong' : rows.some(r => r.state === 'missing') ? 'missing' : 'right')
export default function Listings({ id }) {
  const { shop, today, act } = useStore(), wide = useWide(), t = listingTally(shop, today), days = nextDays(shop, today)
  const need = l => l.dupOf || toFix(shop, l, today).length, sel = usePick('listings', id, (shop.listings.find(need) || shop.listings[0]).id), cur = shop.listings.find(l => l.id === sel)
  const cols = [...FIELDS, 'photos', ...(days.length ? ['special'] : [])]
  const name = l => <a data-item={l.id} href={to('listings', l.id)} aria-current={l.id === sel ? 'true' : undefined}><b>{l.title}</b></a>
  return <Split id={sel} screen="listings" list={<>
    <h1 {...(!id && { 'data-head': '' })} tabIndex={-1}>{t.need ? `${t.need} of ${t.count} listings need fixing` : `All ${t.count} listings match`}</h1>
    <section className="card facts-card" aria-label="Confirmed facts"><div className="lhead"><h2>Your confirmed facts</h2><a className="btn2" href={to('listings', 'facts')} data-item="facts">Edit facts</a></div>
      <p><b>{shop.facts.hours}</b>, {shop.facts.phone}, {shop.facts.area}</p><p className="hint">Every listing and answer is compared with these.{days.length ? ` Next special day: ${days[0].name}, ${day(days[0].date)}.` : ''}</p></section>
    <section className="card list" aria-label="Listings"><div className="lhead"><h2>{t.right} of {t.total} facts right</h2>{t.fix > 0 && <button className="btn" onClick={() => act('fixAll')}>Fix all {t.fix}</button>}</div>
      {wide ? <table className="matrix"><thead><tr><th scope="col">Listing</th>{cols.map(c => <th key={c} scope="col">{HEAD[c]}</th>)}</tr></thead><tbody>{shop.listings.map(l => { const rows = compare(shop, l, today); return <tr key={l.id} className={l.id === sel ? 'on' : ''}><th scope="row">{name(l)}</th>{l.dupOf ? <td colSpan={cols.length} className="dup"><a href={to('listings', l.id)}>Duplicate, merge it</a></td> : cols.map(c => { const s = worst(rows.filter(r => r.field === c)); return <td key={c}><span className={'cell ' + s}><Mark d={s} size={15} /><span className="sr">{s}</span></span></td> })}</tr> })}</tbody></table>
        : <ul className="rows">{shop.listings.map(l => { const bad = toFix(shop, l, today); return <li key={l.id}><a data-item={l.id} href={to('listings', l.id)}><span><b>{l.title}</b><small>{l.dupOf ? 'Duplicate, merge it' : bad.length ? bad.map(r => (r.field === 'special' ? r.label : HEAD[r.field])).join(', ') : 'Everything matches'}</small></span><span className="num">{l.dupOf ? <State s="wrong" word="Duplicate" /> : bad.length ? <State s={worst(bad)} word={`${bad.length} to fix`} /> : <State s="right" word="All right" />}</span></a></li> })}</ul>}
      {wide && <ul className="key"><li><span className="cell right"><Mark d="right" size={13} /></span>Right</li><li><span className="cell wrong"><Mark d="wrong" size={13} /></span>Wrong</li><li><span className="cell missing"><Mark d="missing" size={13} /></span>Missing</li></ul>}
      <p className="hint pad">Listing changes are simulated. Nothing is sent to a real site.</p></section></>}>
    {sel === 'facts' ? <Facts /> : cur ? cur.dupOf ? <Duplicate key={cur.id} l={cur} /> : <Listing key={cur.id} l={cur} /> : <><Back href={to('listings')}>All listings</Back><Title>We cannot find this listing</Title><p className="sub">It may have been merged. Undo is in the menu at the top.</p></>}
  </Split>
}
const show = (r, v) => (r.field === 'photos' ? count(Number(v), 'photo') : v || 'Nothing')
function Listing({ l }) {
  const { shop, today, act } = useStore(), rows = compare(shop, l, today), bad = rows.filter(r => r.state !== 'right'), check = latest(shop)
  const bots = [...new Set(answersOf(shop, check).map(a => read(shop, check, a)).filter(v => why(shop, check, v).some(w => w.on.includes(l))).map(v => BOTS[v.bot]))].sort()
  return <><Back href={to('listings')}>All listings</Back><div className="thead"><div><Title>{l.title}</Title><p className="sub">{bad.length ? `${count(bad.length, 'detail')} to fix` : 'Everything matches your facts'}{bots.length > 0 && `. ${bots.join(' and ')} ${bots.length > 1 ? 'repeat' : 'repeats'} a mistake shown here`}.</p></div>
    {bad.length > 0 ? <button className="btn" onClick={() => act('fix', { id: l.id })}>{bad.length === 1 ? 'Fix it' : `Fix all ${bad.length} here`}</button> : <span className="done">{Icon.tick}All right</span>}</div>
    <section className="card diff" aria-label="This listing against your facts"><ul>{rows.map(r => <li key={r.id} className={r.state}><div className="dl"><b>{r.label}</b><State s={r.state} /></div>
      {r.state === 'right' ? <p>{show(r, r.got)}</p> : <><p><span className="sr">Shows </span><del>{r.state === 'missing' && r.field !== 'photos' ? 'Not shown' : show(r, r.got)}</del> <span className="sr">should be </span><ins>{r.field === 'photos' ? `Add ${r.want - r.got} approved photos` : r.want}</ins></p><button className="btn2" onClick={() => act('fix', { id: l.id, row: r.id })}>Fix<span className="sr"> {r.label}</span></button></>}</li>)}</ul></section></>
}
function Duplicate({ l }) {
  const { shop, today, act } = useStore(), main = shop.listings.find(x => x.id === l.dupOf), a = compare(shop, main, today), b = compare(shop, l, today)
  return <><Back href={to('listings')}>All listings</Back><Title>{l.title}</Title><p className="sub">Two copies split your reviews and can show old details. Keep the first one.</p>
    <section className="card"><table className="twocol"><thead><tr><th scope="col">Fact</th><th scope="col">{main.title}, keep</th><th scope="col">Second copy</th></tr></thead><tbody>{b.map((r, i) => <tr key={r.id} className={r.state}><th scope="row">{r.label}</th><td>{show(a[i], a[i].got)}{a[i].state !== 'right' && <State s={a[i].state} />}</td><td>{show(r, r.got)}{r.state !== 'right' && <State s={r.state} />}</td></tr>)}</tbody></table></section>
    <section className="panel"><h2>Merge the copies</h2><p className="why">{main.title} stays as it is and the second copy is removed. On a real site the owner has to ask for this, and it can take some days.</p><div className="btns"><button className="btn" onClick={() => act('merge', { id: l.id })}>Merge into {main.title}</button></div></section></>
}
function Facts() {
  const { shop, today, act } = useStore(), [edit, setEdit] = useState(false), [add, setAdd] = useState(false), days = nextDays(shop, today)
  return <><Back href={to('listings')}>All listings</Back><div className="thead"><div><Title>Your confirmed facts</Title><p className="sub">Change one here and every answer and listing is checked again.</p></div><button className="btn" onClick={() => setEdit(true)}>Change facts</button></div>
    <section className="card"><dl className="facts">{FIELDS.map(k => <div key={k}><dt>{LABEL[k]}</dt><dd>{shop.facts[k]}</dd></div>)}<div><dt>Photos</dt><dd>{shop.facts.photos} approved photos on each listing</dd></div></dl></section>
    <section className="card"><div className="lhead"><h2>Special days</h2><button className="btn2" onClick={() => setAdd(true)}>{Icon.plus}Add a day</button></div>
      {days.length ? <ul className="special">{days.map(s => { const on = shop.listings.filter(l => !l.dupOf), ok = on.filter(l => compare(shop, l, today).find(r => r.id === 'special:' + s.id).state === 'right').length; return <li key={s.id}><span><b>{s.name}, {day(s.date)}</b><small>{s.hours}. On {ok} of {on.length} listings.</small></span><button className="link" onClick={() => act('dropSpecial', { id: s.id })}>Remove<span className="sr"> {s.name}</span></button></li> })}</ul> : <p className="hint">No special days are coming up. Add one before a holiday, so nobody finds a closed door.</p>}</section>
    {edit && <EditFacts close={() => setEdit(false)} />}{add && <AddDay close={() => setAdd(false)} />}</>
}
const Times = ({ v, set, err }) => <div className="two"><Field label="Opens" err={err}>{p => <input {...p} type="time" value={v[0]} onChange={e => set([e.target.value, v[1]])} />}</Field><Field label="Closes">{p => <input {...p} aria-invalid={err ? true : undefined} type="time" value={v[1]} onChange={e => set([v[0], e.target.value])} />}</Field></div>
const text = v => (v[0] && v[1] ? hoursText(...v) : '')
function EditFacts({ close }) {
  const { shop } = useStore(), [f, setF] = useState(shop.facts), [h, setH] = useState(() => hoursInputs(shop.facts.hours)), put = k => e => setF({ ...f, [k]: e.target.value }), same = h.join() === hoursInputs(shop.facts.hours).join()
  return <Sheet title="Change your facts" close={close}><ActForm close={close} button="Save and recheck" make={() => ({ type: 'facts', facts: { ...f, hours: same ? shop.facts.hours : text(h) } })}>{err => <>
    <Times v={h} set={setH} err={err('hours')} />
    <Field label="Phone" err={err('phone')}>{p => <input {...p} type="tel" autoComplete="off" value={f.phone} onChange={put('phone')} />}</Field>
    <Field label="Name" err={err('name')} hint="Exactly as on your signboard.">{p => <input {...p} type="text" autoComplete="off" value={f.name} onChange={put('name')} />}</Field>
    <Field label="Area" err={err('area')}>{p => <input {...p} type="text" autoComplete="off" value={f.area} onChange={put('area')} />}</Field>
    <Field label="Main service" err={err('service')}>{p => <input {...p} type="text" autoComplete="off" value={f.service} onChange={put('service')} />}</Field></>}</ActForm></Sheet>
}
function AddDay({ close }) {
  const { shop, today } = useStore(), [name, setName] = useState(''), [date, setDate] = useState(addDays(today, 14)), [closed, setClosed] = useState(true), [h, setH] = useState(() => hoursInputs(shop.facts.hours))
  return <Sheet title="Add a special day" close={close}><ActForm close={close} button="Add day" make={() => ({ type: 'special', name, date, hours: closed ? 'Closed' : text(h) })}>{err => <>
    <Field label="Name" err={err('name')}>{p => <input {...p} type="text" autoComplete="off" placeholder="New Year" value={name} onChange={e => setName(e.target.value)} />}</Field>
    <Field label="Date" err={err('date')}>{p => <input {...p} type="date" min={today} value={date} onChange={e => setDate(e.target.value)} />}</Field>
    <label className="check"><input type="checkbox" checked={closed} onChange={e => setClosed(e.target.checked)} /><span>Closed all day</span></label>
    {!closed && <Times v={h} set={setH} err={err('hours')} />}</>}</ActForm></Sheet>
}

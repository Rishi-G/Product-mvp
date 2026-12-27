import { useState } from 'react'
import { auditDay, auditShift, bill, cashDay, clockText, dur, inBay, inr, MODES, RATES, shiftOf } from '../logic.js'
import { showPlate } from '../plate.js'
import { Face } from '../../../shared/ui.jsx'
import { Back, CarTop, DetailHead, Empty, Field, Form, I, Icon, Lines, Reason, Sheet, Status, useLot } from '../parts.jsx'

const first = h => h.attendant.split(' ')[0]
const state = h => h.running ? ['active', 'Running now'] : h.handed == null ? ['low', 'Cash not counted'] : h.todo ? ['low', `${h.todo} to ask`] : ['good', h.flags.length ? 'All answered' : 'All matched']
function question(f, x) {
  if (f.type === 'cash_gap') return `${inr(f.recorded)} cash was recorded, but ${inr(f.handed)} was handed over. What happened to the other ${inr(f.loss)}?`
  if (f.type === 'no_session') return `This car went out with no entry record, and nothing was paid. What happened at the gate?`
  if (f.type === 'unpaid') return `${x.lost ? 'It had no entry record' : `It stayed ${dur(x.exit - x.entry)}`} and left without paying ${inr(f.due)}.${x.owedWhy ? ` The note says: ${x.owedWhy}.` : ''} Is that right?`
  if (f.type === 'short') return `${inr(f.due)} was due, but only ${inr(f.paid)} was recorded.${x.owedWhy ? ` The note says: ${x.owedWhy}.` : ''} Is that right?`
  return `The FASTag belongs to ${showPlate(x.tag)}, not this plate. Which car did you see?`
}
const ANSWERS = { cash_gap: ['Counting mistake', 'Attendant will hand it over', 'Attendant cannot explain it'], plate: ['Tag moved from another car', 'Camera read it wrong', 'Needs a report to the bank'], other: ['Driver was let go by the attendant', 'System or UPI was down', 'Driver will pay later', 'Attendant cannot explain it'] }
function AnswerSheet({ f, h, close }) {
  const { s, act } = useLot(), [why, set] = useState(''), [err, setErr] = useState('')
  return <Sheet title={`What did ${first(h)} say?`} close={close}><Form onSubmit={() => { if (!why) return setErr('Choose or write the answer.'); act({ type: 'answer', key: f.key, text: why }); close() }}><p>{question(f, s.sessions.find(x => x.id === f.session))}</p><Reason label="Answer" options={ANSWERS[f.type] || ANSWERS.other} set={set} error={why ? '' : err} /><div className="btns"><button className="btn">Save answer</button></div></Form></Sheet>
}
function CashSheet({ h, close }) {
  const { act } = useLot(), [v, set] = useState(h.handed == null ? '' : String(h.handed)), [err, setErr] = useState('')
  return <Sheet title={`Cash from the ${h.name.toLowerCase()} shift`} close={close}><Form onSubmit={() => { if (!/^\d+$/.test(v)) return setErr('Type the counted cash in whole rupees. Type 0 if there was none.'); act({ type: 'handOver', shift: h.n, amount: Number(v) }); close() }}>
    <Lines rows={[['Cash recorded by the gate', h.taken.cash]]} /><Field label={`Cash ${first(h)} handed over, ₹`} error={err}>{a => <input {...a} type="text" inputMode="numeric" value={v} onChange={e => set(e.target.value.replace(/\D/g, ''))} />}</Field>
    {v !== '' && <p className="hint">{Number(v) === h.taken.cash ? 'This matches.' : Number(v) < h.taken.cash ? `This is ${inr(h.taken.cash - v)} short.` : `This is ${inr(v - h.taken.cash)} more than recorded.`}</p>}<div className="btns"><button className="btn">Save the count</button></div></Form></Sheet>
}
function Shift({ n }) {
  const { s } = useLot(), h = auditShift(s, n), [sheet, setSheet] = useState(null), close = () => setSheet(null), [k, label] = state(h), late = h.collected - h.takenTotal
  const flagOf = c => h.flags.find(f => f.session === c.session.id)
  return <aside className="detail" aria-label={`${h.name} shift`}><Back to={['money']}>All shifts</Back>
    <DetailHead k={n} aside={<Status k={k}>{label}</Status>}>{h.name} shift</DetailHead>
    <div className="att"><Face look={h.look} size={44} /><p><b>{h.attendant}</b><small>{clockText(h.start)} to {clockText(h.end)}</small></p></div>
    {h.cars.length > 0 && <div className="lot out" aria-label={`${h.cars.length} cars left in this shift`} role="group"><div className="bays">{h.cars.map(c => { const f = flagOf(c), done = f && s.answers[f.key]; return <a className="bay" key={c.session.id} href={'#/parking/sessions/' + c.session.id}><span className="sr">{`${showPlate(c.session.plate)}, ${f ? (f.loss ? `${inr(f.loss)} missing` : 'FASTag does not match') : c.session.pass ? 'covered by a pass' : `paid ${inr(c.paid)}`}`}</span><CarTop v={c.session} /><span aria-hidden="true" className={'left ' + (f && !done ? 'overstay' : 'active')}>{f ? f.loss ? inr(f.loss) : <Icon d={I.differ} size={14} w={3} /> : <Icon d={I.tick} size={13} w={4} />}</span></a> })}</div><p className="cap">{h.cars.length === 1 ? 'The car' : 'Cars'} that left. Yellow is a question, a tick is settled.</p></div>}
    {h.flags.length > 0 && <section className="ask"><h3>Ask {first(h)}</h3><p>A flag is a question to ask, not proof of theft.</p><ul>{h.flags.map(f => { const a = s.answers[f.key], x = s.sessions.find(q => q.id === f.session); return <li key={f.key}><div><b>{x ? showPlate(f.plate) : 'Cash'}{f.loss ? `, ${inr(f.loss)}` : ''}</b><p>{question(f, x)}</p>{a && <p className="ans"><Icon d={I.tick} size={16} w={3} />Answer: {a.text}</p>}</div>{!a && <button className="btn" onClick={() => setSheet(f)}>Record answer</button>}</li> })}</ul></section>}
    <h3>Expected and collected</h3>
    <Lines rows={[[`Due from ${h.cars.length} ${h.cars.length === 1 ? 'car' : 'cars'} that left, with tickets`, h.expected], ['Collected', -h.collected]]} total={h.owed} label="Still owed" />
    {late > 0 && <p className="hint">{inr(late)} of this was collected in a later shift.</p>}{late < 0 && <p className="hint">{inr(-late)} more came in during this shift for cars that left earlier.</p>}
    <h3>Cash</h3>
    {h.handed == null ? <Lines rows={[]} total={h.taken.cash} label={h.running ? 'Recorded so far' : 'Recorded, not counted yet'} /> : <Lines rows={[['Recorded at the gate', h.taken.cash], ['Handed over', -h.handed]]} total={Math.abs(h.cashGap)} label={h.cashGap > 0 ? 'Cash short' : h.cashGap < 0 ? 'More than recorded' : 'Difference'} />}
    <div className="btns"><button className="btn alt" onClick={() => setSheet('cash')}>{h.handed == null ? 'Count the cash' : 'Change the count'}</button></div>
    {sheet === 'cash' ? <CashSheet h={h} close={close} /> : sheet && <AnswerSheet f={sheet} h={h} close={close} />}</aside>
}
const FIELDS = [['firstHour', 'First hour, ₹'], ['perHour', 'Each next hour, ₹'], ['cap', 'Daily cap, ₹'], ['grace', 'Grace, minutes'], ['overstay', 'Overstay, ₹ for each hour started']]
function Tariff() {
  const { s, act } = useLot(), [v, set] = useState(Object.fromEntries(FIELDS.map(([k]) => [k, String(s.rates[k])]))), [err, setErr] = useState({})
  const rates = Object.fromEntries(Object.entries(v).map(([k, t]) => [k, t === '' ? NaN : Number(t)])), bad = {}
  for (const [k] of FIELDS) if (!(rates[k] >= 0 && rates[k] <= 10000)) bad[k] = 'Type a number, 0 or more.'
  if (!bad.cap && !bad.firstHour && rates.cap < rates.firstHour) bad.cap = 'The daily cap cannot be less than the first hour.'
  if (!bad.grace && (!Number.isInteger(rates.grace) || rates.grace > 60)) bad.grace = 'Use whole minutes, up to 60.'
  const ok = !Object.keys(bad).length, open = s.sessions.filter(inBay), sum = st => open.reduce((n, x) => n + bill(st, x).total, 0), same = FIELDS.every(([k]) => rates[k] === s.rates[k])
  return <aside className="detail" aria-label="Tariff and grace"><Back to={['money']}>Money</Back><DetailHead k="tariff">Tariff and grace</DetailHead><p className="lead">New prices apply to cars parked now. Ended sessions, cars at the exit and issued tickets keep their price.</p>
    <Form onSubmit={() => { setErr(bad); if (ok && !same) act({ type: 'rates', rates }) }}>
      <div className="two">{FIELDS.map(([k, t]) => <Field key={k} label={t} error={err[k] && bad[k]}>{a => <input {...a} type="text" inputMode="decimal" value={v[k]} onChange={e => set({ ...v, [k]: e.target.value.replace(/[^\d.]/g, '') })} />}</Field>)}</div>
      <p className="hint">Two-wheelers pay half of the parking fee. A stay past its time is an overstay once the grace has passed.</p>
      <Lines rows={[['Now', sum(s)]]} total={ok ? sum({ ...s, rates }) : 0} label={ok ? 'With these prices' : 'Fix the fields above'} />
      <p className="hint">Total due now from {open.length} parked vehicles.</p>
      <div className="btns"><button className="btn" disabled={same}>{same ? 'No changes to save' : `Save and reprice ${open.length} sessions`}</button><button type="button" className="btn alt" onClick={() => { set(Object.fromEntries(FIELDS.map(([k]) => [k, String(RATES[k])]))); setErr({}) }}>Fill in the original prices</button></div></Form></aside>
}
export default function Money({ id }) {
  const { s } = useLot(), today = cashDay(s.clock), [d, setD] = useState(today), day = auditDay(s, Math.min(d, today)), n = id.startsWith('shift-') ? Number(id.slice(6)) : null
  const cell = v => <td>{inr(v)}</td>, miss = h => h.owed + Math.max(0, h.cashGap || 0)
  return <div className={'split' + (id ? ' has-d' : '')}><div className="list">
    <div className="head"><h1>Money</h1><a className="btn alt" href="#/parking/money/tariff">Tariff and grace</a></div>
    {today > 0 && <div className="chips" role="group" aria-label="Cash day">{[today, today - 1].map(x => <button key={x} aria-pressed={day.d === x} onClick={() => setD(x)}>{x === today ? 'Today' : 'The day before'}</button>)}</div>}
    <section className="sum" aria-label="Today in short"><dl><div><dt>Expected</dt><dd>{inr(day.expected)}</dd></div><div><dt>Collected</dt><dd>{inr(day.collected)}</dd></div><div className={day.owed ? 'hot' : ''}><dt>Still owed</dt><dd>{inr(day.owed)}</dd></div><div className={day.cashGap ? 'hot' : ''}><dt>Cash short</dt><dd>{inr(day.cashGap)}</dd></div></dl></section>
    <h2>By shift</h2><p className="hint">A cash day runs from 22:00 to 22:00, so the night shift that hands over in the morning is counted here.</p>
    <ul className="shifts">{day.shifts.map(h => { const [k, label] = state(h); return <li key={h.n}><a data-row={'shift-' + h.n} aria-current={h.n === n ? 'true' : undefined} href={'#/parking/money/shift-' + h.n}><Face look={h.look} size={44} /><span className="who"><b>{h.name}</b><small>{h.attendant}</small></span><Status k={k}>{label}</Status><span className="miss">{miss(h) ? <><b>{inr(miss(h))}</b><small>missing</small></> : <><b>{inr(h.takenTotal)}</b><small>taken</small></>}</span><Icon d={I.next} size={18} /></a></li> })}</ul>
    <h2>By payment type</h2>
    <div className="tablebox" tabIndex={0} role="group" aria-label="Money taken by shift and payment type"><table className="grid"><thead><tr><th scope="col">Shift</th>{Object.values(MODES).map(m => <th scope="col" key={m}>{m}</th>)}<th scope="col">Taken</th></tr></thead><tbody>{day.shifts.map(h => <tr key={h.n}><th scope="row">{h.name}</th>{Object.keys(MODES).map(m => <td key={m}>{inr(h.taken[m])}</td>)}{cell(h.takenTotal)}</tr>)}</tbody><tfoot><tr><th scope="row">Total</th>{Object.keys(MODES).map(m => <td key={m}>{inr(day.modes[m])}</td>)}{cell(day.taken)}</tr></tfoot></table></div>
    <p className="hint">Monthly passes covered {day.shifts.reduce((t, h) => t + h.passes, 0)} {day.shifts.reduce((t, h) => t + h.passes, 0) === 1 ? 'car' : 'cars'} that left. No money is taken for those.</p></div>
    {id === 'tariff' ? <Tariff key={JSON.stringify(s.rates)} /> : n != null && !Number.isNaN(n) && n >= 0 && n <= shiftOf(s.clock) ? <Shift key={n} n={n} /> : id && <aside className="detail"><Back to={['money']}>Money</Back><Empty title="Nothing here">Choose a shift from the list.</Empty></aside>}</div>
}

import { useState } from 'react'
import { go } from '../../../shared/Shell.jsx'
import { AUTO, bill, byId, canLeave, clockText, CONDITIONS, dur, inr, laneNow, laneQueue, likely, openByPlate, shiftInfo, shiftOf, when } from '../logic.js'
import { plateProblem, repair, showPlate, tidy } from '../plate.js'
import { Back, Barrier, CameraView, DetailHead, Empty, Facts, Field, Filters, Form, PayForm, Plate, PlateField, ReadCells, Reason, Sheet, Status, typeText, useLot } from '../parts.jsx'

const Side = { entry: 'Entry', exit: 'Exit' }
const Conf = ({ r }) => <Status k={r.conf >= AUTO ? 'good' : 'low'}>{r.raw ? `${r.conf}% sure` : 'No read'}</Status>

function PlateCheck({ r }) {
  const { s, act } = useLot(), fix = repair(r.raw), near = likely(s, r), start = fix || (r.raw || '').replace(/\?/g, '')
  const [plate, setPlate] = useState(r.raw?.includes('?') ? r.raw : start ? showPlate(start) : ''), [why, setWhy] = useState(!r.raw ? 'Glare or no light' : r.raw.includes('?') ? 'Dirty or damaged plate' : 'Characters look alike'), [err, setErr] = useState('')
  const say = p => p.includes('?') ? 'Replace each ? with the character in the picture.' : plateProblem(p), changed = tidy(plate) !== r.raw, hit = !say(plate) && openByPlate(s, plate)
  const submit = () => { const e = say(plate); setErr(e); if (!e) act({ type: 'confirm', read: r.id, plate, why }) }
  return <Form onSubmit={submit}>
    <PlateField label="Plate you see in the picture" value={plate} set={v => { setPlate(v); setErr('') }} error={err} hint={fix ? `The camera mixed up look-alike characters. ${showPlate(fix)} fits the Indian format.` : r.raw ? `Replace each ? with what you see.${r.lane === 'entry' && !near.length ? ' No car inside has a plate like this.' : ''}` : 'State, district, letters, four digits. BH plates start with a year.'} />
    {near.length > 0 && <div className="near"><h3>{r.raw ? 'Cars inside with a plate like this' : `Cars inside of the same type`}</h3><ul>{near.map(({ session: x, off }) => <li key={x.id}><button type="button" aria-pressed={tidy(plate) === x.plate} onClick={() => { setPlate(showPlate(x.plate)); setErr('') }}><Plate p={x.plate} kind={x.plateKind} /><small>Bay {x.bay}, in at {clockText(x.entry)}{off === 0 ? ', same plate' : ''}</small></button></li>)}</ul></div>}
    {changed && <Field label="Why the camera missed it">{a => <select {...a} value={why} onChange={e => setWhy(e.target.value)}>{['Dirty or damaged plate', 'Characters look alike', 'Glare or no light', 'Fancy or non-standard plate'].map(o => <option key={o}>{o}</option>)}</select>}</Field>}
    <div className="btns"><button className="btn">{r.lane === 'entry' ? 'Confirm and let in' : hit ? 'Confirm and see the bill' : 'Confirm plate'}</button><button type="button" className="btn alt" onClick={() => act({ type: 'turnAway', read: r.id })}>{r.lane === 'entry' ? 'Turn away' : 'Car went back'}</button></div>
  </Form>
}
function Fix({ r, close }) {
  const { act } = useLot(), [plate, setPlate] = useState(showPlate(r.plate)), [why, setWhy] = useState(''), [err, setErr] = useState({})
  return <Sheet title="Correct the plate" close={close}><Form onSubmit={() => { const p = plateProblem(plate) || (tidy(plate) === r.plate ? 'This is the same plate. Change it, or close this.' : ''), e = { p, why: why ? '' : 'Choose a reason. It is kept with the old read.' }; setErr(e); if (!e.p && !e.why) { act({ type: 'confirm', read: r.id, plate, why }); close() } }}>
    <PlateField value={plate} set={setPlate} error={err.p} hint={`Read as ${r.raw || 'nothing'}.`} /><Reason label="Why it was wrong" options={['Characters look alike', 'Dirty or damaged plate', 'Copied plate']} set={setWhy} error={why ? '' : err.why} /><div className="btns"><button className="btn">Save and check again</button></div></Form></Sheet>
}
function Ask({ title, options, button, hint, run, close }) {
  const [why, set] = useState(''), [err, setErr] = useState('')
  return <Sheet title={title} close={close}><Form onSubmit={() => { if (!why) return setErr('Give a reason. It is kept on the record.'); run(why); close() }}><Reason label="Reason" options={options} set={set} error={why ? '' : err} /><p className="hint">{hint}</p><div className="btns"><button className="btn">{button}</button></div></Form></Sheet>
}
function Problem({ r }) {
  const { s, act } = useLot(), [sheet, setSheet] = useState(null), close = () => setSheet(null), away = <button className="btn alt" onClick={() => act({ type: 'turnAway', read: r.id })}>{r.lane === 'entry' ? 'Turn away' : 'Car went back'}</button>, fix = <button className="btn alt" onClick={() => setSheet('fix')}>Correct the plate</button>
  const x = r.stage === 'pay' ? byId(s.sessions, r.session) : openByPlate(s, r.plate), near = r.stage === 'nomatch' ? likely(s, { ...r, raw: r.plate }) : []
  let body
  if (r.stage === 'pay') return <div className="stage"><h3>Payment due from <Plate p={r.plate} kind={r.plateKind} /></h3><p>{x.lost ? 'No entry record.' : `Parked for ${dur(x.atExit - x.entry)}, since ${when(x.entry, s.clock)}.`} The bill stopped at {clockText(x.atExit)}.</p><PayForm key={x.id} x={x} atGate /><button className="link" onClick={() => act({ type: 'turnAway', read: r.id })}>Car went back to its bay</button></div>
  if (r.stage === 'inside') body = <><h3><Plate p={r.plate} /> is already inside</h3><p>Its session is open{x.bay ? ` at ${x.bay}` : ' at the exit'} since {when(x.entry, s.clock)}. Either the plate is wrong, or the car left and the exit was missed.</p><div className="btns"><button className="btn" onClick={() => setSheet('fix')}>Correct the plate</button><button className="btn alt" onClick={() => setSheet('missed')}>Exit was missed</button>{away}</div></>
  if (r.stage === 'blocked') { const b = s.blocked.find(q => q.plate === r.plate); body = <><h3><Plate p={r.plate} /> is blocked</h3><p>{b.reason}.</p><div className="btns"><button className="btn" onClick={() => act({ type: 'turnAway', read: r.id })}>Turn away</button><button className="btn alt" onClick={() => setSheet('let')}>Let in anyway</button>{fix}</div></> }
  if (r.stage === 'full') body = <><h3>No free bay for this vehicle</h3><p>{typeText(r)}, <Plate p={r.plate} />. End or move a session first, then check again.</p><div className="btns"><button className="btn" onClick={() => act({ type: 'confirm', read: r.id, plate: r.plate })}>Check again</button>{away}</div></>
  if (r.stage === 'nomatch') body = <><h3>No open session for <Plate p={r.plate} /></h3><p>{near.length ? 'The entry read may have been wrong. These cars inside look close.' : 'No car inside has a plate like this. The entry was probably missed.'}</p>
    {near.length > 0 && <div className="near"><ul>{near.map(({ session: q }) => <li key={q.id}><button onClick={() => act({ type: 'confirm', read: r.id, plate: q.plate, why: 'Characters look alike' })}><Plate p={q.plate} /><small>Bay {q.bay}, in at {clockText(q.entry)}. Use this session</small></button></li>)}</ul></div>}
    <div className="btns"><button className="btn" onClick={() => act({ type: 'chargeCap', read: r.id })}>Charge the daily cap, {inr(r.type === 'bike' ? s.rates.cap / 2 : s.rates.cap)}</button>{fix}{away}</div></>
  return <div className="stage">{body}
    {sheet === 'fix' && <Fix r={r} close={close} />}
    {sheet === 'let' && <Ask title="Let a blocked vehicle in" options={['Driver has paid the old ticket', 'Manager allowed it today', 'Emergency']} button="Let in" hint="The reason stays on the session." run={reason => act({ type: 'letIn', read: r.id, reason })} close={close} />}
    {sheet === 'missed' && <Ask title="Close the earlier session" options={['Exit camera was down', 'Barrier was held open', 'Car followed another one out']} button="Close it and let in" hint={`The earlier session ends now as unpaid, ${inr(bill(s, x).total)} owed. The vehicle then gets a new session.`} run={reason => act({ type: 'missedExit', read: r.id, reason })} close={close} />}</div>
}
function Lane({ lane, on }) {
  const { s } = useLot(), now = laneNow(s, lane), r = now || byId(s.reads, s.gates[lane].read), more = laneQueue(s, lane).length, open = !now && s.gates[lane].open
  return <section className={'lane' + (on ? ' on' : '') + (now ? ' wait' : '') + (now?.stage === 'check' ? '' : ' brief')} aria-labelledby={lane + '-h'}>
    <header><h2 id={lane + '-h'}>{Side[lane]} lane</h2><Barrier open={open} /></header>
    {r ? <>
      <CameraView r={r} />
      <div className="readrow"><div><ReadCells r={r} /><p className="meta">{clockText(r.t)}, {Side[lane].toLowerCase()} lane. {typeText(r)}</p></div><Conf r={r} /></div>
      {more > 0 && <p className="queue">{more} more {more === 1 ? 'vehicle' : 'vehicles'} waiting behind.</p>}
      {now ? r.stage === 'check' ? <PlateCheck key={r.id} r={r} /> : <Problem key={r.id + r.stage} r={r} />
        : <div className="stage"><p><b>{r.result}.</b> {open ? 'The vehicle is going through.' : 'The lane is clear.'}</p>{r.session && <p><a href={'#/parking/sessions/' + r.session}>Open its session</a></p>}</div>}
    </> : <Empty title="No vehicle yet">Send one with the simulator.</Empty>}
  </section>
}
function Simulator({ lane, setLane }) {
  const { s, act } = useLot(), [cond, setCond] = useState({ entry: 'dirty', exit: 'unpaid' }), [car, setCar] = useState(''), c = cond[lane], cars = lane === 'exit' && c !== 'nomatch' ? canLeave(s, c) : null
  const pick = cars && (cars.find(x => x.id === car) || cars[0])
  return <section className="sim" aria-labelledby="sim-h"><h2 id="sim-h">Send a vehicle</h2><p className="hint">Simulated. At {AUTO}% or more the barrier opens by itself. Below that a person decides.</p>
    <Form onSubmit={() => { act({ type: 'arrive', lane, cond: c, session: pick?.id }); go('parking', 'gates', lane) }}>
      <Field label="Lane">{a => <select {...a} value={lane} onChange={e => setLane(e.target.value)}><option value="entry">Entry</option><option value="exit">Exit</option></select>}</Field>
      <Field label="Condition">{a => <select {...a} value={c} onChange={e => setCond({ ...cond, [lane]: e.target.value })}>{Object.entries(CONDITIONS[lane]).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>}</Field>
      {cars && (cars.length ? <Field label="Which car leaves">{a => <select {...a} value={pick.id} onChange={e => setCar(e.target.value)}>{cars.map(x => <option key={x.id} value={x.id}>{showPlate(x.plate)}, bay {x.bay}, {inr(bill(s, x).total)}</option>)}</select>}</Field> : <p className="err">No parked car fits this condition. Choose another one.</p>)}
      <div className="btns"><button className="btn alt" disabled={!!cars && !cars.length}>Send to {lane}</button></div></Form></section>
}
const FEED = [['all', 'All'], ['entry', 'Entry'], ['exit', 'Exit'], ['person', 'Set by a person']]
function Feed({ sel }) {
  const { s } = useLot(), [f, setF] = useState('all'), [n, setN] = useState(10)
  const all = [...s.reads].filter(r => f === 'all' || r.lane === f || (f === 'person' && r.by)).reverse(), rows = all.slice(0, n), last = r => s.corrections.filter(c => c.read === r.id).at(-1)
  return <section className="feed" aria-labelledby="feed-h"><h2 id="feed-h">Recent reads</h2><Filters label="Show reads" value={f} set={v => { setF(v); setN(10) }} options={FEED.map(([k, t]) => [k, t])} />
    {rows.length ? <><div className="cols c-read" aria-hidden="true"><span>Time</span><span>Lane</span><span>Read by camera</span><span>Confidence</span><span>Result</span></div><ul className="rows">{rows.map(r => <li key={r.id}><a className="c-read" data-row={r.id} aria-current={r.id === sel ? 'true' : undefined} href={'#/parking/gates/' + r.id}><span className="t">{when(r.t, s.clock)}</span><span className="l">{Side[r.lane]}</span><span className="a"><b className="raw">{r.raw || 'No plate'}</b>{last(r) && <small>Set to {showPlate(last(r).to)}</small>}</span><span className="s"><Conf r={r} /></span><span className="k">{r.state === 'done' ? r.result : r.state === 'queued' ? 'Waiting in line' : 'Needs a person'}</span></a></li>)}</ul>
      {all.length > n && <button className="link" onClick={() => setN(n + 15)}>Show more, {all.length - n} left</button>}</> : <Empty title="No reads here">Choose another filter.</Empty>}</section>
}
function ReadDetail({ r }) {
  const { s } = useLot(), fixes = r ? s.corrections.filter(c => c.read === r.id) : []
  if (!r) return <aside className="detail"><Back to={['gates']}>Gates</Back><Empty title="This read is not here">It may belong to a day before the reset.</Empty></aside>
  return <aside className="detail" aria-label={`Read ${r.id}`}><Back to={['gates']}>Gates</Back><DetailHead k={r.id} aside={<Conf r={r} />}>{Side[r.lane]} read {r.id}</DetailHead><CameraView r={r} /><ReadCells r={r} />
    <Facts rows={[['Time', when(r.t, s.clock)], ['Lane', Side[r.lane]], ['Plate used', r.plate ? <Plate p={r.plate} kind={r.plateKind} /> : 'Not set'], ['Result', r.result || 'Still at the gate'], r.by && ['Handled by', r.by], r.reason && ['Reason', r.reason]]} />
    <h3>Corrections</h3>{fixes.length ? <ul className="fixes">{fixes.map((c, i) => <li key={i}><span>Read <b className="raw">{c.from || 'nothing'}</b>, changed to <b className="raw">{c.to}</b></span><small>{c.by} at {when(c.t, s.clock)}. {c.why}.</small></li>)}</ul> : <p className="hint">None. The camera read was used as it is.</p>}
    <p className="reads">{r.state === 'waiting' && <a href={'#/parking/gates/' + r.lane}>Go to the {r.lane} lane</a>}{r.session && <a href={'#/parking/sessions/' + r.session}>Open its session</a>}</p></aside>
}
export default function Gates({ id }) {
  const { s } = useLot(), asLane = id === 'entry' || id === 'exit', [own, setOwn] = useState(laneNow(s, 'entry') || !laneNow(s, 'exit') ? 'entry' : 'exit'), lane = asLane ? id : own
  const [sim, setSim] = useState(null), pick = l => { setOwn(l); setSim(null); go('parking', 'gates', l) }
  if (id && !asLane) return <div className="split has-d gates-d"><div className="list"><div className="head"><h1>Gates</h1></div><Feed sel={id} /></div><ReadDetail r={byId(s.reads, id)} /></div>
  return <div className="gates-s"><div className="head"><h1>Gates</h1><p className="who">On duty: {shiftInfo(shiftOf(s.clock)).attendant}</p></div>
    <div className="lanes-tab"><Filters label="Lane" value={lane} set={pick} options={['entry', 'exit'].map(l => [l, Side[l], laneNow(s, l) ? 1 + laneQueue(s, l).length : null])} /></div>
    <div className="lanes"><Lane lane="entry" on={lane === 'entry'} /><Lane lane="exit" on={lane === 'exit'} /><Simulator lane={sim || lane} setLane={setSim} /></div><Feed /></div>
}

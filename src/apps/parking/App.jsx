import './app.css'
import { useState } from 'react'
import { auditAll, tariff } from './logic.js'
import { shifts } from './data.js'
import { Face, More, Num, inr, showDetail } from '../../shared/ui.jsx'

// One car from above, nose up. Three body shapes, any paint.
const PAINT = ['#e4533f', '#f1f2ee', '#3f7fe0', '#2f9d78', '#b9c1c9', '#8c5fd3', '#ef8a3c', '#5fb8c9']
const BODY = [
  'M10 10Q11 3 22 3T34 10L36 24V66Q36 75 28 75H16Q8 75 8 66V24Z',
  'M9 12Q10 2 22 2T35 12L36 26V68Q36 78 27 78H17Q8 78 8 68V26Z',
  'M8 9Q8 3 15 3H29Q36 3 36 9V70Q36 77 30 77H14Q8 77 8 70Z',
]
export function Car({ n = 0 }) {
  const paint = PAINT[n % PAINT.length], van = n % 3 === 2
  return <g>
    <path d="M4 27l5-3v5l-4 1zM40 27l-5-3v5l4 1z" fill={paint} /><path d={BODY[n % 3]} fill={paint} />
    <path d="M12 7l4-2v3l-5 3zM32 7l-4-2v3l5 3z" fill="#fff6cf" /><path d="M10 72h6v3h-4zM34 72h-6v3h4z" fill="#a31621" />
    <path d={van ? 'M11 21Q22 15 33 21L31 30H13Z' : 'M11 27Q22 20 33 27L30 36H14Z'} fill="#1d2a36" />
    <path d={van ? 'M13 71H31L30 66H14Z' : 'M12 67Q22 71 32 67L30 59H14Z'} fill="#1d2a36" />
    <path d={van ? 'M10 33l2 1v29l-2 2zM34 33l-2 1v29l2 2z' : 'M10 33l3 5v18l-3 6zM34 33l-3 5v18l3 6z'} fill="#1d2a36" />
    <path d={van ? 'M16 34v29M28 34v29' : 'M16 12q6-3 12 0'} fill="none" stroke="#1d2a36" strokeOpacity=".3" strokeWidth="1.500" strokeLinecap="round" />
  </g>
}
const Icon = ({ d, size = 16, w = 3 }) => <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" /></svg>
const TICK = 'M5 12.500l4.500 4.500L19 7.500', DIFFER = 'M5 9h14M5 15h14M15 4L9 20'

const MODE = { cash: 'in cash', upi: 'by UPI', fastag: 'by FASTag' }
const stay = m => [m >= 60 && `${Math.floor(m / 60)} h`, m % 60 > 0 && `${m % 60} min`].filter(Boolean).join(' ')
const plateText = p => p.replace(/^(\w{4})(\w{2})(\d{4})$/, '$1\u00a0$2\u00a0$3')
const keyOf = i => [i.shift, i.type, i.plate].join('|')
const first = s => s.attendant.split(' ')[0]
const cashOf = s => s.exits.reduce((n, e) => n + (e.mode === 'cash' ? e.paid : 0), 0)
function question(i, s, car, due) {
  if (i.type === 'cash_gap') return `${inr(cashOf(s))} cash was recorded, but ${inr(s.cashHanded)} was handed over. What happened to the other ${inr(i.loss)}?`
  if (i.type === 'no_ticket') return `This car stayed ${stay(car.minutes)} and left without a ticket. What happened at the gate?`
  if (i.type === 'unpaid') return `This car has a ticket but no payment. Did the driver pay you the ${inr(i.loss)}?`
  if (i.type === 'short') return `${inr(due)} was due, but only ${inr(car.paid)} was recorded. Why is it ${inr(i.loss)} short?`
  return `The FASTag belongs to ${plateText(car.tagPlate)}, not this plate. Which car did you see?`
}
const SAY = { no_ticket: 'no ticket', unpaid: 'not paid', short: 'paid short', plate: 'plate does not match its FASTag' }

export default function App() {
  const [rates, setRates] = useState({ firstHour: 40, perHour: 20, cap: 200 })
  const [done, setDone] = useState({}), [sel, setSel] = useState(null)
  const rows = auditAll(shifts, rates).map(r => ({ ...shifts.find(s => s.id === r.id), ...r }))
  const flags = rows.flatMap(r => [...r.issues].sort((a, b) => b.loss - a.loss)), isOpen = i => !done[keyOf(i)]
  const todo = flags.filter(isOpen), sum = (list, f) => list.reduce((n, x) => n + f(x), 0)
  const missing = sum(flags, i => i.loss), cash = sum(flags, i => i.type === 'cash_gap' ? i.loss : 0)

  // What is chosen: a shift, then one car or its cash, then one flag on it.
  const at = sel || { shift: rows[0].id, plate: flags[0]?.plate }
  const row = rows.find(r => r.id === at.shift), car = row.exits.find(e => e.plate === at.plate)
  const here = flags.filter(i => i.shift === row.id && i.plate === at.plate)
  const cur = here.find(i => i.type === at.type) || here.find(isOpen) || here[0]
  const go = i => setSel({ shift: i.shift, plate: i.plate, type: i.type })
  const best = (list, plate) => { const l = list.filter(i => !plate || i.plate === plate); return l.find(isOpen) || l[0] }
  const pickShift = r => { const i = best(flags.filter(f => f.shift === r.id)); i ? go(i) : setSel({ shift: r.id }); showDetail() }
  const pickCar = (r, plate) => { const i = best(flags.filter(f => f.shift === r.id), plate); setSel({ shift: r.id, plate, type: i?.type }); showDetail() }
  const next = todo.find(i => i !== cur && i.shift === row.id) || todo.find(i => i !== cur)
  const checked = cur && !isOpen(cur), due = car && tariff(car.minutes, rates)
  const set = k => v => setRates({ ...rates, [k]: v })

  const tag = (i, extra = '') => <span className={`tag ${i.type === 'plate' ? 'differ' : ''} ${isOpen(i) ? '' : 'settled'} ${extra}`}>{!isOpen(i) && <Icon d={TICK} size={12} w={4} />}{i.type === 'plate' ? (isOpen(i) ? <Icon d={DIFFER} /> : 'Plate') : inr(i.loss)}</span>
  return <>
    <h1>Where did the parking money go?</h1>
    <p className="sub"><b>{inr(missing)} is missing:</b> {inr(missing - cash)} not paid or short at the gate, plus {inr(cash)} cash recorded but not handed over.</p>
    <div className="layout">
      <section className="lot" aria-label="The lot from above, one row for each shift">
        {rows.map(r => {
          const mine = flags.filter(i => i.shift === r.id), left = mine.filter(isOpen).length, gap = mine.find(i => i.type === 'cash_gap')
          return <div className={'shift' + (r === row ? ' on' : '')} key={r.id}>
            <button className="who" aria-pressed={r === row} onClick={() => pickShift(r)}>
              <span className="amount"><Face look={r.look} size={34} />{mine.length ? <b>{inr(r.leak)}<span className="sr"> missing</span></b> : <Icon d={TICK} size={24} />}</span>
              <span className="name">{r.id}</span><small>{!mine.length ? 'All matched' : left ? `${left} to check` : 'All checked'}</small></button>
            <div className="bays">{Array.from({ length: Math.max(5, r.exits.length) }, (_, n) => {
              const e = r.exits[n]
              if (!e) return <span className="bay" key={n} />
              const own = mine.filter(i => i.plate === e.plate), i = best(own), on = r === row && e === car
              return <button className={'bay' + (own.length && !own.some(isOpen) ? ' quiet' : '')} key={e.plate} aria-pressed={on} onClick={() => pickCar(r, e.plate)}
                aria-label={`${plateText(e.plate)}, ${own.length ? own.map(o => SAY[o.type] + (o.loss ? `, ${inr(o.loss)} missing` : '') + (isOpen(o) ? '' : ', checked')).join(', ') : 'paid'}`}>
                <svg className="car" viewBox="0 0 44 80" aria-hidden="true"><Car n={shifts.findIndex(s => s.id === r.id) * 5 + n} /></svg>
                {i ? tag(i) : <span className="ok"><Icon d={TICK} size={12} w={4} /></span>}</button>
            })}</div>
            {gap && <button className="note" aria-pressed={r === row && at.plate === '-'} onClick={() => pickCar(r, '-')}>{tag(gap)}<span>cash not handed over{isOpen(gap) ? '' : ', checked'}</span></button>}
          </div>
        })}
        <ul className="key" aria-label="What the marks mean"><li><span className="ok"><Icon d={TICK} size={12} w={4} /></span>Paid</li><li><span className="tag">₹</span>Missing</li><li><span className="tag differ"><Icon d={DIFFER} size={14} /></span>Plate differs</li><li><span className="tag settled"><Icon d={TICK} size={12} w={4} /></span>Checked</li></ul>
      </section>
      <div className="side">
        <section className="panel" data-detail aria-label="Next step">
          <div className="ask"><Face look={row.look} size={44} /><div><h2>{cur ? `Ask ${first(row)}` : car ? 'This car matches' : `Nothing to ask ${first(row)}`}</h2><p>{row.id}{car ? `, ${plateText(car.plate)}` : cur ? ', cash' : ''}</p></div>{checked && <span className="stamp"><Icon d={TICK} size={14} w={4} />Checked</span>}</div>
          <p className="q">{cur ? question(cur, row, car, due) : car ? `It stayed ${stay(car.minutes)} and paid ${inr(car.paid)} ${MODE[car.mode]}.` : 'Everything matches. Gate, tickets, payments and cash agree for this shift.'}</p>
          {(cur || next) && <div className="btns">
            {cur && <button className="btn" onClick={() => { go(cur); setDone({ ...done, [keyOf(cur)]: !checked }) }}>{checked ? 'Undo' : 'Mark checked'}</button>}
            {next && <button className="btn alt" onClick={() => go(next)}>Next question</button>}</div>}
          <p className="fair"><b role="status">{todo.length ? `${todo.length} to check in all.` : flags.length ? 'All flags are checked.' : 'Everything matches.'}</b> A flag is a question to ask, not proof of theft.</p>
        </section>
        <More label="Change the tariff"><p className="sub">At this tariff {inr(sum(rows, r => r.due))} was due and {inr(sum(rows, r => r.paid))} is recorded as paid.</p><div className="fields"><Num label="First hour ₹" value={rates.firstHour} set={set('firstHour')} step={0.5} /><Num label="Each next hour ₹" value={rates.perHour} set={set('perHour')} step={0.5} /><Num label="Day cap ₹" value={rates.cap} set={set('cap')} step={10} /></div></More>
      </div>
    </div>
  </>
}

import { count } from '../../../shared/ui.jsx'
import { answerTally, csv, day, issues, monthName, monthsOf, namedInstead, reportRows } from '../logic.js'
import { useStore } from '../store.jsx'
import { Checks, Icon, Mark } from '../parts.jsx'

const DONE = [['fixed', 'listing detail', 'fixed'], ['merged', 'duplicate', 'merged'], ['replied', 'review', 'answered'], ['asked', 'customer', 'asked for an honest review']]
export default function Report() {
  const { shop, today, view } = useStore(), months = monthsOf(shop), [v, set] = view('report', { month: null }), month = months.includes(v.month) ? v.month : months[0], { now, prev, rows } = reportRows(shop, month, today)
  const by = id => rows.find(r => r.id === id), f = by('facts'), n = by('named'), current = month === today.slice(0, 7), todo = month === months[0] ? issues(shop, today) : [], at = shop.checks.findIndex(c => c.date === now.check), checks = shop.checks.slice(Math.max(0, at - 7), at + 1).map(c => ({ ...answerTally(shop, c), label: day(c.date) })), work = DONE.filter(([k]) => now.done[k]), top = namedInstead(shop, shop.checks[at])[0]
  const save = () => { const a = document.createElement('a'), url = URL.createObjectURL(new Blob(['\ufeff' + csv(shop, month, today)], { type: 'text/csv;charset=utf-8' })); a.href = url; a.download = `answercheck-${shop.id}-${month}.csv`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000) }
  const verb = r => (r.tone === 'good' ? 'better' : r.tone === 'bad' ? 'worse' : 'the same')
  return <><div className="rtools"><label className="sort">Month<select value={month} onChange={e => set({ month: e.target.value })}>{months.map(m => <option key={m} value={m}>{monthName(m, true)}</option>)}</select></label><div><button className="btn2" onClick={save}>{Icon.down}CSV</button><button className="btn" onClick={() => print()}>{Icon.print}Print</button></div></div>
    <article className="sheet-page">
      <header><h1 data-head tabIndex={-1}>{shop.facts.name}</h1><p>{monthName(month, true)}{current ? `, up to ${day(today)}` : ''}{prev ? `, compared with ${monthName(prev.month, true)}` : ''}</p></header>
      <p className="lead">{now.right} of {now.stated} facts in AI answers were right at the last check, on {day(now.check)}{prev ? `. That is ${f.tone === 'same' ? 'the same share as' : verb(f) + ' than'} the month before` : ''}. Assistants named you in {now.named} of {now.asked} answers{prev ? `, ${n.tone === 'same' ? 'the same share as' : verb(n) + ' than'} before` : ''}.</p>
      <table className="rep"><thead><tr><th scope="col">Measure</th><th scope="col" className="num">{prev ? monthName(prev.month) : 'Before'}</th><th scope="col" className="num">{monthName(month)}</th><th scope="col" className="ch">Change</th></tr></thead>
        <tbody>{rows.map(r => <tr key={r.id}><th scope="row">{r.name}<small>{r.noteNow}</small></th><td className="num">{r.prev}</td><td className="num"><b>{r.now}</b></td><td className={'ch ' + r.tone}>{r.tone !== 'same' && <Mark d={r.tone === 'good' ? 'tick' : 'cross'} size={14} />}{r.change}</td></tr>)}</tbody></table>
      <div className="pair"><section><h2>Facts in answers, by check</h2><ul className="key"><li><i className="kg" />Right</li><li><i className="kb" />Wrong</li></ul><Checks rows={checks} /></section>
        <section><h2>Work done</h2>{work.length ? <ul className="work">{work.map(([k, one, w]) => <li key={k}><b>{now.done[k]}</b> {now.done[k] === 1 ? one : one + 's'} {w}</li>)}</ul> : <p>Nothing recorded this month.</p>}
          {now.log.length > 0 && <ul className="log">{now.log.slice(-6).reverse().map((l, i) => <li key={i}><time dateTime={l.date}>{day(l.date)}</time>{l.text}</li>)}</ul>}</section></div>
      <section><h2>What comes next</h2>{todo.length ? <ul className="next">{todo.slice(0, 4).map(i => <li key={i.kind + i.id}><b>{i.title}.</b> {i.why}</li>)}</ul> : <p>{month === months[0] ? 'Nothing is open. Keep checking every week.' : 'See the latest month for open work.'}</p>}
        {top && <p className="hint">{top.name} was the other business named most often, in {count(top.times, 'answer')}.</p>}</section>
      <footer>Sample data for an invented business. Assistants and listings are simulated. Calls and direction requests can change for many reasons, not only this work.</footer>
    </article></>
}

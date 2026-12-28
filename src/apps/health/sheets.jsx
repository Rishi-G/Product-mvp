import { useState } from 'react'
import { inr } from '../../shared/ui.jsx'
import { ENHANCE_WHY, LOSE_WHY, first, forecast, low, suggestReply } from './logic.js'
import { ActForm, Field, Money, Paper, Reason, Sheet } from './parts.jsx'

function Enhance({ v, close }) {
  const need = forecast(v), [total, setTotal] = useState(String(Math.max(need.ask, 0))), [why, setWhy] = useState(''), n = +total
  return <Sheet title="Ask for more cover" close={close}><p className="sub">{v.insurerName} has approved {inr(v.approved)}. Its part of the bill is {inr(v.sum.ask)} today{need.ask > v.sum.ask ? ` and will be about ${inr(need.ask)} by discharge` : ''}.</p>
    <ActForm close={close} button="Send request" make={() => ({ type: 'enhance', id: v.id, total: n, why })}>{at => <>
      <Field label="New total to approve, ₹" err={at('total')} hint={n > v.approved ? `${inr(n - v.approved)} more than now` : ' '}>{p => <Money {...p} value={total} onChange={setTotal} />}</Field>
      <Reason legend="Why the bill went up" options={ENHANCE_WHY} value={why} set={setWhy} err={at('why')} /></>}</ActForm></Sheet>
}
function Reply({ v, close }) {
  const q = v.question, [text, setText] = useState(suggestReply(q)), [paper, setPaper] = useState(v.docs.includes(q.paper))
  return <Sheet title={`Reply to ${v.insurerName}`} close={close}><blockquote>{q.text}</blockquote>
    <ActForm close={close} button="Send reply" make={() => ({ type: 'reply', id: v.id, text, paper })}>{(at, clear) => <>
      <div className="field"><ul className="papers">{<Paper name={q.paper} on={paper} tap={() => { setPaper(!paper); clear() }} />}</ul>{at('paper') && <p className="err" role="alert">{at('paper')}</p>}</div>
      <Field label="Your reply" err={at('text')}>{p => <textarea {...p} rows="4" value={text} onChange={e => setText(e.target.value)} />}</Field></>}</ActForm></Sheet>
}
function Discharge({ v, close }) {
  const [how, setHow] = useState(''), p = v.sum.patient
  return <Sheet title={`Discharge ${first(v)}`} close={close}><p className="sub">{p ? <>The family pays <b>{inr(p)}</b>. {v.insurerName} pays {inr(v.cleared)} later.</> : 'The family has nothing to pay.'}</p>
    <ActForm close={close} button={p ? `${inr(p)} received, discharge` : 'Discharge'} make={() => ({ type: 'discharge', id: v.id, how })}>{at => p > 0 && <Reason legend="How the family paid" options={['UPI', 'Card', 'Cash']} value={how} set={setHow} err={at('how')} />}</ActForm></Sheet>
}
function Accept({ v, close }) {
  const [why, set] = useState(''), d = v.dispute, pre = d.kind === 'preauth'
  return <Sheet title={pre ? `Treat ${first(v)} as a paying patient?` : `Accept the loss of ${inr(d.amount)}?`} close={close}><p className="sub">{pre ? 'The cashless request is closed and the family pays the hospital directly.' : 'The money is counted as lost in Reports and the claim is closed.'}</p>
    <ActForm close={close} button={pre ? 'Change to paying patient' : 'Accept the loss'} make={() => ({ type: 'accept', id: v.id, why })}>{at => <Reason options={pre ? ['The family agreed to pay', 'The insurer is right', 'Treatment cannot wait'] : LOSE_WHY} value={why} set={set} err={at('why')} />}</ActForm></Sheet>
}
const KIND = { enhance: Enhance, query: Reply, collect: Discharge, accept: Accept }
export function Sheets({ kind, v, close }) { const View = KIND[kind]; return <View v={v} close={close} /> }

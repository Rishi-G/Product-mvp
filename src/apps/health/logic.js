// Readiness of a cashless claim before the hospital presses send. Admin help only, no medical advice.
export const LIMIT = { preauth: 60, final: 180 } // minutes the regulator gives the insurer
export const DOCS = {
  preauth: ['Policy card', 'Photo ID', 'Doctor note', 'Cost estimate'],
  final: ['Discharge summary', 'Final bill', 'Investigation reports', 'Pharmacy bill', 'Implant sticker'],
}
export function check(c) {
  const need = DOCS[c.stage].filter(d => !(d === 'Implant sticker' && !c.implant))
  const missing = need.filter(d => !c.docs.includes(d))
  const risks = []
  if (missing.length) risks.push({ level: 'stop', text: `Missing: ${missing.join(', ')}` })
  if (c.stage === 'final') {
    if (c.bill > c.approved) risks.push({ level: 'stop', text: `Bill is ₹${(c.bill - c.approved).toLocaleString('en-IN')} above the approval. Send an enhancement request first.` })
    if (c.finalDiagnosis !== c.admitDiagnosis) risks.push({ level: 'warn', text: `Diagnosis changed from "${c.admitDiagnosis}" to "${c.finalDiagnosis}". Attach the doctor's reason.` })
    if (c.roomRent > c.roomCap) risks.push({ level: 'warn', text: 'Room rent is above the policy cap. Tell the family about the deduction now.' })
  }
  const score = Math.max(0, 100 - missing.length * 15 - risks.filter(r => r.level === 'stop' && !r.text.startsWith('Missing')).length * 25 - risks.filter(r => r.level === 'warn').length * 10)
  return { missing, risks, score, ready: !risks.some(r => r.level === 'stop') }
}
export function clock(c, now) {
  if (c.sentAt == null) return { state: 'not sent', left: null }
  const left = LIMIT[c.stage] - (now - c.sentAt)
  return { state: left < 0 ? 'late' : left <= LIMIT[c.stage] * 0.25 ? 'soon' : 'on time', left }
}

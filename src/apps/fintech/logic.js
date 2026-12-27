// Overdue invoices of a small supplier: legal due date, interest, and the next step that risks the relationship least.
const DAY = 864e5
const d = s => Date.parse(s + 'T00:00:00Z')
export const days = (a, b) => Math.round((d(b) - d(a)) / DAY)
export const addDays = (s, n) => new Date(d(s) + n * DAY).toISOString().slice(0, 10)
// 15 days without a written agreement; the agreed term, never above 45, with one.
export const allowed = inv => (inv.agreement ? Math.min(45, inv.agreedDays ?? 45) : 15)
export const dueDate = inv => addDays(inv.accepted, allowed(inv))
// Three times the bank rate, compounded with monthly rests.
export function interest(amount, overdueDays, bankRate) {
  if (overdueDays <= 0) return 0
  return amount * ((1 + (3 * bankRate) / 100 / 12) ** (overdueDays / (365 / 12)) - 1)
}
export function nextStep(inv, late) {
  if (late <= 0) return late > -7 ? ['Friendly reminder', 'Due within a week. Share the invoice and payment link again.'] : ['Wait', 'Not due yet.']
  if (inv.buyerOnTreds) return ['Discount on TReDS', 'The buyer is on a TReDS platform, so you can get paid without a dispute.']
  if (late <= 15) return ['Reminder with dates', 'State the due date and interest politely. No legal words yet.']
  if (inv.share >= 30 && late > 90) return ['Final date, then formal notice', `This buyer gives ${inv.share}% of your sales, but the invoice is over 90 days late. Give one last date in writing.`]
  if (inv.share >= 30) return ['Offer a payment plan', `This buyer gives ${inv.share}% of your sales. Try instalments before any formal step.`]
  return late <= 45 ? ['Formal notice', 'Send a written notice with the interest worked out.'] : ['Prepare a Samadhaan case', 'Collect the invoice, delivery proof and messages. Speak to your CA first.']
}
export function assess(inv, today, bankRate) {
  const due = dueDate(inv), late = days(due, today)
  const [step, why] = nextStep(inv, late)
  return { ...inv, due, late, interest: interest(inv.amount, late, bankRate), step, why }
}
const inr = n => '₹' + Math.round(n).toLocaleString('en-IN')
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const niceDate = s => { const [y, m, day] = s.split('-').map(Number); return `${day} ${MONTHS[m - 1]} ${y}` }
// The message always asks for the same thing as the recommended step.
export function message(i) {
  const head = `Hello, invoice ${i.id} for ${inr(i.amount)}`, was = `${head} was due on ${niceDate(i.due)} and is now ${i.late} ${i.late === 1 ? 'day' : 'days'} late.`
  const owed = `Interest worked out so far is ${inr(i.interest)}.`
  switch (i.step) {
    case 'Wait':
    case 'Friendly reminder': return `${head} is due on ${niceDate(i.due)}. Please tell us if anything is missing at your end.`
    case 'Discount on TReDS': return `${was} We would like to discount it on TReDS, so that we are paid now and you pay the financier later. Could you accept the invoice on the platform this week?`
    case 'Reminder with dates': return `${was} ${owed} Could you confirm a payment date this week?`
    case 'Offer a payment plan': return `${was} We value working with you and would like to make this easy to clear. Would three equal monthly payments of about ${inr(i.amount / 3)} work, with the first one this week? If another plan suits you better, please suggest it.`
    case 'Final date, then formal notice': return `${was} ${owed} We would still like to settle this between us. Please pay, or agree a plan in writing, within 7 days. After that we will send a formal notice.`
    case 'Formal notice': return `${was} ${owed} Please treat this as our written notice and pay the invoice and interest within 15 days.`
    default: return `${was} ${owed} We are preparing our papers for a Samadhaan application. If you pay or agree a date in writing within 7 days, we will not need to file it.`
  }
}

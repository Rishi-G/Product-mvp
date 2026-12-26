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
  if (inv.share >= 30) return ['Offer a payment plan', `This buyer gives ${inv.share}% of your sales. Try instalments before any formal step.`]
  return late <= 45 ? ['Formal notice', 'Send a written notice with the interest worked out.'] : ['Prepare a Samadhaan case', 'Collect the invoice, delivery proof and messages. Speak to your CA first.']
}
export function assess(inv, today, bankRate) {
  const due = dueDate(inv), late = days(due, today)
  const [step, why] = nextStep(inv, late)
  return { ...inv, due, late, interest: interest(inv.amount, late, bankRate), step, why }
}

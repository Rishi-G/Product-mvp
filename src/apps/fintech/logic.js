// The rules of DueRight. Pure functions only. Every screen reads the same book, so totals cannot drift apart.
const DAY = 864e5
const d = s => Date.parse(s + 'T00:00:00Z')
const sum = (list, f) => list.reduce((s, x) => s + f(x), 0)
export const days = (a, b) => Math.round((d(b) - d(a)) / DAY)
export const addDays = (s, n) => new Date(d(s) + n * DAY).toISOString().slice(0, 10)
export const addMonths = (s, n) => { const [y, m, day] = s.split('-').map(Number), last = new Date(Date.UTC(y, m + n, 0)).getUTCDate(); return new Date(Date.UTC(y, m - 1 + n, Math.min(day, last))).toISOString().slice(0, 10) }
const inr = n => (n < 0 ? '-' : '') + '₹' + Math.abs(Math.round(n)).toLocaleString('en-IN')
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const niceDate = s => { const [y, m, day] = s.split('-').map(Number); return `${day} ${MONTHS[m - 1]} ${y}` }
const shortDate = s => niceDate(s).slice(0, -5)
export const monthName = m => MONTHS[Number(m.slice(5, 7)) - 1]

// ---------- Late payment rules ----------
// 15 days without a written agreement; the agreed term, never above 45, with one.
export const allowed = inv => (inv.agreement ? Math.min(45, inv.agreedDays ?? 45) : 15)
export const dueDate = inv => addDays(inv.accepted, allowed(inv))
// Three times the bank rate, compounded with monthly rests.
export function interest(amount, overdueDays, bankRate) {
  if (overdueDays <= 0) return 0
  return amount * ((1 + (3 * bankRate) / 100 / 12) ** (overdueDays / (365 / 12)) - 1)
}
export function nextStep(inv, late) {
  if (inv.settled) return ['Nothing to do', 'This bill is closed.']
  if (inv.refused) return ['Ask about the deduction', `They kept back ${inr(inv.balance)} and gave a reason: ${inv.refused.toLowerCase()}. Check it, then ask for the money or accept it in Money loss.`]
  if (inv.nextPart) return ['Wait for the promised date', `${inr(inv.nextPart.left)} is promised for ${niceDate(inv.nextPart.date)}. It is counted in your cash forecast.`]
  if (late <= 0) return late > -7 ? ['Friendly reminder', 'Due within a week. Share the invoice and payment link again.'] : ['Wait', 'Not due yet.']
  if (inv.buyerOnTreds) return ['Discount on TReDS', 'The buyer is on a TReDS platform, so you can get paid without a dispute.']
  if (late <= 15) return ['Reminder with dates', 'State the due date and interest politely. No legal words yet.']
  if (inv.share >= 30 && late > 90) return ['Final date, then formal notice', `This buyer gives ${inv.share}% of your sales, but the invoice is over 90 days late. Give one last date in writing.`]
  if (inv.share >= 30) return ['Offer a payment plan', `This buyer gives ${inv.share}% of your sales. Try instalments before any formal step.`]
  return late <= 45 ? ['Formal notice', 'Send a written notice with the interest worked out.'] : ['Prepare a Samadhaan case', 'Collect the invoice, delivery proof and messages. Speak to your CA first.']
}
export function assess(inv, today, bankRate) {
  const due = dueDate(inv), late = days(due, today), balance = inv.balance ?? inv.amount
  const [step, why] = nextStep({ ...inv, balance }, late)
  // Each rupee earns interest from the due date until the day it was paid.
  const owed = interest(balance, late, bankRate) + sum(inv.payments ?? [], p => interest(p.amount, days(due, p.date), bankRate))
  return { ...inv, balance, due, late, interest: owed, step, why }
}
// The message always asks for the same thing as the recommended step.
export function message(i) {
  const balance = i.balance ?? i.amount, part = balance < i.amount
  const head = `Hello, invoice ${i.id} for ${inr(i.amount)}`, still = part ? ` ${inr(balance)} of it is still unpaid.` : ''
  const was = `${head} was due on ${niceDate(i.due)} and is now ${i.late} ${i.late === 1 ? 'day' : 'days'} late.${still}${i.broken ? ` You had promised payment by ${niceDate(i.broken.date)}.` : ''}`
  const owed = `Interest worked out so far is ${inr(i.interest)}.`
  switch (i.step) {
    case 'Nothing to do': return `${head} is closed. Thank you.`
    case 'Ask about the deduction': return `${head} was paid ${inr(balance)} short. The reason given was: ${i.refused.toLowerCase()}. We had not agreed to this. Could you send us your proof, or pay the rest this week?`
    case 'Wait for the promised date': return `Hello, thank you for agreeing to pay ${inr(i.nextPart.left)} for invoice ${i.id} by ${niceDate(i.nextPart.date)}. We have noted the date.`
    case 'Wait':
    case 'Friendly reminder': return `${head} is due on ${niceDate(i.due)}.${still} Please tell us if anything is missing at your end.`
    case 'Discount on TReDS': return `${was} We would like to discount it on TReDS, so that we are paid now and you pay the financier later. Could you accept the invoice on the platform this week?`
    case 'Reminder with dates': return `${was} ${owed} Could you confirm a payment date this week?`
    case 'Offer a payment plan': return `${was} We value working with you and would like to make this easy to clear. Would three equal monthly payments of about ${inr(balance / 3)} work, with the first one this week? If another plan suits you better, please suggest it.`
    case 'Final date, then formal notice': return `${was} ${owed} We would still like to settle this between us. Please pay, or agree a plan in writing, within 7 days. After that we will send a formal notice.`
    case 'Formal notice': return `${was} ${owed} Please treat this as our written notice and pay the invoice and interest within 15 days.`
    default: return `${was} ${owed} We are preparing our papers for a Samadhaan application. If you pay or agree a date in writing within 7 days, we will not need to file it.`
  }
}

// ---------- Bills and collection ----------
export const paymentsOf = (book, id) => book.cash.filter(e => e.bill === id)
export const balanceOf = (book, bill) => bill.amount - sum(paymentsOf(book, bill.id), e => e.amount) - (bill.off?.amount ?? 0)
const live = c => c.status !== 'dismissed'
export const caseOfBill = (book, id) => book.cases.find(c => c.bill === id && live(c))
// Payments made after a promise fill its parts in date order.
export function readDeal(deal, payments, today) {
  let paid = sum(payments.filter(p => p.date >= deal.made), p => p.amount)
  return deal.parts.map(([date, amount]) => { const got = Math.min(paid, amount), left = amount - got; paid -= got; return { date, amount, left, state: left <= 0 ? 'kept' : date < today ? 'broken' : 'waiting' } })
}
export function shareOf(book, buyer) { return Math.round((100 * sum(book.bills.filter(b => b.buyer === buyer), b => b.amount)) / sum(book.bills, b => b.amount)) }
export function readBill(book, bill) {
  const buyer = book.buyers[bill.buyer], payments = paymentsOf(book, bill.id), balance = balanceOf(book, bill), settled = balance <= 0
  const deal = bill.deals.at(-1), parts = deal ? readDeal(deal, payments, book.today) : []
  const broken = !settled && parts.find(p => p.state === 'broken'), nextPart = !settled && !broken && parts.find(p => p.state === 'waiting')
  const link = caseOfBill(book, bill.id), refused = !settled && link?.type === 'short' && link.reason
  return { ...assess({ ...bill, ...buyer, buyerId: bill.buyer, payments, balance, settled, share: shareOf(book, bill.buyer), parts, broken, nextPart, refused, caseId: link?.id }, book.today, book.rate), contactedNow: bill.contacted.some(x => days(x, book.today) < 7) }
}
export const readBills = book => book.bills.map(b => readBill(book, b))
export const openBills = book => readBills(book).filter(b => !b.settled)
export const zone = b => (b.late > 90 ? 3 : b.late > 45 ? 2 : b.late > 0 ? 1 : 0)
export const ZONES = ['Not due', 'Late 1 to 45 days', 'Late 46 to 90 days', 'Late over 90 days']
// Late, nobody has called this week, and no date is promised. The bill that costs most in interest comes first.
export const toCall = book => openBills(book).filter(b => b.late > 0 && !b.contactedNow && !b.nextPart).sort((a, b) => b.interest - a.interest || b.balance - a.balance)
export function billHistory(book, bill) {
  const out = [{ date: bill.accepted, text: `Goods accepted, delivery ${bill.delivery}` }, { date: bill.date, text: `Bill raised for ${inr(bill.amount)}` }]
  bill.contacted.forEach(date => out.push({ date, text: 'Buyer contacted' }))
  bill.deals.forEach((deal, n) => {
    out.push({ date: deal.made, text: deal.parts.length > 1 ? `Plan agreed, ${deal.parts.length} payments` : `Promised ${inr(deal.parts[0][1])} by ${shortDate(deal.parts[0][0])}` })
    const next = bill.deals[n + 1]
    readDeal(deal, paymentsOf(book, bill.id), next ? next.made : book.today).filter(p => p.state === 'broken').forEach(p => out.push({ date: p.date, text: `Promise broken, ${inr(p.left)} did not come`, bad: true }))
  })
  paymentsOf(book, bill.id).forEach(e => out.push({ date: e.date, text: `Received ${inr(e.amount)}, ${e.method}`, good: true }))
  if (bill.off) out.push({ date: bill.off.date, text: `Wrote off ${inr(bill.off.amount)}. ${bill.off.reason}`, bad: true })
  return out.map((e, n) => ({ ...e, n })).sort((a, b) => b.date.localeCompare(a.date) || b.n - a.n)
}
// How late a buyer usually pays, from bills already paid in full.
export function usualDelay(book, buyer) {
  const late = book.bills.filter(b => b.buyer === buyer && !b.off && balanceOf(book, b) <= 0).map(b => days(dueDate({ ...b, ...book.buyers[buyer] }), paymentsOf(book, b.id).at(-1).date))
  return late.length ? Math.max(0, Math.round(sum(late, x => x) / late.length)) : 0
}

// ---------- Cash and the next 30 days ----------
export const cashNow = book => book.opening + sum(book.cash, e => e.amount)
export const payableLeft = (book, p) => p.amount - p.cut + sum(book.cash.filter(e => e.payable === p.id), e => e.amount)
export function comingUp(book, span = 30) {
  const { today } = book, end = addDays(today, span), tomorrow = addDays(today, 1), out = []
  const add = (date, amount, e) => { const on = date <= today ? tomorrow : date; if (amount !== 0 && on <= end) out.push({ date: on, amount, ...e }) }
  for (const b of openBills(book)) {
    const e = { what: b.buyer, bill: b.id }
    if (b.refused || b.broken) continue
    if (b.parts.some(p => p.state === 'waiting')) b.parts.filter(p => p.state === 'waiting').forEach(p => add(p.date, p.left, { ...e, note: 'promised' }))
    else if (b.late <= 0) { const wait = usualDelay(book, b.buyerId); add(addDays(b.due, wait), b.balance, { ...e, note: wait ? `usually pays ${wait} ${wait === 1 ? 'day' : 'days'} late` : 'due that day' }) }
  }
  for (const p of book.payables) add(p.due, -payableLeft(book, p), { what: p.label, payable: p.id, note: p.kind === 'stock' ? `supplier bill ${p.id}` : p.kind === 'order' ? `stock order ${p.id}` : 'every month' })
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.amount - b.amount)
}
export function forecast(book, span = 30) {
  const items = comingUp(book, span), list = []
  let balance = cashNow(book)
  for (let n = 0; n <= span; n++) {
    const date = addDays(book.today, n), of = items.filter(i => i.date === date)
    const into = sum(of.filter(i => i.amount > 0), i => i.amount), out = -sum(of.filter(i => i.amount < 0), i => i.amount)
    balance += into - out; list.push({ date, into, out, balance })
  }
  const low = list.reduce((a, b) => (b.balance < a.balance ? b : a))
  // Late money with no promise date is left out, so the picture stays careful.
  const counted = new Set(comingUp(book, 3650).filter(i => i.bill).map(i => i.bill)), unsure = sum(openBills(book).filter(b => !counted.has(b.id)), b => b.balance)
  return { items, days: list, low, into: sum(list, x => x.into), out: sum(list, x => x.out), end: list.at(-1), unsure }
}

// ---------- Money loss ----------
export const LOSS = {
  unbilled: { name: 'Never billed', reasons: { dismiss: ['Billed under another number', 'Goods came back', 'Agreed free sample'], accept: ['Too old to bill now', 'Given as goodwill'] } },
  double: { name: 'Billed twice', reasons: { dismiss: ['It was a separate order'], accept: ['Supplier refuses, keeping the relationship'] } },
  rate: { name: 'Price above rate', reasons: { dismiss: ['We agreed the new rate', 'Better quality was supplied'], accept: ['Supplier refuses, keeping the relationship', 'Too small to chase'] } },
  bank: { name: 'Bank charge', reasons: { dismiss: ['It is in our account terms'], accept: ['Bank refused to reverse it', 'Too small to chase'] } },
  short: { name: 'Paid short', reasons: { dismiss: ['Buyer will pay the rest'], accept: ['Buyer was right about the deduction', 'Keeping the relationship'] } },
  stock: { name: 'Stock missing', reasons: { dismiss: ['Counted wrongly'], accept: ['Damaged and thrown away', 'Used but not recorded', 'Cannot be explained'] } },
  writeoff: { name: 'Bill written off', reasons: { dismiss: [], accept: ['Buyer has closed down', 'Buyer cannot pay', 'Too small to chase', 'Dispute we decided to end'] } },
}
export const lineTotal = lines => sum(lines, l => l.qty * l.rate)
const sameLines = (a, b) => JSON.stringify(a) === JSON.stringify(b)
// Reads the records and lists every mismatch as a case.
export function detect(book) {
  const found = [], add = (type, ref, date, amount, more) => found.push({ type, ref, date, amount, status: 'open', lost: 0, saved: 0, ...more })
  book.deliveries.filter(x => !x.bill).forEach(x => add('unbilled', x.id, addDays(x.date, 5), lineTotal(x.lines), { delivery: x.id }))
  const stock = book.payables.filter(p => p.kind === 'stock')
  stock.forEach((p, n) => {
    const first = stock.slice(0, n).find(q => q.supplier === p.supplier && !p.goods && sameLines(q.lines, p.lines) && days(q.date, p.date) <= 15)
    if (first) return add('double', p.id, p.date, p.amount, { payable: p.id, first: first.id })
    p.lines.forEach(l => { const agreed = book.items.find(i => i.id === l.item).cost; if (l.rate > agreed) add('rate', p.id, addDays(p.date, 3), (l.rate - agreed) * l.qty, { payable: p.id, item: l.item }) })
  })
  book.cash.forEach(e => {
    if (e.kind === 'bank' && -e.amount > e.agreed) add('bank', e.id, e.date, -e.amount - e.agreed, { entry: e.id })
    if (e.refused) add('short', e.bill, e.date, balanceOf(book, book.bills.find(b => b.id === e.bill)), { bill: e.bill, reason: e.refused })
  })
  book.moves.filter(m => m.type === 'count' && m.qty < 0).forEach(m => add('stock', m.item, m.date, -m.qty * book.items.find(i => i.id === m.item).cost, { item: m.item, short: -m.qty, was: qtyOf(book, m.item, m) }))
  return found.sort((a, b) => a.date.localeCompare(b.date)).map((c, n) => ({ id: 'L-' + String(n + 1).padStart(2, '0'), ...c }))
}
export const cashBack = (book, c) => sum(book.cash.filter(e => e.case === c.id), e => e.amount)
export function readCase(book, c) {
  const back = cashBack(book, c), recovered = back + c.saved, amount = c.status === 'dismissed' ? recovered : c.amount
  const left = amount - recovered - c.lost, p = c.payable && book.payables.find(x => x.id === c.payable)
  const who = c.type === 'bank' ? book.cash.find(e => e.id === c.entry).label : c.type === 'stock' ? book.items.find(i => i.id === c.item).name : p ? p.label : book.buyers[(book.bills.find(b => b.id === c.bill) ?? book.deliveries.find(x => x.id === c.delivery)).buyer].buyer
  return { ...c, found: amount, back, recovered, left, who, name: LOSS[c.type].name, active: ['open', 'asked', 'billed'].includes(c.status), canStop: !!p && payableLeft(book, p) >= c.amount }
}
export const readCases = book => book.cases.map(c => readCase(book, c)).sort((a, b) => b.active - a.active || b.left - a.left || b.date.localeCompare(a.date))
// found = recovered + waiting on a raised bill + still open + lost, always.
export function lossTotals(book, from = '0') {
  const list = readCases(book).filter(c => c.date >= from && live(c) || c.date >= from && c.recovered > 0), t = f => sum(list, f)
  return { list, found: t(c => c.found), recovered: t(c => c.recovered), back: t(c => c.back), saved: t(c => c.saved), waiting: t(c => (c.status === 'billed' ? c.left : 0)), open: t(c => (['open', 'asked'].includes(c.status) ? c.left : 0)), lost: t(c => c.lost) }
}
export function lossMessage(book, c) {
  if (c.type === 'bank') { const e = book.cash.find(x => x.id === c.entry); return `Hello, on ${niceDate(e.date)} you took ${inr(-e.amount)} from our current account as "${e.label}". This charge is not in our account terms. Please reverse ${inr(c.left)} or show us the term it falls under.` }
  if (c.type === 'rate') { const p = book.payables.find(x => x.id === c.payable), l = p.lines.find(x => x.item === c.item), i = book.items.find(x => x.id === c.item); return `Hello, your bill ${p.id} dated ${niceDate(p.date)} has ${i.name} at ${inr(l.rate)} per ${i.unit}. Our agreed rate is ${inr(i.cost)}. Please return the difference of ${inr(c.left)} or send a credit note.` }
  if (c.type === 'double') return `Hello, your bill ${c.payable} repeats bill ${c.first}. We received the goods once. Please cancel ${c.payable} and send a credit note for ${inr(c.amount)}.`
  return ''
}

// ---------- Stock ----------
export function qtyOf(book, item, before) {
  const all = book.moves.filter(m => m.item === item), upto = before ? all.slice(0, all.indexOf(before)) : all
  return book.items.find(i => i.id === item).opening + sum(upto, m => m.qty)
}
export const STATUS = { low: 'Low', healthy: 'Healthy', slow: 'Slow', dead: 'Dead' }
const WINDOW = 90, SPARE = 7, SLOW = 120, COVER = 30
export function readItem(book, item) {
  const qty = qtyOf(book, item.id), sold = -sum(book.moves.filter(m => m.item === item.id && m.type === 'out' && days(m.date, book.today) < WINDOW), m => m.qty)
  const perDay = sold / WINDOW, left = perDay ? Math.floor(qty / perDay) : null, { lead, terms, name } = book.suppliers[item.supplier]
  const orders = book.payables.filter(p => p.kind === 'order' && !p.goods && p.lines[0].item === item.id), onOrder = sum(orders, p => p.lines[0].qty)
  const status = !sold ? (qty ? 'dead' : 'low') : left <= lead + SPARE ? 'low' : left > SLOW ? 'slow' : 'healthy'
  const suggest = status === 'low' ? Math.max(0, Math.ceil((perDay * (lead + COVER) - qty - onOrder) / 10) * 10) : 0
  // Sales that would be missed if an order placed today arrives after the shelf is empty.
  const gap = left === null ? 0 : Math.max(0, lead - left), risk = Math.round(gap * perDay * item.price)
  const lastSold = book.moves.filter(m => m.item === item.id && m.type === 'out').at(-1)?.date ?? null
  return { ...item, qty, value: qty * item.cost, sold, perDay, left, lead, terms, supplierName: name, orders, onOrder, status, suggest, gap, risk, lastSold }
}
export const readStock = book => book.items.map(i => readItem(book, i))
export function itemHistory(book, id) {
  let q = book.items.find(i => i.id === id).opening
  return book.moves.filter(m => m.item === id).map((m, n) => ({ ...m, n, after: (q += m.qty) })).reverse()
}

// ---------- Today ----------
export function doFirst(book) {
  const calls = toCall(book).map(b => ({ kind: 'bill', id: b.id, at: ['collect', b.id], rupees: b.balance, title: b.refused ? `Ask ${b.buyer} about a deduction` : `Call ${b.buyer}`, why: b.broken ? `Promised by ${shortDate(b.broken.date)}, not paid` : `${b.late} ${b.late === 1 ? 'day' : 'days'} late, bill ${b.id}` }))
  const leaks = readCases(book).filter(c => c.status === 'open' && c.type !== 'short').map(c => ({ kind: 'loss', id: c.id, at: ['loss', c.id], rupees: c.left, title: { unbilled: `Bill ${c.who}`, double: `Refuse a second bill from ${c.who}`, rate: `Ask ${c.who} for the agreed rate`, bank: 'Ask the bank to reverse a charge', stock: `Look for missing ${c.who}` }[c.type], why: { unbilled: `Delivery ${c.delivery} was never billed`, double: `${c.payable} repeats ${c.first}`, rate: `Charged too much on ${c.payable}`, bank: 'Not in your account terms', stock: `${c.short} short at the last count` }[c.type] }))
  const stock = readStock(book).filter(i => i.status === 'low' && !i.onOrder).sort((a, b) => b.risk - a.risk || a.left - b.left).map(i => ({ kind: 'stock', id: i.id, at: ['stock', i.id], rupees: i.risk || i.perDay * i.price * SPARE, title: `Order ${i.name}`, why: i.gap ? `${i.left} days left, delivery takes ${i.lead}` : `${i.left} days left` }))
  const first = [calls, leaks, stock].map(l => l[0]).filter(Boolean), rest = [...calls.slice(1), ...leaks.slice(1), ...stock.slice(1)].sort((a, b) => b.rupees - a.rupees)
  return [...first, ...rest].slice(0, 3).sort((a, b) => b.rupees - a.rupees)
}
export const badges = book => ({ collect: toCall(book).length, loss: book.cases.filter(c => c.status === 'open').length, stock: readStock(book).filter(i => i.status === 'low' && !i.onOrder).length })

// ---------- Reports ----------
export const monthsBack = (book, n) => Array.from({ length: n }, (_, i) => addMonths(book.today.slice(0, 7) + '-01', i - n + 1).slice(0, 7))
export const salesByMonth = (book, n) => monthsBack(book, n).map(m => ({ month: m, billed: sum(book.bills.filter(b => b.date.startsWith(m)), b => b.amount), received: sum(book.cash.filter(e => e.kind === 'customer' && e.date.startsWith(m)), e => e.amount) }))
export function owedByAge(book) {
  const open = openBills(book), rows = Object.entries(book.buyers).map(([id, b]) => ({ id, buyer: b.buyer, ages: ZONES.map((_, z) => sum(open.filter(x => x.buyerId === id && zone(x) === z), x => x.balance)) })).map(r => ({ ...r, total: sum(r.ages, x => x) })).filter(r => r.total > 0).sort((a, b) => b.total - a.total)
  return { rows, ages: ZONES.map((_, z) => sum(rows, r => r.ages[z])), total: sum(rows, r => r.total), late: sum(rows, r => r.total - r.ages[0]) }
}
export function stockReport(book) {
  const list = readStock(book), by = Object.keys(STATUS).map(s => ({ status: s, items: list.filter(i => i.status === s).length, value: sum(list.filter(i => i.status === s), i => i.value) }))
  return { by, total: sum(list, i => i.value), stuck: list.filter(i => ['slow', 'dead'].includes(i.status)).sort((a, b) => b.value - a.value) }
}
export function lossReport(book, n) {
  const t = lossTotals(book, monthsBack(book, n)[0] + '-01')
  const rows = Object.keys(LOSS).map(type => { const l = t.list.filter(c => c.type === type); return { type, name: LOSS[type].name, count: l.length, found: sum(l, c => c.found), recovered: sum(l, c => c.recovered), lost: sum(l, c => c.lost), open: sum(l, c => (c.active ? c.left : 0)) } }).filter(r => r.count)
  return { ...t, rows }
}
const cell = v => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }
const toCsv = rows => rows.map(r => r.map(cell).join(',')).join('\r\n')
export const CSV = {
  sales: (book, n) => { const r = salesByMonth(book, n); return toCsv([['Month', 'Billed', 'Received', 'Difference'], ...r.map(m => [m.month, m.billed, m.received, m.received - m.billed]), ['Total', sum(r, m => m.billed), sum(r, m => m.received), sum(r, m => m.received - m.billed)]]) },
  owed: book => { const r = owedByAge(book); return toCsv([['Buyer', ...ZONES, 'Total'], ...r.rows.map(x => [x.buyer, ...x.ages, x.total]), ['Total', ...r.ages, r.total]]) },
  stock: book => { const l = readStock(book); return toCsv([['Item', 'Quantity', 'Unit', 'Value', 'Days left', 'Status', 'Last sold'], ...l.map(i => [i.name, i.qty, i.unit, i.value, i.left ?? '', STATUS[i.status], i.lastSold ?? '']), ['Total', '', '', sum(l, i => i.value), '', '', '']]) },
  loss: (book, n) => { const r = lossReport(book, n); return toCsv([['Case', 'Found on', 'Type', 'Who or what', 'Amount', 'Recovered', 'Lost', 'Still open', 'Reason'], ...r.list.map(c => [c.id, c.date, c.name, c.who, c.found, c.recovered, c.lost, c.active ? c.left : 0, c.reason ?? '']), ['Total', '', '', '', r.found, r.recovered, r.lost, r.open + r.waiting, '']]) },
}

// ---------- Changes ----------
const edit = (list, id, f) => list.map(x => (x.id === id ? { ...x, ...f(x) } : x))
const post = (book, e) => ({ ...book, seq: book.seq + 1, cash: [...book.cash, { id: 'T' + book.seq, ...e }].sort((a, b) => a.date.localeCompare(b.date)) })
const addCase = (book, c) => ({ ...book, cases: [...book.cases, { id: 'L-' + String(book.cases.length + 1).padStart(2, '0'), date: book.today, status: 'open', lost: 0, saved: 0, ...c }] })
const setCase = (book, id, f) => ({ ...book, cases: edit(book.cases, id, f) })
// A case closes by itself once all its money is back.
const settle = (book, id) => { const c = readCase(book, book.cases.find(x => x.id === id)); return c.left <= 0 ? setCase(book, id, () => ({ status: 'recovered', closed: book.today })) : book }
const need = (ok, why) => { if (!ok) throw new Error(why) }

// Each handler returns [new book, confirmation, address of what it made]. It throws when the numbers make no sense.
export const change = {
  pay(book, { bill: id, amount, date, method, refused }) {
    const bill = book.bills.find(b => b.id === id), left = balanceOf(book, bill), link = caseOfBill(book, id)
    need(amount > 0 && amount <= left, `Enter an amount from ₹1 to ${inr(left)}.`); need(date <= book.today, 'The date cannot be in the future.')
    let next = post(book, { date, amount, kind: 'customer', bill: id, method, ...(link && { case: link.id }) })
    if (link) next = settle(next, link.id)
    const rest = left - amount
    if (refused && rest > 0 && !link) return [addCase(next, { type: 'short', ref: id, bill: id, amount: rest, reason: refused }), `${inr(amount)} added to cash. ${inr(rest)} short, now a case in Money loss.`, ['loss', 'L-' + String(next.cases.length + 1).padStart(2, '0')]]
    return [next, `${inr(amount)} added to cash. ${rest ? `${inr(rest)} still to come.` : 'Bill paid in full.'}`]
  },
  promise(book, { bill: id, parts }) {
    const bill = book.bills.find(b => b.id === id), total = sum(parts, p => p[1])
    need(total === balanceOf(book, bill), 'The payments must add up to what is owed.'); need(parts.every(p => p[0] > book.today && p[1] > 0), 'Pick dates after today.')
    return [{ ...book, bills: edit(book.bills, id, b => ({ deals: [...b.deals, { made: book.today, parts }] })) }, parts.length > 1 ? `Plan of ${parts.length} payments saved and added to the forecast.` : `Promise for ${shortDate(parts[0][0])} saved and added to the forecast.`]
  },
  writeOff(book, { bill: id, reason }) {
    const bill = book.bills.find(b => b.id === id), amount = balanceOf(book, bill), link = caseOfBill(book, id)
    need(amount > 0, 'Nothing is owed on this bill.'); need(reason, 'Choose a reason.')
    const next = { ...book, bills: edit(book.bills, id, () => ({ off: { amount, reason, date: book.today } })) }, end = { status: 'accepted', lost: amount, reason, closed: book.today }
    // A bill that began life as a case keeps that case, so the loss is counted once.
    return [link ? setCase(next, link.id, () => end) : addCase(next, { type: 'writeoff', ref: id, bill: id, amount, ...end }), `${inr(amount)} written off and counted as lost.`]
  },
  contacted: (book, { bill: id }) => [{ ...book, bills: edit(book.bills, id, b => ({ contacted: [...b.contacted, book.today] })) }, 'Marked as contacted today.'],
  facts: (book, { buyer, rate, ...p }) => [{ ...book, rate: rate ?? book.rate, buyers: buyer ? { ...book.buyers, [buyer]: { ...book.buyers[buyer], ...p } } : book.buyers }, null],
  raise(book, { case: id }) {
    const c = book.cases.find(x => x.id === id), dc = book.deliveries.find(x => x.id === c.delivery); need(!dc.bill, 'This delivery already has a bill.')
    const bill = 'INV-0' + (Math.max(...book.bills.map(b => +b.id.slice(4))) + 1)
    const next = { ...book, bills: [...book.bills, { id: bill, buyer: dc.buyer, date: book.today, accepted: dc.date, delivery: dc.id, lines: dc.lines, amount: lineTotal(dc.lines), contacted: [], deals: [] }], deliveries: edit(book.deliveries, dc.id, () => ({ bill })) }
    return [setCase(next, id, () => ({ status: 'billed', bill })), `Bill ${bill} for ${inr(c.amount)} is now in Collect.`, ['collect', bill]]
  },
  ask: (book, { case: id }) => [setCase(book, id, () => ({ status: 'asked', asked: book.today })), 'Marked as asked. Record the money when it comes back.'],
  stop(book, { case: id }) {
    const c = readCase(book, book.cases.find(x => x.id === id)); need(c.canStop, 'This bill is already paid.')
    return [setCase({ ...book, payables: edit(book.payables, c.payable, p => ({ cut: p.cut + c.left })) }, id, () => ({ status: 'recovered', saved: c.left, closed: book.today })), `${inr(c.left)} will not be paid. The forecast is updated.`]
  },
  back(book, { case: id, amount, date, method }) {
    const c = readCase(book, book.cases.find(x => x.id === id)); need(!c.bill, 'Record this on the bill.'); need(amount > 0 && amount <= c.left, `Enter an amount from ₹1 to ${inr(c.left)}.`); need(date <= book.today, 'The date cannot be in the future.')
    return [settle(setCase(post(book, { date, amount, kind: 'refund', case: id, method }), id, () => ({ status: 'asked' })), id), `${inr(amount)} recovered and added to cash.`]
  },
  accept(book, { case: id, reason }) {
    const c = readCase(book, book.cases.find(x => x.id === id)); need(reason, 'Choose a reason.')
    if (c.bill) return change.writeOff(book, { bill: c.bill, reason })
    return [setCase(book, id, () => ({ status: 'accepted', lost: c.left, reason, closed: book.today })), `${inr(c.left)} counted as lost.`]
  },
  dismiss(book, { case: id, reason }) {
    need(reason, 'Choose a reason.'); const c = book.cases.find(x => x.id === id)
    // Missing stock that turns out not to be missing goes back into the book.
    const next = c.type === 'stock' ? { ...book, moves: [...book.moves, { date: book.today, item: c.item, qty: c.short, type: 'found', ref: id }] } : book
    return [setCase(next, id, () => ({ status: 'dismissed', reason, closed: book.today })), c.type === 'stock' ? `${c.short} put back into stock. Not counted as a loss.` : 'Closed. Not counted as a loss.']
  },
  count(book, { item: id, counted }) {
    const i = readItem(book, book.items.find(x => x.id === id)), gap = counted - i.qty; need(Number.isInteger(counted) && counted >= 0, 'Enter a whole number, 0 or more.')
    const next = { ...book, moves: [...book.moves, { date: book.today, item: id, qty: gap, type: 'count', ref: 'Count' }] }
    if (gap < 0) { const made = addCase(next, { type: 'stock', ref: id, item: id, short: -gap, was: i.qty, amount: -gap * i.cost }); return [made, `${-gap} ${i.unit} short, worth ${inr(-gap * i.cost)}. Case ${made.cases.at(-1).id} opened in Money loss.`, ['loss', made.cases.at(-1).id]] }
    return [next, gap ? `${gap} ${i.unit} more than the book. Stock is corrected.` : 'Count matches the book.']
  },
  order(book, { item: id, qty }) {
    const i = readItem(book, book.items.find(x => x.id === id)); need(Number.isInteger(qty) && qty > 0, 'Enter a whole number above 0.')
    const n = 'PO-' + (21 + book.payables.filter(p => p.kind === 'order').length), due = addDays(book.today, i.terms), amount = qty * i.cost
    return [{ ...book, payables: [...book.payables, { id: n, kind: 'order', supplier: i.supplier, label: i.supplierName, date: book.today, due, arrives: addDays(book.today, i.lead), lines: [{ item: id, qty, rate: i.cost }], goods: false, cut: 0, amount }] }, `Order ${n} saved. ${inr(amount)} goes out on ${shortDate(due)}.`]
  },
  arrived(book, { order }) {
    const p = book.payables.find(x => x.id === order), l = p.lines[0]; need(!p.goods, 'Already received.')
    return [{ ...book, payables: edit(book.payables, order, () => ({ goods: true })), moves: [...book.moves, { date: book.today, item: l.item, qty: l.qty, type: 'in', ref: order }] }, `${l.qty} added to stock.`]
  },
}
export const start = book => ({ book, past: [], said: null, n: 0 })
export function reducer(state, action) {
  const { type, ...a } = action, n = state.n + 1
  if (type === 'undo') return state.past.length ? { book: state.past.at(-1), past: state.past.slice(0, -1), said: { text: 'Last change undone.', n }, n } : state
  if (type === 'hush') return { ...state, said: null }
  if (type === 'reset') return { book: a.book, past: [...state.past, state.book].slice(-20), said: { text: 'Sample data is back to the start.', undo: true, n }, n }
  const [book, text, link] = change[type](state.book, a)
  return { book, past: [...state.past, state.book].slice(-20), said: text ? { text, link, undo: true, n } : state.said, n }
}
// Lets a form check a change before it is made. Returns an error text or null.
export function refuse(book, { type, ...a }) { try { change[type](book, a); return null } catch (e) { return e.message } }
export const tryOut = (book, { type, ...a }) => change[type](book, a)[0]

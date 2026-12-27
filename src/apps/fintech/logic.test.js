import { expect, test } from 'vitest'
import * as L from './logic.js'
import { makeBook, TODAY } from './data.js'
const { allowed, dueDate, interest, assess, message } = L
const seed = makeBook(), sum = (l, f) => l.reduce((s, x) => s + f(x), 0)
// The five late and nearly due bills the first version was built on.
const invoices = ['INV-041', 'INV-047', 'INV-044', 'INV-056', 'INV-053'].map(id => { const b = seed.bills.find(x => x.id === id); return { ...b, ...seed.buyers[b.buyer], share: L.shareOf(seed, b.buyer) } })
const play = (...actions) => actions.reduce(L.reducer, L.start(seed))
const refusing = f => { try { f(); return null } catch (e) { return e.message } }

// Every screen must show the same rupees, whatever was done before.
function agree(book) {
  const received = sum(book.cash.filter(e => e.kind === 'customer'), e => e.amount), written = sum(book.bills, b => b.off?.amount ?? 0), billed = sum(book.bills, b => b.amount)
  const owed = L.owedByAge(book), open = sum(L.openBills(book), b => b.balance)
  expect(owed.total).toBe(open); expect(sum(owed.ages, x => x)).toBe(open); expect(billed - received - written).toBe(open)
  expect(sum(L.salesByMonth(book, 7), m => m.received)).toBe(received); expect(sum(L.salesByMonth(book, 7), m => m.billed)).toBe(billed)
  const f = L.forecast(book), cash = L.cashNow(book)
  expect(cash).toBe(book.opening + sum(book.cash, e => e.amount)); expect(f.days[0].balance).toBe(cash); expect(f.end.balance).toBe(cash + f.into - f.out); expect(f.low.balance).toBe(Math.min(...f.days.map(d => d.balance)))
  expect(sum(f.items, i => i.amount)).toBe(f.into - f.out)
  const t = L.lossTotals(book), r = L.lossReport(book, 7)
  expect(t.found).toBe(t.recovered + t.waiting + t.open + t.lost); expect(t.recovered).toBe(t.back + t.saved); expect(t.back).toBe(sum(book.cash.filter(e => e.case), e => e.amount))
  for (const [k, v] of [['found', t.found], ['recovered', t.recovered], ['lost', t.lost], ['open', t.open + t.waiting]]) expect(sum(r.rows, x => x[k])).toBe(v)
  const s = L.stockReport(book); expect(sum(s.by, x => x.value)).toBe(s.total); expect(s.total).toBe(sum(L.readStock(book), i => i.qty * i.cost))
  for (const i of L.readStock(book)) expect(L.itemHistory(book, i.id)[0]?.after ?? i.opening).toBe(i.qty)
  const last = (k, n) => L.CSV[k](book, n).split('\r\n').at(-1).split(',')
  expect(+last('owed').at(-1)).toBe(open); expect(+last('stock')[3]).toBe(s.total); expect(+last('sales', 7)[2]).toBe(received); expect(last('loss', 7).slice(4, 8).map(Number)).toEqual([t.found, t.recovered, t.lost, t.open + t.waiting])
}

test('agreed terms above 45 days are cut to 45, no agreement means 15', () => {
  expect(allowed(invoices[0])).toBe(45); expect(allowed(invoices[2])).toBe(15); expect(dueDate(invoices[2])).toBe('2026-09-25')
})
test('interest compounds monthly and is zero before the due date', () => {
  expect(interest(100000, 0, 6)).toBe(0); expect(interest(100000, 365, 6)).toBeCloseTo(100000 * (1.015 ** 12 - 1), 4)
})
test('money already paid earns interest only until the day it was paid', () => {
  const inv = { ...invoices[2], balance: 50000, payments: [{ date: '2026-10-25', amount: 100000 }] }
  expect(assess(inv, TODAY, 6).interest).toBeCloseTo(interest(50000, 92, 6) + interest(100000, 30, 6), 6)
})
test('step follows the relationship, not only the delay', () => {
  const s = i => assess(invoices[i], TODAY, 6).step
  expect(s(0)).toBe('Offer a payment plan'); expect(s(1)).toBe('Discount on TReDS'); expect(s(2)).toBe('Prepare a Samadhaan case'); expect(s(3)).toBe('Reminder with dates'); expect(s(4)).toBe('Friendly reminder')
})
test('the message asks for the same thing as the step', () => {
  const m = (i, x) => message(assess({ ...invoices[i], ...x }, TODAY, 6.25))
  expect(m(0)).toContain('three equal monthly payments'); expect(m(0)).not.toContain('Interest'); expect(m(1)).toContain('TReDS'); expect(m(2)).toContain('Samadhaan')
  expect(assess({ ...invoices[0], accepted: '2026-06-01' }, TODAY, 6.25).step).toBe('Final date, then formal notice')
})
test('dates in the message are written the way people write them', () => {
  const m = i => message(assess(invoices[i], TODAY, 6.25))
  expect(m(0)).toContain('was due on 4 Oct 2026 and is now 83 days late'); expect(m(4)).toContain('is due on 30 Dec 2026')
  for (const b of L.readBills(seed)) expect(message(b)).not.toMatch(/\d{4}-\d{2}/)
})

test('the sample books are believable: stock and cash never go below zero, and totals agree', () => {
  for (const i of L.readStock(seed)) { expect(i.opening).toBeGreaterThanOrEqual(0); for (const h of L.itemHistory(seed, i.id)) expect(h.after).toBeGreaterThanOrEqual(0) }
  let cash = seed.opening; for (const e of seed.cash) { cash += e.amount; expect(cash).toBeGreaterThan(0) }
  for (const b of L.readBills(seed)) expect(b.balance).toBeGreaterThanOrEqual(0)
  expect(L.cashNow(seed)).toBe(286400); agree(seed)
})
test('leaks are found by comparing records, and an honest record is left alone', () => {
  const types = L.detect(seed).map(c => c.type)
  for (const t of ['unbilled', 'double', 'rate', 'bank', 'short', 'stock']) expect(types).toContain(t)
  expect(types.length).toBe(10)
  const fair = { ...seed, payables: seed.payables.map(p => (p.id === 'KS-115' ? { ...p, goods: true } : p)) }
  expect(L.detect(fair).some(c => c.type === 'double')).toBe(false)
})
test('late bills without a promise stay out of the forecast, a promise puts them in, a broken one takes them out', () => {
  const has = (book, id) => L.forecast(book).items.filter(i => i.bill === id)
  expect(has(seed, 'INV-041')).toEqual([]); expect(has(seed, 'INV-055')).toEqual([]); expect(L.readBill(seed, seed.bills.find(b => b.id === 'INV-055')).broken).toBeTruthy()
  const s = play({ type: 'promise', bill: 'INV-055', parts: [['2027-01-05', 68000]] })
  expect(has(s.book, 'INV-055')).toMatchObject([{ date: '2027-01-05', amount: 68000 }]); expect(L.forecast(s.book).low.balance).toBe(L.forecast(seed).low.balance + 68000); agree(s.book)
})
test('payments fill a plan in date order and the rest stays expected', () => {
  const parts = [['2027-01-01', 160000], ['2027-02-01', 160000], ['2027-03-01', 160000]]
  const s = play({ type: 'promise', bill: 'INV-041', parts }, { type: 'pay', bill: 'INV-041', amount: 200000, date: TODAY, method: 'UPI' })
  expect(L.readBill(s.book, s.book.bills.find(b => b.id === 'INV-041')).parts.map(p => p.left)).toEqual([0, 120000, 160000]); agree(s.book)
  expect(refusing(() => play({ type: 'promise', bill: 'INV-041', parts: parts.slice(1) }))).toMatch('add up')
})
test('the central flow: unbilled delivery, bill, part payment, short count, reports', () => {
  const id = seed.cases.find(c => c.delivery === 'DC-118').id, cash = L.cashNow(seed), f0 = L.forecast(seed), t0 = L.lossTotals(seed), owed0 = L.owedByAge(seed).total
  let s = play({ type: 'raise', case: id })
  const bill = s.book.cases.find(c => c.id === id).bill
  expect(L.owedByAge(s.book).total).toBe(owed0 + 66800); expect(L.lossTotals(s.book)).toMatchObject({ waiting: 66800, open: t0.open - 66800, found: t0.found }); expect(L.badges(s.book).loss).toBe(L.badges(seed).loss - 1); agree(s.book)
  expect(L.forecast(s.book).into).toBe(f0.into + 66800) // due 2 Jan, and this buyer usually pays 8 days late
  expect(L.forecast(s.book).low.balance).toBeGreaterThan(f0.low.balance)
  s = L.reducer(s, { type: 'pay', bill, amount: 30000, date: TODAY, method: 'UPI' })
  expect(L.cashNow(s.book)).toBe(cash + 30000); expect(L.forecast(s.book)).toMatchObject({ into: f0.into + 36800, end: { balance: f0.end.balance + 66800 } }); expect(L.lossTotals(s.book)).toMatchObject({ recovered: t0.recovered + 30000, waiting: 36800 }); agree(s.book)
  const stock = L.stockReport(s.book).total
  s = L.reducer(s, { type: 'count', item: 'polo', counted: 90 })
  expect(L.readCases(s.book).find(c => c.type === 'stock' && c.item === 'polo')).toMatchObject({ amount: 1440, short: 6, status: 'open' }); expect(L.stockReport(s.book).total).toBe(stock - 1440); agree(s.book)
  expect(L.lossReport(s.book, 1).found).toBe(L.lossReport(seed, 1).found + 1440); expect(L.salesByMonth(s.book, 1)[0]).toEqual({ month: '2026-12', billed: 431000 + 66800, received: 247000 + 30000 })
  s = L.reducer(s, { type: 'pay', bill, amount: 36800, date: TODAY, method: 'UPI' })
  expect(s.book.cases.find(c => c.id === id).status).toBe('recovered'); agree(s.book)
})
test('refusing a double bill saves money without touching cash', () => {
  const id = seed.cases.find(c => c.type === 'double').id, s = play({ type: 'stop', case: id })
  expect(L.cashNow(s.book)).toBe(L.cashNow(seed)); expect(L.forecast(s.book).out).toBe(L.forecast(seed).out - 59700); expect(L.lossTotals(s.book)).toMatchObject({ saved: 59700 }); agree(s.book)
})
test('money back from a supplier or the bank raises cash but is not counted as a sale', () => {
  const id = seed.cases.find(c => c.type === 'rate' && c.status === 'open').id, s = play({ type: 'back', case: id, amount: 2000, date: TODAY, method: 'UPI' }), end = L.reducer(s, { type: 'back', case: id, amount: 3600, date: TODAY, method: 'UPI' })
  expect(L.cashNow(s.book)).toBe(L.cashNow(seed) + 2000); expect(L.salesByMonth(s.book, 1)).toEqual(L.salesByMonth(seed, 1)); expect(s.book.cases.find(c => c.id === id).status).toBe('asked'); expect(end.book.cases.find(c => c.id === id).status).toBe('recovered'); agree(end.book)
})
test('a refused rest opens one case, and writing it off counts the loss once', () => {
  let s = play({ type: 'pay', bill: 'INV-056', amount: 90000, date: TODAY, method: 'UPI', refused: 'Colour was off' })
  const c = L.caseOfBill(s.book, 'INV-056'); expect(c).toMatchObject({ type: 'short', amount: 8000 }); expect(L.readBill(s.book, s.book.bills.find(b => b.id === 'INV-056')).step).toBe('Ask about the deduction'); agree(s.book)
  s = L.reducer(s, { type: 'accept', case: c.id, reason: 'Buyer was right about the deduction' })
  expect(L.lossTotals(s.book).lost).toBe(L.lossTotals(seed).lost + 8000); expect(s.book.cases.length).toBe(seed.cases.length + 1); agree(s.book)
})
test('writing off needs a reason, leaves Collect and shows as lost', () => {
  expect(refusing(() => play({ type: 'writeOff', bill: 'INV-044' }))).toBe('Choose a reason.')
  const s = play({ type: 'writeOff', bill: 'INV-044', reason: 'Buyer has closed down' })
  expect(L.openBills(s.book).some(b => b.id === 'INV-044')).toBe(false); expect(L.lossTotals(s.book).lost).toBe(L.lossTotals(seed).lost + 150000); expect(L.cashNow(s.book)).toBe(L.cashNow(seed)); agree(s.book)
})
test('stock found again goes back into the book and is no longer a loss', () => {
  const c = seed.cases.find(x => x.item === 'guard'), s = play({ type: 'dismiss', case: c.id, reason: 'Counted wrongly' })
  expect(L.qtyOf(s.book, 'guard')).toBe(L.qtyOf(seed, 'guard') + 18); expect(L.lossTotals(s.book).found).toBe(L.lossTotals(seed).found - c.amount); agree(s.book)
})
test('an order adds a payment to the forecast and stock only when it arrives', () => {
  const i = L.readStock(seed).find(x => x.id === 'polo'), s = play({ type: 'order', item: 'polo', qty: i.suggest })
  expect(L.forecast(s.book).out).toBe(L.forecast(seed).out + i.suggest * 240); expect(L.qtyOf(s.book, 'polo')).toBe(96); expect(L.badges(s.book).stock).toBe(2); agree(s.book)
  const got = L.reducer(s, { type: 'arrived', order: 'PO-21' }); expect(L.qtyOf(got.book, 'polo')).toBe(96 + i.suggest); expect(L.forecast(got.book).out).toBe(L.forecast(s.book).out); agree(got.book)
})
test('wrong numbers are refused with a clear reason', () => {
  expect(L.refuse(seed, { type: 'pay', bill: 'INV-050', amount: 9000, date: TODAY })).toBe('Enter an amount from ₹1 to ₹8,400.'); expect(L.refuse(seed, { type: 'pay', bill: 'INV-050', amount: 100, date: '2027-01-01' })).toMatch('future'); expect(L.refuse(seed, { type: 'count', item: 'polo', counted: 1.5 })).toMatch('whole number')
  expect(L.refuse(seed, { type: 'order', item: 'polo', qty: 10 })).toBe(null)
})
test('the day starts with one bill, one leak and one item, and finished work leaves the list', () => {
  expect(L.doFirst(seed).map(i => i.kind)).toEqual(['bill', 'loss', 'stock'])
  const s = play({ type: 'contacted', bill: 'INV-041' }, { type: 'raise', case: 'L-06' }, { type: 'order', item: 'polo', qty: 100 }), ids = L.doFirst(s.book).map(i => i.id)
  expect(ids.length).toBe(3); for (const x of ['INV-041', 'L-06', 'polo']) expect(ids).not.toContain(x)
})
test('undo walks back one change at a time, and reset can be undone', () => {
  const s = play({ type: 'raise', case: 'L-06' }, { type: 'pay', bill: 'INV-061', amount: 10, date: TODAY, method: 'UPI' }), one = L.reducer(s, { type: 'undo' }), two = L.reducer(one, { type: 'undo' })
  expect(one.book.bills.some(b => b.id === 'INV-061')).toBe(true); expect(L.cashNow(one.book)).toBe(L.cashNow(seed)); expect(two.book).toBe(seed); expect(L.reducer(two, { type: 'undo' })).toBe(two)
  const r = L.reducer(s, { type: 'reset', book: makeBook() }); expect(r.book).toEqual(seed); expect(L.reducer(r, { type: 'undo' }).book).toBe(s.book)
})
test('a long random day keeps every total in step', () => {
  let s = L.start(seed), x = 7; const rnd = n => (x = (x * 48271) % 2147483647) % n, pick = l => l[rnd(l.length)]
  for (let k = 0; k < 250; k++) {
    const b = pick(s.book.bills), c = pick(s.book.cases), i = pick(s.book.items), bal = L.balanceOf(s.book, b), left = L.readCase(s.book, c).left, o = s.book.payables.find(p => p.kind === 'order' && !p.goods), active = L.readCase(s.book, c).active
    const a = pick([{ type: 'pay', bill: b.id, amount: 1 + rnd(Math.max(1, bal)), date: TODAY, method: 'UPI', refused: rnd(3) ? undefined : 'No reason' }, active && { type: 'raise', case: c.id }, active && { type: 'stop', case: c.id }, active && { type: 'back', case: c.id, amount: 1 + rnd(Math.max(1, left)), date: TODAY, method: 'UPI' }, active && c.status !== 'billed' && { type: 'accept', case: c.id, reason: 'x' }, active && c.status !== 'billed' && { type: 'dismiss', case: c.id, reason: 'x' }, { type: 'count', item: i.id, counted: Math.max(0, L.qtyOf(s.book, i.id) - 3 + rnd(5)) }, { type: 'order', item: i.id, qty: 1 + rnd(50) }, o && { type: 'arrived', order: o.id }, rnd(4) === 0 && { type: 'writeOff', bill: b.id, reason: 'x' }])
    if (!a || (a.type === 'raise' && c.type !== 'unbilled') || (a.type === 'back' && ['unbilled', 'double'].includes(c.type)) || L.refuse(s.book, a)) continue
    s = L.reducer(s, a); agree(s.book)
  }
  expect(s.n).toBeGreaterThan(80)
})

// Sample books of one invented business: Nirvasti Uniforms, a supplier of uniforms and fabric.
// Amounts include GST. Stock movements are built from the bills, deliveries and supplier bills below, so they always agree.
import { detect, addDays, qtyOf } from './logic.js'
export const TODAY = '2026-12-26', START = '2026-06-01', BUSINESS = 'Nirvasti Uniforms'
const CASH_NOW = 286400

export const buyers = {
  suvarna: { buyer: 'Suvarna Bazaar', kind: 'Retail chain', contact: 'Meenal Joshi', look: 0, agreement: true, agreedDays: 60, buyerOnTreds: false },
  motorika: { buyer: 'Motorika Auto', kind: 'Auto parts maker', contact: 'Vikram Sethi', look: 1, agreement: true, agreedDays: 45, buyerOnTreds: true },
  neevkari: { buyer: 'Neevkari Homes', kind: 'Builder', contact: 'Arif Khan', look: 2, agreement: false, buyerOnTreds: false },
  dhaagavi: { buyer: 'Dhaagavi Exports', kind: 'Garment exporter', contact: 'Leela Menon', look: 3, agreement: false, buyerOnTreds: false },
  kiranvan: { buyer: 'Kiranvan School', kind: 'School', contact: 'Ashok Bose', look: 4, agreement: true, agreedDays: 45, buyerOnTreds: false },
  pathshree: { buyer: 'Pathshree Academy', kind: 'School', contact: 'Nandita Rao', look: 5, agreement: true, agreedDays: 30, buyerOnTreds: false },
  arogyavan: { buyer: 'Arogyavan Hospital', kind: 'Hospital', contact: 'Farida Shaikh', look: 3, agreement: true, agreedDays: 45, buyerOnTreds: false },
  rakshavir: { buyer: 'Rakshavir Guards', kind: 'Security agency', contact: 'Harpreet Gill', look: 2, agreement: false, buyerOnTreds: false },
  annapriti: { buyer: 'Annapriti Foods', kind: 'Food factory', contact: 'Joseph Pinto', look: 4, agreement: true, agreedDays: 30, buyerOnTreds: false },
  tejoday: { buyer: 'Tejoday Courier', kind: 'Courier company', contact: 'Ritu Saxena', look: 5, agreement: true, agreedDays: 21, buyerOnTreds: false },
}
// terms: days they give us to pay. lead: days from order to delivery.
export const suppliers = {
  taarika: { name: 'Taarika Mills', terms: 30, lead: 12 },
  silaigram: { name: 'Silaigram Works', terms: 21, lead: 12 },
  kavachika: { name: 'Kavachika Safety', terms: 30, lead: 10 },
}
// cost is the rate agreed with the supplier, price is the usual selling rate, now is the quantity in the store today.
const items = [
  ['navy', 'Navy uniform fabric', 'm', 140, 200, 'taarika', 640],
  ['poplin', 'White poplin fabric', 'm', 82, 120, 'taarika', 210],
  ['khaki', 'Khaki drill fabric', 'm', 160, 225, 'taarika', 380],
  ['suiting', 'Grey suiting fabric', 'm', 210, 300, 'taarika', 520],
  ['check', 'Maroon check fabric', 'm', 130, 180, 'taarika', 240],
  ['shirt', 'School shirt, white', 'pcs', 180, 260, 'silaigram', 330],
  ['trouser', 'School trouser, grey', 'pcs', 290, 420, 'silaigram', 190],
  ['tee', 'Sports T-shirt, house colours', 'pcs', 150, 225, 'silaigram', 240],
  ['blazer', 'Winter blazer, green', 'pcs', 780, 1150, 'silaigram', 85],
  ['tie', 'School tie, maroon', 'pcs', 40, 75, 'silaigram', 600],
  ['polo', 'Staff polo, black', 'pcs', 240, 350, 'silaigram', 96],
  ['guard', 'Guard shirt, sky blue', 'pcs', 230, 340, 'silaigram', 95],
  ['overall', 'Work overall, navy', 'pcs', 520, 750, 'kavachika', 210],
  ['vest', 'Safety vest, orange', 'pcs', 95, 150, 'kavachika', 520],
]
// Bill number, day goods were accepted, buyer, lines [item, quantity], payments [date, amount, method], extras.
const bills = [
  [27, '06-04', 'suvarna', { polo: 500, navy: 300 }, [['07-28', 235000, 'Bank transfer']]],
  [28, '06-11', 'motorika', { overall: 140 }, [['07-30', 105000, 'Bank transfer']]],
  [29, '06-16', 'rakshavir', { guard: 260 }, [['07-08', 88400, 'Cheque']]],
  [30, '06-20', 'pathshree', { shirt: 300, trouser: 150 }, [['07-27', 141000, 'Bank transfer']]],
  [31, '07-03', 'pathshree', { shirt: 400, trouser: 250 }, [['08-10', 209000, 'Bank transfer']]],
  [32, '07-07', 'suvarna', { polo: 900, navy: 500 }, [['09-12', 415000, 'Bank transfer']]],
  [33, '07-10', 'rakshavir', { guard: 300 }, [['08-01', 102000, 'Cheque']]],
  [34, '07-14', 'motorika', { overall: 160, vest: 200 }, [['09-05', 150000, 'Bank transfer']]],
  [35, '07-20', 'tejoday', { polo: 240 }, [['08-12', 84000, 'UPI']]],
  [36, '07-24', 'kiranvan', { shirt: 200, tee: 200 }, [['09-05', 97000, 'Cheque']]],
  [37, '07-30', 'arogyavan', { poplin: 900 }, [['09-18', 108000, 'Bank transfer']]],
  [38, '08-04', 'dhaagavi', { suiting: 300 }, [['08-30', 90000, 'Bank transfer']]],
  [39, '08-08', 'annapriti', { polo: 200, poplin: 300 }, [['09-07', 106000, 'Bank transfer']]],
  [40, '08-13', 'rakshavir', { guard: 250 }, [['09-03', 85000, 'Cheque']]],
  [41, '08-20', 'suvarna', { polo: 900, navy: 825 }, [], { contacted: ['2026-11-24', '2026-12-08'] }],
  [42, '08-28', 'tejoday', { polo: 180 }, [['09-20', 63000, 'UPI']]],
  [43, '09-05', 'arogyavan', { navy: 450, guard: 150 }, [['11-14', 47000, 'Bank transfer'], ['12-15', 47000, 'Bank transfer']],
    { contacted: ['2026-11-01'], deals: [{ made: '2026-11-01', parts: [['2026-11-15', 47000], ['2026-12-15', 47000], ['2027-01-15', 47000]] }] }],
  [44, '09-10', 'neevkari', { overall: 100, vest: 500 }, [], { contacted: ['2026-10-20', '2026-12-02'] }],
  [45, '09-16', 'pathshree', { tee: 300, trouser: 100 }, [['10-26', 109500, 'Bank transfer']]],
  [46, '09-22', 'motorika', { overall: 120 }, [['11-14', 90000, 'Bank transfer']]],
  [47, '10-05', 'motorika', { overall: 300, navy: 200 }, []],
  [48, '10-09', 'dhaagavi', { suiting: 250, navy: 300, khaki: 40 }, [['11-05', 144000, 'Bank transfer']]],
  [49, '10-14', 'suvarna', { polo: 400, navy: 300 }, [['12-18', 200000, 'Bank transfer']]],
  [50, '10-20', 'annapriti', { polo: 160, overall: 40 }, [['11-28', 77600, 'Bank transfer', 'Late delivery, 2 days']]],
  [51, '10-27', 'rakshavir', { guard: 280 }, [['11-18', 95200, 'Cheque']]],
  [52, '11-03', 'tejoday', { polo: 150, vest: 100 }, [['11-27', 67500, 'UPI']]],
  [53, '11-15', 'kiranvan', { trouser: 100, poplin: 250 }, []],
  [54, '11-18', 'suvarna', { polo: 500, navy: 350 }, []],
  [55, '11-25', 'rakshavir', { guard: 200 }, [], { contacted: ['2026-12-12'], deals: [{ made: '2026-12-12', parts: [['2026-12-20', 68000]] }] }],
  [56, '12-01', 'dhaagavi', { suiting: 230, navy: 145 }, [], { contacted: ['2026-12-17'] }],
  [57, '12-02', 'arogyavan', { poplin: 500, navy: 120 }, []],
  [58, '12-08', 'pathshree', { shirt: 250, tee: 160, blazer: 20 }, []],
  [59, '12-12', 'tejoday', { polo: 130 }, []],
  [60, '12-19', 'annapriti', { poplin: 400, polo: 90 }, []],
]
// Goods that left the store and have no bill.
const loose = [['DC-118', '12-03', 'pathshree', { shirt: 160, trouser: 60 }], ['DC-121', '12-16', 'tejoday', { polo: 40 }]]
// Supplier bill number, date, supplier, lines, rate that differs from the agreed one, and whether goods came with it.
const buys = [
  ['TM-2207', '07-06', 'taarika', { navy: 900, poplin: 1000 }], ['SW-310', '07-18', 'silaigram', { shirt: 300, polo: 600 }],
  ['KS-88', '07-10', 'kavachika', { overall: 200, vest: 600 }], ['SW-327', '08-14', 'silaigram', { polo: 900, guard: 400, tee: 350 }],
  ['TM-2251', '08-29', 'taarika', { suiting: 400, navy: 800 }], ['TM-2274', '09-15', 'taarika', { suiting: 450 }, { suiting: 222 }],
  ['KS-97', '09-22', 'kavachika', { overall: 320, vest: 300 }], ['SW-352', '10-05', 'silaigram', { polo: 500, trouser: 120 }],
  ['SW-366', '10-26', 'silaigram', { guard: 320, shirt: 250 }], ['TM-2318', '11-10', 'taarika', { navy: 700, poplin: 700 }, { navy: 148 }],
  ['SW-381', '11-24', 'silaigram', { polo: 340, tee: 150 }], ['KS-112', '12-08', 'kavachika', { overall: 60, vest: 300 }],
  ['KS-115', '12-11', 'kavachika', { overall: 60, vest: 300 }, null, false], ['SW-394', '12-17', 'silaigram', { shirt: 200, trouser: 150 }],
  ['TM-2340', '12-19', 'taarika', { navy: 500 }],
]
const monthly = [['rent', 'Store rent', '03', 32000], ['wages', 'Staff wages', '05', 105000], ['loan', 'Loan instalment', '10', 24500], ['power', 'Electricity and transport', '15', 14000], ['tax', 'GST payment', '20', 30000]]

export function makeBook() {
  const y = s => '2026-' + s
  const store = items.map(([id, name, unit, cost, price, supplier]) => ({ id, name, unit, cost, price, supplier }))
  const get = id => store.find(i => i.id === id)
  const lines = (o, key, rates) => Object.entries(o).map(([item, qty]) => ({ item, qty, rate: rates?.[item] ?? get(item)[key] }))
  const book = { today: TODAY, start: START, rate: 6.25, seq: 1, opening: 0, buyers, suppliers, items: store, bills: [], deliveries: [], payables: [], cash: [], moves: [], cases: [] }
  const post = e => book.cash.push({ id: 'T' + book.seq++, ...e })
  for (const [n, on, buyer, ls, pays, extra] of bills) {
    const id = 'INV-0' + n, l = lines(ls, 'price'), dc = 'DC-' + (n + (n < 58 ? 60 : n < 60 ? 61 : 62))
    book.bills.push({ id, buyer, date: y(on), accepted: y(on), delivery: dc, lines: l, amount: l.reduce((s, x) => s + x.qty * x.rate, 0), contacted: extra?.contacted ?? [], deals: extra?.deals ?? [] })
    book.deliveries.push({ id: dc, buyer, date: y(on), lines: l, bill: id })
    pays.forEach(([d, amount, method, refused]) => post({ date: y(d), amount, kind: 'customer', bill: id, method, ...(refused && { refused }) }))
  }
  loose.forEach(([id, on, buyer, ls]) => book.deliveries.push({ id, buyer, date: y(on), lines: lines(ls, 'price'), bill: null }))
  for (const [id, on, supplier, ls, rates, goods = true] of buys) {
    const l = lines(ls, 'cost', rates), date = y(on), due = addDays(date, suppliers[supplier].terms)
    const p = { id, kind: 'stock', supplier, label: suppliers[supplier].name, date, due, lines: l, goods, cut: 0, amount: l.reduce((s, x) => s + x.qty * x.rate, 0) }
    book.payables.push(p)
    if (due <= TODAY) post({ date: due, amount: -p.amount, kind: 'supplier', payable: id })
  }
  for (const m of ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12', '2027-01']) for (const [k, label, d, amount] of monthly) {
    const due = `${m}-${d}`, id = `${k}-${m}`
    book.payables.push({ id, kind: k, label, date: due, due, cut: 0, amount })
    if (due <= TODAY) post({ date: due, amount: -amount, kind: 'cost', payable: id })
  }
  // Bank charges, with what the account terms allow.
  for (const [d, amount, label, agreed] of [['07-31', 590, 'Monthly account fee', 590], ['08-31', 590, 'Monthly account fee', 590], ['09-30', 590, 'Monthly account fee', 590], ['10-10', 1180, 'Statement fee', 0], ['10-31', 590, 'Monthly account fee', 590], ['11-30', 590, 'Monthly account fee', 590], ['12-22', 2950, 'Cash deposit fee', 0]])
    post({ date: y(d), amount: -amount, kind: 'bank', label, agreed })
  // Movements follow from the records.
  const move = (date, item, qty, type, ref) => book.moves.push({ date, item, qty, type, ref })
  book.deliveries.forEach(d => d.lines.forEach(l => move(d.date, l.item, -l.qty, 'out', d.id)))
  book.payables.filter(p => p.goods).forEach(p => p.lines.forEach(l => move(p.date, l.item, l.qty, 'in', p.id)))
  move('2026-11-08', 'poplin', -45, 'count', 'Count'); move('2026-12-14', 'guard', -18, 'count', 'Count')
  book.moves.sort((a, b) => a.date.localeCompare(b.date))
  store.forEach((i, n) => { i.opening = 0; i.opening = items[n][6] - qtyOf(book, i.id) })
  // Problems are found by comparing the records, then the older ones are closed the way the owner closed them.
  book.cases = detect(book)
  const close = (type, ref, p) => Object.assign(book.cases.find(c => c.type === type && c.ref === ref), p)
  const old = close('rate', 'TM-2274', { status: 'recovered', closed: '2026-10-06' }), fee = close('bank', book.cash.find(e => e.label === 'Statement fee').id, { status: 'recovered', closed: '2026-10-21' })
  close('stock', 'poplin', { status: 'accepted', lost: 3690, reason: 'Cutting waste was not recorded', closed: '2026-11-12' })
  post({ date: '2026-10-06', amount: old.amount, kind: 'refund', case: old.id, method: 'Bank transfer' })
  post({ date: '2026-10-21', amount: fee.amount, kind: 'refund', case: fee.id, method: 'Bank transfer' })
  book.cash.sort((a, b) => a.date.localeCompare(b.date))
  book.opening = CASH_NOW - book.cash.reduce((s, e) => s + e.amount, 0)
  return book
}

// Sample claims. Each one is played through the same rules as the app, so its bill, approvals, payments and history always agree.
import { DOCS, T, advance, blank, doOn } from './logic.js'
export const NOW = T(0, 10)
const pol = (no, left, cap, copay = 0, more) => ({ no, left, cap, copay, from: '2024-04-01', to: '2027-03-31', ...more })
// Policies the simulated lookup knows. The patients are not in the hospital yet.
export const POLICIES = [
  { ...pol('TRG-55120', 500000, 5000, 10), insurer: 'tarangini', holder: 'Kavita Deshmukh', tag: 'active, 10% co-pay' },
  { ...pol('SVR-90314', 400000, 6000, 0, { from: '2026-06-15', waits: [{ treat: 'Knee replacement', until: '2028-06-15' }] }), insurer: 'suvridhi', holder: 'Balwant Rathore', tag: 'knee waiting period' },
  { ...pol('ARH-63005', 300000, 3000), insurer: 'aarohan', holder: 'Teresa Fernandes', tag: 'low room limit' },
  { ...pol('KDB-21877', 300000, 5000, 0, { to: '2026-11-30' }), insurer: 'kadambari', holder: 'Omkar Bhat', tag: 'ended' },
]
const run = (b, steps) => {
  let c = blank(b)
  for (const [t, type, a] of [...steps].sort((x, y) => x[0] - y[0])) {
    c = advance(c, t)
    for (const doc of type === 'papers' ? a : []) c = doOn(c, 'attach', { doc }, t)[0]
    if (type !== 'papers') c = doOn(c, type, a, t)[0]
  }
  return advance(c, NOW)
}
const pre = DOCS.preauth, fin = c => [...DOCS.final.filter(d => d !== 'Implant sticker' || c.implant)]
const begin = (t, papers = pre) => [[t, 'papers', papers], [t + 10, 'send']]
// From closing the bill to the patient going home.
const finish = (c, t, go) => [[t, 'close'], [t + 10, 'papers', fin(c)], [t + 15, 'send'], ...(go ? [[go, 'discharge', { how: 'UPI' }]] : [])]
const X = 'Theatre and surgeon', M = 'Medicines', L = 'Tests', G = 'Gloves and kits'
// A finished stay in one line: id, patient, look, insurer, policy, treatment, [room, rate, days], estimate, day in, charges, script, closing hour
const past = (id, patient, look, insurer, policy, treat, [room, rate, days], estimate, d, care, script, extra = []) => {
  const b = { id, patient, look, insurer, policy, treat, room, rate, days, estimate, createdAt: T(d, 9, 20), care, script, ...(script?.final?.deny && { leftAt: T(d + days, 15) }) }, c = blank(b)
  return run(b, [...begin(T(d, 9, 20)), ...finish(c, T(d + days, 9), script?.final?.deny ? 0 : T(d + days, 15)), ...extra])
}
export function makeClaims() {
  const S = ['Shared room', 4500], G1 = ['General ward', 2500], P = ['Single room', 7000], win = (t, paper) => [t, 'appeal', { text: 'Please see the paper attached.', papers: [paper] }]
  const gopal = { id: 'C-201', patient: 'Gopal Rawat', look: 4, insurer: 'kadambari', policy: pol('KDB-18402', 400000, 5000), treat: 'Knee replacement', room: 'Shared room', rate: 5000, days: 4, estimate: 180000, createdAt: T(-4, 8, 30), care: [[X, 82000], ['Implant', 78000], [M, 21000, 'care', 1], [L, 13000, 'care', 2], [G, 3200, 'nopay', 2]] }
  const lakshmi = { id: 'C-203', patient: 'Lakshmi Barua', look: 5, insurer: 'aarohan', policy: pol('ARH-47716', 350000, 6000, 10), treat: 'Fever care', finalDiagnosis: 'Dengue', room: 'Single room', rate: 7000, days: 4, estimate: 104000, createdAt: T(-4, 11), out: [12], care: [[M, 31000, 'care', 1], [L, 24000, 'care', 1], ['Doctor visits', 12500, 'care', 2], [G, 2100, 'nopay', 2]] }
  const imran = { id: 'C-204', patient: 'Imran Sheikh', look: 2, insurer: 'tarangini', policy: pol('TRG-50933', 250000, 5000), treat: 'Appendix operation', room: 'Shared room', rate: 4000, days: 3, estimate: 60000, createdAt: T(-3, 9), care: [[X, 28000], [M, 10500, 'care', 1], [L, 7500, 'care', 1], [G, 1400, 'nopay', 1]], script: { final: { mins: 165 } } }
  const ravi = { id: 'C-195', patient: 'Ravi Solanki', look: 0, insurer: 'aarohan', policy: pol('ARH-44120', 300000, 5000, 10), treat: 'Gallbladder operation', room: S[0], rate: 4500, days: 2, estimate: 95000, createdAt: T(-2, 9), care: [[X, 52000], [M, 14500, 'care', 1], [L, 9000, 'care', 1], [G, 1900, 'nopay', 1]] }
  const live = [
    run({ id: 'C-206', patient: 'Nafisa Khan', look: 3, insurer: 'aarohan', policy: pol('ARH-51208', 250000, 5000), treat: 'Appendix operation', room: P[0], rate: P[1], days: 3, estimate: 72000, createdAt: T(0, 9, 50) }, [[T(0, 9, 55), 'papers', pre]]),
    run({ id: 'C-205', patient: 'Dev Chauhan', look: 1, insurer: 'kadambari', policy: pol('KDB-20551', 300000, 5000), treat: 'Fracture repair', room: S[0], rate: S[1], days: 2, estimate: 120000, createdAt: T(0, 9, 40) }, [[T(0, 9, 40), 'papers', ['Policy card', 'Doctor note']]]),
    run(imran, [...begin(T(-3, 9)), [T(0, 7, 20), 'close'], [T(0, 7, 30), 'papers', fin(blank(imran))], [T(0, 7, 35), 'send']]),
    run(lakshmi, [...begin(T(-4, 11)), [T(0, 9, 45), 'close'], [T(0, 9, 55), 'papers', fin(blank(lakshmi))]]),
    run({ id: 'C-202', patient: 'Sunita Iyer', look: 3, insurer: 'suvridhi', policy: pol('SVR-83340', 200000, 5000), treat: 'Gallbladder operation', room: S[0], rate: S[1], days: 2, estimate: 95000, createdAt: T(0, 8, 30), script: { preauth: { mins: 120 } } }, [[T(0, 8, 35), 'papers', pre], [T(0, 8, 45), 'send']]),
    run(gopal, [...begin(T(-4, 8, 30)), [T(0, 9, 30), 'close'], [T(0, 9, 35), 'papers', fin(blank(gopal)).slice(0, 4)]]),
    run({ id: 'C-200', patient: 'Asha Negi', look: 5, insurer: 'suvridhi', policy: pol('SVR-88125', 300000, 6000, 0, { from: '2025-08-01', waits: [{ treat: 'Knee replacement', until: '2027-08-01' }] }), treat: 'Knee replacement', room: S[0], rate: S[1], days: 4, estimate: 175000, createdAt: T(0, 8), script: { preauth: { mins: 50, deny: { cause: 'waiting', paper: 'Old policy papers', text: 'Knee replacement is not covered until 1 Aug 2027.' } } } }, begin(T(0, 8, 5))),
    run({ id: 'C-199', patient: 'Harpreet Gill', look: 2, insurer: 'tarangini', policy: pol('TRG-52718', 450000, 5000), treat: 'Heart stent', room: S[0], rate: S[1], days: 3, estimate: 190000, createdAt: T(-2, 10), care: [[X, 88000], ['Implant', 92000, 'care', 0], [M, 24000, 'care', 1], [L, 11000, 'care', 1], [G, 2600, 'nopay', 1]] }, [...begin(T(-2, 10)), [T(0, 8, 50), 'enhance', { total: 228500, why: 'Costlier implant or medicine' }]]),
    run({ id: 'C-198', patient: 'Joseph Kurian', look: 0, insurer: 'aarohan', policy: pol('ARH-49083', 300000, 5000), treat: 'Fracture repair', room: S[0], rate: S[1], days: 2, estimate: 98000, createdAt: T(-1, 9), care: [[X, 46000], ['Implant', 41000], [M, 15500], [L, 6000], [G, 1700, 'nopay']], script: { enhance: { mins: 55 } } }, [...begin(T(-1, 9)), [T(0, 9, 30), 'enhance', { total: 117500, why: 'Extra procedure' }]]),
    run({ id: 'C-197', patient: 'Farid Ansari', look: 4, insurer: 'kadambari', policy: pol('KDB-19964', 350000, 4000), treat: 'Fever care', room: S[0], rate: S[1], days: 4, estimate: 68000, createdAt: T(-3, 14), care: [[M, 33000, 'care', 1], [L, 21000, 'care', 1], ['Doctor visits', 9000, 'care', 2], [G, 1200, 'nopay', 2]] }, begin(T(-3, 14))),
    run({ id: 'C-196', patient: 'Meenal Dutta', look: 3, insurer: 'kadambari', policy: pol('KDB-19870', 500000, 7000, 20), treat: 'Knee replacement', room: P[0], rate: P[1], days: 4, estimate: 210000, createdAt: T(-2, 8), care: [[X, 74000], ['Implant', 69000], [M, 12000, 'care', 1], [G, 2400, 'nopay', 1]] }, begin(T(-2, 8))),
    run(ravi, [...begin(T(-2, 9)), ...finish(blank(ravi), T(0, 7, 30))]),
    run({ id: 'C-186', patient: 'Kiran Lobo', look: 1, insurer: 'tarangini', policy: pol('TRG-51466', 300000, 5000), treat: 'Gallbladder operation', room: S[0], rate: S[1], days: 3, estimate: 99000, createdAt: T(-3, 10), out: [13], care: [[X, 54000], [M, 16000, 'care', 1], [L, 8000, 'care', 1], [G, 1500, 'nopay', 1]] }, begin(T(-3, 10))),
  ]
  const older = [
    past('C-194', 'Pooja Menon', 3, 'kadambari', pol('KDB-19552', 300000, 5000), 'Gallbladder operation', [...S, 2], 95000, -3, [[X, 53000], [M, 17000], [L, 9500, 'care', 1], [G, 1600, 'nopay', 1]]),
    past('C-193', 'Nilesh Patkar', 1, 'suvridhi', pol('SVR-81276', 250000, 5000), 'Fever care', [...G1, 3], 60000, -4, [[M, 24000], [L, 14800, 'care', 1], ['Doctor visits', 8000, 'care', 1], [G, 900, 'nopay', 1]]),
    past('C-192', 'Rukmini Pillai', 5, 'tarangini', pol('TRG-49937', 400000, 5000, 10), 'Knee replacement', [...S, 4], 185000, -13, [[X, 81000], ['Implant', 62000], [M, 14000, 'care', 1], [L, 7000, 'care', 1], [G, 2800, 'nopay', 1]]),
    past('C-191', "Samuel D'Costa", 0, 'aarohan', pol('ARH-42201', 200000, 5000), 'Fever care', [...S, 5], 70000, -12, [[M, 26000, 'care', 1], [L, 11000, 'care', 1], ['Doctor visits', 7500, 'care', 2], [G, 1100, 'nopay', 2]], { cut: { cause: 'stay', amount: 9000, paper: 'Daily doctor notes', text: 'The last two days of stay were not needed.' } }, [win(T(-1, 12), 'Daily doctor notes')]),
    past('C-190', 'Geeta Bisht', 5, 'suvridhi', pol('SVR-79408', 300000, 5000), 'Fracture repair', [...S, 2], 118000, -14, [[X, 43000], ['Implant', 38000], [M, 13500], [L, 6200], [G, 1300, 'nopay']], { final: { mins: 170, deny: { cause: 'paper', paper: 'Implant invoice', text: 'The implant invoice from the supplier was not received.' } } }),
    past('C-189', 'Yusuf Qureshi', 2, 'suvridhi', pol('SVR-76630', 350000, 5000), 'Heart stent', [...S, 3], 192000, -45, [[X, 79000], ['Implant', 71000], [M, 18000, 'care', 1], [L, 9400, 'care', 1], [G, 2200, 'nopay', 1]], { payDays: 75, cut: null }),
    past('C-188', 'Anil Thakur', 4, 'kadambari', pol('KDB-19013', 250000, 5000, 10), 'Appendix operation', [...S, 3], 64000, -15, [[X, 29000], [M, 9800], [L, 6400, 'care', 1], [G, 1250, 'nopay', 1]], { payDays: 16 }),
    past('C-187', 'Shalini Verma', 3, 'aarohan', pol('ARH-41870', 300000, 5000), 'Gallbladder operation', [...S, 2], 95000, -18, [[X, 51000], [M, 15500], [L, 8800], [G, 1500, 'nopay']]),
    past('C-185', 'Prakash Mohanty', 0, 'kadambari', pol('KDB-18655', 300000, 5000), 'Fracture repair', [...S, 2], 116000, -20, [[X, 47000], ['Implant', 36000], [M, 12800], [L, 5600], [G, 1400, 'nopay']], { final: { mins: 110, query: { after: 30, why: 'Itemised bill needed', paper: 'Itemised bill', text: 'Please send the bill with each medicine listed.' } } }, [[T(-18, 10, 20), 'reply', { text: 'The itemised bill is attached.', paper: true }]]),
    past('C-184', 'Zoya Mirza', 3, 'tarangini', pol('TRG-48820', 200000, 5000), 'Appendix operation', [...S, 3], 62000, -24, [[X, 30000], [M, 9600], [L, 7100, 'care', 1], [G, 1200, 'nopay', 1]], null, [win(T(-18, 12), 'Agreed rate list')]),
    past('C-183', 'Hemant Salvi', 1, 'aarohan', pol('ARH-40915', 250000, 6000), 'Fever care', [...S, 3], 58000, -27, [[M, 22500], [L, 12400, 'care', 1], ['Doctor visits', 6000, 'care', 1], [G, 850, 'nopay', 1]], { final: { mins: 95, query: { after: 30, why: 'Itemised bill needed', paper: 'Itemised bill', text: 'Please send the bill with each medicine listed.' } } }, [[T(-24, 11), 'reply', { text: 'The itemised bill is attached.', paper: true }]]),
    past('C-182', 'Lalita Joshi', 5, 'suvridhi', pol('SVR-74419', 300000, 5000), 'Gallbladder operation', [...S, 2], 97000, -31, [[X, 52500], [M, 16200], [L, 9100], [G, 1700, 'nopay']], { cut: { cause: 'nocover', amount: 4300, paper: 'Itemised bill', text: 'Medicines include supplements that the policy does not cover.' } }, [[T(-24, 12), 'accept', { why: 'The insurer is right' }]]),
    past('C-181', 'Tenzin Dorje', 1, 'kadambari', pol('KDB-18230', 200000, 5000), 'Fever care', [...S, 4], 66000, -34, [[M, 25800, 'care', 1], [L, 13900, 'care', 1], ['Doctor visits', 7600, 'care', 2], [G, 950, 'nopay', 2]], { preauth: { mins: 40, query: { after: 12, why: 'Past illness', paper: 'Old treatment papers', text: 'Please send papers on the earlier fever this year.' } } }, [[T(-34, 10, 10), 'reply', { text: 'The earlier papers are attached.', paper: true }]]),
    past('C-180', 'Mohan Reddy', 4, 'tarangini', pol('TRG-47655', 400000, 5000), 'Heart stent', [...S, 3], 195000, -38, [[X, 84000], ['Implant', 73000], [M, 17600, 'care', 1], [L, 6200, 'care', 1], [G, 2300, 'nopay', 1]], null, [[T(-31, 12), 'accept', { why: 'We cannot find the proof' }]]),
    past('C-179', 'Ritu Saxena', 3, 'aarohan', pol('ARH-40022', 250000, 5000, 10), 'Appendix operation', [...S, 3], 63000, -42, [[X, 29500], [M, 10200], [L, 6900, 'care', 1], [G, 1150, 'nopay', 1]]),
    past('C-178', 'Bharat Kulkarni', 0, 'kadambari', pol('KDB-17741', 350000, 5000), 'Knee replacement', [...S, 4], 182000, -50, [[X, 78000], ['Implant', 61000], [M, 15400, 'care', 1], [L, 6600, 'care', 2], [G, 2500, 'nopay', 2]], { preauth: { mins: 40, query: { after: 12, why: 'Past illness', paper: 'Old treatment papers', text: 'Please send papers on earlier treatment for the same knee.' } }, final: { mins: 110 } }, [[T(-50, 9, 58), 'reply', { text: 'Papers from the earlier treatment are attached.', paper: true }]]),
  ]
  return [...live, ...older].sort((a, b) => (a.id < b.id ? 1 : -1))
}

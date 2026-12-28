// Sample data. Every person, company and amount is invented.
// The book is built by playing past actions through the same rules the screens use, so it cannot disagree with itself.
import { change } from './logic.js'

const TEXT = {
  design: `You will lead design for our invoicing product, from first talks with customers to the finished screens. You will work with one product manager and four engineers.

In your first three months you will run two rounds of customer calls and redesign how people send a bill.

We want a rockstar with excellent communication skills. He will report to the head of design.`,
  front: `You will build the screens our customers use every day. We use React and we test what we ship.

You will review code for two other engineers and keep pages quick on low-cost phones.

This is a fast-paced team.`,
  success: `You will look after about 40 customers in retail. You will bring new ones on board, train their staff and talk to them before each renewal.

You will spend about half the week on calls. Pay is shown above.`,
}
const TEAM = {
  nisha: { name: 'Nisha Kapoor', job: 'Recruiter', look: 5, tone: 3 }, arjun: { name: 'Arjun Bhat', job: 'Head of design', look: 1, tone: 3 }, leela: { name: 'Leela Thomas', job: 'Product manager', look: 0, tone: 3 },
  farah: { name: 'Farah Qureshi', job: 'Engineering lead', look: 3, tone: 3 }, omkar: { name: 'Omkar Deshpande', job: 'Senior engineer', look: 2, tone: 3 }, vikram: { name: 'Vikram Anand', job: 'Head of customer success', look: 4, tone: 3 },
}
const BUSY = [['farah', '2026-12-28T15:00', 60, 'sprint planning'], ['omkar', '2026-12-28T15:00', 60, 'sprint planning'], ['arjun', '2026-12-28T11:00', 60, 'a design review'], ['nisha', '2026-12-28T16:30', 30, 'a hiring catch-up'], ['leela', '2026-12-28T12:00', 60, 'a customer call'], ['vikram', '2026-12-29T10:00', 90, 'a customer visit'],
  ['arjun', '2026-12-29T14:00', 60, 'a design review'], ['farah', '2026-12-29T11:00', 30, 'a team stand-up'], ['leela', '2026-12-30T10:30', 60, 'a roadmap meeting'], ['nisha', '2026-12-30T15:00', 60, 'a hiring catch-up'], ['omkar', '2026-12-31T10:00', 120, 'a release']].map(([who, start, mins, what]) => ({ who, start, mins, what }))
const sk = o => Object.entries(o).map(([name, weight]) => ({ name, weight }))
const UR = 'User research', DS = 'Design systems', PR = 'Prototyping', AC = 'Accessibility', ST = 'Stakeholders', RE = 'React', TE = 'Testing', PE = 'Performance', CR = 'Code review', RN = 'Renewals', ON = 'Onboarding', TR = 'Product training', UD = 'Usage data'
const REF = 'Referral', JOB = 'Job board', WEB = 'Careers page', OUT = 'We reached out', CAM = 'Campus event'

export function makeBook() {
  let b = { now: '2026-11-16T10:00', seq: 1, me: 'nisha', company: 'Saanjhiva Software', team: TEAM, busy: BUSY, roles: [], people: [], interviews: [], offers: [] }
  const act = (type, a) => { b = change[type](b, a)[0] }
  const at = (d, t = '11:00') => { const to = `2026-${d}T${t}`; if (to < b.now) throw new Error('Sample actions out of order at ' + to); b = { ...b, now: to } }
  const role = (title, team, place, openings, fillBy, pay, skills, text) => act('saveRole', { title, team, place, openings, fillBy, pay, skills: sk(skills), text })
  const add = (name, look, tone, r, source, portfolio, claims) => act('addPerson', { name, role: r, source, portfolio, claims, look, tone })
  const ask = (person, ...skills) => act('ask', { person, skills })
  const proof = (person, skill, kind, what) => act('addProof', { person, skill, kind, what })
  const book = (person, day, time, panel, mins = 45, place = 'Video call') => act('book', { person, start: `2026-${day}T${time}`, mins, with: panel, place })
  const card = (person, by, verdict, note, scores) => act('card', { id: b.interviews.filter(i => i.person === person).at(-1).id, by, verdict, note, scores })
  const offer = (person, pay, replyBy, starts) => act('offer', { person, pay, replyBy, starts })
  const D = 'senior-product-designer', F = 'frontend-engineer', C = 'customer-success-manager'

  role('Customer Success Manager', 'Customer success', 'Pune, office', 3, '2027-01-22', [9, 14], { [RN]: 3, [ON]: 3, [TR]: 2, [UD]: 2 }, TEXT.success)
  at('11-17'); add('Deepa Rathi', 0, 1, C, REF, false, [RN, ON, TR]); add('Gayatri Pillai', 3, 1, C, WEB, true, [RN, ON, TR, UD])
  at('11-19'); ask('deepa-rathi', RN, ON); ask('gayatri-pillai', RN)
  at('11-23'); proof('deepa-rathi', RN, 'reference', 'Her last manager, by phone'); proof('gayatri-pillai', RN, 'link', 'gayatri.example.com/renewal-plan'); add('Farhan Sheikh', 2, 1, C, OUT, true, [RN, ON, UD])
  at('11-24'); book('deepa-rathi', '11-26', '12:00', ['vikram', 'nisha']); ask('farhan-sheikh', RN, ON)
  at('11-26', '13:00'); card('deepa-rathi', 'vikram', 'yes', 'Showed her onboarding sheet and how she tracks each customer.', { [RN]: 4, [ON]: 4, [TR]: 3, [UD]: 1 }); card('deepa-rathi', 'nisha', 'yes', 'Clear and calm. Gave three real renewal stories.', { [RN]: 4, [ON]: 3 }); proof('deepa-rathi', ON, 'demo', 'Walked us through her onboarding sheet in the interview')
  at('11-27'); offer('deepa-rathi', 11, '2026-12-04', '2026-12-21'); proof('farhan-sheikh', RN, 'link', 'farhan.example.com/retail-renewals'); book('gayatri-pillai', '12-01', '11:00', ['vikram', 'nisha'])
  at('11-30', '10:00'); act('reply', { person: 'deepa-rathi', answer: 'accepted' }); book('farhan-sheikh', '12-03', '12:00', ['vikram', 'leela'])
  role('Senior Product Designer', 'Design', 'Bengaluru, two days in office', 1, '2027-01-15', [24, 34], { [UR]: 3, [DS]: 3, [PR]: 2, [AC]: 1, [ST]: 1 }, TEXT.design)
  at('12-01', '12:00'); card('gayatri-pillai', 'vikram', 'yes', 'Strong on renewals. Has run training for large teams.', { [RN]: 4, [ON]: 3, [TR]: 4 }); card('gayatri-pillai', 'nisha', 'yes', 'Asked good questions about how we support customers.', { [RN]: 3, [UD]: 2 })
  at('12-02'); add('Meera Nair', 0, 0, D, REF, true, [UR, DS, PR]); add('Tara Lobo', 5, 0, D, JOB, false, [UR, DS, PR, ST]); offer('gayatri-pillai', 11.5, '2026-12-09', '2027-01-04')
  at('12-03', '13:00'); ask('meera-nair', UR, DS); card('farhan-sheikh', 'vikram', 'yes', 'Read our usage sheet on the spot and found the weak account.', { [RN]: 3, [UD]: 4 }); card('farhan-sheikh', 'leela', 'yes', 'Explained a lost customer honestly, and what he changed.', { [RN]: 3, [ON]: 3, [UD]: 4 }); proof('farhan-sheikh', UD, 'demo', 'Read a usage sheet with us in the interview')
  at('12-04'); offer('farhan-sheikh', 12, '2026-12-11', '2026-12-28'); add('Neelam Tandon', 1 + 4, 1, C, JOB, false, [RN, ON])
  at('12-07', '10:00'); act('reply', { person: 'gayatri-pillai', answer: 'declined', reason: 'Pay was too low' }); add('Dev Malhotra', 1, 0, D, OUT, true, [DS, PR, AC]); proof('meera-nair', DS, 'link', 'meera.example.com/bill-kit'); ask('neelam-tandon', RN)
  role('Frontend Engineer', 'Engineering', 'Remote in India', 1, '2027-01-08', [18, 28], { [RE]: 3, [TE]: 2, [AC]: 2, [PE]: 2, [CR]: 1 }, TEXT.front)
  at('12-08'); act('reply', { person: 'farhan-sheikh', answer: 'accepted' }); add('Kabir Sethi', 2, 0, D, WEB, true, [UR, DS, PR, ST]); add('Ishaan Kulkarni', 4, 0, D, JOB, true, [UR, DS, ST]); add('Ritu Saxena', 5, 2, C, REF, true, [RN, ON, TR])
  at('12-09'); proof('meera-nair', UR, 'reference', 'Research lead at her last job, by email'); proof('dev-malhotra', DS, 'demo', 'Opened his component library on a call'); ask('dev-malhotra', PR, AC); add('Vihaan Joshi', 1, 2, F, REF, true, [RE, TE, AC, PE])
  at('12-10'); ask('tara-lobo', UR, DS); ask('ishaan-kulkarni', DS); proof('kabir-sethi', ST, 'reference', 'Product head at his last job, by phone'); ask('ritu-saxena', RN, ON); add('Manav Chawla', 2, 2, C, CAM, false, [ON, TR, UD])
  at('12-11'); proof('dev-malhotra', PR, 'link', 'dev-m.example.com/checkout-flow'); proof('dev-malhotra', AC, 'link', 'dev-m.example.com/screen-reader-fixes'); ask('vihaan-joshi', RE, TE); act('question', { person: 'dev-malhotra', skill: UR })
  at('12-14'); ask('manav-chawla', ON); proof('ishaan-kulkarni', DS, 'link', 'ishaank.example.com/tokens'); proof('ritu-saxena', RN, 'link', 'ritus.example.com/renewal-talks'); add('Sana Merchant', 3, 2, F, WEB, true, [RE, PE, CR]); add('Aditya Ghosh', 4, 2, F, JOB, false, [RE])
  at('12-15'); book('ritu-saxena', '12-17', '12:00', ['vikram', 'nisha']); book('neelam-tandon', '12-16', '11:00', ['vikram']); proof('manav-chawla', ON, 'reference', 'Placement head at his college, by email'); proof('vihaan-joshi', RE, 'link', 'vihaan.example.com/booking-app')
  at('12-16', '12:00'); card('neelam-tandon', 'vikram', 'no', 'Kind with people, but could not give a renewal example.', { [RN]: 1, [ON]: 2 }); add('Ananya Rao', 3, 0, D, JOB, false, [UR, DS, PR, AC, ST]); ask('aditya-ghosh', RE)
  at('12-17', '13:00'); card('ritu-saxena', 'vikram', 'yes', 'Ran a training for us live and checked that we understood.', { [RN]: 3, [ON]: 3, [TR]: 4 }); card('ritu-saxena', 'nisha', 'yes', 'Showed how she handled two hard renewal calls.', { [RN]: 4, [TR]: 3 }); proof('ritu-saxena', TR, 'demo', 'Trained our panel for ten minutes'); act('aside', { person: 'neelam-tandon', reason: 'skill' }); act('told', { person: 'neelam-tandon' })
  at('12-18'); book('meera-nair', '12-22', '11:00', ['arjun', 'leela']); book('manav-chawla', '12-22', '14:00', ['vikram', 'nisha']); proof('kabir-sethi', UR, 'link', 'kabir.example.com/field-notes'); proof('kabir-sethi', PR, 'link', 'kabir.example.com/prototypes'); act('aside', { person: 'tara-lobo', reason: 'withdrew' }); act('told', { person: 'tara-lobo' })
  at('12-21', '10:00'); act('joined', { person: 'deepa-rathi' }); offer('ritu-saxena', 13, '2026-12-29', '2027-01-18'); add('Zoya Ansari', 5, 3, D, OUT, true, [UR, PR, ST]); ask('zoya-ansari', UR); add('Samir Khanna', 1, 1, C, JOB, false, [RN, ON, TR, UD]); book('ishaan-kulkarni', '12-24', '11:00', ['arjun', 'leela']); add('Harsh Goel', 2, 3, F, CAM, false, [RE, TE])
  at('12-22', '15:00'); card('meera-nair', 'arjun', 'yes', 'Built a small prototype with us and changed it when we pushed back.', { [UR]: 3, [DS]: 3, [PR]: 4, [AC]: 1 }); card('meera-nair', 'leela', 'unsure', 'Good research story. I did not hear how she handles a stakeholder who says no.', { [UR]: 4, [DS]: 1, [PR]: 3, [ST]: 2 }); proof('meera-nair', PR, 'demo', 'Built a prototype with the panel'); card('manav-chawla', 'vikram', 'unsure', 'Warm and quick to learn. Little time with renewals.', { [RN]: 1, [ON]: 3, [TR]: 3 }); card('manav-chawla', 'nisha', 'yes', 'Prepared well and asked what our customers find hard.', { [ON]: 3, [TR]: 3, [UD]: 2 }); ask('kabir-sethi', DS); add('Pranav Iyer', 4, 1, F, JOB, false, [RE, TE, AC, PE, CR])
  act('note', { person: 'meera-nair', text: 'Has another offer. She needs an answer by 31 Dec.' })
  at('12-23'); act('aside', { person: 'aditya-ghosh', reason: 'skill' }); ask('sana-merchant', RE, PE); add('Lakshmi Menon', 0, 2, F, CAM, false, [RE, AC]); book('vihaan-joshi', '12-28', '11:30', ['farah', 'nisha']); ask('harsh-goel', TE)
  at('12-24', '12:00'); card('ishaan-kulkarni', 'arjun', 'unsure', 'Careful with tokens. Said little about how he learns from users.', { [UR]: 1, [DS]: 3, [ST]: 3 }); proof('zoya-ansari', UR, 'link', 'zoya.example.com/clinic-study'); proof('sana-merchant', RE, 'link', 'sana-m.example.com/ledger-table'); act('ask', { person: 'sana-merchant', skills: [PE] }); book('dev-malhotra', '12-28', '14:00', ['arjun', 'leela']); book('sana-merchant', '12-30', '11:00', ['farah', 'omkar']); add('Nikita Bose', 5, 1, F, JOB, false, [RE, PE]); ask('nikita-bose', RE); add('Rohan Vaidya', 1, 1, D, JOB, false, [DS, PR]); proof('harsh-goel', TE, 'link', 'harsh-g.example.com/test-notes')
  act('book', { person: 'harsh-goel', start: '2026-12-28T16:00', mins: 45, with: ['farah', 'omkar'], place: 'Video call' })
  at('12-28', '10:30')
  return b
}

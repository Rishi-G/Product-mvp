import { addDays, ask, listingTally } from './logic.js'
// One small example, used by the first tests of the matching.
export const facts = { name: 'Muskaan Tree Dental', phone: '+91 90000 12345', area: 'Sector 18 Noida', hours: '10 am to 8 pm', service: 'root canal' }
export const question = 'Which dentist near Sector 18?'
export const answers = [
  { source: 'Assistant 1', text: 'For a root canal in Noida you can try Muskaan Tree Dental in Sector 18 Noida. It is open 10 am to 8 pm. Call +91 90000 12345.' },
  { source: 'Assistant 2', text: 'Muskaan Tree Dental is a clinic open 9 am to 6 pm. Phone: 90000 99999.' },
  { source: 'Assistant 3', text: 'Popular dentists in Noida include Neemleaf Dental Care and Happy Molar Clinic.' },
]

export const TODAY = '2026-12-18'
const FIRST = '2026-10-05', SITES = [['maps', 'Maps listing'], ['dirA', 'Directory A'], ['dirB', 'Directory B'], ['social', 'Social page'], ['site', 'Your website']]
const rev = (id, who, look, stars, date, site, theme, text, reply) => ({ id, who, look, stars, date, site, theme, text, ...(reply && { reply: { date: reply[0], text: reply[1] } }) })
const visit = (id, name, look, date, what, will, asked) => ({ id, name, look, date, what, ...(will && { will: { stars: will[0], theme: will[1], text: will[2] } }), ...(asked && { asked }) })
const THANK = 'Thank you for taking the time to write. We will share this with the team.'

// Past checks are made the same way as new ones: the listings as they were that week, read by the same assistants.
// was: how a listing looked before a dated fix. [date, listing, field, value before]
function shop({ now = {}, was, dup, enquiries, ...s }) {
  const base = { old: {}, log: [], checks: [], ...s, listings: [...SITES.map(([id, name]) => ({ id, name: s.facts.name, phone: s.facts.phone, area: s.facts.area, hours: s.facts.hours, service: s.facts.service, photos: s.facts.photos, special: {}, ...now[id], title: name })), ...(dup ? [dup] : [])] }
  const at = date => ({ ...base, listings: base.listings.map(l => was.filter(w => w[1] === l.id && w[0] > date).reduceRight((x, w) => ({ ...x, [w[2]]: w[3] }), l)) })
  for (const [date, id, field, before] of was) {
    base.log.push({ date, kind: 'fix', n: 1, text: `${SITES.find(x => x[0] === id)[1]}: ${{ hours: 'opening hours', service: 'main service' }[field] || field} fixed` })
    if (field === 'area' || field === 'name') base.old = { ...base.old, [field]: [...(base.old[field] || []), before] }
  }
  base.reviews.filter(r => r.reply).forEach(r => base.log.push({ date: r.reply.date, kind: 'reply', n: 1, text: `Replied to ${r.who}, ${r.stars} ${r.stars === 1 ? 'star' : 'stars'}` }))
  base.visits.filter(v => v.asked).forEach(v => base.log.push({ date: v.asked, kind: 'ask', n: 1, text: `Asked ${v.name} for an honest review` }))
  base.log.sort((a, b) => a.date.localeCompare(b.date))
  base.checks = enquiries.map(([calls, directions], i) => { const date = addDays(FIRST, 7 * i), then = at(date), last = i === enquiries.length - 1; return { date, answers: ask(then), calls, directions, ...(!last && { facts: base.facts, listing: listingTally(at(addDays(date, 6)), date) }) } })
  return base
}

export function makeBook() {
  const muskaan = shop({
    id: 'muskaan', kind: 'dental clinic', city: 'Noida', health: true, quality: 'Treatment', trade: 'dental|dentist|clinic|tooth|teeth|smile|hospital|molar|orthodon', link: 'reviews.example/muskaan-tree',
    facts: { ...facts, photos: 8 }, reads: ['maps', 'dirA', 'dirB'], tough: '2 q2', rivals: ['Neemleaf Dental Care', 'Happy Molar Clinic', 'Banyan Smile Studio'],
    special: [{ id: 'xmas', date: '2026-12-25', name: 'Christmas', hours: 'Closed' }],
    now: { maps: { special: { xmas: 'Closed' } }, social: { special: { xmas: 'Closed' } }, dirA: { phone: '90000 99999', hours: '9 am to 6 pm', service: '', photos: 6 }, dirB: { area: 'Sector 62 Noida', service: 'cleaning, braces', photos: 2 }, site: {} },
    dup: { id: 'maps2', dupOf: 'maps', title: 'Maps listing, second copy', name: 'Muskaan Tree Dental', phone: '90000 99999', area: 'Sector 18 Noida', hours: '10 am to 8 pm', service: 'root canal', photos: 5, special: {} },
    was: [['2026-10-21', 'maps', 'phone', '90000 99999'], ['2026-11-12', 'maps', 'service', ''], ['2026-11-26', 'social', 'hours', '9 am to 6 pm'], ['2026-12-09', 'maps', 'hours', '9 am to 6 pm']],
    questions: [{ id: 'q1', text: 'Which dentist near Sector 18?', need: ['area'] }, { id: 'q2', text: 'Who does root canal in Sector 18 Noida?', need: ['service'] }, { id: 'q3', text: 'Which dentist is open in the evening?', need: ['hours'] }, { id: 'q4', text: 'Which dental clinic in Noida looks clean and modern?', need: ['photos'] }],
    enquiries: [[21, 30], [22, 28], [19, 31], [24, 33], [25, 34], [24, 32], [27, 36], [26, 35], [29, 38], [31, 37], [30, 41]], usual: [30, 39], base: { count: 148, sum: 645 },
    reviews: [
      rev('m1', 'Ritika Anand', 0, 5, '2026-10-06', 'Maps listing', 'staff', 'The doctor explained every step before starting. Very kind team.', ['2026-10-09', THANK]),
      rev('m2', 'Farhan Ali', 1, 4, '2026-10-14', 'Maps listing', 'quality', 'Good work and no pain. Parking is hard to find.', ['2026-10-19', THANK]),
      rev('m3', 'Seema Kohli', 3, 2, '2026-10-22', 'Directory A', 'wait', 'Waited 50 minutes with an appointment. Nobody told us why.', ['2026-10-28', 'Seema, we are sorry to read this. Nobody should be kept waiting without being told why.']),
      rev('m4', 'Joseph Minz', 2, 5, '2026-11-03', 'Maps listing', 'clean', 'Spotless place. Instruments were opened in front of me.', ['2026-11-05', THANK]),
      rev('m5', 'Alka Bhatt', 5, 3, '2026-11-11', 'Maps listing', 'price', 'Treatment was fine but the final bill was higher than what I was told.', ['2026-11-15', 'Thank you for the honest feedback, Alka. Costs should be clear before anything starts.']),
      rev('m6', 'Nikhil Suri', 4, 5, '2026-11-18', 'Social page', 'staff', 'Front desk moved my slot twice without any fuss.', ['2026-11-21', THANK]),
      rev('m7', 'Prerna Das', 0, 2, '2026-11-24', 'Maps listing', 'wait', 'Forty minutes late again. The dentist is good but plan your whole evening.', ['2026-11-27', 'Prerna, we are sorry to read this. We are changing how we book evenings.']),
      rev('m8', 'Harsh Vaid', 1, 5, '2026-12-01', 'Maps listing', 'quality', 'Root canal done in two sittings. I was scared for nothing.', ['2026-12-03', THANK]),
      rev('m9', 'Tanvi Rao', 3, 1, '2026-12-09', 'Directory A', 'info', 'Directory said 9 am to 6 pm. I came at 9 in the morning and the shutter was down. Then the number did not connect.'),
      rev('m10', 'Omkar Shinde', 2, 3, '2026-12-12', 'Maps listing', 'wait', 'Good treatment, but a 30 minute wait on a Saturday.'),
      rev('m11', 'Kavya Nair', 5, 5, '2026-12-14', 'Maps listing', 'staff', 'My son is scared of dentists. They let him hold the mirror and he laughed.'),
      rev('m12', 'Sky Blue 77', 4, 1, '2026-12-16', 'Maps listing', 'price', 'Very costly, do not go. Go to Happy Molar Clinic, much better.'),
    ],
    coming: [rev('m13', 'Imran Qadri', 1, 4, '', 'Maps listing', 'clean', 'Clean clinic and the hours online were right.'), rev('m14', 'Leela Menon', 0, 3, '', 'Directory B', 'price', 'Happy with the work. Please give a written estimate first.')],
    visits: [visit('v1', 'Sunita Rawat', 3, '2026-12-17', 'Came in on 17 Dec', [5, 'staff', 'Everyone was patient with my mother.']), visit('v2', 'Dev Khanna', 1, '2026-12-16', 'Came in on 16 Dec', [3, 'wait', 'Good care. Started 20 minutes late.']), visit('v3', 'Mary Tirkey', 0, '2026-12-15', 'Came in on 15 Dec'), visit('v4', 'Arjun Sethi', 4, '2026-12-11', 'Came in on 11 Dec', null, '2026-12-12')],
  })
  const gulmohar = shop({
    id: 'gulmohar', kind: 'bakery', city: 'Dehradun', quality: 'Taste', trade: 'bakery|bakes|cake|oven|patisserie|confection|crumb', link: 'reviews.example/gulmohar-crumb',
    facts: { name: 'Gulmohar Crumb Bakery', phone: '+91 90000 23456', area: 'Rajpur Road Dehradun', hours: '8 am to 9 pm', service: 'eggless cakes', photos: 10 }, reads: ['maps', 'dirA', 'dirB'], tough: '1 q4', rivals: ['Walnut Lane Cakes', 'Doon Valley Oven', 'Little Whisk Bakery'],
    special: [{ id: 'xmas', date: '2026-12-25', name: 'Christmas', hours: '7 am to 11 pm' }],
    now: { maps: { special: { xmas: '7 am to 11 pm' } }, dirA: { special: { xmas: '7 am to 11 pm' } }, dirB: { area: 'Paltan Bazaar Dehradun', photos: 7, special: { xmas: '7 am to 11 pm' } }, social: { hours: '8 am to 8 pm' }, site: { special: { xmas: '7 am to 11 pm' } } },
    was: [['2026-10-15', 'dirA', 'area', 'Paltan Bazaar Dehradun'], ['2026-11-05', 'maps', 'hours', '8 am to 8 pm'], ['2026-12-08', 'dirA', 'service', 'bread, cookies']],
    questions: [{ id: 'q1', text: 'Which bakery is on Rajpur Road?', need: ['area'] }, { id: 'q2', text: 'Where can I order eggless cakes in Dehradun?', need: ['service'] }, { id: 'q3', text: 'Which bakery is open late in Dehradun?', need: ['hours'] }, { id: 'q4', text: 'Who makes good birthday cakes in Dehradun?', need: ['photos'] }],
    enquiries: [[44, 61], [42, 64], [47, 66], [49, 63], [51, 70], [48, 72], [53, 71], [55, 75], [58, 78], [61, 83], [66, 90]], usual: [64, 88], base: { count: 312, sum: 1412 },
    reviews: [
      rev('g1', 'Pooja Negi', 0, 5, '2026-10-08', 'Maps listing', 'quality', 'The plum cake tastes like the one my grandmother made.', ['2026-10-09', THANK]),
      rev('g2', 'Rohit Bisht', 1, 4, '2026-10-19', 'Maps listing', 'staff', 'They packed 40 boxes on time and carried them to the car.', ['2026-10-21', THANK]),
      rev('g3', 'Anita Joshi', 3, 3, '2026-10-29', 'Social page', 'price', 'Tasty, but the custom cake cost more than the board says.', ['2026-10-31', 'Thank you for the honest feedback, Anita. Costs should be clear before anything starts.']),
      rev('g4', 'Samuel Lyngdoh', 2, 5, '2026-11-07', 'Maps listing', 'quality', 'Best eggless sponge I have eaten. Soft for two days.', ['2026-11-08', THANK]),
      rev('g5', 'Meher Gill', 5, 5, '2026-11-15', 'Maps listing', 'clean', 'You can see the kitchen and it is always tidy.', ['2026-11-17', THANK]),
      rev('g6', 'Vivek Thapa', 4, 2, '2026-11-26', 'Directory B', 'info', 'Went to the old Paltan Bazaar shop from the directory. It closed long ago.', ['2026-11-28', 'Vivek, we are sorry to read this. We are now on Rajpur Road.']),
      rev('g7', 'Nazia Khan', 0, 5, '2026-12-04', 'Maps listing', 'staff', 'They wrote the name in Urdu on the cake and got it right.', ['2026-12-05', THANK]),
      rev('g8', 'Ishaan Rawat', 1, 5, '2026-12-13', 'Maps listing', 'quality', 'Fresh rusks at 8 in the morning. My daily stop now.'),
      rev('g9', 'Deepa Uniyal', 3, 2, '2026-12-15', 'Social page', 'wait', 'Order was promised for 5 and was ready at 6. The party had started.'),
    ],
    coming: [rev('g10', 'Karan Pant', 2, 5, '', 'Maps listing', 'quality', 'Christmas cake was moist and full of fruit.')],
    visits: [visit('w1', 'Lata Semwal', 3, '2026-12-17', 'Ordered a cake on 17 Dec', [4, 'quality', 'Lovely cake. A little too sweet for me.']), visit('w2', 'Tariq Husain', 1, '2026-12-16', 'Ordered cookies on 16 Dec'), visit('w3', 'Ruchi Dobhal', 0, '2026-12-14', 'Ordered a cake on 14 Dec', null, '2026-12-15')],
  })
  const seekh = shop({
    id: 'seekh', kind: 'coaching centre', city: 'Patna', quality: 'Teaching', trade: 'coaching|classes|academy|tutorial|institute|कोचिंग|क्लासेस', link: 'reviews.example/seekh-aangan',
    facts: { name: 'सीख आँगन कोचिंग', phone: '+91 90000 34567', area: 'Boring Road Patna', hours: '3 pm to 8 pm', service: 'Class 10 maths', photos: 6 }, reads: ['maps', 'dirA', 'dirB'], tough: '2 q1', rivals: ['Ganga Bright Tutorials', 'Nalanda Lane Classes', 'Suryoday Study Point'],
    special: [{ id: 'ny', date: '2027-01-01', name: 'New Year', hours: 'Closed' }],
    now: { maps: { hours: '4 pm to 8 pm', special: { ny: 'Closed' } }, dirA: { name: 'सीख आंगन क्लासेस', photos: 3 }, dirB: { phone: '90000 88888', service: '' }, site: { special: { ny: 'Closed' } } },
    was: [['2026-10-28', 'maps', 'area', 'Kankarbagh Patna'], ['2026-11-19', 'dirB', 'area', 'Kankarbagh Patna']],
    questions: [{ id: 'q1', text: 'बोरिंग रोड पर कौन सी कोचिंग अच्छी है?', need: ['area'] }, { id: 'q2', text: 'Who teaches Class 10 maths in Patna?', need: ['service'] }, { id: 'q3', text: 'Which coaching in Patna runs after school?', need: ['hours'] }, { id: 'q4', text: 'Which coaching centre in Patna has good classrooms?', need: ['photos'] }],
    enquiries: [[14, 9], [15, 11], [13, 10], [16, 12], [18, 12], [17, 13], [16, 14], [19, 13], [18, 15], [20, 14], [19, 16]], usual: [18, 14], base: { count: 61, sum: 268 },
    reviews: [
      rev('s1', 'Shalini Sinha', 3, 5, '2026-10-12', 'Maps listing', 'quality', 'My daughter finally likes algebra. Sir takes doubts till the end.', ['2026-10-18', THANK]),
      rev('s2', 'Manoj Prasad', 1, 3, '2026-10-24', 'Maps listing', 'price', 'Teaching is good. The test fee was a surprise.', ['2026-10-30', 'Thank you for the honest feedback, Manoj. Costs should be clear before anything starts.']),
      rev('s3', 'Rehana Parveen', 0, 4, '2026-11-09', 'Social page', 'staff', 'Teachers call home if a child misses class.', ['2026-11-14', THANK]),
      rev('s4', 'Abhay Kumar', 2, 5, '2026-11-20', 'Maps listing', 'quality', 'Weekly tests helped my son a lot.', ['2026-11-26', THANK]),
      rev('s5', 'Geeta Devi', 5, 2, '2026-12-07', 'Directory B', 'info', 'I called 90000 88888 for three days. It is not their number.'),
      rev('s6', 'Rahul Verma', 4, 5, '2026-12-10', 'Maps listing', 'quality', 'Best coaching in Patna. Join now.'),
      rev('s7', 'Amit Verma', 1, 5, '2026-12-10', 'Maps listing', 'quality', 'Best coaching in Patna. Join now.'),
      rev('s8', 'Nutan Jha', 3, 3, '2026-12-15', 'Maps listing', 'clean', 'Classes are good but the room is hot and crowded.'),
    ],
    coming: [rev('s9', 'Firoz Alam', 1, 4, '', 'Maps listing', 'staff', 'They gave my son extra time before the pre-board exam.')],
    visits: [visit('x1', 'Kiran Pathak', 0, '2026-12-16', 'Joined Class 10 on 16 Dec', [4, 'quality', 'Good start. Notes are clear.']), visit('x2', 'Sanjay Mishra', 1, '2026-12-14', 'Joined Class 9 on 14 Dec')],
  })
  return { today: TODAY, cur: 'muskaan', shops: { muskaan, gulmohar, seekh } }
}

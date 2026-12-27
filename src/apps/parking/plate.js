// Indian number plates: tidy, check, repair and compare. No state here.
const STATES = 'AN AP AR AS BR CG CH DD DL GA GJ HP HR JH JK KA KL LA LD MH ML MN MP MZ NL OD OR PB PY RJ SK TG TN TR TS UA UK UP WB'.split(' ')
const THIS_YEAR = 26

export const tidy = p => (p || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
export function platePieces(p) {
  const t = tidy(p)
  const bh = t.match(/^(\d{2})(BH)(\d{4})([A-Z]{1,2})$/), std = t.match(/^([A-Z]{2})(\d{1,2})([A-Z]{0,3})(\d{1,4})$/)
  return bh ? { kind: 'bh', parts: bh.slice(1) } : std ? { kind: 'state', parts: std.slice(1) } : null
}
// Returns a message for the person, or '' when the plate is fine.
export function plateProblem(p) {
  const t = tidy(p), x = platePieces(t)
  if (!t) return 'Type the number plate.'
  if (!x) return /BH/.test(t) && /^\d/.test(t) ? 'A BH plate looks like 24 BH 4417 CD: year, BH, four digits, one or two letters.' : 'A plate looks like DL 03 CK 4821, or 24 BH 4417 CD.'
  if (x.kind === 'bh') {
    const y = Number(x.parts[0])
    if (y < 21 || y > THIS_YEAR) return `BH plates start with a year from 21 to ${THIS_YEAR}.`
    if (/[IO]/.test(x.parts[3])) return 'BH plates never end with I or O. Check for 1 or 0.'
    return ''
  }
  if (!STATES.includes(x.parts[0])) return `${x.parts[0]} is not an Indian state code. DL, UP and HR are examples.`
  if (Number(x.parts[1]) === 0) return 'The district number cannot be zero.'
  if (Number(x.parts[3]) === 0) return 'The last four digits cannot all be zero.'
  return ''
}
export const showPlate = p => { const x = platePieces(p); return x ? x.parts.filter(Boolean).join('\u00a0') : p || 'No plate' }

// Characters a camera mixes up. Used to repair a read by position, and to search.
const DIGIT = { O: '0', Q: '0', D: '0', B: '8', I: '1', L: '1', S: '5', Z: '2', G: '6', A: '4' }
const LETTER = { 0: 'D', 8: 'B', 1: 'L', 5: 'S', 2: 'Z', 6: 'G', 4: 'A' }
export const fold = p => tidy(p).replace(/[OQD]/g, '0').replace(/B/g, '8').replace(/[IL]/g, '1').replace(/S/g, '5').replace(/Z/g, '2').replace(/G/g, '6')
const SHAPES = ['LLNNLNNNN', 'LLNLLNNNN', 'LLNNLLNNNN', 'LLNLLLNNNN', 'LLNNLLLNNNN', 'NNLLNNNNL', 'NNLLNNNNLL']
export function repair(raw) {
  if (!raw || raw.includes('?')) return null
  const t = tidy(raw), tries = SHAPES.filter(s => s.length === t.length).map(s => {
    let changes = 0
    const out = [...t].map((c, i) => {
      const digit = /\d/.test(c), want = s[i] === 'N'
      if (digit === want) return c
      changes++
      return (want ? DIGIT[c] : LETTER[c]) || '?'
    }).join('')
    return { out, changes }
  }).filter(x => !x.out.includes('?') && !plateProblem(x.out)).sort((a, b) => a.changes - b.changes)
  return tries.length && tries[0].changes > 0 && tries[0].changes <= 3 ? tries[0].out : null
}
// How far a read is from a real plate. An unread character costs little, a known mix-up half, anything else one.
export function distance(raw, plate) {
  const a = (raw || '').toUpperCase().replace(/[^A-Z0-9?]/g, ''), b = tidy(plate)
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) {
      const x = a[i - 1], y = b[j - 1], cost = x === y ? 0 : x === '?' ? 0.25 : fold(x) === fold(y) ? 0.5 : 1
      next[j] = Math.min(row[j - 1] + cost, row[j] + 1, next[j - 1] + 1)
    }
    row = next
  }
  return row[b.length]
}
// What the simulated camera makes of a real plate.
export function spoil(plate, how) {
  if (how === 'none') return { raw: null, weak: [], conf: 0 }
  if (how === 'dirty') { const weak = [plate.length - 5, plate.length - 3]; return { raw: [...plate].map((c, i) => weak.includes(i) ? '?' : c).join(''), weak, conf: 58 } }
  if (how === 'confused') {
    const swap = { 0: 'O', O: '0', 8: 'B', B: '8' }, more = { 5: 'S', S: '5', 1: 'I', 6: 'G', G: '6', 2: 'Z', 4: 'A', A: '4', D: '0' }
    const at = m => [...plate].map((c, i) => i > 1 && m[c] ? i : -1).filter(i => i >= 0)
    const weak = [...new Set([...at(swap), ...at(more)])].slice(0, 2).sort((a, b) => a - b)
    return { raw: [...plate].map((c, i) => weak.includes(i) ? swap[c] || more[c] : c).join(''), weak, conf: 74 }
  }
  return { raw: plate, weak: [], conf: 94 + [...plate].reduce((n, c) => n + c.charCodeAt(0), 0) % 6 }
}

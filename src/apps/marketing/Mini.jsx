// Three made-up assistants. Shapes and colours are our own and copy no real product.
const BODY = [
  <><path d="M10 52V34C10 18 20 9 32 9s22 9 22 25v18q0 4-4 4H14q-4 0-4-4z" fill="#f7a823" /><path d="M20 9q2-6 8-5" stroke="#f7a823" strokeWidth="4" fill="none" strokeLinecap="round" /></>,
  <><path d="M23 14L17 5M41 14l6-9" stroke="#3f6fe8" strokeWidth="4" strokeLinecap="round" /><rect x="7" y="13" width="50" height="40" rx="11" fill="#3f6fe8" /><rect x="13" y="19" width="38" height="28" rx="7" fill="#dfe8ff" /><path d="M19 53v5M45 53v5" stroke="#3f6fe8" strokeWidth="5" strokeLinecap="round" /></>,
  <><path d="M32 5l23 13q3 2 3 5v18q0 3-3 5L32 59 9 46q-3-2-3-5V23q0-3 3-5z" fill="#8450d8" strokeLinejoin="round" /><circle cx="32" cy="28" r="12" fill="#fff" /></>,
]
const EYES = [<><circle cx="24" cy="32" r="3.2" /><circle cx="40" cy="32" r="3.2" /></>, <><rect x="21" y="26" width="5" height="8" rx="2.5" /><rect x="38" y="26" width="5" height="8" rx="2.5" /></>, <circle cx="33" cy="29" r="5.5" />]
const MOUTH = { good: 'q7 6 14 0', wrong: 'q3.500-5 7 0t7 0', out: 'h14' }
export function Bot({ kind = 0, mood = 'good', size = 56 }) {
  const y = [43, 40, 47][kind % 3]
  return <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="bot">{BODY[kind % 3]}<g fill="#2b0a1e">{EYES[kind % 3]}</g><path d={`M25 ${y}${MOUTH[mood]}`} fill="none" stroke={kind % 3 === 2 ? '#fff' : '#2b0a1e'} strokeWidth="2.6" strokeLinecap="round" /></svg>
}
export default () => <svg className="mini" viewBox="0 0 320 170" aria-hidden="true">
  <path d="M150 4h140q18 0 18 18v32q0 4-4 4H150q-18 0-18-18V22q0-18 18-18z" fill="#c2185b" />
  <text x="150" y="37" fontSize="17" fontWeight="600" fill="#fff">Which dentist?</text>
  <path d="M92 76h210q18 0 18 18v80H74V94q0-18 18-18z" fill="#fff" />
  <text x="94" y="108" fontSize="18" fontWeight="600" fill="#a3123f" textDecoration="line-through">90000 99999</text>
  <rect x="94" y="120" width="142" height="34" rx="9" fill="#4a1033" /><text x="106" y="143" fontSize="18" fontWeight="650" fill="#fff">90000 12345</text>
  <circle cx="274" cy="136" r="19" fill="#157347" /><path d="M265 137l6 6 12-13" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
  <g transform="translate(4 100) scale(1.02)"><Bot kind={1} mood="wrong" size={64} /></g>
</svg>

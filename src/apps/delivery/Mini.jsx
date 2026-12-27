// The agents, drawn. Each has its own head and colour, and its face follows its state.
const HEAD = {
  'Refund agent': ['#6a3df0', <><path d="M40 12V7" stroke="#2a176f" strokeWidth="3" /><circle cx="40" cy="6" r="6" fill="#ffd76a" /><circle cx="40" cy="6" r="2.600" fill="#2a176f" /><circle cx="40" cy="30" r="20" fill="#6a3df0" /><rect x="25" y="22" width="30" height="17" rx="8.500" fill="#fff" /></>],
  'Meeting notes agent': ['#1f74d4', <><rect x="20" y="12" width="40" height="34" rx="8" fill="#1f74d4" /><path d="M17 30V25C17 1 63 1 63 25v5" fill="none" stroke="#2a176f" strokeWidth="4" /><rect x="11" y="23" width="10" height="17" rx="5" fill="#2a176f" /><rect x="59" y="23" width="10" height="17" rx="5" fill="#2a176f" /><rect x="25" y="19" width="30" height="21" rx="5" fill="#fff" /></>],
  'Ticket routing agent': ['#d14b93', <><path d="M40 16V3" stroke="#2a176f" strokeWidth="3" /><path d="M42 2h13l5 4-5 4H42zM38 7H27l-4 3.500 4 3.500h11z" fill="#2a176f" /><path d="M12 27q0-11 11-11h34q11 0 11 11v8q0 11-11 11H23q-11 0-11-11z" fill="#d14b93" /><rect x="19" y="21" width="42" height="18" rx="9" fill="#fff" /></>],
  'Report helper': ['#1b8794', <><path d="M27 12h6V6h-6zM37 12h6V1h-6zM47 12h6V4h-6z" fill="#2a176f" /><path d="M24 11h32q3 0 3 3v28q0 5-5 5H26q-5 0-5-5V14q0-3 3-3z" fill="#1b8794" /><circle cx="31" cy="26" r="8.500" fill="#fff" /><circle cx="49" cy="26" r="8.500" fill="#fff" /><path d="M39 26h2" stroke="#fff" strokeWidth="3" /></>],
}
const EYE = { 'Report helper': [31, 49, 26, 40.5, '#fff'] }
export function Robot({ id, state }) {
  const [color, head] = HEAD[id], [l, r, y, m, ink] = EYE[id] || [33, 47, 28, 35, '#2a176f']
  const mouth = state === 'Go' ? `M35.500 ${m - 1}q4.500 4 9 0` : state === 'Stop' ? `M35.500 ${m + 1}q4.500-4 9 0` : `M36 ${m}h8`
  return <><rect x="24" y="72" width="11" height="12" rx="3" fill="#2a176f" /><rect x="45" y="72" width="11" height="12" rx="3" fill="#2a176f" />
    <path d="M20 54Q8 56 9 66M60 54q12 2 11 12" fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" /><rect x="18" y="47" width="44" height="29" rx="9" fill={color} />{head}
    <circle cx={l} cy={y} r="3" fill="#2a176f" /><circle cx={r} cy={y} r="3" fill="#2a176f" /><path d={mouth} fill="none" stroke={ink} strokeWidth="2.200" strokeLinecap="round" /></>
}
export const SIGN = { Go: ['#146c43', '#fff', 'M5 12.500l4.500 4.500L19 7.500'], 'Not yet': ['#ffc44d', '#3a2500', 'M9 6v12M15 6v12'], Stop: ['#bf1f33', '#fff', 'M7 7l10 10M17 7L7 17'] }
const Placard = ({ x, y, state }) => { const [bg, ink, d] = SIGN[state]; return <g transform={`translate(${x} ${y})`}><rect width="76" height="25" rx="6" fill={bg} /><g transform="translate(5 4.500) scale(.68)"><path d={d} stroke={ink} strokeWidth="3.600" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g><text x="24" y="17.500" fontSize="14" fontWeight="700" fill={ink}>{state}</text></g> }
export default () => <svg className="mini" viewBox="0 0 320 170" aria-hidden="true">
  <path d="M0 152h106v18H0z" fill="#b8a7fb" /><path d="M106 126h107v44H106z" fill="#8f74f3" /><path d="M213 98h107v72H213z" fill="#5a35d4" />
  <g transform="translate(9 63) scale(1.060)"><Robot id="Meeting notes agent" state="Go" /></g><Placard x={13} y={120} state="Go" />
  <g transform="translate(117 37) scale(1.060)"><Robot id="Refund agent" state="Not yet" /></g><Placard x={121} y={94} state="Not yet" />
  <g transform="translate(224 9) scale(1.060)"><Robot id="Ticket routing agent" state="Stop" /></g><Placard x={228} y={66} state="Stop" />
</svg>

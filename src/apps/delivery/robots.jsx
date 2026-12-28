// The agents, drawn. Each has its own head and colour, and its face follows its state.
const HEAD = {
  'Refund agent': ['#6a3df0', <><path d="M40 12V7" stroke="#2a176f" strokeWidth="3" /><circle cx="40" cy="6" r="6" fill="#ffd76a" /><circle cx="40" cy="6" r="2.600" fill="#2a176f" /><circle cx="40" cy="30" r="20" fill="#6a3df0" /><rect x="25" y="22" width="30" height="17" rx="8.500" fill="#fff" /></>],
  'Meeting notes agent': ['#1f74d4', <><rect x="20" y="12" width="40" height="34" rx="8" fill="#1f74d4" /><path d="M17 30V25C17 1 63 1 63 25v5" fill="none" stroke="#2a176f" strokeWidth="4" /><rect x="11" y="23" width="10" height="17" rx="5" fill="#2a176f" /><rect x="59" y="23" width="10" height="17" rx="5" fill="#2a176f" /><rect x="25" y="19" width="30" height="21" rx="5" fill="#fff" /></>],
  'Ticket routing agent': ['#d14b93', <><path d="M40 16V3" stroke="#2a176f" strokeWidth="3" /><path d="M42 2h13l5 4-5 4H42zM38 7H27l-4 3.500 4 3.500h11z" fill="#2a176f" /><path d="M12 27q0-11 11-11h34q11 0 11 11v8q0 11-11 11H23q-11 0-11-11z" fill="#d14b93" /><rect x="19" y="21" width="42" height="18" rx="9" fill="#fff" /></>],
  'Report helper': ['#1b8794', <><path d="M27 12h6V6h-6zM37 12h6V1h-6zM47 12h6V4h-6z" fill="#2a176f" /><path d="M24 11h32q3 0 3 3v28q0 5-5 5H26q-5 0-5-5V14q0-3 3-3z" fill="#1b8794" /><circle cx="31" cy="26" r="8.500" fill="#fff" /><circle cx="49" cy="26" r="8.500" fill="#fff" /><path d="M39 26h2" stroke="#fff" strokeWidth="3" /></>],
  'Order update agent': ['#b8501a', <><path d="M18 20Q18 3 40 3t22 17z" fill="#2a176f" /><path d="M56 19h16" stroke="#2a176f" strokeWidth="5" strokeLinecap="round" /><path d="M19 20h42v17q0 9-9 9H28q-9 0-9-9z" fill="#b8501a" /><rect x="25" y="22" width="30" height="18" rx="6" fill="#fff" /></>],
  'Stock reorder agent': ['#9a6a12', <><path d="M20 13L9 5M60 13l11-8" stroke="#2a176f" strokeWidth="5" strokeLinecap="round" /><rect x="19" y="12" width="42" height="34" rx="3" fill="#9a6a12" /><path d="M36 12h8v8h-8z" fill="#ffd76a" /><rect x="25" y="22" width="30" height="18" rx="3" fill="#fff" /></>],
  'Invoice matching agent': ['#3a63b8', <><path d="M22 4h25l12 12v30H22z" fill="#3a63b8" /><path d="M47 4v12h12z" fill="#2a176f" /><path d="M27 10h13M27 15h9" stroke="#fff" strokeWidth="2.500" strokeLinecap="round" /><rect x="25" y="21" width="30" height="19" rx="4" fill="#fff" /></>],
  'Review reply agent': ['#9b3bb0', <><path d="M22 8h36q9 0 9 9v17q0 9-9 9H36l-12 8v-8h-2q-9 0-9-9V17q0-9 9-9z" fill="#9b3bb0" /><rect x="22" y="19" width="36" height="20" rx="8" fill="#fff" /></>],
  'Shift planning helper': ['#26784d', <><path d="M22 12a8 8 0 0111-8M58 12a8 8 0 00-11-8" fill="none" stroke="#2a176f" strokeWidth="5" strokeLinecap="round" /><circle cx="40" cy="27" r="21" fill="#26784d" /><circle cx="40" cy="28" r="15" fill="#fff" /><path d="M40 15v4M27 28h3M50 28h3" stroke="#2a176f" strokeWidth="2" strokeLinecap="round" /></>],
  'Discount agent': ['#b83248', <><path d="M40 1l22 15v24q0 6-6 6H24q-6 0-6-6V16z" fill="#b83248" /><circle cx="40" cy="11" r="4" fill="#fff" /><rect x="24" y="21" width="32" height="19" rx="6" fill="#fff" /></>],
  'New one': ['#4457d1', <><path d="M40 12V8" stroke="#2a176f" strokeWidth="3" /><path d="M40 0l2.500 4.500 5 .8-3.600 3.700.9 5-4.800-2.400-4.800 2.400.9-5-3.600-3.700 5-.8z" fill="#ffd76a" /><rect x="18" y="14" width="44" height="32" rx="14" fill="#4457d1" /><rect x="25" y="21" width="30" height="19" rx="9" fill="#fff" /></>],
  'New two': ['#0d7f86', <><path d="M40 14V5M26 5h28" stroke="#2a176f" strokeWidth="4" strokeLinecap="round" /><path d="M20 46V30q0-17 20-17t20 17v16z" fill="#0d7f86" /><rect x="25" y="21" width="30" height="19" rx="9" fill="#fff" /></>],
  'New three': ['#a8447a', <><path d="M24 16L19 4l12 8M56 16l5-12-12 8" fill="#2a176f" /><rect x="18" y="12" width="44" height="34" rx="16" fill="#a8447a" /><rect x="25" y="21" width="30" height="19" rx="9" fill="#fff" /></>],
}
const NAMES = Object.keys(HEAD)
const EYE = { 'Report helper': [31, 49, 26, 40.5, '#fff'] }
export function Robot({ id, look, state }) {
  id ??= NAMES[look % NAMES.length]
  const [color, head] = HEAD[id], [l, r, y, m, ink] = EYE[id] || [33, 47, 28, 35, '#2a176f']
  const mouth = state === 'Go' ? `M35.500 ${m - 1}q4.500 4 9 0` : state === 'Stop' ? `M35.500 ${m + 1}q4.500-4 9 0` : `M36 ${m}h8`
  return <><rect x="24" y="72" width="11" height="12" rx="3" fill="#2a176f" /><rect x="45" y="72" width="11" height="12" rx="3" fill="#2a176f" />
    <path d="M20 54Q8 56 9 66M60 54q12 2 11 12" fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" /><rect x="18" y="47" width="44" height="29" rx="9" fill={color} />{head}
    <circle cx={l} cy={y} r="3" fill="#2a176f" /><circle cx={r} cy={y} r="3" fill="#2a176f" /><path d={mouth} fill="none" stroke={ink} strokeWidth="2.200" strokeLinecap="round" /></>
}
export const SIGN = { Go: ['#146c43', '#fff', 'M5 12.500l4.500 4.500L19 7.500'], 'Not yet': ['#ffc44d', '#3a2500', 'M9 6v12M15 6v12'], Stop: ['#bf1f33', '#fff', 'M7 7l10 10M17 7L7 17'] }

import { Face } from '../../shared/ui.jsx'
const D = {
  demo: ['#1230d8', '#fff', <path d="M8 5.500v13l11-6.500z" fill="#fff" />],
  reference: ['#4d6bff', '#fff', <path d="M5 12.500l4.500 4.500L19 7.500" strokeWidth="2.6" />],
  link: ['#b9c7ff', '#14269a', <path d="M10 14l4-4M9 9.500L7 11.500a3.500 3.500 0 005 5l1.500-1.500M15 14.500l2-2a3.500 3.500 0 00-5-5L10.500 9" strokeWidth="2.2" />],
  claim: ['#fff', '#5d6682', <path d="M6 7h12v8h-6l-3.500 3v-3H6z" strokeWidth="2" />],
}
const COLS = [['demo', 'reference'], ['link', 'demo'], ['reference', 'link'], ['claim', 'claim']]
// A crop of the board: faces across the top, proof under each.
export default () => <svg className="mini" viewBox="0 0 320 170" aria-hidden="true">
  <rect y="6" width="320" height="200" rx="22" fill="#fff" /><rect x="10" y="14" width="74" height="190" rx="16" fill="#e8edff" />
  {COLS.map((c, i) => <g key={i} transform={`translate(${18 + i * 75.300} 22)`}><circle cx="29" cy="29" r="29" fill={['#ffd9c7', '#cfe0ff', '#c9f0e2', '#e5d6ff'][i]} /><Face look={i} size={58} />
    {c.map((k, j) => <g key={j} transform={`translate(0 ${68 + j * 56})`}><rect x=".75" y=".75" width="56.500" height="48.500" rx="13" fill={D[k][0]} stroke={k === 'claim' ? '#cfd6ea' : 'none'} strokeWidth="1.5" /><g transform="translate(14.500 10.500) scale(1.2)" fill="none" stroke={k === 'demo' ? 'none' : D[k][1]} strokeLinecap="round" strokeLinejoin="round">{D[k][2]}</g></g>)}</g>)}
</svg>

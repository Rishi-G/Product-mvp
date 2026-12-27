// Rupee tokens from the picture inside, with one torn bill, cropped by the bottom of the tile.
const COINS = [[52, 122, 46, '#f5a800', '#3f0b16', '₹2.65L'], [262, 96, 72, '#e0531f', '#fff', '₹4.8L'], [128, 52, 27, '#fbd3d8', '#3f0b16', '₹72k']]
const teeth = 'M104 66h84v96l-7 7-7-7-7 7-7-7-7 7-7-7-7 7-7-7-7 7-7-7-7 7-7-7z'
export default () => <svg className="mini" viewBox="0 0 320 170" aria-hidden="true" style={{ overflow: 'visible' }}>
  <g transform="rotate(-5 146 120)"><path d={teeth} fill="#fff" /><path d="M116 84h44M116 122h58M116 136h58" stroke="#e3b6bd" strokeWidth="4" strokeLinecap="round" /><rect x="116" y="98" width="38" height="10" rx="3" fill="#7d1a2c" /></g>
  {COINS.map(([x, y, r, bg, ink, t]) => <g key={t}><circle cx={x} cy={y} r={r} fill={bg} /><circle cx={x} cy={y} r={r * 0.860} fill="none" stroke={ink} strokeWidth="1.500" opacity=".45" /><text x={x} y={y + r * 0.160} textAnchor="middle" fontSize={r * 0.460} fontWeight="700" letterSpacing="-.5" fill={ink}>{t}</text></g>)}
</svg>

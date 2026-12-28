import { Face } from '../../shared/ui.jsx'
import { Ring } from './parts.jsx'
import { read } from './logic.js'
import { NOW, makeClaims } from './data.js'
import './app.css'
// Three patients in their rings, cropped by the bottom of the tile.
const claims = makeClaims(), SPOT = [['C-201', -26, 44, 1.200], ['C-202', 92, 10, 1.350], ['C-203', 232, 52, 1.150]].map(([id, ...p]) => [read(claims.find(c => c.id === id), NOW), ...p])
export default () => <svg className="mini" viewBox="0 0 320 170" aria-hidden="true" style={{ overflow: 'visible' }}>
  <defs><clipPath id="health-mini-face"><circle cx="50" cy="50" r="50" /></clipPath></defs>
  {SPOT.map(([v, x, y, s]) => <g key={v.id} transform={`translate(${x} ${y}) scale(${s})`}><circle cx="60" cy="60" r="51" fill="#fff" /><Ring v={v} />
    <g transform="translate(21 21) scale(.78)" clipPath="url(#health-mini-face)"><rect width="100" height="100" fill="#9fe0d1" /><Face look={v.look} size={100} /></g></g>)}
</svg>

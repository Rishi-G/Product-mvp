import { Face } from '../../shared/ui.jsx'
import { Ring } from './App.jsx'
import { claims } from './data.js'
// Three patients in their rings, cropped by the bottom of the tile.
const SPOT = [[0, -26, 44, 1.200], [1, 92, 10, 1.350], [2, 232, 52, 1.150]]
export default () => <svg className="mini" viewBox="0 0 320 170" aria-hidden="true" style={{ overflow: 'visible' }}>
  <defs><clipPath id="health-mini-face"><circle cx="50" cy="50" r="50" /></clipPath></defs>
  {SPOT.map(([n, x, y, s]) => <g key={n} transform={`translate(${x} ${y}) scale(${s})`}><circle cx="60" cy="60" r="51" fill="#fff" /><Ring claim={claims[n]} />
    <g transform="translate(21 21) scale(.78)" clipPath="url(#health-mini-face)"><rect width="100" height="100" fill="#9fe0d1" /><Face look={claims[n].look} size={100} /></g></g>)}
</svg>

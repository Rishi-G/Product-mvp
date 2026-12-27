import { Car } from './parts.jsx'
// A crop of the lot: four bays from above, one flagged.
export default () => <svg className="mini" viewBox="0 0 320 170" aria-hidden="true">
  <path d="M0 14H320M8 14V170M84 14V170M160 14V170M236 14V170M312 14V170" stroke="#eef0ec" strokeWidth="4" fill="none" />
  {[0, 6, 2, 3].map((n, i) => <g key={n} transform={`translate(${10 + i * 76} 24) scale(1.64)`}><Car n={n} /></g>)}
  {[0, 2, 3].map(i => <g key={i} transform={`translate(${46 + i * 76} 94)`}><circle r="14" fill="#fff" /><path d="M-6 0l4 4.500L6-4" fill="none" stroke="#1b1f23" strokeWidth="3.200" strokeLinecap="round" strokeLinejoin="round" /></g>)}
  <rect x="90" y="76" width="64" height="36" rx="10" fill="#ffc629" /><text x="122" y="101" textAnchor="middle" fontSize="21" fontWeight="700" fill="#1b1f23" style={{ fontFamily: 'inherit' }}>₹200</text>
</svg>

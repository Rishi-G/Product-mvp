import { Robot, SIGN } from './robots.jsx'
const Placard = ({ x, y, state }) => { const [bg, ink, d] = SIGN[state]; return <g transform={`translate(${x} ${y})`}><rect width="76" height="25" rx="6" fill={bg} /><g transform="translate(5 4.500) scale(.68)"><path d={d} stroke={ink} strokeWidth="3.600" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g><text x="24" y="17.500" fontSize="14" fontWeight="700" fill={ink}>{state}</text></g> }
export default () => <svg className="mini" viewBox="0 0 320 170" aria-hidden="true">
  <path d="M0 152h106v18H0z" fill="#b8a7fb" /><path d="M106 126h107v44H106z" fill="#8f74f3" /><path d="M213 98h107v72H213z" fill="#5a35d4" />
  <g transform="translate(9 63) scale(1.060)"><Robot id="Meeting notes agent" state="Go" /></g><Placard x={13} y={120} state="Go" />
  <g transform="translate(117 37) scale(1.060)"><Robot id="Refund agent" state="Not yet" /></g><Placard x={121} y={94} state="Not yet" />
  <g transform="translate(224 9) scale(1.060)"><Robot id="Ticket routing agent" state="Stop" /></g><Placard x={228} y={66} state="Stop" />
</svg>

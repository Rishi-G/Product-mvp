export const inr = n => '₹' + Math.round(n).toLocaleString('en-IN')
export const Stat = ({ label, value, tone }) => <div className={'stat ' + (tone || '')}><span>{label}</span><strong>{value}</strong></div>
export const Tag = ({ tone, children }) => <span className={'tag ' + (tone || '')}>{children}</span>
export const Num = ({ label, value, set, step = 1, min = 0 }) => <label className="field"><span>{label}</span><input type="number" inputMode="decimal" value={value} step={step} min={min} onChange={e => set(Math.max(min, Number(e.target.value) || 0))} /></label>
export const Check = ({ label, on, set }) => <label className="check"><input type="checkbox" checked={on} onChange={e => set(e.target.checked)} /><span>{label}</span></label>
export const Meter = ({ value, label }) => <div className="meter" role="img" aria-label={`${label}: ${value}%`}><i style={{ width: value + '%' }} /></div>
export const Row = ({ on, click, title, sub, right }) => <button className="row" aria-pressed={on} onClick={click}><span><b>{title}</b><small>{sub}</small></span><span className="right">{right}</span></button>

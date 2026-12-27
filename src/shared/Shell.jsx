import { useEffect, useState } from 'react'
// Frame for a product with several screens. Address: #/<product>/<screen>/<optional id>.
// Phone: tabs at the bottom. Wide screen: tabs in a side rail.
export function useRoute() {
  const read = () => location.hash.replace(/^#\/?/, '').split('/').map(s => { try { return decodeURIComponent(s) } catch { return s } })
  const [r, set] = useState(read)
  useEffect(() => { const f = () => set(read()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  return { app: r[0] || '', screen: r[1] || '', id: r[2] || '' }
}
export const go = (...parts) => { location.hash = '#/' + parts.map(encodeURIComponent).join('/') }
// tabs: [{ id, label, icon: <svg/>, badge?: number }]   aside: optional node shown at the right of the top bar
export function Shell({ id, name, tabs, screen, aside, children }) {
  const at = tabs.some(t => t.id === screen) ? screen : tabs[0].id
  return <div className="shell">
    <header className="s-top"><a className="s-home" href="#/" aria-label="All products"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg></a><b>{name}</b><div className="s-aside">{aside}</div></header>
    <nav className="s-nav" aria-label={name + ' screens'}>{tabs.map(t => <a key={t.id} href={`#/${id}/${t.id}`} aria-current={t.id === at ? 'page' : undefined}><span className="s-ic">{t.icon}{t.badge > 0 && <i>{t.badge}<span className="sr"> need attention</span></i>}</span>{t.label}</a>)}</nav>
    <div className="s-main">{children}</div>
  </div>
}

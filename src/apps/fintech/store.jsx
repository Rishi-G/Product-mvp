import { createContext, useContext, useEffect, useState } from 'react'
export const Store = createContext(null)
export const useStore = () => useContext(Store)
export function useWide() {
  const q = '(min-width:900px)', [w, set] = useState(() => matchMedia(q).matches)
  useEffect(() => { const m = matchMedia(q), f = () => set(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, [])
  return w
}
export const to = (...parts) => '#/fintech/' + parts.map(encodeURIComponent).join('/')
export const short = n => { const a = Math.abs(n), s = n < 0 ? '-' : ''; return a >= 1e5 ? `${s}₹${+(a / 1e5).toFixed(2)}L` : a >= 1e4 ? `${s}₹${Math.round(a / 1e3)}k` : a >= 1e3 ? `${s}₹${+(a / 1e3).toFixed(1)}k` : `${s}₹${Math.round(a)}` }

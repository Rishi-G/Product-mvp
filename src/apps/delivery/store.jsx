import { createContext, useContext, useEffect, useState } from 'react'
export const Store = createContext(null)
export const useStore = () => useContext(Store)
export function useWide() {
  const q = '(min-width:900px)', [w, set] = useState(() => matchMedia(q).matches)
  useEffect(() => { const m = matchMedia(q), f = () => set(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, [])
  return w
}
export const to = (...parts) => '#/delivery/' + parts.map(encodeURIComponent).join('/')

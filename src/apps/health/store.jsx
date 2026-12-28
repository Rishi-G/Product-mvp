import { createContext, useContext, useEffect, useState } from 'react'
export const Store = createContext(null)
export const useStore = () => useContext(Store)
export function useWide(q = '(min-width:900px)') {
  const [w, set] = useState(() => matchMedia(q).matches)
  useEffect(() => { const m = matchMedia(q), f = () => set(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, [q])
  return w
}
export const to = (...parts) => '#/health/' + parts.map(encodeURIComponent).join('/')

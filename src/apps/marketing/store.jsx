import { createContext, useContext, useEffect, useState } from 'react'
export const Store = createContext(null)
export const useStore = () => useContext(Store)
export function useWide() {
  const q = '(min-width:1000px)', [w, set] = useState(() => matchMedia(q).matches)
  useEffect(() => { const m = matchMedia(q), f = () => set(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, [])
  return w
}
export const to = (...parts) => '#/marketing/' + parts.map(encodeURIComponent).join('/')
// On a wide screen the first item opens by itself. Its address is set, so it stays open after it is fixed.
export function usePick(screen, id, first) {
  const wide = useWide(), pick = id || (wide ? first : '')
  useEffect(() => { if (wide && !id && first) location.replace(to(screen, first)) }, [wide, id, first, screen])
  return pick
}

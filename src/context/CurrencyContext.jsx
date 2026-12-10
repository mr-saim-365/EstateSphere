import { createContext, useContext, useState } from 'react'
import { setActiveCurrency } from '../lib/format'

const STORAGE_KEY = 'es-currency'

const CurrencyContext = createContext({
  currency: 'PKR',
  setCurrency: () => {},
})

export function CurrencyProvider({ children }) {
  const [currency, setCurrencyState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      return saved === 'USD' ? 'USD' : 'PKR'
    } catch {
      return 'PKR'
    }
  })

  // Keep format.js module-level currency synchronized before rendering children
  setActiveCurrency(currency)

  const setCurrency = (next) => {
    const normalized = next === 'USD' ? 'USD' : 'PKR'
    setActiveCurrency(normalized)
    setCurrencyState(normalized)
    try {
      localStorage.setItem(STORAGE_KEY, normalized)
    } catch {
      /* ignore storage errors */
    }
  }

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency }}>
      {children}
    </CurrencyContext.Provider>
  )
}

export const useCurrency = () => useContext(CurrencyContext)

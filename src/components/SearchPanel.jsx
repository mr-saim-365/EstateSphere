import { useId, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, MapPin, Building2, Home as HomeIcon } from 'lucide-react'
import clsx from 'clsx'
import { suggest, toSearch, PRICE_STEPS } from '../lib/search'
import { TYPES } from '../data/listings'
import { pkr } from '../lib/format'
import { useCurrency } from '../context/CurrencyContext'

export function LocationInput({ value, onChange, onPick, className, placeholder = 'Area, city or project', inputClass }) {
  const [open, setOpen] = useState(false)
  const [hi, setHi] = useState(0)
  const id = useId()
  const items = useMemo(() => suggest(value), [value])
  const pick = (it) => { onPick(it); setOpen(false) }
  return (
    <div className={clsx('relative', className)}>
      <MapPin className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate" />
      <input
        className={clsx('field pl-10', inputClass)}
        value={value}
        placeholder={placeholder}
        onChange={(e) => { onChange(e.target.value); setOpen(true); setHi(0) }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (!open || !items.length) return
          if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => (h + 1) % items.length) }
          if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => (h - 1 + items.length) % items.length) }
          if (e.key === 'Enter' && items[hi]) { e.preventDefault(); pick(items[hi]) }
        }}
        role="combobox"
        aria-expanded={open && items.length > 0}
        aria-controls={id}
        aria-autocomplete="list"
        aria-label="Location"
      />
      {open && items.length > 0 && (
        <ul id={id} role="listbox" className="absolute z-30 mt-1.5 w-full rounded-xl border border-line bg-white py-1.5 shadow-float">
          {items.map((it, i) => (
            <li key={it.label + i} role="option" aria-selected={i === hi}
              onMouseDown={(e) => { e.preventDefault(); pick(it) }}
              onMouseEnter={() => setHi(i)}
              className={clsx('flex items-center justify-between gap-3 px-3.5 py-2 cursor-pointer text-[15px]', i === hi && 'bg-mist')}>
              <span className="truncate">{it.label}</span>
              <span className="text-xs text-slate shrink-0">{it.kind}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default function SearchPanel({ className }) {
  const { currency } = useCurrency()
  const nav = useNavigate()
  const [tab, setTab] = useState('sale')
  const [q, setQ] = useState('')
  const [city, setCity] = useState('')
  const [type, setType] = useState('')
  const [max, setMax] = useState(0)

  const go = (e) => {
    e?.preventDefault()
    if (tab === 'sell') return nav('/sell')
    nav(`/search?${toSearch({ purpose: tab, q, city, type, max })}`)
  }
  const onPick = (it) => {
    if (it.slug) return nav(`/property/${it.slug}`)
    setCity(it.city || '')
    setQ(it.value || '')
  }

  const tabs = [['sale', 'Buy'], ['rent', 'Rent'], ['sell', 'Sell']]
  return (
    <form onSubmit={go} className={clsx('rounded-2xl bg-white p-2 shadow-float', className)} role="search">
      <div className="flex gap-1 p-1" role="tablist" aria-label="What are you looking to do?">
        {tabs.map(([k, label]) => (
          <button type="button" key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={clsx('h-9 px-4 rounded-lg text-[15px] font-semibold transition-colors', tab === k ? 'bg-ink text-white' : 'text-ink/70 hover:bg-mist')}>
            {label}
          </button>
        ))}
      </div>
      {tab === 'sell' ? (
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-2">
          <p className="flex-1 text-[15px] text-slate">Tell us about your property and get a free valuation from a local agent within one working day.</p>
          <button className="btn btn-primary">Request a valuation</button>
        </div>
      ) : (
        <div className="grid gap-2 p-1 sm:grid-cols-[1.6fr_1fr_1fr_auto]">
          <LocationInput value={city && !q ? city : q} onChange={(v) => { setQ(v); setCity('') }} onPick={onPick} />
          <div className="relative">
            <HomeIcon className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate" />
            <select className="field pl-10 appearance-none" value={type} onChange={(e) => setType(e.target.value)} aria-label="Property type">
              <option value="">Any type</option>
              {TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div className="relative">
            <Building2 className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate" />
            <select className="field pl-10 appearance-none" value={max} onChange={(e) => setMax(+e.target.value)} aria-label="Maximum price">
              <option value={0}>Any price</option>
              {PRICE_STEPS[tab].slice(1).map((p) => <option key={p} value={p}>Up to {pkr(p, { currency })}{tab === 'rent' ? ' / mo' : ''}</option>)}
            </select>
          </div>
          <button className="btn btn-primary h-11 px-6"><Search className="h-5 w-5" />Search</button>
        </div>
      )}
    </form>
  )
}

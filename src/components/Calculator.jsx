import { useState } from 'react'
import { pkr } from '../lib/format'
import { useCurrency } from '../context/CurrencyContext'

function Slider({ id, label, value, min, max, step, onChange, format }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="label mb-0">{label}</label>
        <span className="num text-[15px] font-semibold">{format(value)}</span>
      </div>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)}
        className="mt-2 w-full accent-[#0F1A2B] h-2" />
    </div>
  )
}

export const monthlyPayment = (principal, ratePct, years) => {
  const r = ratePct / 100 / 12
  const n = years * 12
  if (!r) return principal / n
  return (principal * r) / (1 - Math.pow(1 + r, -n))
}

export default function Calculator({ price: initial = 30000000, compact = false }) {
  const { currency } = useCurrency()
  const [price, setPrice] = useState(initial)
  const [down, setDown] = useState(30)
  const [years, setYears] = useState(15)
  const [rate, setRate] = useState(14)
  const loan = price * (1 - down / 100)
  const m = monthlyPayment(loan, rate, years)
  const income = (m / 0.4)
  return (
    <div className={compact ? 'grid gap-5' : 'grid gap-8 md:grid-cols-[1fr_320px]'}>
      <div className="space-y-5">
        <Slider id="c-price" label="Property price" value={price} min={3000000} max={200000000} step={500000} onChange={setPrice} format={(v) => pkr(v, { currency })} />
        <Slider id="c-down" label="Down payment" value={down} min={10} max={80} step={5} onChange={setDown} format={(v) => `${v}% (${pkr(price * v / 100, { currency })})`} />
        <Slider id="c-years" label="Repayment period" value={years} min={3} max={25} step={1} onChange={setYears} format={(v) => `${v} years`} />
        <Slider id="c-rate" label="Profit or interest rate" value={rate} min={6} max={24} step={0.5} onChange={setRate} format={(v) => `${v}% a year`} />
      </div>
      <div className="rounded-2xl bg-ink text-white p-6 self-start">
        <p className="text-white/75">Estimated monthly instalment</p>
        <p className="num mt-1 font-display text-3xl font-semibold">{pkr(Math.round(m), { compact: false, currency })}</p>
        <dl className="mt-5 space-y-2 text-[15px]">
          <div className="flex justify-between gap-3"><dt className="text-white/70">Financed amount</dt><dd className="num">{pkr(loan, { currency })}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-white/70">Total repaid</dt><dd className="num">{pkr(m * years * 12, { currency })}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-white/70">Household income needed</dt><dd className="num">{pkr(Math.round(income), { compact: false, currency })} / mo</dd></div>
        </dl>
        <p className="mt-5 text-xs text-white/60 leading-relaxed">An estimate only, assuming the instalment stays under 40% of household income. Banks set their own rates and limits.</p>
      </div>
    </div>
  )
}

import { useMemo, useState } from 'react'
import { CheckCircle2, Video, Users, CalendarCheck2, Bot } from 'lucide-react'
import clsx from 'clsx'
import { Field, AiLabel } from './ui'
import { useStore } from '../store/useStore'
import { agentById } from '../data/agents'
import { fmtDateTime } from '../lib/format'

const PHONE_RE = /^\+?[\d\s-]{10,16}$/
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validate(v, { needMessage = false } = {}) {
  const e = {}
  if (!v.name?.trim()) e.name = 'Enter your name so the agent knows who to ask for.'
  if (!v.phone?.trim()) e.phone = 'Enter a phone number. We use it for WhatsApp or a call back.'
  else if (!PHONE_RE.test(v.phone.trim())) e.phone = 'Use digits only, for example +92 300 1234567.'
  if (v.email && !EMAIL_RE.test(v.email.trim())) e.email = 'This email address looks incomplete.'
  if (needMessage && !v.message?.trim()) e.message = 'Write a short message, for example the best time to call.'
  return e
}

export function autoReply(lead, listing) {
  const agent = agentById(lead.agentId)
  const first = lead.name.split(' ')[0]
  return listing
    ? `Hi ${first}, thank you for your interest in ${listing.title} (ref ${listing.id}). ${agent.name} will reply on ${lead.preferredContact} within 15 minutes during office hours. In the meantime you can walk through the home in 3D or book a viewing slot online.`
    : `Hi ${first}, thank you for getting in touch with EstateSphere. ${agent.name} will reply on ${lead.preferredContact} within 15 minutes during office hours.`
}

function ThankYou({ lead, listing, title = 'Enquiry sent', extra }) {
  const agent = agentById(lead.agentId)
  return (
    <div className="animate-rise" role="status">
      <div className="flex items-center gap-2.5 text-ok"><CheckCircle2 className="h-6 w-6" /><h3 className="text-xl font-semibold text-ink">{title}</h3></div>
      {extra}
      <div className="mt-4 rounded-xl bg-mist p-4">
        <p className="flex items-center gap-2 text-sm font-semibold"><Bot className="h-4 w-4" />Automatic reply sent to {lead.phone} <AiLabel /></p>
        <p className="mt-2 text-[15px] leading-relaxed">{autoReply(lead, listing)}</p>
      </div>
      <p className="mt-3 text-sm text-slate">Your enquiry is with {agent.name}. Reference {lead.id}.</p>
    </div>
  )
}

export function EnquiryForm({ listing, agentId, source = 'Website form', compact = false, defaultMessage, onDone }) {
  const createLead = useStore((s) => s.createLead)
  const [v, setV] = useState({ name: '', phone: '', email: '', message: defaultMessage ?? (listing ? `Hi, I am interested in ${listing.title}. Is it still available?` : ''), preferredContact: 'WhatsApp' })
  const [err, setErr] = useState({})
  const [busy, setBusy] = useState(false)
  const [lead, setLead] = useState(null)
  const set = (k) => (e) => { setV({ ...v, [k]: e.target.value }); if (err[k]) setErr({ ...err, [k]: undefined }) }

  const submit = (e) => {
    e.preventDefault()
    const errs = validate(v, { needMessage: !listing })
    setErr(errs)
    if (Object.keys(errs).length) return
    setBusy(true)
    setTimeout(() => {
      const l = createLead({ ...v, listingId: listing?.id, agentId: agentId || listing?.agentId, city: listing?.city, source })
      setLead(l)
      setBusy(false)
      onDone?.(l)
    }, 500)
  }

  if (lead) return <ThankYou lead={lead} listing={listing} />
  const fid = (k) => `enq-${listing?.id || agentId || 'gen'}-${k}`
  return (
    <form onSubmit={submit} noValidate className="space-y-3.5">
      <Field label="Your name" id={fid('name')} error={err.name}>
        <input id={fid('name')} className={clsx('field', err.name && 'border-bad')} value={v.name} onChange={set('name')} autoComplete="name" aria-invalid={!!err.name} />
      </Field>
      <div className={clsx('grid gap-3.5', !compact && 'sm:grid-cols-2')}>
        <Field label="Phone" id={fid('phone')} error={err.phone}>
          <input id={fid('phone')} className={clsx('field', err.phone && 'border-bad')} value={v.phone} onChange={set('phone')} inputMode="tel" autoComplete="tel" placeholder="+92 300 1234567" aria-invalid={!!err.phone} />
        </Field>
        <Field label="Email (optional)" id={fid('email')} error={err.email}>
          <input id={fid('email')} className={clsx('field', err.email && 'border-bad')} value={v.email} onChange={set('email')} type="email" autoComplete="email" aria-invalid={!!err.email} />
        </Field>
      </div>
      <Field label="Message" id={fid('msg')} error={err.message}>
        <textarea id={fid('msg')} rows={compact ? 3 : 4} className={clsx('field', err.message && 'border-bad')} value={v.message} onChange={set('message')} aria-invalid={!!err.message} />
      </Field>
      <fieldset>
        <legend className="label">How should we contact you?</legend>
        <div className="flex flex-wrap gap-2">
          {['WhatsApp', 'Phone call', 'Email'].map((c) => (
            <label key={c} className={clsx('chip cursor-pointer border', v.preferredContact === c ? 'border-ink bg-white font-semibold' : 'border-transparent')}>
              <input type="radio" name={fid('pc')} className="sr-only" checked={v.preferredContact === c} onChange={() => setV({ ...v, preferredContact: c })} />{c}
            </label>
          ))}
        </div>
      </fieldset>
      <button className="btn btn-primary w-full" disabled={busy}>{busy ? 'Sending…' : 'Send enquiry'}</button>
      <p className="text-xs text-slate">We only use your details to reply to this enquiry. See our <a href="/privacy" className="underline">privacy notice</a>.</p>
    </form>
  )
}

/** Next available slots for an agent, skipping slots already booked. */
export function useSlots(agentId) {
  const viewings = useStore((s) => s.viewings)
  return useMemo(() => {
    const a = agentById(agentId)
    const taken = new Set(viewings.filter((v) => v.agentId === agentId && v.status !== 'Cancelled').map((v) => new Date(v.at).getTime()))
    const days = []
    const d0 = new Date()
    d0.setHours(0, 0, 0, 0)
    for (let i = 1; days.length < 7 && i < 14; i++) {
      const d = new Date(d0.getTime() + i * 864e5)
      if (!a.availability.days.includes(d.getDay())) continue
      const slots = []
      for (let h = a.availability.from; h < a.availability.to; h++) {
        const t = new Date(d)
        t.setHours(h, 0, 0, 0)
        // a few slots look booked so the calendar feels real
        const busy = taken.has(t.getTime()) || ((h * 7 + d.getDate()) % 5 === 0)
        slots.push({ t: t.toISOString(), busy })
      }
      days.push({ date: d, slots })
    }
    return days
  }, [agentId, viewings])
}

export function BookingWidget({ listing, onDone, source }) {
  const book = useStore((s) => s.bookViewing)
  const days = useSlots(listing.agentId)
  const [mode, setMode] = useState('in-person')
  const [day, setDay] = useState(0)
  const [slot, setSlot] = useState(null)
  const [v, setV] = useState({ name: '', phone: '', email: '', preferredContact: 'WhatsApp' })
  const [err, setErr] = useState({})
  const [done, setDone] = useState(null)
  const agent = agentById(listing.agentId)

  const submit = (e) => {
    e.preventDefault()
    const errs = validate(v)
    if (!slot) errs.slot = 'Choose a time for the viewing.'
    setErr(errs)
    if (Object.keys(errs).length) return
    const res = book({ leadInput: { ...v, message: `Viewing request (${mode}).`, source: source || 'Website form' }, listingId: listing.id, at: slot, mode })
    const lead = useStore.getState().leads.find((l) => l.id === res.leadId)
    setDone({ v: res, lead })
    onDone?.(res)
  }

  if (done) {
    return (
      <ThankYou lead={done.lead} listing={listing} title="Viewing booked"
        extra={
          <div className="mt-3 flex items-start gap-3 rounded-xl border border-line p-4">
            <CalendarCheck2 className="h-6 w-6 text-brass-dark shrink-0" />
            <div>
              <p className="font-semibold">{fmtDateTime(done.v.at)}</p>
              <p className="text-sm text-slate">{mode === 'video' ? `Video call with ${agent.name}. The link arrives with your confirmation.` : `Meet ${agent.name} at ${listing.address}.`} We will send a reminder the day before.</p>
            </div>
          </div>
        } />
    )
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <fieldset>
        <legend className="label">Viewing type</legend>
        <div className="grid grid-cols-2 gap-2">
          {[['in-person', 'In person', Users], ['video', 'Video call', Video]].map(([k, label, I]) => (
            <label key={k} className={clsx('flex items-center gap-2 rounded-[10px] border px-3 h-11 cursor-pointer text-[15px]', mode === k ? 'border-ink bg-mist font-semibold' : 'border-line hover:border-ink/40')}>
              <input type="radio" className="sr-only" name={`mode-${listing.id}`} checked={mode === k} onChange={() => setMode(k)} /><I className="h-4 w-4" />{label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="label">Day</legend>
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {days.map((d, i) => (
            <button type="button" key={i} onClick={() => { setDay(i); setSlot(null) }} aria-pressed={day === i}
              className={clsx('shrink-0 w-[68px] rounded-[10px] border py-2 text-center', day === i ? 'border-ink bg-ink text-white' : 'border-line hover:border-ink/40')}>
              <span className="block text-xs opacity-75">{d.date.toLocaleDateString('en-GB', { weekday: 'short' })}</span>
              <span className="num block font-display text-lg font-semibold leading-tight">{d.date.getDate()}</span>
              <span className="block text-xs opacity-75">{d.date.toLocaleDateString('en-GB', { month: 'short' })}</span>
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="label">Time with {agent.name.split(' ')[0]}</legend>
        <div className="grid grid-cols-4 gap-2">
          {days[day]?.slots.map((s) => (
            <button type="button" key={s.t} disabled={s.busy} onClick={() => { setSlot(s.t); setErr({ ...err, slot: undefined }) }} aria-pressed={slot === s.t}
              className={clsx('num h-10 rounded-lg border text-sm font-medium', s.busy ? 'border-transparent bg-mist/60 text-slate/50 line-through' : slot === s.t ? 'border-brass bg-brass/15 font-semibold' : 'border-line hover:border-ink/40')}>
              {new Date(s.t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
            </button>
          ))}
        </div>
        {err.slot && <p className="mt-1 text-sm text-bad" role="alert">{err.slot}</p>}
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Your name" id={`bk-name-${listing.id}`} error={err.name}>
          <input id={`bk-name-${listing.id}`} className={clsx('field', err.name && 'border-bad')} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} autoComplete="name" />
        </Field>
        <Field label="Phone" id={`bk-phone-${listing.id}`} error={err.phone}>
          <input id={`bk-phone-${listing.id}`} className={clsx('field', err.phone && 'border-bad')} value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} inputMode="tel" autoComplete="tel" placeholder="+92 300 1234567" />
        </Field>
      </div>
      <button className="btn btn-tour w-full">{slot ? `Book viewing for ${fmtDateTime(slot)}` : 'Book viewing'}</button>
    </form>
  )
}

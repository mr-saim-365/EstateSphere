import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { MessageCircle, X, Send, UserRound } from 'lucide-react'
import clsx from 'clsx'
import { AiLabel, Avatar, Icon360 } from './ui'
import { listings, listingBySlug } from '../data/listings'
import { agentById } from '../data/agents'
import { useStore } from '../store/useStore'
import { priceLabel, fmtDateTime } from '../lib/format'
import { useCurrency } from '../context/CurrencyContext'

/* AI-S1 Enquiry Concierge. For the demo it is a deterministic, rule-based agent that
   only answers from listing data and hands over to a human on request. */

const CITY_WORDS = { lahore: 'Lahore', lhr: 'Lahore', karachi: 'Karachi', khi: 'Karachi', islamabad: 'Islamabad', isb: 'Islamabad', isloo: 'Islamabad' }
const AREA_WORDS = ['gulberg', 'dha', 'bahria', 'clifton', 'f-7', 'f-11', 'e-11', 'blue area', 'enclave', 'model town', 'prism']

export function parseQuery(text) {
  const t = text.toLowerCase()
  const q = {}
  if (/\b(rent|kiray|kiraye|kiraya|lease|monthly)\b/.test(t)) q.purpose = 'rent'
  if (/\b(buy|purchase|khareed|for sale|invest)/.test(t)) q.purpose = 'sale'
  const bed = t.match(/(\d)\s*-?\s*(bed|bd|br|bedroom|kamr|kamar)/)
  if (bed) q.beds = +bed[1]
  if (/\b(flat|apartment|apt|studio)/.test(t)) q.type = 'Apartment'
  if (/\b(house|home|ghar|villa|kanal|marla)\b/.test(t) && !/plot/.test(t)) q.type = q.type || 'House'
  if (/\bplot/.test(t)) q.type = 'Plot'
  if (/\b(office|shop|commercial|dukan)/.test(t)) q.type = 'Commercial'
  if (/furnish/.test(t)) q.furnished = true
  if (/\bpark\b/.test(t)) q.park = true
  if (/\b(3d|tour|virtual)\b/.test(t)) q.tour = true
  Object.entries(CITY_WORDS).forEach(([k, v]) => { if (new RegExp(`\\b${k}\\b`).test(t)) q.city = v })
  AREA_WORDS.forEach((a) => { if (t.includes(a)) q.area = a })
  const money = t.match(/(\d+(?:\.\d+)?)\s*(crore|cr|lakh|lac|k|thousand)/)
  if (money) {
    const n = +money[1]
    const mult = { crore: 1e7, cr: 1e7, lakh: 1e5, lac: 1e5, k: 1e3, thousand: 1e3 }[money[2]]
    q.max = n * mult
  }
  return q
}

export function matchListings(q) {
  return listings.filter((l) => {
    if (l.status === 'Sold') return false
    if (q.purpose && l.purpose !== q.purpose) return false
    if (q.type && l.type !== q.type) return false
    if (q.beds && l.beds !== q.beds && !(q.beds >= 4 && l.beds >= 4)) return false
    if (q.furnished && !l.furnished) return false
    if (q.city && l.city !== q.city) return false
    if (q.area && !`${l.area} ${l.address}`.toLowerCase().includes(q.area)) return false
    if (q.max && l.price > q.max * 1.1) return false
    if (q.park && !(l.amenities.includes('Near park') || l.nearby.some((n) => n.kind === 'park' && parseFloat(n.dist) <= 2))) return false
    if (q.tour && !l.tourId) return false
    return true
  }).slice(0, 3)
}

function answerAbout(l, t) {
  const agent = agentById(l.agentId)
  if (/price|qeemat|kitne|cost|final|discount/.test(t)) return `${l.title} is listed at ${priceLabel(l)}.${l.priceHistory.length > 1 ? ' The price was reduced recently.' : ''} Whether there is room to negotiate is a question for ${agent.name}. I can pass it on if you share your number.`
  if (/size|area|sq|marla|kanal|big/.test(t)) return `It is ${l.sizeLabel}${l.sizeSqft ? ` (about ${l.sizeSqft.toLocaleString()} sq ft)` : ''}${l.beds ? ` with ${l.beds} bedrooms and ${l.baths} bathrooms` : ''}.`
  if (/parking|\bcar\b|garage/.test(t)) return l.parking ? `Yes, ${l.parking} parking space${l.parking > 1 ? 's are' : ' is'} included.` : 'There is no dedicated parking listed for this property.'
  if (/available|still|vacant|khali/.test(t)) return l.status === 'Available' ? `Yes, it is available. ${agent.name} has viewing slots this week.` : `It is currently ${l.status.toLowerCase()}. I can show you similar properties.`
  if (/furnish/.test(t)) return l.furnished ? 'Yes, it comes furnished.' : 'It is offered unfurnished.'
  if (/school|hospital|near|nearby|market/.test(t)) return `Nearby: ${l.nearby.slice(0, 3).map((n) => `${n.name} (${n.dist})`).join(', ')}.`
  return null
}

const PHONE = /(\+?\d[\d\s-]{9,15}\d)/

export default function Concierge() {
  const { currency } = useCurrency()
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  const nav = useNavigate()
  const ctx = useMemo(() => (loc.pathname.startsWith('/property/') ? listingBySlug(loc.pathname.split('/')[2]) : null), [loc.pathname])
  const createLead = useStore((s) => s.createLead)
  const bookViewing = useStore((s) => s.bookViewing)
  const [msgs, setMsgs] = useState([])
  const [input, setInput] = useState('')
  const [state, setState] = useState({ step: 'chat', contact: null, lead: null, focus: null })
  const [typing, setTyping] = useState(false)
  const end = useRef(null)
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [msgs, typing])
  useEffect(() => {
    if (open && !msgs.length) {
      setMsgs([{ from: 'ai', text: ctx ? `Hi, I can answer questions about ${ctx.title}: price, size, parking, what is nearby, or set up a viewing. I can also reply in Roman Urdu.` : 'Hi, tell me what you are looking for, for example “furnished 2-bed near the park in Lahore” or “5 marla plot under 1 crore”. Aap Roman Urdu mein bhi likh sakte hain.' }])
    }
  }, [open]) // eslint-disable-line

  const say = (m, delay = 650) => { setTyping(true); setTimeout(() => { setTyping(false); setMsgs((x) => [...x, { from: 'ai', ...m }]) }, delay) }
  const transcript = () => msgs.map((m) => ({ from: m.from, text: m.text }))

  const handle = (raw) => {
    const text = raw.trim()
    if (!text) return
    setMsgs((x) => [...x, { from: 'visitor', text }])
    setInput('')
    const t = text.toLowerCase()
    const focus = state.focus || ctx

    // contact details
    const phone = text.match(PHONE)
    if (state.step === 'contact' && phone) {
      const name = text.replace(PHONE, '').replace(/[,.:;-]|my name is|name|i am|mera naam|hai/gi, ' ').replace(/\s+/g, ' ').trim() || 'Website visitor'
      const contact = { name: name.replace(/\b\w/g, (c) => c.toUpperCase()), phone: phone[1].trim() }
      const lead = createLead({ ...contact, listingId: focus?.id, city: focus?.city, source: 'AI concierge', message: msgs.filter((m) => m.from === 'visitor').map((m) => m.text).join(' / '), chat: [...transcript(), { from: 'visitor', text }] })
      setState({ ...state, step: focus ? 'slots' : 'done', contact, lead })
      const agent = agentById(lead.agentId)
      if (state.handover) {
        say({ text: `Thank you, ${contact.name.split(' ')[0]}. I have passed this conversation to ${agent.name}, who will message you on WhatsApp shortly with everything you asked.`, handover: agent })
      } else if (focus) {
        say({ text: `Thank you, ${contact.name.split(' ')[0]}. ${agent.name} looks after ${focus.title}. Here are the next free viewing slots:`, slots: true, agentId: focus.agentId })
      } else {
        say({ text: `Thank you. ${agent.name} will contact you on WhatsApp with more options shortly.` })
      }
      return
    }

    if (/\b(human|agent|person|call me|insaan|banda|talk to|speak)\b/.test(t)) {
      if (state.contact) {
        const agent = agentById(state.lead.agentId)
        return say({ text: `I have passed this conversation to ${agent.name}. They will message you shortly.`, handover: agent })
      }
      setState({ ...state, step: 'contact', handover: true })
      return say({ text: 'Of course. Please share your name and phone number and I will hand this conversation to an agent with everything you have told me.' })
    }

    if (focus && /\b(tour|3d|virtual|walk)/.test(t) && focus.tourId) {
      say({ text: `Opening the 3D tour of ${focus.title}.` })
      return setTimeout(() => { setOpen(false); nav(`/property/${focus.slug}?tour=1`) }, 900)
    }

    if (focus && /(viewing|visit|see it|dekh|appointment|book)/.test(t)) {
      setState({ ...state, step: 'contact', focus })
      return say({ text: 'Happy to arrange that. Could I have your name and phone number?' })
    }

    if (focus) {
      const a = answerAbout(focus, t)
      if (a) return say({ text: a })
    }

    const q = parseQuery(text)
    if (Object.keys(q).length) {
      const found = matchListings(q)
      if (found.length) {
        setState({ ...state, step: 'contact', focus: found[0] })
        return say({ text: `I found ${found.length} match${found.length > 1 ? 'es' : ''}. Would you like to book a viewing? Just share your name and phone number.`, results: found })
      }
      return say({ text: 'I could not find an exact match right now. Share your name and number and an agent will send you new listings as soon as they come in.' })
    }
    say({ text: 'I can help with property searches, prices, sizes and viewings. Try “3 bed apartment in Karachi” or ask for a human agent.' })
  }

  const pickSlot = (at, agentId) => {
    const l = state.focus || ctx
    bookViewing({ leadInput: { ...state.contact, source: 'AI concierge' }, listingId: l.id, at, mode: 'in-person' })
    setMsgs((x) => [...x, { from: 'visitor', text: fmtDateTime(at) }])
    say({ text: `Booked: ${fmtDateTime(at)} with ${agentById(agentId).name}. You will receive a confirmation and a reminder the day before.` })
    setState({ ...state, step: 'done' })
  }

  const nextSlots = (agentId) => {
    const out = []
    const a = agentById(agentId)
    for (let i = 1; out.length < 3 && i < 10; i++) {
      const d = new Date(Date.now() + i * 864e5)
      if (!a.availability.days.includes(d.getDay())) continue
      d.setHours(i % 2 ? 11 : 16, 0, 0, 0)
      out.push(d.toISOString())
    }
    return out
  }

  return (
    <>
      {!open && (
        <button onClick={() => setOpen(true)} className={clsx('fixed right-4 z-[9999] btn btn-primary shadow-float rounded-full h-12 pl-4 pr-5', ctx ? 'bottom-24 lg:bottom-6' : 'bottom-6')}>
          <MessageCircle className="h-5 w-5" />Ask a question
        </button>
      )}
      {open && (
        <section className="fixed z-[9999] inset-x-0 bottom-0 sm:inset-auto sm:right-4 sm:bottom-4 sm:w-[390px] h-[min(620px,85vh)] flex flex-col rounded-t-2xl sm:rounded-2xl bg-white shadow-float border border-line animate-rise" aria-label="Property assistant">
          <header className="flex items-center justify-between gap-3 px-4 py-3 border-b border-line">
            <div>
              <p className="font-display font-semibold flex items-center gap-2">EstateSphere assistant <AiLabel /></p>
              <p className="text-xs text-slate">Answers from our listings. Ask for a person any time.</p>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => setOpen(false)} aria-label="Close assistant"><X className="h-5 w-5" /></button>
          </header>
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3" aria-live="polite">
            {msgs.map((m, i) => (
              <div key={i} className={clsx('flex', m.from === 'visitor' && 'justify-end')}>
                <div className={clsx('max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[15px] leading-relaxed', m.from === 'visitor' ? 'bg-ink text-white rounded-br-md' : 'bg-mist rounded-bl-md')}>
                  {m.text}
                  {m.results && (
                    <ul className="mt-2.5 space-y-2">
                      {m.results.map((l) => (
                        <li key={l.id}>
                          <Link to={`/property/${l.slug}`} onClick={() => setOpen(false)} className="flex gap-2.5 rounded-xl bg-white p-2 hover:shadow-lift">
                            <img src={l.cover} alt="" className="h-14 w-16 rounded-lg object-cover" />
                            <span className="min-w-0">
                              <span className="block text-sm font-semibold leading-snug line-clamp-2">{l.title}</span>
                              <span className="num block text-sm text-slate">{priceLabel(l, currency)}</span>
                              {l.tourId && <span className="inline-flex items-center gap-1 text-xs text-brass-dark font-semibold"><Icon360 className="h-3.5 w-3.5" />3D tour</span>}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                  {m.slots && state.step === 'slots' && (
                    <div className="mt-2.5 grid gap-1.5">
                      {nextSlots(m.agentId).map((s) => <button key={s} onClick={() => pickSlot(s, m.agentId)} className="btn btn-sm btn-outline justify-start num">{fmtDateTime(s)}</button>)}
                    </div>
                  )}
                  {m.handover && (
                    <p className="mt-2.5 flex items-center gap-2 rounded-xl bg-white p-2 text-sm"><Avatar agent={m.handover} size={28} /><span><strong>{m.handover.name}</strong> has joined the conversation</span></p>
                  )}
                </div>
              </div>
            ))}
            {typing && <div className="flex"><div className="rounded-2xl bg-mist px-4 py-3"><span className="inline-flex gap-1">{[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-1.5 rounded-full bg-slate animate-pulse" style={{ animationDelay: `${i * 150}ms` }} />)}</span></div></div>}
            <div ref={end} />
          </div>
          {msgs.length <= 1 && (
            <div className="flex gap-2 overflow-x-auto no-scrollbar px-4 pb-2">
              {(ctx ? ['What is the price?', 'Is there parking?', 'Book a viewing', 'Start the 3D tour'] : ['Furnished 2-bed near the park', 'Karachi flat with 3D tour', 'Plot under 3 crore', 'Talk to a person']).map((s) => (
                <button key={s} onClick={() => handle(s)} className="chip shrink-0 hover:bg-line">{s}</button>
              ))}
            </div>
          )}
          <form onSubmit={(e) => { e.preventDefault(); handle(input) }} className="flex gap-2 border-t border-line p-3 pb-[max(12px,env(safe-area-inset-bottom))]">
            <input className="field" value={input} onChange={(e) => setInput(e.target.value)} placeholder={state.step === 'contact' ? 'Your name and phone number' : 'Type your question'} aria-label="Message" />
            <button className="btn btn-primary px-3" aria-label="Send"><Send className="h-5 w-5" /></button>
          </form>
          <button onClick={() => handle('talk to a person')} className="mx-3 mb-3 -mt-1 inline-flex items-center justify-center gap-1.5 text-sm text-slate hover:text-ink"><UserRound className="h-4 w-4" />Talk to a person instead</button>
        </section>
      )}
    </>
  )
}

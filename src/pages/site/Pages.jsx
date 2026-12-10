import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Phone, Mail, MapPin, Clock, Languages, Star, X, Heart, ChevronDown, MessageCircle } from 'lucide-react'
import clsx from 'clsx'
import { MapContainer, TileLayer, Marker } from 'react-leaflet'
import L from 'leaflet'
import { agents, agentById } from '../../data/agents'
import { listings, listingById, CITIES, TYPES } from '../../data/listings'
import { areas, faqs } from '../../data/content'
import { Avatar, EmptyState, Field, Icon360 } from '../../components/ui'
import PropertyCard from '../../components/PropertyCard'
import { EnquiryForm } from '../../components/Forms'
import Calculator from '../../components/Calculator'
import { useStore } from '../../store/useStore'
import { priceLabel, pkr } from '../../lib/format'
import { usePageMeta } from '../../hooks/usePageMeta'

const PageHead = ({ title, text }) => (
  <div className="wrap pt-10 sm:pt-14">
    <h1 className="text-4xl sm:text-5xl font-semibold max-w-[20ch]">{title}</h1>
    {text && <p className="mt-3 text-lg text-slate max-w-2xl">{text}</p>}
  </div>
)

export function Agents() {
  usePageMeta('Our agents | EstateSphere', 'Meet the EstateSphere agents in Lahore, Karachi and Islamabad.')
  const [city, setCity] = useState('')
  const list = agents.filter((a) => !city || a.city === city)
  return (
    <>
      <PageHead title="Our agents" text="Every enquiry goes to a named agent who knows the area. Pick someone who speaks your language." />
      <div className="wrap mt-8">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by city">
          {['', ...CITIES].map((c) => <button key={c || 'all'} onClick={() => setCity(c)} aria-pressed={city === c} className={clsx('h-9 px-4 rounded-full text-sm font-semibold border', city === c ? 'bg-ink text-white border-ink' : 'bg-white border-line hover:border-ink/40')}>{c || 'All cities'}</button>)}
        </div>
        <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((a) => {
            const count = listings.filter((l) => l.agentId === a.id && l.status !== 'Sold').length
            return (
              <li key={a.id} className="card p-6 flex flex-col">
                <div className="flex items-center gap-4"><Avatar agent={a} size={64} /><div><h2 className="font-sans text-lg font-semibold tracking-normal"><Link to={`/agents/${a.id}`} className="hover:underline">{a.name}</Link></h2><p className="text-slate">{a.role}</p></div></div>
                <dl className="mt-5 space-y-2 text-[15px]">
                  <div className="flex gap-2.5"><dt><MapPin className="h-5 w-5 text-slate" /><span className="sr-only">Areas</span></dt><dd>{a.areas.join(', ')}</dd></div>
                  <div className="flex gap-2.5"><dt><Languages className="h-5 w-5 text-slate" /><span className="sr-only">Languages</span></dt><dd>{a.languages.join(', ')}</dd></div>
                  <div className="flex gap-2.5"><dt><Star className="h-5 w-5 text-slate" /><span className="sr-only">Rating</span></dt><dd className="num">{a.rating} rating, {a.sold} homes sold, {count} active listings</dd></div>
                </dl>
                <div className="mt-6 pt-5 border-t border-line grid grid-cols-2 gap-2 mt-auto">
                  <a href={`tel:${a.phone.replace(/\s/g, '')}`} className="btn btn-outline btn-sm"><Phone className="h-4 w-4" />Call</a>
                  <Link to={`/agents/${a.id}`} className="btn btn-primary btn-sm">View profile</Link>
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </>
  )
}

export function AgentProfile() {
  const a = agentById(useParams().id)
  usePageMeta(a ? `${a.name}, ${a.role} | EstateSphere` : 'Agent | EstateSphere', a?.bio)
  if (!a) return <div className="wrap py-20"><EmptyState title="Agent not found" action={<Link to="/agents" className="btn btn-primary">See all agents</Link>} /></div>
  const mine = listings.filter((l) => l.agentId === a.id)
  const active = mine.filter((l) => !['Sold', 'Rented'].includes(l.status))
  const sold = mine.filter((l) => ['Sold', 'Rented', 'Under offer'].includes(l.status))
  return (
    <div className="wrap pt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <Avatar agent={a} size={96} />
          <div>
            <h1 className="text-4xl font-semibold">{a.name}</h1>
            <p className="text-lg text-slate">{a.role}, with EstateSphere since {a.joined}</p>
            <p className="num mt-1 text-slate">{a.rating} rating from clients, {a.sold} homes sold or rented</p>
          </div>
        </div>
        <p className="mt-8 max-w-[65ch] text-[17px] leading-[1.7]">{a.bio}</p>
        <dl className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="card p-4"><dt className="text-sm text-slate">Areas</dt><dd className="mt-1 font-semibold">{a.areas.join(', ')}</dd></div>
          <div className="card p-4"><dt className="text-sm text-slate">Languages</dt><dd className="mt-1 font-semibold">{a.languages.join(', ')}</dd></div>
          <div className="card p-4"><dt className="text-sm text-slate">Office hours</dt><dd className="num mt-1 font-semibold">{a.availability.from}:00 to {a.availability.to}:00</dd></div>
        </dl>
        <h2 className="mt-12 text-2xl font-semibold">Current listings ({active.length})</h2>
        <div className="mt-5 grid gap-6 sm:grid-cols-2">{active.map((l) => <PropertyCard key={l.id} listing={l} showCompare={false} />)}</div>
        {sold.length > 0 && (
          <>
            <h2 className="mt-12 text-2xl font-semibold">Recent deals</h2>
            <ul className="mt-4 divide-y divide-line card">
              {sold.map((l) => <li key={l.id} className="flex items-center justify-between gap-4 p-4"><span><span className="block font-semibold">{l.title}</span><span className="text-sm text-slate">{l.area}, {l.city}</span></span><span className="text-sm font-semibold">{l.status}</span></li>)}
            </ul>
          </>
        )}
      </div>
      <aside>
        <div className="card p-5 lg:sticky lg:top-24">
          <h2 className="font-sans text-lg font-semibold tracking-normal">Contact {a.name.split(' ')[0]}</h2>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <a href={`tel:${a.phone.replace(/\s/g, '')}`} className="btn btn-outline btn-sm"><Phone className="h-4 w-4" />Call</a>
            <a href={`mailto:${a.email}`} className="btn btn-outline btn-sm"><Mail className="h-4 w-4" />Email</a>
          </div>
          <div className="mt-5"><EnquiryForm agentId={a.id} compact defaultMessage="" /></div>
        </div>
      </aside>
    </div>
  )
}

export function Contact() {
  usePageMeta('Contact us | EstateSphere', 'Call, message or visit the EstateSphere offices in Lahore, Karachi and Islamabad.')
  const offices = [
    { city: 'Lahore', addr: 'Office 4, Main Boulevard, Gulberg III', phone: '+92 42 3570 0000', lat: 31.512, lng: 74.344 },
    { city: 'Karachi', addr: 'Suite 12, Block 5, Clifton', phone: '+92 21 3580 0000', lat: 24.814, lng: 67.033 },
    { city: 'Islamabad', addr: '2nd floor, Jinnah Avenue, Blue Area', phone: '+92 51 2870 000', lat: 33.713, lng: 73.061 },
  ]
  return (
    <>
      <PageHead title="Talk to us" text="Send a message and an agent will reply within 15 minutes during office hours, Monday to Saturday, 10:00 to 19:00." />
      <div className="wrap mt-10 grid gap-10 lg:grid-cols-[1fr_1fr]">
        <div className="card p-6 sm:p-8"><h2 className="text-2xl font-semibold mb-5">Send a message</h2><EnquiryForm source="Website form" /></div>
        <div className="space-y-5">
          <div className="h-72 overflow-hidden rounded-2xl border border-line">
            <MapContainer center={[29.5, 70.5]} zoom={5} scrollWheelZoom={false} className="h-full w-full">
              <TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              {offices.map((o) => <Marker key={o.city} position={[o.lat, o.lng]} icon={L.divIcon({ className: '', html: `<span class="price-pin">${o.city}</span>`, iconSize: [0, 0] })} />)}
            </MapContainer>
          </div>
          <ul className="grid gap-3">
            {offices.map((o) => (
              <li key={o.city} className="card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div><h3 className="font-sans text-lg font-semibold tracking-normal">{o.city}</h3><p className="text-slate">{o.addr}</p></div>
                <div className="flex gap-2">
                  <a href={`tel:${o.phone.replace(/\s/g, '')}`} className="btn btn-outline btn-sm"><Phone className="h-4 w-4" />{o.phone}</a>
                  <a href={`https://wa.me/${o.phone.replace(/\D/g, '')}`} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm" aria-label={`WhatsApp the ${o.city} office`}><MessageCircle className="h-4 w-4" /></a>
                </div>
              </li>
            ))}
          </ul>
          <p className="flex items-center gap-2 text-slate"><Clock className="h-5 w-5" />Monday to Saturday, 10:00 to 19:00. Closed on public holidays.</p>
        </div>
      </div>
    </>
  )
}

export function About() {
  usePageMeta('About EstateSphere', 'A property agency built around honest pricing, fast replies and 3D tours.')
  return (
    <>
      <PageHead title="We would rather you saw the home before you drove across town" text="EstateSphere started in Lahore in 2016 with one idea: buyers and tenants waste too many afternoons on viewings that were never going to work." />
      <div className="wrap mt-12 grid gap-12 lg:grid-cols-2 items-start">
        <div className="space-y-5 text-[17px] leading-[1.75] max-w-[62ch]">
          <p>Today we have offices in Lahore, Karachi and Islamabad and a team of local agents who between them speak Urdu, English, Punjabi, Sindhi and Pashto. We list homes, plots and commercial property for sale and to rent.</p>
          <p>Most of our featured listings come with a full 3D tour and a floor plan, filmed by our own team. You can walk through every room on your phone, then book a viewing only when you already like what you have seen. Overseas buyers can shortlist from abroad and do the first viewing on a video call.</p>
          <p>Every enquiry, whether it comes from the website, a phone call or a tour, goes to a named agent and gets an answer within fifteen minutes during office hours. Prices are confirmed with owners, and price changes are shown on each listing.</p>
        </div>
        <img src="/media/t-oakwood/photo-living.jpg" alt="Family lounge in one of our listed homes" className="rounded-2xl w-full aspect-[4/3] object-cover" />
      </div>
      <div className="wrap mt-16"><Link to="/agents" className="btn btn-primary">Meet the team</Link></div>
    </>
  )
}

export function Faq() {
  usePageMeta('Questions and answers | EstateSphere', 'How 3D tours, viewings, enquiries and listings work at EstateSphere.')
  const [open, setOpen] = useState(0)
  return (
    <>
      <PageHead title="Questions and answers" />
      <div className="wrap mt-8 max-w-3xl">
        <ul className="divide-y divide-line border-y border-line">
          {faqs.map((f, i) => (
            <li key={f.q}>
              <h2>
                <button className="flex w-full items-center justify-between gap-4 py-5 text-left font-sans text-lg font-semibold tracking-normal" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
                  {f.q}<ChevronDown className={clsx('h-5 w-5 shrink-0 transition-transform', open === i && 'rotate-180')} />
                </button>
              </h2>
              {open === i && <p className="pb-5 text-[17px] leading-relaxed text-ink/85 max-w-[65ch] animate-fade">{f.a}</p>}
            </li>
          ))}
        </ul>
        <p className="mt-8 text-slate">Still have a question? <Link to="/contact" className="underline font-semibold text-ink">Contact us</Link>.</p>
      </div>
    </>
  )
}

export function Favourites() {
  usePageMeta('Saved properties | EstateSphere', 'Properties you have saved.')
  const favs = useStore((s) => s.favourites)
  const saved = useStore((s) => s.savedSearches)
  const list = favs.map(listingById).filter(Boolean)
  return (
    <>
      <PageHead title="Saved properties" text="Saved on this device. Create a free account to keep them on every device and get alerts for new matches." />
      <div className="wrap mt-8">
        {list.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{list.map((l) => <PropertyCard key={l.id} listing={l} />)}</div>
        ) : (
          <EmptyState icon={Heart} title="Nothing saved yet" text="Tap the heart on any property to keep it here." action={<Link to="/search" className="btn btn-primary">Browse properties</Link>} />
        )}
        {saved.length > 0 && (
          <section className="mt-14">
            <h2 className="text-2xl font-semibold">Saved searches</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {saved.map((s) => <li key={s.id}><Link to={`/search?${new URLSearchParams(Object.entries(s.params).filter(([, v]) => v && (!Array.isArray(v) || v.length)).map(([k, v]) => [k === 'fresh' ? 'new' : k, v === true ? '1' : String(v)]))}`} className="card block p-4 hover:shadow-lift"><span className="font-semibold">{s.label}</span><span className="block text-sm text-slate">Email alerts on</span></Link></li>)}
            </ul>
          </section>
        )}
      </div>
    </>
  )
}

export function Compare() {
  usePageMeta('Compare properties | EstateSphere', 'Compare up to three properties side by side.')
  const ids = useStore((s) => s.compare)
  const toggle = useStore((s) => s.toggleCompare)
  const list = ids.map(listingById).filter(Boolean)
  const rows = [
    ['Price', (l) => priceLabel(l)],
    ['Price per sq ft', (l) => (l.purpose === 'sale' && l.sizeSqft ? pkr(Math.round(l.price / l.sizeSqft), { compact: false }) : '—')],
    ['Location', (l) => `${l.area}, ${l.city}`],
    ['Type', (l) => l.type],
    ['Size', (l) => l.sizeLabel],
    ['Bedrooms', (l) => l.beds || '—'],
    ['Bathrooms', (l) => l.baths || '—'],
    ['Parking', (l) => l.parking || '—'],
    ['Furnished', (l) => (l.furnished ? 'Yes' : 'No')],
    ['3D tour', (l) => (l.tourId ? 'Yes' : 'No')],
    ['Built', (l) => l.yearBuilt || '—'],
    ['Features', (l) => l.amenities.join(', ')],
  ]
  return (
    <>
      <PageHead title="Compare properties" text="Add up to three properties from any search result." />
      <div className="wrap mt-8">
        {!list.length ? (
          <EmptyState title="Nothing to compare yet" text="Use the Compare button on property cards to add up to three properties." action={<Link to="/search" className="btn btn-primary">Browse properties</Link>} />
        ) : (
          <div className="overflow-x-auto card">
            <table className="w-full min-w-[640px] text-[15px]">
              <caption className="sr-only">Side-by-side comparison</caption>
              <thead>
                <tr>
                  <th className="w-40" />
                  {list.map((l) => (
                    <th key={l.id} className="p-4 text-left align-top font-normal">
                      <img src={l.cover} alt="" className="aspect-[4/3] w-full rounded-lg object-cover" />
                      <Link to={`/property/${l.slug}`} className="mt-3 block font-semibold hover:underline">{l.title}</Link>
                      <button onClick={() => toggle(l.id)} className="mt-1 inline-flex items-center gap-1 text-sm text-slate hover:text-ink"><X className="h-4 w-4" />Remove</button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(([label, fn]) => (
                  <tr key={label} className="border-t border-line">
                    <th scope="row" className="p-4 text-left font-medium text-slate align-top">{label}</th>
                    {list.map((l) => <td key={l.id} className="num p-4 align-top">{fn(l)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}

export function Sell() {
  usePageMeta('Sell or rent out your property | EstateSphere', 'Get a free valuation from a local agent within one working day.')
  const createLead = useStore((s) => s.createLead)
  const [v, setV] = useState({ purpose: 'sale', city: 'Lahore', type: 'House', area: '', size: '', beds: '', name: '', phone: '', email: '', notes: '' })
  const [err, setErr] = useState({})
  const [done, setDone] = useState(null)
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value })
  const submit = (e) => {
    e.preventDefault()
    const er = {}
    if (!v.area.trim()) er.area = 'Enter the area or society, for example DHA Phase 5.'
    if (!v.name.trim()) er.name = 'Enter your name.'
    if (!/^\+?[\d\s-]{10,16}$/.test(v.phone.trim())) er.phone = 'Enter a phone number, for example +92 300 1234567.'
    setErr(er)
    if (Object.keys(er).length) return
    const lead = createLead({ name: v.name, phone: v.phone, email: v.email, city: v.city, source: 'Valuation request', message: `Seller lead: wants to ${v.purpose === 'sale' ? 'sell' : 'rent out'} a ${v.size} ${v.type.toLowerCase()} in ${v.area}, ${v.city}. ${v.beds ? `${v.beds} bedrooms. ` : ''}${v.notes}`, requirements: { timeline: 'Seller' } })
    setDone(lead)
  }
  return (
    <>
      <PageHead title="Sell or rent out your property" text="Tell us about it and a local agent will call with a free valuation within one working day. We can also film a 3D tour." />
      <div className="wrap mt-10 grid gap-10 lg:grid-cols-[1.3fr_1fr] items-start">
        <div className="card p-6 sm:p-8">
          {done ? (
            <div role="status" className="animate-rise">
              <h2 className="text-2xl font-semibold">Valuation requested</h2>
              <p className="mt-2 text-[17px]">Thank you, {done.name.split(' ')[0]}. {agentById(done.agentId).name} will call you on {done.phone} within one working day. Your reference is {done.id}.</p>
              <Link to="/search" className="btn btn-outline mt-6">Browse properties</Link>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
              <fieldset className="sm:col-span-2">
                <legend className="label">I want to</legend>
                <div className="flex gap-2">{[['sale', 'Sell'], ['rent', 'Rent out']].map(([k, l]) => <label key={k} className={clsx('chip cursor-pointer border h-10 px-4', v.purpose === k ? 'border-ink bg-white font-semibold' : 'border-transparent')}><input type="radio" className="sr-only" checked={v.purpose === k} onChange={() => setV({ ...v, purpose: k })} />{l}</label>)}</div>
              </fieldset>
              <Field label="City" id="s-city"><select id="s-city" className="field" value={v.city} onChange={set('city')}>{CITIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
              <Field label="Area or society" id="s-area" error={err.area}><input id="s-area" className="field" value={v.area} onChange={set('area')} placeholder="DHA Phase 5" /></Field>
              <Field label="Property type" id="s-type"><select id="s-type" className="field" value={v.type} onChange={set('type')}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
              <Field label="Size" id="s-size"><input id="s-size" className="field" value={v.size} onChange={set('size')} placeholder="10 marla, 1 kanal, 1,800 sq ft" /></Field>
              <Field label="Bedrooms" id="s-beds"><input id="s-beds" className="field" inputMode="numeric" value={v.beds} onChange={set('beds')} /></Field>
              <Field label="Your name" id="s-name" error={err.name}><input id="s-name" className="field" value={v.name} onChange={set('name')} autoComplete="name" /></Field>
              <Field label="Phone" id="s-phone" error={err.phone}><input id="s-phone" className="field" value={v.phone} onChange={set('phone')} inputMode="tel" autoComplete="tel" /></Field>
              <Field label="Email (optional)" id="s-email"><input id="s-email" className="field" value={v.email} onChange={set('email')} type="email" /></Field>
              <div className="sm:col-span-2"><Field label="Anything else we should know?" id="s-notes"><textarea id="s-notes" rows={3} className="field" value={v.notes} onChange={set('notes')} /></Field></div>
              <button className="btn btn-primary sm:col-span-2">Request a free valuation</button>
            </form>
          )}
        </div>
        <ul className="space-y-6">
          {[['A valuation based on real sales', 'Your agent compares recent sales and current listings nearby, and explains the range.'], ['A 3D tour filmed for you', 'Listings with a tour get more serious enquiries and fewer wasted viewings.'], ['Updates without chasing', 'You see every enquiry and viewing on your listing and get a weekly summary.']].map(([t, d]) => (
            <li key={t}><h3 className="font-sans text-lg font-semibold tracking-normal">{t}</h3><p className="mt-1 text-slate leading-relaxed">{d}</p></li>
          ))}
        </ul>
      </div>
    </>
  )
}

export function CalculatorPage() {
  usePageMeta('Instalment and affordability calculator | EstateSphere', 'Estimate monthly instalments and the household income you need.')
  return (
    <>
      <PageHead title="Instalment and affordability calculator" text="Move the sliders to estimate a monthly instalment and the household income a bank will usually expect." />
      <div className="wrap mt-10 card p-6 sm:p-8"><Calculator /></div>
    </>
  )
}

export function Guides() {
  usePageMeta('Area guides | EstateSphere', 'Neighbourhood guides for Lahore, Karachi and Islamabad.')
  return (
    <>
      <PageHead title="Area guides" text="What each neighbourhood is like to live in, typical prices and what is available now." />
      <div className="wrap mt-10 space-y-14">
        {areas.map((a) => {
          const here = listings.filter((l) => l.city === a.city && l.area.toLowerCase().includes(a.name.toLowerCase().split(' ')[0]))
          return (
            <section key={a.name} className="grid gap-8 lg:grid-cols-[1fr_2fr]" aria-labelledby={`g-${a.name}`}>
              <div>
                <img src={a.image} alt="" className="aspect-[4/3] w-full rounded-2xl object-cover" />
                <p className="mt-4 text-sm text-slate">{a.city}</p>
                <h2 id={`g-${a.name}`} className="text-3xl font-semibold">{a.name}</h2>
                <p className="mt-2 text-slate leading-relaxed">{a.blurb} Average asking price {a.avgSale}.</p>
                <Link to={`/search?city=${a.city}&q=${encodeURIComponent(a.query.q)}`} className="btn btn-outline btn-sm mt-4">All properties in {a.name}</Link>
              </div>
              {here.length === 0 ? (
                <EmptyState title={`No listings in ${a.name} right now`} text="Save a search and we will email you when one is listed." action={<Link to={`/search?city=${a.city}`} className="btn btn-primary">See all of {a.city}</Link>} />
              ) : here.length === 1 ? (
                // A single listing takes the full width (photo on top, details below), so no empty column is left.
                <PropertyCard listing={here[0]} layout="wide" showCompare={false} />
              ) : (
                <div className="grid gap-6 sm:grid-cols-2 content-start">{here.slice(0, 2).map((l) => <PropertyCard key={l.id} listing={l} showCompare={false} />)}</div>
              )}
            </section>
          )
        })}
      </div>
    </>
  )
}

const SIMPLE = {
  careers: ['Careers', 'We hire agents, photographers and 3D tour specialists in Lahore, Karachi and Islamabad. Send your CV and a short note about the areas you know best to careers@estatesphere.demo.'],
  privacy: ['Privacy notice', 'When you send an enquiry, book a viewing or use the assistant, we store your name, phone number, email and message so that an agent can reply. If you open a 3D tour, we record which rooms you viewed and for how long, and share this with the agent handling your enquiry so they can answer better. We do not sell your details. You can ask us to delete your data at any time by emailing privacy@estatesphere.demo. This is a demonstration site and all data stays in your browser.'],
  terms: ['Terms of use', 'Listings are provided by owners and checked by our agents, but you should verify all details during a viewing. Prices can change. 3D tours and floor plans are a guide and not to scale. This is a demonstration site built by Pen Technologies; no real transactions take place.'],
}
export function Simple({ page }) {
  const [title, text] = SIMPLE[page]
  usePageMeta(`${title} | EstateSphere`, text.slice(0, 150))
  return (
    <>
      <PageHead title={title} />
      <div className="wrap mt-6"><p className="max-w-[65ch] text-[17px] leading-[1.75]">{text}</p></div>
    </>
  )
}

export function NotFound() {
  usePageMeta('Page not found | EstateSphere', '')
  return (
    <div className="wrap py-20">
      <EmptyState title="We could not find that page" text="The link may be old or mistyped. Try a search instead." action={<Link to="/search" className="btn btn-primary">Search properties</Link>} />
    </div>
  )
}

export function CookieBanner() {
  const [seen, setSeen] = useState(() => { try { return localStorage.getItem('es-cookies') } catch { return '1' } })
  if (seen) return null
  const choose = (v) => { try { localStorage.setItem('es-cookies', v) } catch { /* ignore */ } setSeen(v) }
  return (
    <div className="fixed inset-x-3 bottom-3 sm:left-auto sm:right-4 sm:bottom-4 sm:w-[400px] z-[85] card p-5 shadow-float animate-rise" role="region" aria-label="Cookie choices">
      <p className="text-[15px] leading-relaxed">We use essential cookies to keep the site working, and optional ones to see which listings people like. See our <Link to="/privacy" className="underline">privacy notice</Link>.</p>
      <div className="mt-4 flex gap-2"><button className="btn btn-primary btn-sm flex-1" onClick={() => choose('all')}>Accept all</button><button className="btn btn-outline btn-sm flex-1" onClick={() => choose('essential')}>Essential only</button></div>
    </div>
  )
}

import { lazy, Suspense, useState } from 'react'
import { Link } from 'react-router-dom'
import { Hand, ShieldCheck, Clock3, Eye, ChevronRight, Star } from 'lucide-react'
const HeroPano = lazy(() => import('../../components/HeroPano'))
import SearchPanel from '../../components/SearchPanel'
import PropertyCard from '../../components/PropertyCard'
import { Avatar, Icon360 } from '../../components/ui'
import { listings, interiorPhoto } from '../../data/listings'
import { agents } from '../../data/agents'
import { areas, testimonials, articles } from '../../data/content'
import { priceLabel, pkr, fmtDate } from '../../lib/format'
import { useCurrency } from '../../context/CurrencyContext'
import { useStore } from '../../store/useStore'
import { usePageMeta } from '../../hooks/usePageMeta'

const heroListing = listings[0]

export default function Home() {
  const { currency } = useCurrency()
  usePageMeta('EstateSphere: walk through it before you visit', 'Search homes, apartments, plots and offices in Lahore, Karachi and Islamabad, with 3D tours.')
  const featured = listings.filter((l) => l.featured && l.status !== 'Sold').slice(0, 6)
  const toured = listings.filter((l) => l.tourId)
  return (
    <>
      {/* Hero: a real room you can look around */}
      <section className="relative">
        <div className="relative h-[72vh] min-h-[520px] max-h-[780px] overflow-hidden bg-ink">
          <Suspense fallback={<img src="/media/t-city/poster-living.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />}><HeroPano src="/media/t-city/living.jpg" poster="/media/t-city/poster-living.jpg" yaw={0} /></Suspense>
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(14,35,41,.82)_0%,rgba(14,35,41,.45)_45%,rgba(14,35,41,0)_75%)]" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[rgba(14,35,41,.6)] to-transparent" />
          <div className="wrap relative h-full flex flex-col justify-end pb-24 sm:pb-28 pointer-events-none">
            <h1 className="max-w-[13ch] text-white text-[44px] leading-[1.02] sm:text-6xl lg:text-[80px] font-semibold animate-rise">
              Walk through it before you visit.
            </h1>
            <p className="mt-5 max-w-[46ch] text-white/85 text-lg leading-relaxed animate-rise [animation-delay:120ms]">
              Homes, plots and offices across Lahore, Karachi and Islamabad. Most featured listings come with a full 3D tour, so you only book viewings for places you already like.
            </p>
          </div>
          <div className="absolute right-4 sm:right-8 top-5 sm:top-auto sm:bottom-28 max-w-[300px] rounded-xl bg-white/95 backdrop-blur p-3.5 shadow-float">
            <p className="flex items-center gap-1.5 text-[13px] text-slate"><Hand className="h-4 w-4" />Drag to look around this room</p>
            <p className="mt-1 text-[15px] font-semibold leading-snug">Living room, {heroListing.title.split(',')[0]}, {heroListing.area}</p>
            <Link to={`/property/${heroListing.slug}?tour=1`} className="btn btn-tour btn-sm mt-3 w-full"><Icon360 />Enter the full tour</Link>
          </div>
        </div>
        <div className="wrap relative -mt-14 z-10">
          <SearchPanel />
        </div>
      </section>

      {/* Featured */}
      <section className="wrap mt-20" aria-labelledby="featured-h">
        <SectionHead id="featured-h" title="New and featured" text="Hand-picked by our agents this week. Prices are confirmed with each owner." link={{ to: '/search', label: 'See all properties' }} />
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((l) => <PropertyCard key={l.id} listing={l} />)}
        </div>
      </section>

      {/* Explore in 3D */}
      <section className="mt-24 bg-ink text-white py-16" aria-labelledby="tours-h">
        <div className="wrap">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 id="tours-h" className="text-3xl sm:text-4xl font-semibold">Explore in 3D</h2>
              <p className="mt-2 max-w-xl text-white/75 text-lg">Every room, at your own pace, on your phone or laptop. Tap a ring to walk to the next room.</p>
            </div>
            <Link to="/search?tour=1" className="btn bg-white/10 hover:bg-white/20 text-white self-start sm:self-auto">All listings with a tour</Link>
          </div>
          <ul className="mt-10 -mx-5 px-5 sm:mx-0 sm:px-0 flex gap-5 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-2">
            {toured.map((l) => <TourTile key={l.id} l={l} />)}
          </ul>
        </div>
      </section>

      {/* Areas */}
      <section className="wrap mt-24" aria-labelledby="areas-h">
        <SectionHead id="areas-h" title="Browse by area" text="Average asking prices are based on our current listings." link={{ to: '/guides', label: 'All area guides' }} />
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {areas.map((a) => {
            const count = listings.filter((l) => l.city === a.city && `${l.area}`.toLowerCase().includes(a.name.toLowerCase().split(' ')[0])).length
            return (
              <li key={a.name}>
                <Link to={`/search?city=${a.query.city}&q=${encodeURIComponent(a.query.q)}`} className="group block">
                  <div className="aspect-[4/5] overflow-hidden rounded-2xl bg-mist relative">
                    <img src={a.image} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                    <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-ink/85 to-transparent text-white">
                      <p className="text-sm text-white/80">{a.city}</p>
                      <h3 className="text-2xl font-semibold">{a.name}</h3>
                      <p className="num mt-1 text-sm text-white/85">{count} {count === 1 ? 'listing' : 'listings'}, average {a.avgSalePkr ? pkr(a.avgSalePkr, { currency }) : a.avgSale}</p>
                    </div>
                  </div>
                  <p className="mt-3 text-slate leading-relaxed">{a.blurb}</p>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>

      {/* Why us */}
      <section className="wrap mt-24 grid gap-12 lg:grid-cols-[1.1fr_1fr] items-start" aria-labelledby="why-h">
        <div>
          <h2 id="why-h" className="text-3xl sm:text-4xl font-semibold max-w-[18ch]">Fewer wasted viewings, faster answers</h2>
          <ul className="mt-8 space-y-7">
            <Reason icon={Eye} title="See every room first" text="3D tours and floor plans mean you only travel to see places that already fit. Overseas buyers can shortlist without flying in." />
            <Reason icon={Clock3} title="A reply within 15 minutes" text="Every enquiry gets an instant confirmation and a named agent. During office hours an agent replies within 15 minutes." />
            <Reason icon={ShieldCheck} title="Prices you can trust" text="Asking prices are confirmed with owners and every change shows up in the price history on the listing." />
          </ul>
        </div>
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line">
          {[['1,240', 'homes sold and rented since 2016'], ['9 min', 'average first reply this month'], ['4.9 of 5', 'average client rating'], ['38%', 'of buyers book after a 3D tour']].map(([n, l]) => (
            <div key={l} className="bg-white p-6">
              <dt className="sr-only">{l}</dt>
              <dd className="num font-display text-3xl sm:text-4xl font-semibold">{n}</dd>
              <dd className="mt-1 text-slate">{l}</dd>
            </div>
          ))}
          <p className="col-span-2 bg-white px-6 pb-4 text-xs text-slate">Sample figures for this demonstration.</p>
        </dl>
      </section>

      {/* Agents */}
      <section className="wrap mt-24" aria-labelledby="agents-h">
        <SectionHead id="agents-h" title="Meet the agents" text="Local specialists who speak your language, from Urdu and Punjabi to Sindhi and Pashto." link={{ to: '/agents', label: 'All agents' }} />
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {agents.map((a) => (
            <li key={a.id}>
              <Link to={`/agents/${a.id}`} className="card flex lg:flex-col items-center lg:items-start gap-4 p-5 h-full hover:shadow-lift transition-shadow">
                <Avatar agent={a} size={56} />
                <div>
                  <p className="font-semibold">{a.name}</p>
                  <p className="text-sm text-slate">{a.role}</p>
                  <p className="mt-1 text-sm text-slate">{a.languages.join(', ')}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Testimonials */}
      <section className="wrap mt-24" aria-labelledby="t-h">
        <h2 id="t-h" className="text-3xl sm:text-4xl font-semibold">What clients say</h2>
        <ul className="mt-8 grid gap-6 lg:grid-cols-3">
          {testimonials.map((t) => (
            <li key={t.name} className="card p-6 flex flex-col">
              <div className="flex gap-0.5 text-brass" aria-label="5 out of 5">{[...Array(5)].map((_, i) => <Star key={i} className="h-4 w-4 fill-current" />)}</div>
              <blockquote className="mt-4 text-lg leading-relaxed flex-1">“{t.text}”</blockquote>
              <p className="mt-5 font-semibold">{t.name}</p>
              <p className="text-sm text-slate">{t.where}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Articles */}
      <section className="wrap mt-24" aria-labelledby="a-h">
        <SectionHead id="a-h" title="Market notes" text="Practical guides from our agents." />
        <ul className="mt-8 grid gap-6 md:grid-cols-3">
          {articles.map((a) => (
            <li key={a.slug} className="group">
              <div className="aspect-[16/10] overflow-hidden rounded-2xl bg-mist"><img src={a.cover} alt="" loading="lazy" className="h-full w-full object-cover" /></div>
              <p className="mt-4 text-sm text-slate">{fmtDate(a.date)}, {a.minutes} min read</p>
              <h3 className="mt-1 text-xl font-semibold leading-snug">{a.title}</h3>
              <p className="mt-2 text-slate leading-relaxed">{a.summary}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* CTA + newsletter */}
      <section className="wrap mt-24 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl bg-brass/15 p-8 sm:p-10">
          <h2 className="text-3xl font-semibold max-w-[16ch]">Thinking of selling or renting out?</h2>
          <p className="mt-3 text-lg text-ink/80 max-w-md">Get a free valuation from a local agent within one working day. We can also film a 3D tour of your property.</p>
          <Link to="/sell" className="btn btn-primary mt-6">Request a valuation</Link>
        </div>
        <Newsletter />
      </section>
    </>
  )
}

function TourTile({ l }) {
  const { currency } = useCurrency()
  return (
    <li className="snap-start shrink-0 w-[82vw] sm:w-[380px]">
      <div className="group relative aspect-[4/3] overflow-hidden rounded-2xl bg-ink-soft">
        <img src={interiorPhoto(l)} alt={`Inside ${l.title}`} loading="lazy" className="h-full w-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-[1.03]" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/10 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-5">
          <p className="num text-white/80 text-sm">{priceLabel(l, currency)}</p>
          <h3 className="text-xl font-semibold leading-snug">{l.title}</h3>
          <p className="text-sm text-white/75">{l.area}, {l.city}</p>
          <div className="mt-4 flex gap-2">
            <Link to={`/property/${l.slug}?tour=1`} className="btn btn-tour btn-sm"><Icon360 />Start virtual tour</Link>
            <Link to={`/property/${l.slug}`} className="btn btn-sm bg-white/15 hover:bg-white/25 text-white">Details</Link>
          </div>
        </div>
      </div>
    </li>
  )
}

function SectionHead({ id, title, text, link }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
      <div>
        <h2 id={id} className="text-3xl sm:text-4xl font-semibold">{title}</h2>
        {text && <p className="mt-2 text-lg text-slate max-w-xl">{text}</p>}
      </div>
      {link && <Link to={link.to} className="inline-flex items-center gap-1 font-semibold text-ink hover:underline underline-offset-4 shrink-0">{link.label}<ChevronRight className="h-4 w-4" /></Link>}
    </div>
  )
}

const Reason = ({ icon: I, title, text }) => (
  <li className="flex gap-4">
    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-mist"><I className="h-5 w-5" /></span>
    <div>
      <h3 className="font-sans text-lg font-semibold tracking-normal">{title}</h3>
      <p className="mt-1 text-slate leading-relaxed max-w-md">{text}</p>
    </div>
  </li>
)

function Newsletter() {
  const [email, setEmail] = useState('')
  const [state, setState] = useState(null)
  const toast = useStore((s) => s.toast)
  const submit = (e) => {
    e.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setState('error')
    setState('done')
    toast('Subscribed. The next market update arrives on the 1st.')
  }
  return (
    <div className="rounded-2xl bg-white border border-line p-8 sm:p-10">
      <h2 className="text-3xl font-semibold">Monthly market update</h2>
      <p className="mt-3 text-lg text-slate max-w-md">New listings, price changes and one useful guide, once a month. No spam.</p>
      {state === 'done' ? (
        <p className="mt-6 font-semibold text-ok" role="status">You are subscribed with {email}.</p>
      ) : (
        <form onSubmit={submit} noValidate className="mt-6 flex flex-col sm:flex-row gap-2">
          <label htmlFor="nl-email" className="sr-only">Email address</label>
          <input id="nl-email" type="email" value={email} onChange={(e) => { setEmail(e.target.value); setState(null) }} className={`field ${state === 'error' ? 'border-bad' : ''}`} placeholder="you@example.com" aria-invalid={state === 'error'} />
          <button className="btn btn-primary">Subscribe</button>
        </form>
      )}
      {state === 'error' && <p className="mt-2 text-sm text-bad" role="alert">Enter a full email address, like name@example.com.</p>}
    </div>
  )
}

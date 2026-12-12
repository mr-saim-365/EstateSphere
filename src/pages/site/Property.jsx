import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { MapContainer, TileLayer, Marker } from 'react-leaflet'
import L from 'leaflet'
import {
  Share2, MapPin, BedDouble, Bath, Ruler, Car, CalendarRange, Home as HomeIcon, Hash, Images, LayoutPanelTop, X, ChevronLeft, ChevronRight,
  Phone, MessageCircle, CalendarDays, FileDown, GraduationCap, Hospital, ShoppingBag, Trees, TrainFront, Landmark, Check, Sofa, ShieldCheck, Dumbbell,
  ArrowUpDown, Sun, Mountain, Waves, Zap, Fence, Wind, Building2, ChevronDown, TrendingDown,
} from 'lucide-react'
import clsx from 'clsx'
import { listingBySlug, listings, interiorPhoto } from '../../data/listings'
import { agentById } from '../../data/agents'
import { useListing, useStore } from '../../store/useStore'
import { Avatar, Icon360, Modal, StatusBadge, EmptyState } from '../../components/ui'
import PropertyCard, { FavButton } from '../../components/PropertyCard'
import { lazy, Suspense } from 'react'
import tours from '../../data/tours.json'
const TourViewer = lazy(() => import('../../components/TourViewer'))
const getTour = (id) => tours[id]
import FloorPlan from '../../components/FloorPlan'
import Calculator from '../../components/Calculator'
import { EnquiryForm, BookingWidget } from '../../components/Forms'
import { priceLabel, pkr, fmtDate } from '../../lib/format'
import { useCurrency } from '../../context/CurrencyContext'
import { usePageMeta } from '../../hooks/usePageMeta'

const AMENITY_ICON = {
  Lift: ArrowUpDown, '24/7 security': ShieldCheck, Security: ShieldCheck, Gym: Dumbbell, 'Backup power': Zap, 'Rooftop terrace': Building2,
  'Covered parking': Car, Parking: Car, Garage: Car, 'City view': Building2, Lawn: Trees, 'Servant quarter': HomeIcon, 'Solar panels': Sun,
  'Double-glazed windows': Wind, 'Sea view': Waves, Pool: Waves, 'Hill view': Mountain, Furnished: Sofa, 'Near park': Trees, 'Near mosque': Landmark,
  Corner: Fence, Possession: Check, 'Boundary wall': Fence, 'Central air conditioning': Wind, Concierge: ShieldCheck,
}
const NEARBY_ICON = { school: GraduationCap, hospital: Hospital, shop: ShoppingBag, park: Trees, transport: TrainFront, mosque: Landmark }

export default function Property() {
  const { currency } = useCurrency()
  const { slug } = useParams()
  const base = listingBySlug(slug)
  const l = useListing(base)
  const [sp, setSp] = useSearchParams()
  const [tourOpen, setTourOpen] = useState(false)
  const [modal, setModal] = useState(null) // 'enquiry' | 'booking'
  const [lightbox, setLightbox] = useState(null)
  const [galleryTab, setGalleryTab] = useState('photos')
  const requestTour = useStore((s) => s.requestTour)
  const toast = useStore((s) => s.toast)

  usePageMeta(l ? `${l.title}, ${l.area} | ${priceLabel(l, currency)} | EstateSphere` : 'Property not found | EstateSphere', l ? `${l.beds ? `${l.beds} bed ` : ''}${l.type.toLowerCase()} in ${l.area}, ${l.city}. ${l.highlights[0]}.` : '', l?.cover)

  useEffect(() => { if (l && sp.get('tour') === '1' && l.tourId) setTourOpen(true) }, [slug]) // eslint-disable-line

  if (!l) {
    return <div className="wrap py-20"><EmptyState title="This property is no longer listed" text="It may have been sold or the link may be wrong." action={<Link to="/search" className="btn btn-primary">Search properties</Link>} /></div>
  }
  const agent = agentById(l.agentId)
  const tour = l.tourId ? getTour(l.tourId) : null
  const hasPlan = !!tour && tour.scenes.every((s) => s.plan)
  const similar = listings.filter((x) => x.id !== l.id && (x.city === l.city || x.type === l.type) && x.purpose === l.purpose).slice(0, 4)

  const openTour = () => setTourOpen(true)
  const closeTour = () => {
    setTourOpen(false)
    if (sp.get('tour')) { sp.delete('tour'); sp.delete('room'); setSp(sp, { replace: true, preventScrollReset: true }) }
  }
  const share = async () => {
    const url = `${location.origin}/property/${l.slug}`
    try {
      if (navigator.share && window.innerWidth < 768) await navigator.share({ title: l.title, text: `${l.title}, ${priceLabel(l)}`, url })
      else { await navigator.clipboard.writeText(url); toast('Link copied. It shows a preview card when pasted into WhatsApp.') }
    } catch { /* cancelled */ }
  }
  const askTour = () => { requestTour(l.id); toast(`Thanks. We have asked ${agent.name} to prepare a 3D tour of this property.`) }

  return (
    <div className="pb-28 lg:pb-10">
      {l.status === 'Draft' && (
        <div className="bg-brass/15 border-b border-brass/30"><p className="wrap py-2.5 text-[15px]"><strong>Draft preview.</strong> Visitors cannot find this listing until it is published from the back office.</p></div>
      )}
      {/* 1. Header */}
      <div className="wrap pt-6">
        <nav aria-label="Breadcrumb" className="text-sm text-slate">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li><Link to="/" className="hover:text-ink">Home</Link></li><li aria-hidden>/</li>
            <li><Link to={`/search?purpose=${l.purpose}`} className="hover:text-ink">{l.purpose === 'rent' ? 'Rent' : 'Buy'}</Link></li><li aria-hidden>/</li>
            <li><Link to={`/search?city=${l.city}`} className="hover:text-ink">{l.city}</Link></li><li aria-hidden>/</li>
            <li aria-current="page" className="text-ink truncate max-w-[50vw]">{l.area}</li>
          </ol>
        </nav>
        <div className="mt-4 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-md bg-ink text-white px-2 h-6 text-xs font-semibold">{l.purpose === 'rent' ? 'For rent' : 'For sale'}</span>
              <StatusBadge status={l.status} />
              {l.tourId && <span className="inline-flex items-center gap-1 rounded-md bg-brass/15 text-brass-dark px-2 h-6 text-xs font-semibold"><Icon360 className="h-3.5 w-3.5" />3D tour</span>}
            </div>
            <h1 className="mt-2.5 text-3xl sm:text-[42px] leading-tight font-semibold">{l.title}</h1>
            <p className="mt-2 inline-flex items-center gap-1.5 text-slate"><MapPin className="h-4 w-4 shrink-0" />{l.address}</p>
          </div>
          <div className="flex items-center gap-3 lg:flex-col lg:items-end">
            <p className="num font-display text-3xl sm:text-4xl font-semibold whitespace-nowrap">{priceLabel(l, currency)}</p>
            <div className="flex gap-2 ml-auto lg:ml-0">
              <FavButton id={l.id} />
              <button onClick={share} className="grid h-10 w-10 place-items-center rounded-full bg-mist hover:bg-line" aria-label="Share property"><Share2 className="h-5 w-5" /></button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Gallery */}
      <div className="wrap mt-6">
        <div className="flex gap-1 mb-3" role="tablist" aria-label="Media">
          <TabBtn on={galleryTab === 'photos'} onClick={() => setGalleryTab('photos')}><Images className="h-4 w-4" />Photos ({l.images.length + 1})</TabBtn>
          {hasPlan && <TabBtn on={galleryTab === 'plan'} onClick={() => setGalleryTab('plan')}><LayoutPanelTop className="h-4 w-4" />Floor plan</TabBtn>}
        </div>
        {galleryTab === 'photos' ? (
          <Gallery l={l} onOpen={setLightbox} onTour={openTour} onAskTour={askTour} />
        ) : (
          <div className="card p-6 sm:p-10 grid place-items-center">
            <FloorPlan scenes={tour.scenes} showSizes onPick={(id) => { setSp({ tour: '1', room: id }, { replace: true, preventScrollReset: true }); setTourOpen(true) }} className="w-full max-w-3xl" />
            <p className="mt-4 text-sm text-slate">Select a room to open it in the 3D tour.</p>
          </div>
        )}
      </div>

      <div className="wrap mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-12">
          {/* 3. Key facts */}
          <section aria-label="Key facts">
            <dl className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-px overflow-hidden rounded-2xl border border-line bg-line">
              <Fact icon={BedDouble} label="Bedrooms" value={l.beds || '—'} />
              <Fact icon={Bath} label="Bathrooms" value={l.baths || '—'} />
              <Fact icon={Ruler} label="Size" value={l.sizeLabel} />
              <Fact icon={Car} label="Parking" value={l.parking || '—'} />
              <Fact icon={CalendarRange} label="Built" value={l.yearBuilt || '—'} />
              <Fact icon={HomeIcon} label="Type" value={l.type} />
              <Fact icon={Hash} label="Reference" value={l.id} small />
            </dl>
          </section>

          {/* 4. Description */}
          <Description l={l} />

          {/* 5. Features */}
          <section aria-labelledby="feat-h">
            <h2 id="feat-h" className="text-2xl font-semibold">Features and amenities</h2>
            <ul className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3.5">
              {(l.furnished && !l.amenities.includes('Furnished') ? ['Furnished', ...l.amenities] : l.amenities).map((a) => {
                const I = AMENITY_ICON[a] || Check
                return <li key={a} className="flex items-center gap-3 text-[15px]"><span className="grid h-9 w-9 place-items-center rounded-lg bg-mist shrink-0"><I className="h-[18px] w-[18px]" /></span>{a}</li>
              })}
            </ul>
          </section>

          {/* 6. Virtual tour */}
          <section aria-labelledby="tour-h" id="virtual-tour">
            {tour ? (
              <div className="relative overflow-hidden rounded-2xl bg-ink text-white">
                <img src={interiorPhoto(l)} alt={`Inside ${l.title}`} className="h-[340px] sm:h-[420px] w-full object-cover opacity-80" loading="lazy" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
                  <h2 id="tour-h" className="text-3xl sm:text-4xl font-semibold">Explore this home in 3D</h2>
                  <p className="mt-2 max-w-lg text-white/80">{hasPlan ? `${tour.scenes.length} rooms, a floor plan you can tap and room sizes at every step.` : `${tour.scenes.length} places to stand, from the street outside to every room.`} Works on a phone, a computer or a VR headset.</p>
                  <button onClick={openTour} className="btn btn-tour mt-5 h-12 px-6 text-base"><Icon360 />Enter virtual tour</button>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-line p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 id="tour-h" className="text-2xl font-semibold">No 3D tour yet</h2>
                  <p className="mt-1 text-slate">We can ask {agent.name.split(' ')[0]} to film one, or show you around on a video call.</p>
                </div>
                <button onClick={askTour} className="btn btn-outline">Request a virtual tour</button>
              </div>
            )}
          </section>

          {/* 7. Floor plans */}
          {hasPlan && (
            <section aria-labelledby="plan-h">
              <div className="flex items-end justify-between gap-3">
                <h2 id="plan-h" className="text-2xl font-semibold">Floor plan</h2>
                <p className="text-sm text-slate">Ground floor, {Math.round(tour.scenes.reduce((a, s) => a + s.area, 0))} m² of rooms shown</p>
              </div>
              <div className="mt-5 grid gap-6 md:grid-cols-[1.4fr_1fr] items-start">
                <div className="card p-5"><FloorPlan scenes={tour.scenes} showSizes onPick={(id) => { setSp({ tour: '1', room: id }, { replace: true, preventScrollReset: true }); setTourOpen(true) }} className="w-full" /></div>
                <table className="w-full text-[15px]">
                  <caption className="sr-only">Room sizes</caption>
                  <thead><tr className="text-left text-sm text-slate"><th className="font-medium pb-2">Room</th><th className="font-medium pb-2 text-right">Size</th></tr></thead>
                  <tbody>{tour.scenes.map((s) => <tr key={s.id} className="border-t border-line"><td className="py-2.5">{s.name}</td><td className="num py-2.5 text-right">{s.size}</td></tr>)}</tbody>
                </table>
              </div>
            </section>
          )}

          {/* 8. Location */}
          <section aria-labelledby="loc-h">
            <h2 id="loc-h" className="text-2xl font-semibold">Location</h2>
            <p className="mt-1 text-slate">{l.area}, {l.city}. Distances are approximate.</p>
            <div className="mt-5 grid gap-6 md:grid-cols-[1.4fr_1fr]">
              <div className="h-72 overflow-hidden rounded-2xl border border-line">
                <MapContainer center={[l.lat, l.lng]} zoom={14} scrollWheelZoom={false} className="h-full w-full">
                  <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  <Marker position={[l.lat, l.lng]} icon={L.divIcon({ className: '', html: `<span class="price-pin active">${l.area}</span>`, iconSize: [0, 0] })} />
                </MapContainer>
              </div>
              <ul className="space-y-1">
                {l.nearby.map((n) => {
                  const I = NEARBY_ICON[n.kind] || MapPin
                  return (
                    <li key={n.name} className="flex items-center gap-3 py-2 border-b border-line last:border-0">
                      <I className="h-5 w-5 text-slate shrink-0" /><span className="flex-1 text-[15px]">{n.name}</span><span className="num text-sm text-slate">{n.dist}</span>
                    </li>
                  )
                })}
              </ul>
            </div>
          </section>

          {/* 9. Price and finance */}
          <section aria-labelledby="price-h">
            <h2 id="price-h" className="text-2xl font-semibold">Price and finance</h2>
            <div className="mt-5 grid gap-6 md:grid-cols-2">
              <div className="card p-5">
                <p className="text-slate">{l.purpose === 'rent' ? 'Monthly rent' : 'Asking price'}</p>
                <p className="num font-display text-3xl font-semibold">{priceLabel(l, currency)}</p>
                {l.purpose === 'sale' && l.sizeSqft > 0 && <p className="num text-sm text-slate mt-1">About {pkr(Math.round(l.price / l.sizeSqft), { compact: false, currency })} per sq ft</p>}
                {l.purpose === 'rent' && <p className="text-sm text-slate mt-1">Usually two months’ deposit and one month in advance.</p>}
                <h3 className="mt-5 font-sans text-base font-semibold tracking-normal">Price history</h3>
                <ol className="mt-2 space-y-2">
                  {[...l.priceHistory].reverse().map((h, i, arr) => (
                    <li key={h.date} className="flex items-center justify-between text-[15px]">
                      <span className="text-slate">{fmtDate(h.date)}{i === arr.length - 1 ? ', listed' : ''}</span>
                      <span className="num inline-flex items-center gap-1.5">{i < arr.length - 1 && h.price < arr[i + 1].price && <TrendingDown className="h-4 w-4 text-ok" aria-label="Reduced" />}{l.purpose === 'rent' ? pkr(h.price, { compact: false, currency }) : pkr(h.price, { currency })}</span>
                    </li>
                  ))}
                </ol>
              </div>
              {l.purpose === 'sale' ? (
                <div className="card p-5"><h3 className="font-sans text-base font-semibold tracking-normal mb-4">Instalment calculator</h3><Calculator price={l.price} compact /></div>
              ) : (
                <div className="card p-5 text-[15px] leading-relaxed">
                  <h3 className="font-sans text-base font-semibold tracking-normal">What the rent includes</h3>
                  <ul className="mt-3 space-y-2">{['Building maintenance', l.parking ? `${l.parking} parking space${l.parking > 1 ? 's' : ''}` : null, l.furnished ? 'Furniture and appliances' : null, 'Security and backup power'].filter(Boolean).map((x) => <li key={x} className="flex gap-2"><Check className="h-5 w-5 text-ok shrink-0" />{x}</li>)}</ul>
                  <p className="mt-3 text-slate">Electricity, gas and internet are paid by the tenant.</p>
                </div>
              )}
            </div>
          </section>

          {/* 11. Book a viewing */}
          {l.status !== 'Sold' && l.status !== 'Rented' && (
            <section aria-labelledby="book-h" id="book" className="card p-5 sm:p-7">
              <h2 id="book-h" className="text-2xl font-semibold">Book a viewing</h2>
              <p className="mt-1 mb-5 text-slate">Pick a slot from {agent.name}’s calendar. You will get a confirmation straight away.</p>
              <BookingWidget listing={l} />
            </section>
          )}

          {/* 12. Documents */}
          <section aria-labelledby="docs-h">
            <h2 id="docs-h" className="text-2xl font-semibold">Documents</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              <li><Link to={`/property/${l.slug}/brochure`} target="_blank" className="card flex items-center gap-3 p-4 hover:shadow-lift"><FileDown className="h-6 w-6 text-brass-dark" /><span><span className="block font-semibold">Property brochure</span><span className="text-sm text-slate">Print or save as PDF, with a QR code to the tour</span></span></Link></li>
              <li className="card flex items-center gap-3 p-4 text-slate"><FileDown className="h-6 w-6" /><span><span className="block font-semibold text-ink">Ownership documents</span><span className="text-sm">Shared by the agent after a viewing</span></span></li>
            </ul>
          </section>
        </div>

        {/* 10. Agent card (sticky on desktop) */}
        <aside className="hidden lg:block" aria-label="Contact the agent">
          <div className="sticky top-24 space-y-4">
            <div className="card p-5">
              <AgentHead agent={agent} />
              <div className="mt-4 grid grid-cols-2 gap-2">
                <a href={`tel:${agent.phone.replace(/\s/g, '')}`} className="btn btn-outline"><Phone className="h-4 w-4" />Call</a>
                <a href={`https://wa.me/${agent.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Hi, I am interested in ${l.title} (${l.id})`)}`} target="_blank" rel="noreferrer" className="btn btn-outline"><MessageCircle className="h-4 w-4" />WhatsApp</a>
              </div>
              {l.tourId && <button onClick={openTour} className="btn btn-tour w-full mt-2"><Icon360 />Start virtual tour</button>}
              <div className="mt-5 pt-5 border-t border-line">
                <h2 className="font-sans text-base font-semibold tracking-normal mb-3">Send an enquiry</h2>
                <EnquiryForm listing={l} compact />
              </div>
            </div>
            {l.openHouse && <p className="rounded-xl bg-brass/15 px-4 py-3 text-[15px]"><strong>Open house</strong> on {new Date(l.openHouse).toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}. No booking needed.</p>}
          </div>
        </aside>
      </div>

      {/* 13. Similar */}
      {similar.length > 0 && (
        <section className="wrap mt-16" aria-labelledby="sim-h">
          <h2 id="sim-h" className="text-2xl sm:text-3xl font-semibold">Similar properties</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{similar.map((x) => <PropertyCard key={x.id} listing={x} showCompare={false} />)}</div>
        </section>
      )}

      {/* Mobile agent card + sticky action bar */}
      <div className="lg:hidden wrap mt-10">
        <div className="card p-5"><AgentHead agent={agent} /></div>
      </div>
      <div className="lg:hidden fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 backdrop-blur px-3 pt-2 pb-[max(8px,env(safe-area-inset-bottom))]">
        <div className={clsx('grid gap-2', l.tourId ? 'grid-cols-4' : 'grid-cols-3')}>
          <a href={`tel:${agent.phone.replace(/\s/g, '')}`} className="btn btn-sm btn-ghost flex-col h-14 gap-0.5 text-xs"><Phone className="h-5 w-5" />Call</a>
          <button onClick={() => setModal('enquiry')} className="btn btn-sm btn-ghost flex-col h-14 gap-0.5 text-xs"><MessageCircle className="h-5 w-5" />Message</button>
          <button onClick={() => setModal('booking')} className="btn btn-sm btn-ghost flex-col h-14 gap-0.5 text-xs"><CalendarDays className="h-5 w-5" />Book viewing</button>
          {l.tourId && <button onClick={openTour} className="btn btn-sm btn-tour flex-col h-14 gap-0.5 text-xs"><Icon360 />Virtual tour</button>}
        </div>
      </div>

      <Modal open={modal === 'enquiry'} onClose={() => setModal(null)} title={`Ask ${agent.name.split(' ')[0]} about this property`}>
        <EnquiryForm listing={l} source={tourOpen ? '3D tour' : 'Website form'} defaultMessage={tourOpen ? `Hi, I just took the 3D tour of ${l.title}. ` : undefined} />
      </Modal>
      <Modal open={modal === 'booking'} onClose={() => setModal(null)} title="Book a viewing">
        <BookingWidget listing={l} source={tourOpen ? '3D tour' : 'Website form'} />
      </Modal>
      {lightbox !== null && <Lightbox images={[l.cover, ...l.images]} start={lightbox} title={l.title} onClose={() => setLightbox(null)} />}
      {tourOpen && tour && (
        <Suspense fallback={<div className="fixed inset-0 z-[65] grid place-items-center bg-[#0a1422] text-white/80">Opening the 3D tour…</div>}>
          <TourViewer listing={l} initialRoom={sp.get('room')} onClose={closeTour} onAsk={() => setModal('enquiry')} onBook={() => setModal('booking')} />
        </Suspense>
      )}
    </div>
  )
}

const TabBtn = ({ on, children, ...p }) => (
  <button role="tab" aria-selected={on} {...p} className={clsx('inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-sm font-semibold', on ? 'bg-ink text-white' : 'hover:bg-mist')}>{children}</button>
)

function Gallery({ l, onOpen, onTour, onAskTour }) {
  const imgs = [l.cover, ...l.images]
  const side = imgs.slice(1, 5)
  return (
    <div className="relative">
      <div className={clsx('grid gap-2 overflow-hidden rounded-2xl', side.length >= 2 ? 'md:grid-cols-[2fr_1fr] md:grid-rows-2 md:h-[520px]' : 'md:h-[520px]')}>
        <button onClick={() => onOpen(0)} className="relative md:row-span-2 block aspect-[4/3] md:aspect-auto bg-mist" aria-label="Open photo 1 full screen">
          <img src={imgs[0]} alt={`${l.title}, exterior`} className="h-full w-full object-cover" fetchPriority="high" />
        </button>
        {side.length >= 2 && (
          <div className="hidden md:grid grid-cols-2 grid-rows-2 gap-2 row-span-2">
            {side.slice(0, 4).map((src, i) => (
              <button key={src} onClick={() => onOpen(i + 1)} className="relative bg-mist overflow-hidden" aria-label={`Open photo ${i + 2} full screen`}>
                <img src={src} alt="" className="h-full w-full object-cover hover:scale-[1.03] transition-transform duration-500" loading="lazy" />
                {i === 3 && imgs.length > 5 && <span className="absolute inset-0 grid place-items-center bg-ink/55 text-white font-semibold">+{imgs.length - 5} photos</span>}
              </button>
            ))}
          </div>
        )}
      </div>
      {/* Start Virtual Tour sits on top of the main image */}
      <div className="absolute left-4 bottom-4 sm:left-6 sm:bottom-6 flex flex-wrap items-center gap-2">
        {l.tourId ? (
          <button onClick={onTour} className="btn btn-tour h-12 px-5 text-base shadow-float"><Icon360 />Start Virtual Tour</button>
        ) : (
          <button onClick={onAskTour} className="btn btn-sm bg-white/90 text-ink hover:bg-white">Request a virtual tour</button>
        )}
        <button onClick={() => onOpen(0)} className="btn btn-sm bg-white/90 text-ink hover:bg-white md:hidden"><Images className="h-4 w-4" />{imgs.length} photos</button>
      </div>
    </div>
  )
}

function Lightbox({ images, start, title, onClose }) {
  const [i, setI] = useState(start)
  const touch = useRef(null)
  const go = (d) => setI((x) => (x + d + images.length) % images.length)
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1) }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }) // eslint-disable-line
  return (
    <div className="fixed inset-0 z-[80] bg-[#070f19] text-white flex flex-col animate-fade" role="dialog" aria-modal="true" aria-label={`Photos of ${title}`}>
      <div className="flex items-center justify-between px-4 h-14">
        <p className="num text-sm text-white/75">{i + 1} / {images.length}</p>
        <button onClick={onClose} className="btn btn-sm bg-white/10 hover:bg-white/20 text-white"><X className="h-4 w-4" />Close</button>
      </div>
      <div className="relative flex-1 grid place-items-center px-2 sm:px-16"
        onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
        onTouchEnd={(e) => { const dx = e.changedTouches[0].clientX - touch.current; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1) }}>
        <img src={images[i]} alt={`${title}, photo ${i + 1}`} className="max-h-[78vh] max-w-full rounded-lg object-contain" />
        <button onClick={() => go(-1)} className="hidden sm:grid absolute left-4 top-1/2 -translate-y-1/2 h-12 w-12 place-items-center rounded-full bg-white/10 hover:bg-white/20" aria-label="Previous photo"><ChevronLeft /></button>
        <button onClick={() => go(1)} className="hidden sm:grid absolute right-4 top-1/2 -translate-y-1/2 h-12 w-12 place-items-center rounded-full bg-white/10 hover:bg-white/20" aria-label="Next photo"><ChevronRight /></button>
      </div>
      <ul className="flex gap-2 overflow-x-auto no-scrollbar justify-center px-4 py-4">
        {images.map((src, k) => (
          <li key={src + k}><button onClick={() => setI(k)} aria-current={k === i || undefined} className={clsx('block h-14 w-20 overflow-hidden rounded-md border-2', k === i ? 'border-brass-light' : 'border-transparent opacity-60 hover:opacity-100')}><img src={src} alt="" className="h-full w-full object-cover" /></button></li>
        ))}
      </ul>
    </div>
  )
}

const Fact = ({ icon: I, label, value, small }) => (
  <div className="bg-white p-4">
    <dt className="flex items-center gap-1.5 text-sm text-slate"><I className="h-4 w-4" />{label}</dt>
    <dd className={clsx('num mt-1 font-semibold', small ? 'text-[15px]' : 'text-lg')}>{value}</dd>
  </div>
)

function Description({ l }) {
  const [more, setMore] = useState(false)
  return (
    <section aria-labelledby="desc-h">
      <h2 id="desc-h" className="text-2xl font-semibold">About this property</h2>
      <ul className="mt-4 flex flex-wrap gap-2">{l.highlights.map((h) => <li key={h} className="chip h-auto py-1.5"><Check className="h-4 w-4 text-ok" />{h}</li>)}</ul>
      <div className={clsx('relative mt-4 max-w-[68ch] text-[17px] leading-[1.7] text-ink/90', !more && 'max-h-[7.5em] overflow-hidden')}>
        <p>{l.description}</p>
        <p className="mt-4">Reference {l.id}. Listed {fmtDate(l.listedAt)}. All information is supplied by the owner and checked by our agent; please verify measurements during your viewing.</p>
        {!more && <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-stone to-transparent" />}
      </div>
      <button onClick={() => setMore((m) => !m)} className="mt-2 inline-flex items-center gap-1 font-semibold underline underline-offset-4" aria-expanded={more}>
        {more ? 'Show less' : 'Read more'}<ChevronDown className={clsx('h-4 w-4 transition-transform', more && 'rotate-180')} />
      </button>
    </section>
  )
}

function AgentHead({ agent }) {
  return (
    <div className="flex items-center gap-3.5">
      <Avatar agent={agent} size={56} />
      <div className="min-w-0">
        <Link to={`/agents/${agent.id}`} className="font-semibold hover:underline">{agent.name}</Link>
        <p className="text-sm text-slate">{agent.role}</p>
        <p className="text-sm text-slate">Replies in about 9 minutes</p>
      </div>
    </div>
  )
}

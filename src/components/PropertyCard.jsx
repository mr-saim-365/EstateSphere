import { Link } from 'react-router-dom'
import { Heart, BedDouble, Bath, Ruler, MapPin, Plus, Check } from 'lucide-react'
import clsx from 'clsx'
import { Avatar, Icon360, StatusBadge } from './ui'
import { useListing, useStore } from '../store/useStore'
import { agentById } from '../data/agents'
import { priceLabel } from '../lib/format'
import { useCurrency } from '../context/CurrencyContext'

export function Facts({ l, className }) {
  return (
    <ul className={clsx('flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px] text-slate', className)}>
      {l.beds > 0 && <li className="inline-flex items-center gap-1.5"><BedDouble className="h-4 w-4" />{l.beds} bed</li>}
      {l.baths > 0 && <li className="inline-flex items-center gap-1.5"><Bath className="h-4 w-4" />{l.baths} bath</li>}
      <li className="inline-flex items-center gap-1.5"><Ruler className="h-4 w-4" />{l.sizeLabel}</li>
    </ul>
  )
}

export function FavButton({ id, className, light }) {
  const fav = useStore((s) => s.favourites.includes(id))
  const toggle = useStore((s) => s.toggleFav)
  return (
    <button
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(id) }}
      className={clsx('grid place-items-center h-10 w-10 rounded-full transition-colors', light ? 'bg-white/90 hover:bg-white' : 'bg-mist hover:bg-line', className)}
      aria-pressed={fav}
      aria-label={fav ? 'Remove from saved' : 'Save property'}
    >
      <Heart className={clsx('h-5 w-5', fav ? 'fill-bad text-bad' : 'text-ink')} />
    </button>
  )
}

export default function PropertyCard({ listing, layout = 'grid', showCompare = true }) {
  const { currency } = useCurrency()
  const l = useListing(listing)
  const agent = agentById(l.agentId)
  const inCompare = useStore((s) => s.compare.includes(l.id))
  const toggleCompare = useStore((s) => s.toggleCompare)
  const list = layout === 'list'
  const wide = layout === 'wide' // full-width card: photo across the top, details below, fills its container's height
  return (
    <article className={clsx('group relative card overflow-hidden hover:shadow-lift transition-shadow', list && 'sm:flex', wide && 'flex flex-col h-full')}>
      <div className={clsx('relative overflow-hidden bg-mist', list ? 'sm:w-[42%] shrink-0 aspect-[4/3] sm:aspect-auto' : wide ? 'aspect-[16/10] sm:aspect-auto sm:flex-1 sm:min-h-[260px]' : 'aspect-[4/3]')}>
        <img src={l.cover} alt={`${l.title}, ${l.area}`} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {l.tourId && <span className="inline-flex items-center gap-1.5 rounded-md bg-ink/85 text-white px-2 h-7 text-xs font-semibold backdrop-blur"><Icon360 className="h-4 w-4 text-brass-light" />3D tour</span>}
          {l.status !== 'Available' && <span className="rounded-md bg-white"><StatusBadge status={l.status} /></span>}
        </div>
        <FavButton id={l.id} light className="absolute right-3 top-3 z-10" />
      </div>
      <div className="p-4 sm:p-5 flex flex-col gap-2 flex-1">
        <p className="num font-display text-xl font-semibold">{priceLabel(l, currency)}</p>
        <h3 className="font-sans text-[16px] font-semibold leading-snug tracking-normal">
          <Link to={`/property/${l.slug}`} className="after:absolute after:inset-0 focus:outline-none">{l.title}</Link>
        </h3>
        <p className="inline-flex items-center gap-1.5 text-[14px] text-slate"><MapPin className="h-4 w-4" />{l.area}, {l.city}</p>
        <Facts l={l} className="mt-1" />
        <div className="mt-auto pt-3 flex items-center justify-between gap-3 border-t border-line/70">
          <span className="inline-flex items-center gap-2 text-sm text-slate min-w-0">
            <Avatar agent={agent} size={26} />
            <span className="truncate">{agent.name}</span>
          </span>
          {showCompare && (
            <button
              onClick={(e) => { e.preventDefault(); toggleCompare(l.id) }}
              className={clsx('relative z-10 inline-flex items-center gap-1 rounded-md px-2 h-8 text-sm font-medium', inCompare ? 'bg-ink text-white' : 'text-slate hover:bg-mist')}
              aria-pressed={inCompare}
            >
              {inCompare ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}Compare
            </button>
          )}
        </div>
      </div>
    </article>
  )
}

export function CardSkeleton() {
  return (
    <div className="card overflow-hidden">
      <div className="aspect-[4/3] animate-pulse bg-mist" />
      <div className="p-5 space-y-3">
        <div className="h-6 w-1/2 animate-pulse rounded bg-mist" />
        <div className="h-4 w-4/5 animate-pulse rounded bg-mist" />
        <div className="h-4 w-2/3 animate-pulse rounded bg-mist" />
      </div>
    </div>
  )
}

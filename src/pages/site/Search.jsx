import { useEffect, useMemo, useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { SlidersHorizontal, X, LayoutGrid, List, Map as MapIcon, BookmarkPlus } from 'lucide-react'
import clsx from 'clsx'
import PropertyCard, { CardSkeleton } from '../../components/PropertyCard'
import MapView from '../../components/MapView'
import { Drawer, EmptyState } from '../../components/ui'
import { LocationInput } from '../../components/SearchPanel'
import { readParams, toSearch, filterListings, PRICE_STEPS } from '../../lib/search'
import { CITIES, TYPES, AMENITIES, listings } from '../../data/listings'
import { pkr } from '../../lib/format'
import { useCurrency } from '../../context/CurrencyContext'
import { useStore } from '../../store/useStore'
import { usePageMeta } from '../../hooks/usePageMeta'

const PAGE = 9

export default function Search() {
  const { currency } = useCurrency()
  const [sp, setSp] = useSearchParams()
  const nav = useNavigate()
  const p = useMemo(() => readParams(sp), [sp])
  const [loading, setLoading] = useState(true)
  const [shown, setShown] = useState(PAGE)
  const [drawer, setDrawer] = useState(false)
  const [hover, setHover] = useState(null)
  const [bounds, setBounds] = useState(null)
  const [qDraft, setQDraft] = useState(p.q)
  const saveSearch = useStore((s) => s.saveSearch)
  const toast = useStore((s) => s.toast)
  const statusOverrides = useStore((s) => s.statusOverrides)

  const update = (patch) => { setBounds(null); setSp(toSearch({ ...p, ...patch }), { replace: false }) }
  useEffect(() => { setLoading(true); setShown(PAGE); const t = setTimeout(() => setLoading(false), 350); return () => clearTimeout(t) }, [sp])
  useEffect(() => { setQDraft(p.q) }, [p.q])

  const all = useMemo(() => filterListings(p, listings.map((l) => ({ ...l, status: statusOverrides[l.id] || l.status }))), [p, statusOverrides])
  const results = bounds ? all.filter((l) => bounds.contains([l.lat, l.lng])) : all

  const place = p.q ? `${p.q}${p.city ? `, ${p.city}` : ''}` : p.city || 'Pakistan'
  const what = p.type ? `${p.type === 'House' ? 'Houses' : p.type === 'Commercial' ? 'Commercial properties' : `${p.type}s`}` : 'Properties'
  const heading = `${what} ${p.purpose === 'rent' ? 'for rent' : p.purpose === 'sale' ? 'for sale' : ''} in ${place}`.replace(/\s+/g, ' ')
  usePageMeta(`${heading} | EstateSphere`, `${all.length} ${what.toLowerCase()} in ${place}. Filter by price, bedrooms and 3D tours.`)

  const chips = [
    p.purpose && ['purpose', p.purpose === 'rent' ? 'For rent' : 'For sale'],
    p.city && ['city', p.city],
    p.q && ['q', `“${p.q}”`],
    p.type && ['type', p.type],
    p.min && ['min', `From ${pkr(p.min, { currency })}`],
    p.max && ['max', `Up to ${pkr(p.max, { currency })}`],
    p.beds && ['beds', `${p.beds}+ beds`],
    p.baths && ['baths', `${p.baths}+ baths`],
    p.furnished && ['furnished', 'Furnished'],
    p.tour && ['tour', 'Has 3D tour'],
    p.fresh && ['fresh', 'New listings'],
    ...p.amenities.map((a) => ['amenity:' + a, a]),
  ].filter(Boolean)
  const removeChip = (k) => {
    if (k.startsWith('amenity:')) return update({ amenities: p.amenities.filter((a) => a !== k.slice(8)) })
    update({ [k]: k === 'purpose' || k === 'city' || k === 'q' || k === 'type' ? '' : k === 'furnished' || k === 'tour' || k === 'fresh' ? false : 0 })
  }
  const activeCount = chips.length

  return (
    <div className="wrap pt-6 pb-10">
      {/* Search bar */}
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); update({ q: qDraft }) }} role="search">
        <LocationInput className="flex-1" value={qDraft} onChange={setQDraft} onPick={(it) => it.slug ? nav(`/property/${it.slug}`) : update({ q: it.value, city: it.city || '' })} />
        <div className="hidden md:flex rounded-[10px] border border-line bg-white p-1">
          {[['', 'All'], ['sale', 'Buy'], ['rent', 'Rent']].map(([k, l]) => (
            <button type="button" key={l} onClick={() => update({ purpose: k, min: 0, max: 0 })} aria-pressed={p.purpose === k}
              className={clsx('px-3.5 rounded-md text-[15px] font-medium', p.purpose === k ? 'bg-ink text-white' : 'hover:bg-mist')}>{l}</button>
          ))}
        </div>
        <button className="btn btn-primary">Search</button>
        <button type="button" onClick={() => setDrawer(true)} className="lg:hidden btn btn-outline relative" aria-label="Filters">
          <SlidersHorizontal className="h-5 w-5" /><span className="hidden sm:inline">Filters</span>
          {activeCount > 0 && <span className="num absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-brass px-1 text-xs font-bold">{activeCount}</span>}
        </button>
      </form>

      <div className="mt-6 grid gap-8 lg:grid-cols-[264px_1fr]">
        <aside className="hidden lg:block" aria-label="Filters">
          <div className="sticky top-24 card p-5 max-h-[calc(100vh-7rem)] overflow-y-auto">
            <Filters p={p} update={update} />
          </div>
        </aside>

        <section aria-labelledby="results-h" className="min-w-0">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 id="results-h" className="text-2xl sm:text-3xl font-semibold">{heading}</h1>
              <p className="num mt-1 text-slate" aria-live="polite">{loading ? 'Searching…' : `${results.length} ${results.length === 1 ? 'result' : 'results'}${bounds ? ' in this map area' : ''}`}</p>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="sort" className="sr-only">Sort by</label>
              <select id="sort" className="field h-10 w-auto pr-8" value={p.sort} onChange={(e) => update({ sort: e.target.value })}>
                <option value="relevance">Most relevant</option>
                <option value="newest">Newest first</option>
                <option value="price-asc">Lowest price</option>
                <option value="price-desc">Highest price</option>
              </select>
              <div className="flex rounded-[10px] border border-line bg-white p-1" role="group" aria-label="View">
                {[['grid', LayoutGrid, 'Grid'], ['list', List, 'List'], ['map', MapIcon, 'Map']].map(([k, I, l]) => (
                  <button key={k} onClick={() => update({ view: k })} aria-pressed={p.view === k} aria-label={`${l} view`}
                    className={clsx('grid h-8 w-9 place-items-center rounded-md', p.view === k ? 'bg-ink text-white' : 'hover:bg-mist')}><I className="h-4 w-4" /></button>
                ))}
              </div>
              <button className="btn btn-outline btn-sm h-10" onClick={() => { saveSearch(p, heading); toast('Search saved. We will email you when new matches are listed.') }}>
                <BookmarkPlus className="h-4 w-4" /><span className="hidden sm:inline">Save search</span>
              </button>
            </div>
          </div>

          {chips.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2" aria-label="Active filters">
              {chips.map(([k, label]) => (
                <li key={k}><button onClick={() => removeChip(k)} className="chip hover:bg-line" aria-label={`Remove filter ${label}`}>{label}<X className="h-3.5 w-3.5" /></button></li>
              ))}
              <li><button onClick={() => { setBounds(null); setSp('') }} className="chip bg-transparent underline underline-offset-2">Clear all</button></li>
            </ul>
          )}

          {p.view === 'map' ? (
            <div className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
              <div className="order-2 xl:order-1 space-y-4 xl:max-h-[calc(100vh-14rem)] xl:overflow-y-auto xl:pr-2">
                {loading ? [0, 1].map((i) => <CardSkeleton key={i} />) : results.length ? results.map((l) => (
                  <div key={l.id} onMouseEnter={() => setHover(l.id)} onMouseLeave={() => setHover(null)} className={clsx('rounded-2xl', hover === l.id && 'ring-2 ring-brass')}>
                    <PropertyCard listing={l} layout="list" showCompare={false} />
                  </div>
                )) : <NoResults onClear={() => setSp('')} />}
              </div>
              <MapView className="order-1 xl:order-2 h-[420px] xl:h-[calc(100vh-14rem)] xl:sticky xl:top-24" items={all} activeId={hover} onHover={setHover} onSearchArea={setBounds} fitKey={sp.toString()} />
            </div>
          ) : loading ? (
            <div className={clsx('mt-6 grid gap-6', p.view === 'grid' ? 'sm:grid-cols-2 xl:grid-cols-3' : '')}>
              {[0, 1, 2, 3, 4, 5].map((i) => <CardSkeleton key={i} />)}
            </div>
          ) : results.length ? (
            <>
              <div className={clsx('mt-6 grid gap-6', p.view === 'grid' ? 'sm:grid-cols-2 xl:grid-cols-3' : '')}>
                {results.slice(0, shown).map((l) => <PropertyCard key={l.id} listing={l} layout={p.view === 'list' ? 'list' : 'grid'} />)}
              </div>
              {shown < results.length && (
                <div className="mt-10 text-center">
                  <p className="num text-sm text-slate">Showing {shown} of {results.length}</p>
                  <button className="btn btn-outline mt-3" onClick={() => setShown((s) => s + PAGE)}>Show more properties</button>
                </div>
              )}
            </>
          ) : <div className="mt-6"><NoResults onClear={() => setSp('')} /></div>}
        </section>
      </div>

      <Drawer open={drawer} onClose={() => setDrawer(false)} title="Filters"
        footer={<div className="flex gap-2"><button className="btn btn-outline flex-1" onClick={() => setSp('')}>Clear all</button><button className="btn btn-primary flex-[2]" onClick={() => setDrawer(false)}>Show {all.length} results</button></div>}>
        <Filters p={p} update={update} />
      </Drawer>
    </div>
  )
}

const NoResults = ({ onClear }) => (
  <EmptyState title="No properties match these filters" text="Try removing a filter or widening the price range. You can also save this search and we will email you when a match is listed."
    action={<button className="btn btn-primary" onClick={onClear}>Clear all filters</button>} />
)

function Group({ title, children }) {
  return (
    <fieldset className="border-b border-line pb-5 mb-5 last:border-0 last:mb-0 last:pb-0">
      <legend className="mb-2.5 font-semibold">{title}</legend>
      {children}
    </fieldset>
  )
}

function Toggle({ label, checked, onChange }) {
  return (
    <label className="flex items-center justify-between gap-3 py-1.5 cursor-pointer">
      <span className="text-[15px]">{label}</span>
      <span className="relative">
        <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="block h-6 w-11 rounded-full bg-line peer-checked:bg-ink transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-brass peer-focus-visible:outline-offset-2" />
        <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
      </span>
    </label>
  )
}

function Filters({ p, update }) {
  const { currency } = useCurrency()
  const steps = PRICE_STEPS[p.purpose || 'sale']
  const Pills = ({ k, opts }) => (
    <div className="flex flex-wrap gap-1.5">
      {opts.map(([v, l]) => (
        <button key={l} type="button" onClick={() => update({ [k]: v })} aria-pressed={p[k] === v}
          className={clsx('h-9 min-w-11 px-3 rounded-lg border text-sm font-medium', p[k] === v ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink/40')}>{l}</button>
      ))}
    </div>
  )
  return (
    <div>
      <Group title="Looking to">
        <Pills k="purpose" opts={[['', 'Any'], ['sale', 'Buy'], ['rent', 'Rent']]} />
      </Group>
      <Group title="City">
        <select className="field" value={p.city} onChange={(e) => update({ city: e.target.value })} aria-label="City">
          <option value="">All cities</option>
          {CITIES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </Group>
      <Group title="Property type">
        <Pills k="type" opts={[['', 'Any'], ...TYPES.map((t) => [t, t])]} />
      </Group>
      <Group title={p.purpose === 'rent' ? 'Monthly rent' : 'Price'}>
        <div className="grid grid-cols-2 gap-2">
          <select className="field" value={p.min} onChange={(e) => update({ min: +e.target.value })} aria-label="Minimum price">
            <option value={0}>No min</option>
            {steps.slice(1).map((s) => <option key={s} value={s}>{pkr(s, { currency })}</option>)}
          </select>
          <select className="field" value={p.max} onChange={(e) => update({ max: +e.target.value })} aria-label="Maximum price">
            <option value={0}>No max</option>
            {steps.slice(1).map((s) => <option key={s} value={s}>{pkr(s, { currency })}</option>)}
          </select>
        </div>
      </Group>
      <Group title="Bedrooms">
        <Pills k="beds" opts={[[0, 'Any'], [1, '1+'], [2, '2+'], [3, '3+'], [4, '4+'], [5, '5+']]} />
      </Group>
      <Group title="Bathrooms">
        <Pills k="baths" opts={[[0, 'Any'], [1, '1+'], [2, '2+'], [3, '3+'], [4, '4+']]} />
      </Group>
      <Group title="Show only">
        <Toggle label="Has 3D tour" checked={p.tour} onChange={(v) => update({ tour: v })} />
        <Toggle label="Furnished" checked={p.furnished} onChange={(v) => update({ furnished: v })} />
        <Toggle label="Listed in the last 14 days" checked={p.fresh} onChange={(v) => update({ fresh: v })} />
      </Group>
      <Group title="Amenities">
        <div className="space-y-1">
          {AMENITIES.filter((a) => a !== 'Furnished').map((a) => (
            <label key={a} className="flex items-center gap-2.5 py-1 cursor-pointer text-[15px]">
              <input type="checkbox" className="h-4 w-4 accent-[#0F1A2B]" checked={p.amenities.includes(a)} onChange={(e) => update({ amenities: e.target.checked ? [...p.amenities, a] : p.amenities.filter((x) => x !== a) })} />{a}
            </label>
          ))}
        </div>
      </Group>
    </div>
  )
}

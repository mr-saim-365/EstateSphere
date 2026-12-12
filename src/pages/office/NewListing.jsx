import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, ImagePlus, X, ChevronLeft, ChevronRight, Sparkles, Star, RotateCcw } from 'lucide-react'
import clsx from 'clsx'
import { useStore } from '../../store/useStore'
import { CITIES, TYPES, AMENITIES, listings } from '../../data/listings'
import { agents, agentById } from '../../data/agents'
import { AiLabel, Avatar, EmptyState, Field, Icon360 } from '../../components/ui'
import StatusMenu from '../../components/StatusMenu'
import { PageTitle } from './bits'
import { pkr } from '../../lib/format'
import { writeListing } from '../../lib/listingWriter'

const STEPS = ['Basics', 'Details', 'Photos', 'Description', 'Review']
const CITY_CODE = { Lahore: 'LHR', Karachi: 'KHI', Islamabad: 'ISB' }
const CITY_CENTRE = { Lahore: [31.52, 74.35], Karachi: [24.86, 67.01], Islamabad: [33.69, 73.05] }
const UNITS = { 'sq ft': 1, marla: 225, kanal: 4500 }
const MAX_PHOTOS = 8
const EXTRA_AMENITIES = ['Parking', 'Garage', 'Servant quarter', 'Rooftop terrace', 'Central air conditioning', 'Corner', 'Possession', 'Boundary wall', 'City view', 'Near mosque']

const blank = (session) => ({
  purpose: 'sale', type: 'Apartment', city: 'Lahore', area: '', address: '',
  price: '', size: '', unit: 'sq ft', beds: '', baths: '', parking: '', yearBuilt: '', furnished: false, amenities: [],
  photos: [], title: '', description: '', highlights: ['', '', ''],
  agentId: session?.role === 'Agent' ? session.agentId : agents[0].id,
})

const fromListing = (l) => {
  const unit = /kanal/.test(l.sizeLabel) ? 'kanal' : /marla/.test(l.sizeLabel) ? 'marla' : 'sq ft'
  return {
    purpose: l.purpose, type: l.type, city: l.city, area: l.area, address: l.address,
    price: String(l.price), size: String(parseFloat(l.sizeLabel.replace(/,/g, '')) || ''), unit,
    beds: l.beds ? String(l.beds) : '', baths: l.baths ? String(l.baths) : '', parking: l.parking ? String(l.parking) : '',
    yearBuilt: l.yearBuilt ? String(l.yearBuilt) : '', furnished: l.furnished, amenities: l.amenities,
    photos: l.photos || [], title: l.title, description: l.description,
    highlights: [...l.highlights, '', '', ''].slice(0, 3), agentId: l.agentId,
  }
}

/** Shrinks a photo in the browser so it can be kept in the demo's local storage. */
function compress(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, 1280 / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * scale)
      c.height = Math.round(img.height * scale)
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      resolve(c.toDataURL('image/jpeg', 0.72))
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error(`${file.name} could not be read`)) }
    img.src = url
  })
}

const num = (v) => (v === '' || v == null ? 0 : Number(String(v).replace(/[^\d.]/g, '')))

export default function NewListing() {
  const { id } = useParams()
  const nav = useNavigate()
  const session = useStore((s) => s.session)
  const existing = useStore((s) => s.customListings.find((l) => l.id === id))
  const { addListing, updateListing, toast } = useStore.getState()
  const editing = !!id
  const [step, setStep] = useState(0)
  const [f, setF] = useState(() => (existing ? fromListing(existing) : blank(session)))
  const [err, setErr] = useState({})
  const [tone, setTone] = useState('standard')
  const [busy, setBusy] = useState(false)
  const [drag, setDrag] = useState(false)
  const fileRef = useRef(null)

  const set = (k, v) => { setF((x) => ({ ...x, [k]: v })); if (err[k]) setErr((e) => ({ ...e, [k]: undefined })) }
  const isPlot = f.type === 'Plot'
  const sizeSqft = Math.round(num(f.size) * UNITS[f.unit])
  const sizeLabel = f.size ? (f.unit === 'sq ft' ? `${num(f.size).toLocaleString('en-PK')} sq ft` : `${num(f.size)} ${f.unit}`) : ''
  const facts = { ...f, price: num(f.price), beds: num(f.beds), baths: num(f.baths), parking: num(f.parking), yearBuilt: num(f.yearBuilt) || null, sizeLabel }

  if (editing && !existing) {
    return <EmptyState title="This listing cannot be edited here" text="Only listings created in the back office can be edited for now." action={<Link to="/office/listings" className="btn btn-primary">Back to listings</Link>} />
  }

  // ---------- validation per step
  const check = (s, publish = false) => {
    const e = {}
    if (s === 0) {
      if (!f.area.trim()) e.area = 'Enter the area or society, for example Gulberg III or DHA Phase 6.'
      if (!f.address.trim()) e.address = 'Enter the street address or building name.'
    }
    if (s === 1) {
      if (!num(f.price)) e.price = f.purpose === 'rent' ? 'Enter the monthly rent in PKR.' : 'Enter the asking price in PKR.'
      if (!num(f.size)) e.size = 'Enter the size.'
      if (!isPlot && f.type !== 'Commercial' && !num(f.beds)) e.beds = 'Enter the number of bedrooms.'
      if (!isPlot && !num(f.baths)) e.baths = 'Enter the number of bathrooms.'
      if (f.yearBuilt && (num(f.yearBuilt) < 1950 || num(f.yearBuilt) > new Date().getFullYear() + 3)) e.yearBuilt = 'Enter a year between 1950 and next year.'
    }
    if (s === 2 && publish && !f.photos.length) e.photos = 'Add at least one photo before publishing. You can still save a draft without photos.'
    if (s === 3) {
      if (f.title.trim().length < 10) e.title = 'Write a title of at least 10 characters, or press Write with AI.'
      if (f.description.trim().length < 60) e.description = 'Write at least a few sentences (60 characters), or press Write with AI.'
    }
    return e
  }
  const next = () => {
    const e = check(step)
    setErr(e)
    if (Object.keys(e).length) return
    if (step === 2 && !f.title && !f.description) generate(true)
    setStep((s) => Math.min(s + 1, STEPS.length - 1))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const goTo = (s) => {
    // you can always go back; going forward checks the steps in between
    for (let i = step; i < s; i++) { const e = check(i); if (Object.keys(e).length) { setErr(e); setStep(i); return } }
    setStep(s)
  }

  // ---------- photos
  const addFiles = async (files) => {
    const list = [...files].filter((x) => x.type.startsWith('image/'))
    if (!list.length) return
    const room = MAX_PHOTOS - f.photos.length
    if (room <= 0) return toast(`You can add up to ${MAX_PHOTOS} photos.`, 'warn')
    setBusy(true)
    try {
      const out = []
      for (const file of list.slice(0, room)) out.push(await compress(file))
      setF((x) => ({ ...x, photos: [...x.photos, ...out] }))
      setErr((e) => ({ ...e, photos: undefined }))
      if (list.length > room) toast(`Only ${room} more photo${room > 1 ? 's' : ''} fit. The limit is ${MAX_PHOTOS}.`, 'warn')
    } catch (e) { toast(e.message, 'warn') }
    setBusy(false)
  }
  const movePhoto = (i, d) => setF((x) => { const p = [...x.photos]; const j = i + d; if (j < 0 || j >= p.length) return x; [p[i], p[j]] = [p[j], p[i]]; return { ...x, photos: p } })
  const removePhoto = (i) => setF((x) => ({ ...x, photos: x.photos.filter((_, k) => k !== i) }))

  // ---------- AI writer
  function generate(silent = false) {
    const w = writeListing(facts, tone)
    setF((x) => ({ ...x, title: w.title, description: w.description, highlights: [...w.highlights, '', '', ''].slice(0, 3) }))
    setErr((e) => ({ ...e, title: undefined, description: undefined }))
    if (!silent) toast('Draft written from your details. Read it through and edit before publishing.')
  }

  // ---------- save
  const save = (status) => {
    const publish = status === 'Available'
    if (publish) {
      for (let s = 0; s < 4; s++) {
        const e = check(s, true)
        if (Object.keys(e).length) { setErr(e); setStep(s); toast('Some details are missing. They are marked in red.', 'warn'); return }
      }
    } else if (!f.area.trim()) { setErr({ area: 'Enter at least the area so you can find this draft later.' }); setStep(0); return }

    const listingId = existing?.id || `ES-${CITY_CODE[f.city]}-${Math.floor(5000 + Math.random() * 4999)}`
    const title = f.title.trim() || writeListing(facts).title
    const slug = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)}-${listingId.slice(-4)}`
    const [lat, lng] = existing ? [existing.lat, existing.lng] : CITY_CENTRE[f.city].map((v) => v + (Math.random() - 0.5) * 0.03)
    const today = new Date().toISOString().slice(0, 10)
    const priceHistory = existing
      ? (existing.price !== facts.price ? [...existing.priceHistory, { date: today, price: facts.price }] : existing.priceHistory)
      : [{ date: today, price: facts.price }]
    const listing = {
      id: listingId, slug, custom: true, realPhotos: true,
      title, type: f.type, purpose: f.purpose, price: facts.price,
      city: f.city, area: f.area.trim(), address: f.address.trim(),
      beds: facts.beds, baths: facts.baths, sizeSqft, sizeLabel, parking: facts.parking, yearBuilt: facts.yearBuilt,
      furnished: f.furnished, status, tourId: null, agentId: f.agentId, featured: false,
      listedAt: existing?.listedAt || today,
      photos: f.photos,
      cover: f.photos[0] || PLACEHOLDER, images: f.photos.slice(1),
      amenities: f.furnished && !f.amenities.includes('Furnished') ? f.amenities : f.amenities.filter((a) => a !== 'Furnished'),
      highlights: f.highlights.map((h) => h.trim()).filter(Boolean),
      description: f.description.trim() || writeListing(facts).description,
      lat, lng, nearby: existing?.nearby || [], priceHistory,
    }
    const ok = existing ? updateListing(existing.id, listing) : addListing(listing)
    if (!ok) { toast('Not saved: the demo’s browser storage is full. Use fewer photos or delete an old draft.', 'warn'); return }
    toast(publish ? `${title} is live on the website.` : `${title} saved as a draft. Only the back office can see it.`)
    nav('/office/listings')
  }

  const fid = (k) => `nl-${k}`
  const priceHint = num(f.price) ? `${pkr(num(f.price), { compact: f.purpose === 'sale', currency: 'PKR' })}${f.purpose === 'rent' ? ' a month' : ''}` : f.purpose === 'rent' ? 'Monthly rent' : 'Full asking price'

  return (
    <div className="max-w-5xl">
      <Link to="/office/listings" className="inline-flex items-center gap-1.5 text-sm text-slate hover:text-ink"><ArrowLeft className="h-4 w-4" />Listings</Link>
      <PageTitle title={editing ? `Edit ${existing.title}` : 'New listing'} text="Five short steps. You can save a draft at any point and publish when it is ready." />

      {/* step indicator */}
      <ol className="mb-6 grid grid-cols-5 gap-2" aria-label="Steps">
        {STEPS.map((s, i) => (
          <li key={s}>
            <button type="button" onClick={() => goTo(i)} aria-current={i === step ? 'step' : undefined}
              className={clsx('w-full text-left rounded-xl border px-3 py-2.5 transition-colors', i === step ? 'border-ink bg-white' : i < step ? 'border-transparent bg-mist hover:bg-line/60' : 'border-transparent bg-transparent hover:bg-mist/60')}>
              <span className={clsx('grid h-6 w-6 place-items-center rounded-full text-xs font-bold', i < step ? 'bg-ok text-white' : i === step ? 'bg-ink text-white' : 'bg-line text-slate')}>{i < step ? <Check className="h-3.5 w-3.5" /> : i + 1}</span>
              <span className={clsx('mt-1.5 block text-sm font-semibold', i > step && 'text-slate')}>{s}</span>
            </button>
          </li>
        ))}
      </ol>

      <div className="card p-5 sm:p-7">
        {step === 0 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <fieldset className="sm:col-span-2">
              <legend className="label">This property is for</legend>
              <Pills value={f.purpose} onChange={(v) => set('purpose', v)} options={[['sale', 'Sale'], ['rent', 'Rent']]} />
            </fieldset>
            <fieldset className="sm:col-span-2">
              <legend className="label">Property type</legend>
              <Pills value={f.type} onChange={(v) => set('type', v)} options={TYPES.map((t) => [t, t])} />
            </fieldset>
            <Field label="City" id={fid('city')}>
              <StatusMenu id={fid('city')} variant="field" size="md" block label="City" value={f.city} onChange={(v) => set('city', v)} options={CITIES.map((c) => ({ value: c, label: c }))} />
            </Field>
            <Field label="Area or society" id={fid('area')} error={err.area}>
              <input id={fid('area')} className={clsx('field', err.area && 'border-bad')} value={f.area} onChange={(e) => set('area', e.target.value)} placeholder="Gulberg III" list={fid('areas')} />
              <datalist id={fid('areas')}>{[...new Set(listings.filter((l) => l.city === f.city).map((l) => l.area))].map((a) => <option key={a} value={a} />)}</datalist>
            </Field>
            <div className="sm:col-span-2">
              <Field label="Address" id={fid('address')} error={err.address} hint="Shown on the listing. Use the building or street, not the flat number, if the owner prefers.">
                <input id={fid('address')} className={clsx('field', err.address && 'border-bad')} value={f.address} onChange={(e) => set('address', e.target.value)} placeholder="Skyline Residences, Main Boulevard, Gulberg III" />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Listing agent" id={fid('agent')}>
                {session.role === 'Agent'
                  ? <p className="flex items-center gap-2.5"><Avatar agent={agentById(f.agentId)} size={28} /><span className="font-medium">{agentById(f.agentId).name}</span><span className="text-sm text-slate">(you)</span></p>
                  : <StatusMenu id={fid('agent')} variant="field" size="md" block label="Listing agent" value={f.agentId} onChange={(v) => set('agentId', v)}
                      options={agents.map((a) => ({ value: a.id, label: a.name, hint: `${a.city}, ${a.areas.slice(0, 2).join(', ')}`, avatar: <Avatar agent={a} size={28} /> }))} />}
              </Field>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label={f.purpose === 'rent' ? 'Monthly rent (PKR)' : 'Asking price (PKR)'} id={fid('price')} error={err.price} hint={priceHint}>
              <input id={fid('price')} inputMode="numeric" className={clsx('field num', err.price && 'border-bad')} value={f.price ? num(f.price).toLocaleString('en-PK') : ''} onChange={(e) => set('price', e.target.value.replace(/[^\d]/g, ''))} placeholder={f.purpose === 'rent' ? '250,000' : '68,000,000'} />
            </Field>
            <Field label="Size" id={fid('size')} error={err.size} hint={sizeSqft && f.unit !== 'sq ft' ? `About ${sizeSqft.toLocaleString('en-PK')} sq ft` : ' '}>
              <div className="flex gap-2">
                <input id={fid('size')} inputMode="decimal" className={clsx('field num flex-1', err.size && 'border-bad')} value={f.size} onChange={(e) => set('size', e.target.value.replace(/[^\d.]/g, ''))} placeholder={f.unit === 'sq ft' ? '2150' : '10'} />
                <StatusMenu variant="field" size="md" label="Size unit" value={f.unit} onChange={(v) => set('unit', v)} options={Object.keys(UNITS).map((u) => ({ value: u, label: u }))} />
              </div>
            </Field>
            {!isPlot && (
              <>
                {f.type !== 'Commercial' && (
                  <Field label="Bedrooms" id={fid('beds')} error={err.beds}>
                    <Stepper id={fid('beds')} value={f.beds} onChange={(v) => set('beds', v)} invalid={!!err.beds} />
                  </Field>
                )}
                <Field label="Bathrooms" id={fid('baths')} error={err.baths}>
                  <Stepper id={fid('baths')} value={f.baths} onChange={(v) => set('baths', v)} invalid={!!err.baths} />
                </Field>
                <Field label="Parking spaces" id={fid('parking')}>
                  <Stepper id={fid('parking')} value={f.parking} onChange={(v) => set('parking', v)} />
                </Field>
                <Field label="Year built (optional)" id={fid('year')} error={err.yearBuilt}>
                  <input id={fid('year')} inputMode="numeric" maxLength={4} className={clsx('field num', err.yearBuilt && 'border-bad')} value={f.yearBuilt} onChange={(e) => set('yearBuilt', e.target.value.replace(/\D/g, ''))} placeholder="2022" />
                </Field>
                <label className="sm:col-span-2 flex items-center gap-3 rounded-xl border border-line px-4 py-3 cursor-pointer">
                  <input type="checkbox" className="h-5 w-5 accent-[#0F1A2B]" checked={f.furnished} onChange={(e) => set('furnished', e.target.checked)} />
                  <span><span className="font-semibold">Furnished</span><span className="block text-sm text-slate">Sold or rented with furniture and appliances</span></span>
                </label>
              </>
            )}
            <fieldset className="sm:col-span-2">
              <legend className="label">Features and amenities</legend>
              <div className="flex flex-wrap gap-2">
                {[...AMENITIES.filter((a) => a !== 'Furnished'), ...EXTRA_AMENITIES].map((a) => {
                  const on = f.amenities.includes(a)
                  return (
                    <button type="button" key={a} aria-pressed={on} onClick={() => set('amenities', on ? f.amenities.filter((x) => x !== a) : [...f.amenities, a])}
                      className={clsx('inline-flex items-center gap-1.5 h-9 px-3 rounded-full border text-sm font-medium', on ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink/40')}>
                      {on && <Check className="h-3.5 w-3.5" />}{a}
                    </button>
                  )
                })}
              </div>
            </fieldset>
          </div>
        )}

        {step === 2 && (
          <div>
            <div
              onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)}
              onDrop={(e) => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files) }}
              className={clsx('rounded-2xl border-2 border-dashed p-8 text-center transition-colors', drag ? 'border-brass bg-brass/10' : err.photos ? 'border-bad' : 'border-line')}>
              <ImagePlus className="mx-auto h-9 w-9 text-slate" strokeWidth={1.5} />
              <p className="mt-3 font-semibold">Drag photos here, or choose them from your computer</p>
              <p className="mt-1 text-sm text-slate">Up to {MAX_PHOTOS} photos. JPG, PNG, WebP or AVIF. Landscape photos look best.</p>
              <input ref={fileRef} type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} aria-label="Choose photos" />
              <button type="button" className="btn btn-outline mt-4" onClick={() => fileRef.current.click()} disabled={busy || f.photos.length >= MAX_PHOTOS}>{busy ? 'Adding photos…' : 'Choose photos'}</button>
            </div>
            {err.photos && <p className="mt-2 text-sm text-bad" role="alert">{err.photos}</p>}
            {f.photos.length > 0 && (
              <>
                <p className="mt-6 text-sm text-slate">The first photo is the cover shown in search results. Use the arrows to change the order.</p>
                <ul className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {f.photos.map((src, i) => (
                    <li key={i} className="relative overflow-hidden rounded-xl border border-line bg-mist">
                      <img src={src} alt={`Photo ${i + 1}`} className="aspect-[4/3] w-full object-cover" />
                      {i === 0 && <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-md bg-brass px-1.5 h-6 text-xs font-bold text-ink"><Star className="h-3.5 w-3.5" />Cover</span>}
                      <button type="button" onClick={() => removePhoto(i)} className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-white/90 hover:bg-white" aria-label={`Remove photo ${i + 1}`}><X className="h-4 w-4" /></button>
                      <div className="flex justify-between p-1.5">
                        <button type="button" onClick={() => movePhoto(i, -1)} disabled={i === 0} className="btn btn-ghost btn-sm h-7 px-2" aria-label="Move earlier"><ChevronLeft className="h-4 w-4" /></button>
                        <span className="num self-center text-xs text-slate">{i + 1}</span>
                        <button type="button" onClick={() => movePhoto(i, 1)} disabled={i === f.photos.length - 1} className="btn btn-ghost btn-sm h-7 px-2" aria-label="Move later"><ChevronRight className="h-4 w-4" /></button>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <p className="mt-6 flex items-center gap-2 rounded-xl bg-mist px-4 py-3 text-sm"><Icon360 className="h-5 w-5 shrink-0" />A 3D tour can be added after publishing. Send the 360° photos to the office and we link them to the listing.</p>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-brass/10 p-4">
              <div>
                <p className="font-semibold flex items-center gap-2"><Sparkles className="h-5 w-5 text-brass-dark" />Listing writer <AiLabel /></p>
                <p className="text-sm text-slate">Writes from the details you entered only. It never adds features you did not tick.</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusMenu variant="field" prefix="Tone" label="Writing tone" value={tone} onChange={setTone}
                  options={[{ value: 'standard', label: 'Standard', hint: 'Clear and factual' }, { value: 'luxury', label: 'Luxury', hint: 'Warmer, for premium homes' }, { value: 'short', label: 'Short', hint: 'Two sentences, for portals' }]} />
                <button type="button" className="btn btn-primary btn-sm h-9" onClick={() => generate()}>{f.description ? <RotateCcw className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}{f.description ? 'Rewrite' : 'Write with AI'}</button>
              </div>
            </div>
            <Field label="Title" id={fid('title')} error={err.title} hint={`${f.title.length} of 70 characters. Shown on cards and in search results.`}>
              <input id={fid('title')} maxLength={70} className={clsx('field', err.title && 'border-bad')} value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="Furnished 3-bed apartment in Gulberg III" />
            </Field>
            <Field label="Description" id={fid('desc')} error={err.description} hint={`${f.description.length} characters`}>
              <textarea id={fid('desc')} rows={7} className={clsx('field', err.description && 'border-bad')} value={f.description} onChange={(e) => set('description', e.target.value)} />
            </Field>
            <fieldset>
              <legend className="label">Three highlights (optional)</legend>
              <div className="grid gap-2 sm:grid-cols-3">
                {f.highlights.map((h, i) => <input key={i} aria-label={`Highlight ${i + 1}`} className="field" value={h} onChange={(e) => set('highlights', f.highlights.map((x, k) => (k === i ? e.target.value : x)))} placeholder={['Corner unit', 'Walk to the park', 'New kitchen'][i]} />)}
              </div>
            </fieldset>
          </div>
        )}

        {step === 4 && (
          <div className="grid gap-6 md:grid-cols-[1fr_1.2fr]">
            <div className="overflow-hidden rounded-2xl border border-line">
              <div className="aspect-[4/3] bg-mist">{f.photos[0] ? <img src={f.photos[0]} alt="Cover photo" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-slate text-sm">No photo yet</div>}</div>
              <div className="p-4">
                <p className="num font-display text-xl font-semibold">{num(f.price) ? `${pkr(num(f.price), { compact: f.purpose === 'sale', currency: 'PKR' })}${f.purpose === 'rent' ? ' / month' : ''}` : '—'}</p>
                <p className="font-semibold">{f.title || 'Untitled listing'}</p>
                <p className="text-sm text-slate">{f.area}, {f.city}</p>
                <p className="mt-1 text-sm text-slate">{[f.beds && `${f.beds} bed`, f.baths && `${f.baths} bath`, sizeLabel].filter(Boolean).join(', ')}</p>
              </div>
            </div>
            <dl className="space-y-3 text-[15px]">
              {[
                ['For', f.purpose === 'rent' ? 'Rent' : 'Sale'], ['Type', f.type], ['Address', f.address || '—'],
                ['Photos', `${f.photos.length}`], ['Features', f.amenities.join(', ') || '—'], ['Agent', agentById(f.agentId).name],
              ].map(([k, v]) => <div key={k} className="grid grid-cols-[110px_1fr] gap-3 border-b border-line pb-2.5"><dt className="text-slate">{k}</dt><dd>{v}</dd></div>)}
              <div><dt className="text-slate">Description</dt><dd className="mt-1 leading-relaxed line-clamp-6">{f.description || '—'}</dd></div>
            </dl>
          </div>
        )}

        {/* footer */}
        <div className="mt-8 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 border-t border-line pt-5">
          <div className="flex gap-2">
            {step > 0 && <button type="button" className="btn btn-ghost" onClick={() => setStep(step - 1)}><ChevronLeft className="h-4 w-4" />Back</button>}
            <button type="button" className="btn btn-ghost" onClick={() => save(existing?.status === 'Available' ? 'Available' : 'Draft')}>{existing?.status === 'Available' ? 'Save changes' : 'Save as draft'}</button>
          </div>
          {step < STEPS.length - 1
            ? <button type="button" className="btn btn-primary" onClick={next}>Continue to {STEPS[step + 1].toLowerCase()}<ChevronRight className="h-4 w-4" /></button>
            : <button type="button" className="btn btn-tour" onClick={() => save('Available')}><Check className="h-5 w-5" />{existing?.status === 'Available' ? 'Save and keep live' : 'Publish listing'}</button>}
        </div>
      </div>
    </div>
  )
}

const PLACEHOLDER = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#F2EDE5"/><text x="200" y="158" text-anchor="middle" font-family="sans-serif" font-size="18" fill="#5F6672">Photos coming soon</text></svg>')

function Pills({ value, onChange, options }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(([v, l]) => (
        <button type="button" key={v} aria-pressed={value === v} onClick={() => onChange(v)}
          className={clsx('h-10 px-4 rounded-[10px] border text-[15px] font-medium', value === v ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink/40')}>{l}</button>
      ))}
    </div>
  )
}

function Stepper({ id, value, onChange, invalid }) {
  const n = num(value)
  return (
    <div className={clsx('flex h-11 items-center rounded-[10px] border bg-white', invalid ? 'border-bad' : 'border-line')}>
      <button type="button" className="h-full w-11 text-lg text-slate hover:text-ink disabled:opacity-30" onClick={() => onChange(String(Math.max(0, n - 1)))} disabled={n <= 0} aria-label="Decrease">−</button>
      <input id={id} inputMode="numeric" className="num h-full w-full min-w-0 bg-transparent text-center text-[15px] outline-none" value={value} onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 2))} placeholder="0" />
      <button type="button" className="h-full w-11 text-lg text-slate hover:text-ink" onClick={() => onChange(String(Math.min(20, n + 1)))} aria-label="Increase">+</button>
    </div>
  )
}

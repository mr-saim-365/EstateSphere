import { listings } from '../data/listings'

export const PRICE_STEPS = {
  sale: [0, 5e6, 1e7, 2.5e7, 5e7, 7.5e7, 1e8, 1.5e8],
  rent: [0, 50000, 100000, 150000, 250000, 500000, 1000000, 2000000],
}

export function readParams(sp) {
  return {
    purpose: sp.get('purpose') || '',
    q: sp.get('q') || '',
    city: sp.get('city') || '',
    type: sp.get('type') || '',
    min: +sp.get('min') || 0,
    max: +sp.get('max') || 0,
    beds: +sp.get('beds') || 0,
    baths: +sp.get('baths') || 0,
    furnished: sp.get('furnished') === '1',
    tour: sp.get('tour') === '1',
    fresh: sp.get('new') === '1',
    amenities: sp.get('amenities') ? sp.get('amenities').split(',') : [],
    sort: sp.get('sort') || 'relevance',
    view: sp.get('view') || 'grid',
  }
}

export function toSearch(p) {
  const sp = new URLSearchParams()
  Object.entries(p).forEach(([k, v]) => {
    if (k === 'fresh') { if (v) sp.set('new', '1'); return }
    if (v === '' || v === 0 || v === false || v == null || (Array.isArray(v) && !v.length)) return
    if (k === 'sort' && v === 'relevance') return
    if (k === 'view' && v === 'grid') return
    sp.set(k, Array.isArray(v) ? v.join(',') : v === true ? '1' : String(v))
  })
  return sp.toString()
}

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ')

export function filterListings(p, source = listings) {
  let out = source.filter((l) => {
    if (l.status === 'Draft' || l.status === 'Archived') return false
    if (p.purpose && l.purpose !== p.purpose) return false
    if (p.city && l.city !== p.city) return false
    if (p.type && l.type !== p.type) return false
    if (p.min && l.price < p.min) return false
    if (p.max && l.price > p.max) return false
    if (p.beds && l.beds < p.beds) return false
    if (p.baths && l.baths < p.baths) return false
    if (p.furnished && !l.furnished) return false
    if (p.tour && !l.tourId) return false
    if (p.fresh && Date.now() - new Date(l.listedAt) > 14 * 864e5) return false
    if (p.amenities.length && !p.amenities.every((a) => (a === 'Furnished' ? l.furnished : l.amenities.includes(a)))) return false
    if (p.q) {
      const hay = norm(`${l.title} ${l.area} ${l.city} ${l.address} ${l.type} ${l.id}`)
      if (!norm(p.q).split(/\s+/).filter(Boolean).every((w) => hay.includes(w))) return false
    }
    return true
  })
  const rank = (l) => (l.status === 'Available' ? 0 : 1) * 10 + (l.featured ? 0 : 1) + (l.tourId ? 0 : 0.5)
  if (p.sort === 'newest') out = out.sort((a, b) => b.listedAt.localeCompare(a.listedAt))
  else if (p.sort === 'price-asc') out = out.sort((a, b) => a.price - b.price)
  else if (p.sort === 'price-desc') out = out.sort((a, b) => b.price - a.price)
  else out = out.sort((a, b) => rank(a) - rank(b))
  return out
}

/** Typeahead suggestions from areas, cities and listing titles. */
export function suggest(q) {
  if (!q || q.length < 2) return []
  const n = norm(q)
  const seen = new Set()
  const res = []
  listings.forEach((l) => {
    const area = `${l.area}, ${l.city}`
    if (norm(area).includes(n) && !seen.has(area)) { seen.add(area); res.push({ kind: 'Area', label: area, value: l.area, city: l.city }) }
  })
  ;['Lahore', 'Karachi', 'Islamabad'].forEach((c) => { if (norm(c).includes(n)) res.unshift({ kind: 'City', label: c, city: c, value: '' }) })
  listings.forEach((l) => { if (norm(l.title).includes(n) && res.length < 8) res.push({ kind: 'Listing', label: l.title, slug: l.slug }) })
  return res.slice(0, 7)
}

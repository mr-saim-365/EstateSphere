import { useEffect, useMemo, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import { Link } from 'react-router-dom'
import { pkr, priceLabel } from '../lib/format'

const shortPrice = (l) => (l.purpose === 'rent' ? `${pkr(l.price).replace('PKR ', '')}/mo` : pkr(l.price).replace('PKR ', '').replace(' crore', ' Cr').replace(' lakh', ' L'))

function pinIcon(label, active) {
  return L.divIcon({ className: '', html: `<span class="price-pin ${active ? 'active' : ''}">${label}</span>`, iconSize: [0, 0] })
}

function Clusters({ items, activeId, onHover }) {
  const map = useMap()
  const [zoom, setZoom] = useState(map.getZoom())
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) })
  const groups = useMemo(() => {
    const out = []
    items.forEach((l) => {
      const p = map.project([l.lat, l.lng], zoom)
      const g = out.find((g) => g.p.distanceTo(p) < 56)
      if (g) g.items.push(l)
      else out.push({ p, items: [l] })
    })
    return out
  }, [items, zoom, map])
  return groups.map((g, i) => {
    if (g.items.length > 1) {
      const lat = g.items.reduce((a, l) => a + l.lat, 0) / g.items.length
      const lng = g.items.reduce((a, l) => a + l.lng, 0) / g.items.length
      return (
        <Marker key={`c${i}`} position={[lat, lng]}
          icon={L.divIcon({ className: '', html: `<span class="price-pin" style="border-radius:999px;padding:8px 11px">${g.items.length} homes</span>`, iconSize: [0, 0] })}
          eventHandlers={{ click: () => map.flyTo([lat, lng], Math.min(zoom + 3, 15)) }} keyboard />
      )
    }
    const l = g.items[0]
    return (
      <Marker key={l.id} position={[l.lat, l.lng]} icon={pinIcon(shortPrice(l), l.id === activeId)}
        eventHandlers={{ mouseover: () => onHover?.(l.id), mouseout: () => onHover?.(null) }} keyboard>
        <Popup closeButton={false} offset={[0, -24]}>
          <Link to={`/property/${l.slug}`} className="block w-52 text-ink no-underline">
            <img src={l.cover} alt="" className="h-28 w-full rounded-md object-cover" />
            <span className="num mt-2 block font-semibold">{priceLabel(l)}</span>
            <span className="block text-[13px] leading-snug">{l.title}</span>
          </Link>
        </Popup>
      </Marker>
    )
  })
}

function FitBounds({ items, fitKey }) {
  const map = useMap()
  useEffect(() => {
    if (!items.length) return
    map.fitBounds(L.latLngBounds(items.map((l) => [l.lat, l.lng])).pad(0.25), { maxZoom: 14 })
    // eslint-disable-next-line
  }, [fitKey])
  return null
}

function AreaWatcher({ onMoved }) {
  const map = useMapEvents({ moveend: () => onMoved(map.getBounds()), dragend: () => onMoved(map.getBounds(), true) })
  return null
}

export default function MapView({ items, activeId, onHover, onSearchArea, className, fitKey }) {
  const [moved, setMoved] = useState(null)
  return (
    <div className={`relative overflow-hidden rounded-2xl border border-line ${className}`}>
      <MapContainer center={[31.0, 71.5]} zoom={5} scrollWheelZoom className="h-full w-full" attributionControl>
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <FitBounds items={items} fitKey={fitKey} />
        <Clusters items={items} activeId={activeId} onHover={onHover} />
        {onSearchArea && <AreaWatcher onMoved={(b, user) => user && setMoved(b)} />}
      </MapContainer>
      {moved && onSearchArea && (
        <button onClick={() => { onSearchArea(moved); setMoved(null) }} className="absolute left-1/2 top-3 z-[500] -translate-x-1/2 btn btn-sm btn-primary shadow-float">Search this area</button>
      )}
    </div>
  )
}

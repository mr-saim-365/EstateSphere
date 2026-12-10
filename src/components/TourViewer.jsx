import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Viewer } from '@photo-sphere-viewer/core'
import { MarkersPlugin } from '@photo-sphere-viewer/markers-plugin'
import { AutorotatePlugin } from '@photo-sphere-viewer/autorotate-plugin'
import { GyroscopePlugin } from '@photo-sphere-viewer/gyroscope-plugin'
import { X, MessageCircle, CalendarDays, Share2, Map as MapIcon, RotateCw, Pause, Maximize, Minimize, Smartphone, Heart, ChevronLeft, ChevronRight, Flag } from 'lucide-react'
import clsx from 'clsx'
import FloorPlan from './FloorPlan'
import { Icon360, Logo } from './ui'
import { useStore } from '../store/useStore'
import { priceLabel } from '../lib/format'
import { useCurrency } from '../context/CurrencyContext'
import { agentById } from '../data/agents'
import tours from '../data/tours.json'

const ARROW = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>'
const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export const getTour = (id) => tours[id]

/**
 * Full-screen 3D tour over the property page (SAL 5.4 / TOUR-01..03, 09, 10).
 * Closing returns the visitor to the same scroll position because the page underneath never unmounts.
 */
export default function TourViewer({ listing, initialRoom, onClose, onAsk, onBook }) {
  const { currency } = useCurrency()
  const tour = tours[listing.tourId]
  const startId = tour.scenes.some((s) => s.id === initialRoom) ? initialRoom : tour.start
  const box = useRef(null)
  const viewer = useRef(null)
  const markers = useRef(null)
  const autorotate = useRef(null)
  const gyro = useRef(null)
  const enteredAt = useRef(Date.now())
  const currentRef = useRef(startId)
  const [current, setCurrent] = useState(startId)
  const [yaw, setYaw] = useState(0)
  const [ready, setReady] = useState(false)
  const [progress, setProgress] = useState(8)
  const [visited, setVisited] = useState([startId])
  const [rotating, setRotating] = useState(!reduceMotion())
  const hasPlan = tour.scenes.every((s) => s.plan)
  const [planOpen, setPlanOpen] = useState(() => hasPlan && window.innerWidth >= 768)
  const [ended, setEnded] = useState(false)
  const [nudge, setNudge] = useState(false)
  const [nudged, setNudged] = useState(false)
  const [info, setInfo] = useState(null)
  const [fs, setFs] = useState(false)
  const [gyroOk, setGyroOk] = useState(false)
  const [gyroOn, setGyroOn] = useState(false)
  const track = useStore((s) => s.trackTour)
  const toast = useStore((s) => s.toast)
  const fav = useStore((s) => s.favourites.includes(listing.id))
  const toggleFav = useStore((s) => s.toggleFav)

  const scene = (id) => tour.scenes.find((s) => s.id === id)
  const src = (id) => `/media/${tour.id}/${id}.jpg`

  const flushTime = useCallback(() => {
    const secs = Math.round((Date.now() - enteredAt.current) / 1000)
    const s = scene(currentRef.current)
    if (secs > 0) track(listing.id, { room: { id: s.id, name: s.name, seconds: secs } })
    enteredAt.current = Date.now()
  }, [listing.id]) // eslint-disable-line

  const markersFor = (id) => {
    const s = scene(id)
    const list = s.hotspots.map((h) => ({
      id: `go-${h.target}`,
      position: { yaw: h.yaw, pitch: Math.max(h.pitch, -0.35) },
      html: `<div class="hotspot"><span class="hotspot-ring">${ARROW}</span><span class="hotspot-label">${h.label}</span></div>`,
      anchor: 'center left',
      data: { target: h.target },
    }))
    if (s.size) list.push({
      id: 'info',
      position: { yaw: s.hotspots[0] ? s.hotspots[0].yaw + Math.PI : 0, pitch: -0.75 },
      html: '<div class="infopoint" aria-label="Room details">i</div>',
      anchor: 'center center',
      tooltip: { content: `${s.name}: ${s.size}`, position: 'top center' },
      data: { info: true },
    })
    return list
  }

  const goTo = useCallback((id) => {
    if (id === currentRef.current || !viewer.current) return
    flushTime()
    const s = scene(id)
    const from = scene(currentRef.current)
    const h = from.hotspots.find((x) => x.target === id)
    currentRef.current = id
    setCurrent(id)
    setInfo(null)
    setVisited((v) => (v.includes(id) ? v : [...v, id]))
    markers.current.clearMarkers()
    viewer.current
      .setPanorama(src(id), {
        transition: reduceMotion() ? false : { effect: 'fade', speed: 900, rotation: false },
        position: { yaw: h ? h.yaw : 0, pitch: 0 },
        showLoader: false,
      })
      .then(() => markers.current.setMarkers(markersFor(id)))
    // eslint-disable-next-line
  }, [flushTime])

  // init viewer (deferred one tick so React StrictMode's mount/unmount/mount does not start two texture loads)
  useEffect(() => {
    let v = null
    let raf = 0
    const onFs = () => setFs(!!document.fullscreenElement)
    const timer = setTimeout(() => {
    const first = scene(startId)
    v = new Viewer({
      container: box.current,
      panorama: src(startId),
      navbar: false,
      defaultYaw: first.view ?? (first.hotspots[0] ? first.hotspots[0].yaw : 0),
      defaultPitch: -0.05,
      defaultZoomLvl: 20,
      minFov: 35,
      maxFov: 100,
      mousewheel: true,
      keyboard: 'always',
      loadingTxt: '',
      plugins: [
        [MarkersPlugin, { markers: markersFor(startId) }],
        [AutorotatePlugin, { autostartDelay: reduceMotion() ? null : 2500, autostartOnIdle: !reduceMotion(), autorotateSpeed: '0.6rpm', autorotatePitch: -0.05 }],
        GyroscopePlugin,
      ],
    })
    viewer.current = v
    markers.current = v.getPlugin(MarkersPlugin)
    autorotate.current = v.getPlugin(AutorotatePlugin)
    gyro.current = v.getPlugin(GyroscopePlugin)
    gyro.current.isSupported().then(setGyroOk).catch(() => {})
    v.addEventListener('load-progress', (e) => setProgress(Math.max(8, e.progress)))
    v.addEventListener('ready', () => { setReady(true); enteredAt.current = Date.now() }, { once: true })
    v.addEventListener('position-updated', ({ position }) => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => setYaw(position.yaw))
    })
    autorotate.current.addEventListener('autorotate', (e) => setRotating(e.autorotateEnabled))
    gyro.current.addEventListener('gyroscope-updated', (e) => setGyroOn(e.gyroscopeEnabled))
    markers.current.addEventListener('select-marker', ({ marker }) => {
      if (marker.data?.target) goTo(marker.data.target)
      if (marker.data?.info) setInfo((x) => (x ? null : scene(currentRef.current)))
    })
    document.addEventListener('fullscreenchange', onFs)
    track(listing.id, {})
    }, 0)
    return () => {
      clearTimeout(timer)
      cancelAnimationFrame(raf)
      document.removeEventListener('fullscreenchange', onFs)
      v?.destroy()
    }
    // eslint-disable-next-line
  }, [])

  // keyboard: Escape closes (unless a modal is open above us)
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !document.querySelector('[aria-modal="true"][role="dialog"]:not([data-tour])')) close()
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
    // eslint-disable-next-line
  }, [])

  // keep the current room's thumbnail in view
  useEffect(() => {
    document.querySelector('[data-tour] [aria-label="Rooms"] [aria-current="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: reduceMotion() ? 'auto' : 'smooth' })
  }, [current])

  // gentle prompt after the visitor has seen three rooms
  useEffect(() => {
    if (visited.length === 3 && !nudged) { setNudge(true); setNudged(true) }
    if (visited.length === tour.scenes.length && !ended) {
      const t = setTimeout(() => setEnded(true), 6000)
      return () => clearTimeout(t)
    }
    // eslint-disable-next-line
  }, [visited.length])

  const close = () => { flushTime(); if (document.fullscreenElement) document.exitFullscreen(); onClose() }
  const act = (name, fn) => { flushTime(); track(listing.id, { action: name }); fn?.() }
  const share = async () => {
    act('Share')
    const url = `${location.origin}/property/${listing.slug}?tour=1&room=${current}`
    try {
      if (navigator.share && window.innerWidth < 768) await navigator.share({ title: listing.title, text: 'Take the 3D tour', url })
      else { await navigator.clipboard.writeText(url); toast('Tour link copied. It opens this room directly.') }
    } catch { /* cancelled */ }
  }
  const toggleRotate = () => autorotate.current?.toggle()
  const toggleFs = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())
  const idx = tour.scenes.findIndex((s) => s.id === current)
  const step = (d) => goTo(tour.scenes[(idx + d + tour.scenes.length) % tour.scenes.length].id)
  const cur = scene(current)

  return createPortal(
    <div className="fixed inset-0 z-[65] bg-[#0e2329] text-white" role="dialog" aria-modal="true" aria-label={`3D tour of ${listing.title}`} data-tour>
      <div ref={box} className="absolute inset-0" />

      {/* Branded loading screen with the first room preview */}
      {!ready && (
        <div className="absolute inset-0 z-20 grid place-items-center animate-fade">
          <img src={`/media/${tour.id}/${startId}-thumb.jpg`} alt="" className="absolute inset-0 h-full w-full object-cover scale-110 blur-md opacity-60" />
          <div className="absolute inset-0 bg-[#0e2329]/55" />
          <div className="relative text-center px-6">
            <Logo light small />
            <h2 className="mt-6 text-2xl sm:text-3xl font-semibold text-white max-w-md">{listing.title}</h2>
            <p className="mt-2 text-white/75">Opening the {scene(startId).name.toLowerCase()}</p>
            <div className="mx-auto mt-6 h-1 w-56 overflow-hidden rounded-full bg-white/20" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full bg-brass-light transition-all duration-300" style={{ width: `${progress}%` }} />
            </div>
          </div>
        </div>
      )}

      {/* Top bar */}
      <div className="absolute inset-x-0 top-0 z-10 bg-gradient-to-b from-black/55 to-transparent pb-10 pointer-events-none">
        <div className="flex items-start justify-between gap-3 px-4 sm:px-6 pt-[max(14px,env(safe-area-inset-top))] pointer-events-auto">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-sm text-white/80"><Icon360 className="h-4 w-4 text-brass-light" />3D tour, room {idx + 1} of {tour.scenes.length}</p>
            <h2 className="text-lg sm:text-2xl font-semibold truncate" aria-live="polite">{cur.name}</h2>
            <p className="hidden sm:block text-sm text-white/75 truncate">{listing.title}, {priceLabel(listing, currency)}</p>
          </div>
          <button onClick={close} className="btn btn-sm bg-white text-ink hover:bg-mist shrink-0"><X className="h-4 w-4" />Close tour</button>
        </div>
      </div>

      {/* Desktop action column */}
      <div className="absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 z-10 hidden md:flex flex-col gap-2 w-48">
        <button onClick={() => act('Ask the agent', onAsk)} className="btn bg-white text-ink hover:bg-mist justify-start"><MessageCircle className="h-5 w-5" />Ask the agent</button>
        <button onClick={() => act('Book a viewing', onBook)} className="btn btn-tour justify-start"><CalendarDays className="h-5 w-5" />Book a viewing</button>
        <button onClick={() => { toggleFav(listing.id); act('Save') }} className="btn bg-ink/70 backdrop-blur text-white hover:bg-ink justify-start" aria-pressed={fav}><Heart className={clsx('h-5 w-5', fav && 'fill-white')} />{fav ? 'Saved' : 'Save'}</button>
        <button onClick={share} className="btn bg-ink/70 backdrop-blur text-white hover:bg-ink justify-start"><Share2 className="h-5 w-5" />Share this tour</button>
      </div>

      {/* Info point panel */}
      {info && (
        <div className="absolute left-1/2 top-24 -translate-x-1/2 z-10 w-[min(90vw,340px)] rounded-xl bg-white text-ink p-4 shadow-float animate-rise">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold">{info.name}</h3>
              <p className="num text-slate">{info.size}, about {info.area} m² ({Math.round(info.area * 10.764)} sq ft)</p>
            </div>
            <button onClick={() => setInfo(null)} className="btn btn-ghost btn-sm -mr-2 -mt-1" aria-label="Close room details"><X className="h-4 w-4" /></button>
          </div>
        </div>
      )}

      {/* Nudge after three rooms */}
      {nudge && !ended && (
        <div className="absolute left-1/2 bottom-44 md:bottom-36 -translate-x-1/2 z-10 w-[min(92vw,380px)] rounded-xl bg-white text-ink p-4 shadow-float animate-rise">
          <p className="font-semibold">Like what you see?</p>
          <p className="text-sm text-slate mt-0.5">{agentById(listing.agentId)?.name.split(' ')[0]} has viewing slots this week, in person or by video call.</p>
          <div className="mt-3 flex gap-2">
            <button className="btn btn-sm btn-primary" onClick={() => { setNudge(false); act('Book a viewing', onBook) }}>Book a viewing</button>
            <button className="btn btn-sm btn-ghost" onClick={() => setNudge(false)}>Keep exploring</button>
          </div>
        </div>
      )}

      {/* Bottom: floor plan, room strip, controls */}
      <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/60 to-transparent pt-16 pb-[max(12px,env(safe-area-inset-bottom))]">
        <div className="flex items-end gap-4 px-4 sm:px-6">
          {hasPlan && planOpen && (
            <div className="hidden sm:block w-56 shrink-0 rounded-xl bg-[#0e2329]/80 backdrop-blur p-3 border border-white/10">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-semibold">Floor plan</p>
                <p className="text-xs text-white/60">Tap a room</p>
              </div>
              <FloorPlan scenes={tour.scenes} current={current} yaw={yaw} onPick={goTo} dark className="w-full" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <button className="btn btn-sm bg-ink/70 text-white hover:bg-ink" onClick={() => step(-1)} aria-label="Previous room"><ChevronLeft className="h-4 w-4" /></button>
              <ul className="flex gap-2 overflow-x-auto no-scrollbar py-1" aria-label="Rooms">
                {tour.scenes.map((s) => (
                  <li key={s.id}>
                    <button onClick={() => goTo(s.id)} aria-current={s.id === current || undefined}
                      className={clsx('relative block w-28 sm:w-32 overflow-hidden rounded-lg border-2 text-left transition-colors', s.id === current ? 'border-brass-light' : 'border-transparent hover:border-white/60')}>
                      <img src={`/media/${tour.id}/${s.id}-thumb.jpg`} alt="" className="h-16 w-full object-cover object-center" loading="lazy" />
                      <span className="absolute inset-x-0 bottom-0 bg-black/55 px-2 py-1 text-xs font-medium truncate">{s.name}</span>
                      {visited.includes(s.id) && s.id !== current && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-brass-light" aria-label="Visited" />}
                    </button>
                  </li>
                ))}
              </ul>
              <button className="btn btn-sm bg-ink/70 text-white hover:bg-ink" onClick={() => step(1)} aria-label="Next room"><ChevronRight className="h-4 w-4" /></button>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {hasPlan && <button onClick={() => setPlanOpen((o) => !o)} className="hidden sm:inline-flex btn btn-sm bg-ink/70 text-white hover:bg-ink" aria-pressed={planOpen}><MapIcon className="h-4 w-4" />Floor plan</button>}
              <button onClick={toggleRotate} className="btn btn-sm bg-ink/70 text-white hover:bg-ink" aria-pressed={rotating}>{rotating ? <Pause className="h-4 w-4" /> : <RotateCw className="h-4 w-4" />}{rotating ? 'Pause' : 'Auto-rotate'}</button>
              {gyroOk && <button onClick={() => gyro.current.toggle()} className="btn btn-sm bg-ink/70 text-white hover:bg-ink" aria-pressed={gyroOn}><Smartphone className="h-4 w-4" />{gyroOn ? 'Motion on' : 'Look by moving phone'}</button>}
              <button onClick={toggleFs} className="hidden sm:inline-flex btn btn-sm bg-ink/70 text-white hover:bg-ink">{fs ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}{fs ? 'Exit full screen' : 'Full screen'}</button>
              <button onClick={() => { flushTime(); setEnded(true) }} className="btn btn-sm bg-ink/70 text-white hover:bg-ink"><Flag className="h-4 w-4" />Finish tour</button>
              <p className="ml-auto hidden lg:block text-sm text-white/70">Drag to look around. Use the white rings to walk between rooms.</p>
            </div>
          </div>
        </div>
        {/* Phone action bar */}
        <div className="md:hidden mt-3 grid grid-cols-3 gap-2 px-4">
          <button onClick={() => act('Ask the agent', onAsk)} className="btn btn-sm bg-white text-ink"><MessageCircle className="h-4 w-4" />Ask</button>
          <button onClick={() => act('Book a viewing', onBook)} className="btn btn-sm btn-tour"><CalendarDays className="h-4 w-4" />Book</button>
          <button onClick={share} className="btn btn-sm bg-ink/80 text-white"><Share2 className="h-4 w-4" />Share</button>
        </div>
      </div>

      {/* End of tour card */}
      {ended && (
        <div className="absolute inset-0 z-30 grid place-items-center bg-[#0e2329]/70 backdrop-blur-sm p-4 animate-fade">
          <div className="w-full max-w-md rounded-2xl bg-white text-ink p-6 shadow-float animate-rise">
            <p className="text-sm text-slate">You have seen {visited.length} of {tour.scenes.length} rooms</p>
            <h2 className="mt-1 text-2xl font-semibold">What would you like to do next?</h2>
            <p className="mt-2 text-slate">{listing.title}, {priceLabel(listing, currency)}</p>
            <div className="mt-5 grid gap-2">
              <button className="btn btn-tour" onClick={() => act('Book a viewing', onBook)}><CalendarDays className="h-5 w-5" />Book a viewing</button>
              <button className="btn btn-primary" onClick={() => act('Ask the agent', onAsk)}><MessageCircle className="h-5 w-5" />Ask the agent a question</button>
              <div className="grid grid-cols-2 gap-2">
                <button className="btn btn-outline" onClick={share}><Share2 className="h-5 w-5" />Share</button>
                <button className="btn btn-outline" onClick={() => setEnded(false)}>Keep exploring</button>
              </div>
              <button className="btn btn-ghost" onClick={close}>Back to the property page</button>
            </div>
          </div>
        </div>
      )}
    </div>,
    document.body,
  )
}

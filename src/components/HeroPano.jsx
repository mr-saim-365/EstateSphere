import { useEffect, useRef, useState } from 'react'
import { Viewer } from '@photo-sphere-viewer/core'
import { AutorotatePlugin } from '@photo-sphere-viewer/autorotate-plugin'

/** A live, slowly turning 360 room used as the home page hero. Page scroll is never captured. */
export default function HeroPano({ src, poster, yaw = 0 }) {
  const box = useRef(null)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    let v = null
    const t = setTimeout(() => {
    v = new Viewer({
      container: box.current,
      panorama: src,
      navbar: false,
      defaultYaw: yaw,
      defaultPitch: -0.08,
      defaultZoomLvl: 10,
      mousewheel: false,
      touchmoveTwoFingers: true,
      keyboard: false,
      loadingTxt: '',
      plugins: [[AutorotatePlugin, { autostartDelay: reduce ? null : 100, autostartOnIdle: !reduce, autorotateSpeed: '0.4rpm', autorotatePitch: -0.08 }]],
    })
    v.addEventListener('ready', () => setReady(true), { once: true })
    }, 0)
    return () => { clearTimeout(t); v?.destroy() }
  }, [src, yaw])
  return (
    <div className="absolute inset-0">
      <img src={poster} alt="" className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${ready ? 'opacity-0' : 'opacity-100'}`} />
      <div ref={box} className={`absolute inset-0 transition-opacity duration-700 ${ready ? 'opacity-100' : 'opacity-0'} [&_.psv-container]:!bg-transparent cursor-grab active:cursor-grabbing`} aria-label="360 degree view of a living room, drag to look around" role="img" />
    </div>
  )
}

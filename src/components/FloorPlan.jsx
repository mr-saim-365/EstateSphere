import clsx from 'clsx'

// Average glyph width of the UI font at weight 600, as a fraction of the font size.
const CHAR_W = 0.56
const MIN_SIZE = 0.34

/** Pick the longest label that fits inside the room, shrinking the type a little before falling back to the short name. */
function fitLabel(s, base) {
  const room = s.plan.w - 0.4
  const options = [s.name.replace(' & dining', ''), s.short].filter(Boolean)
  for (const text of options) {
    const size = Math.min(base, room / (text.length * CHAR_W))
    if (size >= MIN_SIZE) return { text, size }
  }
  const text = options[options.length - 1]
  return { text, size: Math.max(0.28, room / (text.length * CHAR_W)) }
}

/** Interactive floor plan built from the tour's room rectangles (metres). */
export default function FloorPlan({ scenes, current, yaw = 0, onPick, className, showSizes = false, dark = false }) {
  const pad = 0.4
  const maxX = Math.max(...scenes.map((s) => s.plan.x + s.plan.w))
  const maxY = Math.max(...scenes.map((s) => s.plan.y + s.plan.h))
  const cur = scenes.find((s) => s.id === current)
  const cone = (() => {
    if (!cur) return null
    const cx = cur.plan.x + cur.plan.w / 2
    const cy = cur.plan.y + cur.plan.h / 2
    const r = Math.min(cur.plan.w, cur.plan.h) * 0.42
    const a1 = yaw - 0.5
    const a2 = yaw + 0.5
    const p = (a) => `${cx + Math.sin(a) * r},${cy - Math.cos(a) * r}`
    return { cx, cy, d: `M${cx},${cy} L${p(a1)} A${r},${r} 0 0 1 ${p(a2)} Z` }
  })()
  return (
    <svg viewBox={`${-pad} ${-pad} ${maxX + pad * 2} ${maxY + pad * 2}`} className={clsx('block', className)} role="group" aria-label="Floor plan">
      {scenes.map((s) => {
        const active = s.id === current
        return (
          <g key={s.id}
            role={onPick ? 'button' : undefined}
            tabIndex={onPick ? 0 : undefined}
            aria-label={onPick ? `Go to ${s.name}` : s.name}
            aria-current={active || undefined}
            onClick={() => onPick?.(s.id)}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onPick?.(s.id))}
            className={clsx(onPick && 'cursor-pointer', 'outline-none [&:focus-visible>rect]:stroke-[#E2B76A]')}>
            <rect x={s.plan.x} y={s.plan.y} width={s.plan.w} height={s.plan.h}
              fill={active ? (dark ? 'rgba(184,135,59,.35)' : 'rgba(184,135,59,.22)') : (dark ? 'rgba(255,255,255,.08)' : '#fff')}
              stroke={dark ? 'rgba(255,255,255,.75)' : '#12313A'} strokeWidth={0.12}
              className={clsx(onPick && !active && (dark ? 'hover:fill-white/20' : 'hover:fill-[#E4EBE7]'))} />
            {(() => {
              const lab = fitLabel(s, showSizes ? 0.5 : 0.55)
              return (
                <text x={s.plan.x + s.plan.w / 2} y={s.plan.y + (showSizes ? s.plan.h / 2 - 0.1 : 0.85)} textAnchor="middle"
                  fontSize={lab.size} fontWeight="600" fill={dark ? '#fff' : '#12313A'} style={{ pointerEvents: 'none', fontFamily: 'var(--font-sans)' }}>
                  {lab.text}
                </text>
              )
            })()}
            {showSizes && (
              <text x={s.plan.x + s.plan.w / 2} y={s.plan.y + s.plan.h / 2 + 0.55} textAnchor="middle" fontSize={0.38}
                fill={dark ? 'rgba(255,255,255,.7)' : '#5A6B70'} style={{ pointerEvents: 'none', fontFamily: 'var(--font-sans)' }}>
                {s.size}
              </text>
            )}
          </g>
        )
      })}
      {cone && (
        <g style={{ pointerEvents: 'none' }}>
          <path d={cone.d} fill="rgba(226,183,106,.55)" />
          <circle cx={cone.cx} cy={cone.cy} r={0.22} fill="#B8873B" stroke="#fff" strokeWidth={0.08} />
        </g>
      )}
    </svg>
  )
}
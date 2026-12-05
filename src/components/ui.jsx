import { useEffect, useRef } from 'react'
import clsx from 'clsx'
import { X, CheckCircle2, AlertTriangle, SearchX } from 'lucide-react'
import { useStore } from '../store/useStore'
import { initials } from '../data/agents'

export function Logo({ light = false, small = false }) {
  return (
    <span className={clsx('inline-flex items-center gap-2 font-display font-semibold tracking-tight', small ? 'text-lg' : 'text-xl', light ? 'text-white' : 'text-ink')}>
      <svg viewBox="0 0 32 32" className={small ? 'h-6 w-6' : 'h-7 w-7'} aria-hidden>
        <rect width="32" height="32" rx="8" fill={light ? '#fff' : '#12313A'} />
        <circle cx="16" cy="16" r="8.5" fill="none" stroke="#B8873B" strokeWidth="2.2" />
        <ellipse cx="16" cy="16" rx="8.5" ry="3.4" fill="none" stroke="#B8873B" strokeWidth="1.6" />
      </svg>
      EstateSphere
    </span>
  )
}

/** 360 icon used on every tour action so the affordance is consistent. */
export function Icon360({ className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
      <ellipse cx="12" cy="12" rx="9.5" ry="4.2" />
      <path d="M12 3.5v4M16.5 16.6l1.8 1.6-1.8 1.6" />
      <path d="M7.5 7.8C8.6 5.1 10.2 3.5 12 3.5" />
    </svg>
  )
}

const STATUS = {
  Available: 'bg-ok/10 text-ok',
  'Under offer': 'bg-brass/15 text-brass-dark',
  Sold: 'bg-bad/10 text-bad',
  Rented: 'bg-bad/10 text-bad',
  Draft: 'bg-mist text-slate',
  Archived: 'bg-mist text-slate',
}
export const StatusBadge = ({ status }) => (
  <span className={clsx('inline-flex items-center rounded-md px-2 h-6 text-xs font-semibold', STATUS[status] || 'bg-mist text-ink')}>{status}</span>
)

export const Avatar = ({ agent, size = 40, className }) => (
  <span
    className={clsx('inline-grid place-items-center rounded-full font-display font-semibold text-white shrink-0', className)}
    style={{ width: size, height: size, background: agent?.tone || '#2B4A53', fontSize: size * 0.38 }}
    aria-hidden
  >
    {initials(agent?.name || '?')}
  </span>
)

export function Modal({ open, onClose, title, children, wide = false, labelledBy }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    setTimeout(() => ref.current?.querySelector('input,button,select,textarea')?.focus(), 30)
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; prev?.focus?.() }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-0 sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-ink/50 animate-fade" onClick={onClose} />
      <div ref={ref} className={clsx('relative w-full bg-white shadow-float rounded-t-2xl sm:rounded-2xl max-h-[92vh] overflow-y-auto animate-sheet sm:animate-rise', wide ? 'sm:max-w-3xl' : 'sm:max-w-lg')}>
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 bg-white px-5 sm:px-6 pt-5 pb-3">
          <h2 className="text-xl font-semibold">{title}</h2>
          <button className="btn btn-ghost btn-sm -mr-2" onClick={onClose} aria-label="Close"><X className="h-5 w-5" /></button>
        </div>
        <div className="px-5 sm:px-6 pb-6">{children}</div>
      </div>
    </div>
  )
}

export function Drawer({ open, onClose, title, children, footer }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-ink/50 animate-fade" onClick={onClose} />
      <div className="absolute inset-x-0 bottom-0 max-h-[88vh] flex flex-col rounded-t-2xl bg-white animate-sheet">
        <div className="flex items-center justify-between px-5 pt-4 pb-2">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button className="btn btn-ghost btn-sm -mr-2" onClick={onClose} aria-label="Close"><X className="h-5 w-5" /></button>
        </div>
        <div className="overflow-y-auto px-5 pb-4 flex-1">{children}</div>
        {footer && <div className="border-t border-line px-5 py-3 pb-[max(12px,env(safe-area-inset-bottom))]">{footer}</div>}
      </div>
    </div>
  )
}

export function EmptyState({ title, text, action, icon: I = SearchX }) {
  return (
    <div className="card flex flex-col items-center text-center px-6 py-14">
      <I className="h-9 w-9 text-slate" strokeWidth={1.5} />
      <h3 className="mt-4 text-lg font-semibold">{title}</h3>
      {text && <p className="mt-1.5 max-w-sm text-slate">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export const Skeleton = ({ className }) => <div className={clsx('animate-pulse rounded-lg bg-mist', className)} />

export function Toasts() {
  const toasts = useStore((s) => s.toasts)
  return (
    <div className="fixed z-[90] bottom-24 sm:bottom-6 left-1/2 -translate-x-1/2 flex flex-col gap-2 w-[min(92vw,420px)]" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="flex items-start gap-3 rounded-xl bg-ink text-white px-4 py-3 shadow-float animate-rise">
          {t.tone === 'warn' ? <AlertTriangle className="h-5 w-5 text-brass-light shrink-0" /> : <CheckCircle2 className="h-5 w-5 text-brass-light shrink-0" />}
          <span className="text-[15px] leading-snug">{t.text}</span>
        </div>
      ))}
    </div>
  )
}

export function DemoBanner({ dark = false }) {
  const reset = useStore((s) => s.resetDemo)
  return (
    <div className={clsx('text-[13px]', dark ? 'bg-[#0c2228] text-white/75' : 'bg-ink text-white/80')}>
      <div className="wrap flex items-center justify-between gap-3 h-9">
        <p className="truncate">Demonstration site. Properties, people and prices are sample data.</p>
        <button onClick={reset} className="shrink-0 underline underline-offset-2 hover:text-white">Reset demo</button>
      </div>
    </div>
  )
}

export const Field = ({ label, error, hint, children, id }) => (
  <div>
    {label && <label htmlFor={id} className="label">{label}</label>}
    {children}
    {error ? <p className="mt-1 text-sm text-bad" role="alert">{error}</p> : hint ? <p className="mt-1 text-sm text-slate">{hint}</p> : null}
  </div>
)

export const AiLabel = ({ children = 'AI' }) => (
  <span className="inline-flex items-center gap-1 rounded-md bg-brass/15 px-1.5 h-5 text-[11px] font-bold text-brass-dark">{children}</span>
)
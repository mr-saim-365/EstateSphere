import { useEffect, useState } from 'react'
import clsx from 'clsx'
import { Flame, Thermometer, Snowflake } from 'lucide-react'
import { scoreLead } from '../../lib/score'

export function ScoreBadge({ lead, withReason = false }) {
  const s = scoreLead(lead)
  const st = { Hot: ['bg-bad/10 text-bad', Flame], Warm: ['bg-brass/15 text-brass-dark', Thermometer], Cold: ['bg-mist text-slate', Snowflake] }[s.label]
  const I = st[1]
  return (
    <span className="inline-flex flex-col">
      <span className={clsx('inline-flex items-center gap-1 rounded-md px-1.5 h-6 text-xs font-bold w-fit', st[0])} title={s.reason}><I className="h-3.5 w-3.5" />{s.label}</span>
      {withReason && <span className="mt-1 text-sm text-slate">{s.reason}</span>}
    </span>
  )
}

const STAGE_TONE = {
  New: 'bg-brass/15 text-brass-dark', Contacted: 'bg-mist text-ink', Qualified: 'bg-mist text-ink', 'Viewing Scheduled': 'bg-ink/8 text-ink',
  'Viewing Done': 'bg-ink/8 text-ink', Offer: 'bg-ok/10 text-ok', Won: 'bg-ok text-white', Lost: 'bg-bad/10 text-bad',
}
export const StageBadge = ({ stage }) => <span className={clsx('inline-flex items-center rounded-md px-2 h-6 text-xs font-semibold whitespace-nowrap', STAGE_TONE[stage])}>{stage}</span>

/** SAL-26 speed-to-lead: live timer while waiting, final time once answered. */
export function SpeedToLead({ lead, compact }) {
  const [, tick] = useState(0)
  useEffect(() => { if (lead.firstReplyAt) return; const t = setInterval(() => tick((x) => x + 1), 15000); return () => clearInterval(t) }, [lead.firstReplyAt])
  const start = new Date(lead.createdAt).getTime()
  if (lead.firstReplyAt) {
    const m = Math.round((new Date(lead.firstReplyAt) - start) / 60000)
    return <span className={clsx('num text-sm', m <= 15 ? 'text-ok' : 'text-brass-dark')}>{compact ? '' : 'Replied in '}{m < 60 ? `${m} min` : `${Math.round(m / 60)} h`}</span>
  }
  const m = Math.round((Date.now() - start) / 60000)
  const late = m > 15
  return (
    <span className={clsx('num inline-flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap', late ? 'text-bad' : 'text-brass-dark')}>
      <span className={clsx('h-2 w-2 rounded-full shrink-0', late ? 'bg-bad animate-pulse' : 'bg-brass')} />
      Waiting {m < 60 ? `${m} min` : m < 1440 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${Math.floor(m / 1440)} d`}
    </span>
  )
}

export const PageTitle = ({ title, text, children }) => (
  <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 min-w-0">
    <div className="min-w-0"><h1 className="text-2xl sm:text-3xl font-semibold break-words">{title}</h1>{text && <p className="mt-1 text-slate">{text}</p>}</div>
    {children && <div className="flex flex-wrap gap-2 shrink-0">{children}</div>}
  </div>
)

/** Lead stages for the stage picker: colour dot, badge style and what the stage means. */
export const STAGE_OPTIONS = [
  { value: 'New', hint: 'Waiting for a first reply', dot: 'bg-brass', pill: 'bg-brass/15 text-brass-dark' },
  { value: 'Contacted', hint: 'An agent has replied', dot: 'bg-slate/60', pill: 'bg-mist text-ink' },
  { value: 'Qualified', hint: 'Budget and needs confirmed', dot: 'bg-slate', pill: 'bg-mist text-ink' },
  { value: 'Viewing Scheduled', hint: 'A viewing is booked', dot: 'bg-ink-soft', pill: 'bg-ink/8 text-ink' },
  { value: 'Viewing Done', hint: 'Visited, follow up on feedback', dot: 'bg-ink', pill: 'bg-ink/8 text-ink' },
  { value: 'Offer', hint: 'Offer made or under negotiation', dot: 'bg-ok/70', pill: 'bg-ok/10 text-ok' },
  { value: 'Won', hint: 'Deal closed', dot: 'bg-ok', pill: 'bg-ok text-white' },
  { value: 'Lost', hint: 'Closed. You will be asked for a reason', dot: 'bg-bad', pill: 'bg-bad/10 text-bad' },
].map((o) => ({ ...o, label: o.value }))

export const filterOptions = (allLabel, values, counts) => [
  { value: '', label: allLabel, count: counts ? Object.values(counts).reduce((a, b) => a + b, 0) : undefined },
  ...values.map((v) => (typeof v === 'string' ? { value: v, label: v, count: counts?.[v] } : { ...v, count: counts?.[v.value] })),
]
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CalendarDays, Video, Users, Check, X, Plus, Trophy, Pencil, Trash2 } from 'lucide-react'
import clsx from 'clsx'
import { useStore } from '../../store/useStore'
import { useVisibleLeads } from './OfficeLayout'
import { PageTitle } from './bits'
import { listings, listingById } from '../../data/listings'
import { agents, agentById } from '../../data/agents'
import { Avatar, EmptyState, Icon360, Modal } from '../../components/ui'
import { fmtDateTime, fmtTime, priceLabel, pkr } from '../../lib/format'
import StatusMenu from '../../components/StatusMenu'

export function Viewings() {
  const session = useStore((s) => s.session)
  const all = useStore((s) => s.viewings)
  const leads = useStore((s) => s.leads)
  const setViewing = useStore((s) => s.setViewing)
  const updateLead = useStore((s) => s.updateLead)
  const moveStage = useStore((s) => s.moveStage)
  const toast = useStore((s) => s.toast)
  const [fb, setFb] = useState(null)
  const [text, setText] = useState('')
  const [interest, setInterest] = useState('Interested')
  const list = all.filter((v) => session.role !== 'Agent' || v.agentId === session.agentId).sort((a, b) => a.at.localeCompare(b.at))
  const groups = useMemo(() => {
    const g = {}
    list.forEach((v) => { const k = new Date(v.at).toDateString(); (g[k] = g[k] || []).push(v) })
    return Object.entries(g)
  }, [list])
  const lead = (id) => leads.find((l) => l.id === id)
  const conflicts = new Set(list.filter((v, i) => list.some((w, j) => j !== i && w.agentId === v.agentId && w.at === v.at && w.status !== 'Cancelled')).map((v) => v.id))

  const saveFeedback = (e) => {
    e.preventDefault()
    setViewing(fb.id, { status: 'Done', feedback: `${interest}. ${text}`.trim() })
    updateLead(fb.leadId, {}, { kind: 'note', text: `Viewing feedback: ${interest}. ${text}` })
    const l = lead(fb.leadId)
    if (l && ['New', 'Contacted', 'Qualified', 'Viewing Scheduled'].includes(l.stage)) moveStage(fb.leadId, 'Viewing Done')
    toast('Feedback saved and lead moved to Viewing Done.')
    setFb(null); setText('')
  }

  return (
    <>
      <PageTitle title="Viewings" text={session.role === 'Agent' ? 'Your calendar. Visitors can only book your free slots.' : 'The team’s calendar. Clashing bookings are highlighted.'} />
      {!groups.length ? <EmptyState icon={CalendarDays} title="No viewings booked" text="Viewings booked on the website or by the assistant appear here." /> : (
        <div className="space-y-6">
          {groups.map(([day, vs]) => (
            <section key={day} aria-label={day}>
              <h2 className="font-sans text-[15px] font-semibold tracking-normal text-slate">{new Date(day).toDateString() === new Date().toDateString() ? 'Today' : new Date(day).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
              <ul className="mt-2 card divide-y divide-line">
                {vs.map((v) => {
                  const l = lead(v.leadId)
                  const lst = listingById(v.listingId)
                  const past = new Date(v.at) < new Date()
                  return (
                    <li key={v.id} className={clsx('flex flex-col sm:flex-row sm:items-center gap-3 p-4', conflicts.has(v.id) && 'bg-bad/5')}>
                      <span className="num w-16 font-display text-lg font-semibold">{fmtTime(v.at)}</span>
                      <span className="flex items-center gap-2 text-sm text-slate w-28">{v.mode === 'video' ? <Video className="h-4 w-4" /> : <Users className="h-4 w-4" />}{v.mode === 'video' ? 'Video call' : 'In person'}</span>
                      <span className="flex-1 min-w-0">
                        <Link to={`/office/leads/${v.leadId}`} className="font-semibold hover:underline">{l?.name || 'Visitor'}</Link>
                        <span className="block text-sm text-slate truncate">{lst?.title}</span>
                        {conflicts.has(v.id) && <span className="text-sm font-semibold text-bad">Clashes with another viewing at the same time</span>}
                        {v.feedback && <span className="block text-sm mt-0.5">Feedback: {v.feedback}</span>}
                      </span>
                      {session.role !== 'Agent' && <Avatar agent={agentById(v.agentId)} size={28} />}
                      <span className="flex items-center gap-2">
                        {v.status === 'Done' ? <span className="inline-flex items-center gap-1 text-sm font-semibold text-ok"><Check className="h-4 w-4" />Done</span>
                          : v.status === 'Cancelled' ? <span className="text-sm text-slate">Cancelled</span>
                          : <>
                            <button className="btn btn-sm btn-outline" onClick={() => setFb(v)}>{past ? 'Add feedback' : 'Mark done'}</button>
                            <button className="btn btn-sm btn-ghost" onClick={() => { setViewing(v.id, { status: 'Cancelled' }); toast('Viewing cancelled. The visitor has been told.') }} aria-label="Cancel viewing"><X className="h-4 w-4" /></button>
                          </>}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
      <Modal open={!!fb} onClose={() => setFb(null)} title="Viewing feedback">
        <form onSubmit={saveFeedback} className="space-y-4">
          <fieldset><legend className="label">How did it go?</legend>
            <div className="flex flex-wrap gap-2">{['Very interested', 'Interested', 'Not for them'].map((o) => <label key={o} className={clsx('chip cursor-pointer border h-10 px-4', interest === o ? 'border-ink bg-white font-semibold' : 'border-transparent')}><input type="radio" className="sr-only" checked={interest === o} onChange={() => setInterest(o)} />{o}</label>)}</div>
          </fieldset>
          <div><label htmlFor="fbt" className="label">Notes</label><textarea id="fbt" rows={3} className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder="What they liked, concerns, next step" /></div>
          <button className="btn btn-primary w-full">Save feedback</button>
        </form>
      </Modal>
    </>
  )
}

const STATUS_OPTIONS = [
  { value: 'Draft', label: 'Draft', hint: 'Hidden from the website while you finish it', dot: 'bg-slate/60', pill: 'bg-mist text-slate' },
  { value: 'Available', label: 'Available', hint: 'Shown in search and open for enquiries', dot: 'bg-ok', pill: 'bg-ok/10 text-ok' },
  { value: 'Under offer', label: 'Under offer', hint: 'Still shown, with an Under offer badge', dot: 'bg-brass', pill: 'bg-brass/15 text-brass-dark' },
  { value: 'Sold', label: 'Sold', hint: 'Shown as sold, viewings closed', dot: 'bg-bad', pill: 'bg-bad/10 text-bad', only: 'sale' },
  { value: 'Rented', label: 'Rented', hint: 'Shown as rented, viewings closed', dot: 'bg-bad', pill: 'bg-bad/10 text-bad', only: 'rent' },
  { value: 'Archived', label: 'Archived', hint: 'Hidden from the website, kept for records', dot: 'bg-slate/40', pill: 'bg-mist text-slate' },
]
const optionsFor = (l) => STATUS_OPTIONS.filter((o) => !o.only || o.only === l.purpose)

export function ListingsAdmin() {
  const session = useStore((s) => s.session)
  const overrides = useStore((s) => s.statusOverrides)
  const setStatus = useStore((s) => s.setListingStatus)
  const toast = useStore((s) => s.toast)
  const leads = useStore((s) => s.leads)
  useStore((s) => s.customListings) // re-render when a listing is added, edited or deleted
  const deleteListing = useStore((s) => s.deleteListing)
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [del, setDel] = useState(null)
  const list = [...listings.filter((l) => l.custom).reverse(), ...listings.filter((l) => !l.custom)].filter((l) => (session.role !== 'Agent' || l.agentId === session.agentId) && `${l.title} ${l.area} ${l.id}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <>
      <PageTitle title="Listings" text="Status changes appear on the public website straight away.">
        <Link to="/office/listings/new" className="btn btn-primary"><Plus className="h-5 w-5" />New listing</Link>
      </PageTitle>
      <input className="field max-w-sm mb-4" placeholder="Search by title, area or reference" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search listings" />
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[920px] text-[15px]">
          <thead className="bg-mist/60 text-left text-sm text-slate"><tr><th className="font-medium px-4 py-3">Property</th><th className="font-medium px-4 py-3">Price</th><th className="font-medium px-4 py-3">Tour</th><th className="font-medium px-4 py-3">Leads</th><th className="font-medium px-4 py-3">Agent</th><th className="font-medium px-4 py-3">Status</th><th className="px-4 py-3"><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {list.map((l) => {
              const status = overrides[l.id] || l.status
              return (
                <tr key={l.id} className="border-t border-line">
                  <td className="px-4 py-3"><div className="flex items-center gap-3"><img src={l.cover} alt="" className="h-12 w-16 rounded-lg object-cover" /><span><Link to={`/property/${l.slug}`} target="_blank" className="font-semibold hover:underline">{l.title}</Link><span className="block text-sm text-slate">{l.id}, {l.area}{l.custom && <span className="ml-2 inline-flex rounded bg-brass/15 px-1.5 text-xs font-semibold text-brass-dark">Added here</span>}</span></span></div></td>
                  <td className="num px-4 py-3">{priceLabel(l, 'PKR')}</td>
                  <td className="px-4 py-3">{l.tourId ? <span className="inline-flex items-center gap-1 text-sm font-semibold text-brass-dark"><Icon360 className="h-4 w-4" />Linked</span> : <span className="text-sm text-slate">None</span>}</td>
                  <td className="num px-4 py-3">{leads.filter((x) => x.listingId === l.id).length}</td>
                  <td className="px-4 py-3"><Avatar agent={agentById(l.agentId)} size={28} /></td>
                  <td className="px-4 py-3">
                    <StatusMenu label={`Status of ${l.title}`} value={status} options={optionsFor(l)}
                      onChange={(v) => { setStatus(l.id, v); toast(`${l.title} is now ${v.toLowerCase()}.`) }} />
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {l.custom ? (
                      <>
                        <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/office/listings/${l.id}/edit`)}><Pencil className="h-4 w-4" />Edit</button>
                        <button className="btn btn-ghost btn-sm text-bad" onClick={() => setDel(l)} aria-label={`Delete ${l.title}`}><Trash2 className="h-4 w-4" /></button>
                      </>
                    ) : <span className="text-xs text-slate">Sample listing</span>}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {!list.length && <div className="mt-4"><EmptyState title="No listings match" text="Change the search, or add a new listing." /></div>}
      <Modal open={!!del} onClose={() => setDel(null)} title="Delete this listing?">
        <p className="text-[15px]"><strong>{del?.title}</strong> will be removed from the website and the back office. Leads that asked about it are kept. This cannot be undone.</p>
        <div className="mt-6 flex gap-2">
          <button className="btn btn-outline flex-1" onClick={() => setDel(null)}>Keep it</button>
          <button className="btn flex-1 bg-bad text-white hover:bg-bad/90" onClick={() => { deleteListing(del.id); toast(`${del.title} deleted.`); setDel(null) }}>Delete listing</button>
        </div>
      </Modal>
    </>
  )
}

export function Performance() {
  const leads = useStore((s) => s.leads)
  const viewings = useStore((s) => s.viewings)
  const session = useStore((s) => s.session)
  const rows = agents.map((a) => {
    const mine = leads.filter((l) => l.agentId === a.id)
    const replied = mine.filter((l) => l.firstReplyAt)
    const avg = replied.length ? Math.round(replied.reduce((s, l) => s + (new Date(l.firstReplyAt) - new Date(l.createdAt)), 0) / replied.length / 60000) : null
    const won = mine.filter((l) => l.stage === 'Won')
    const closed = mine.filter((l) => ['Won', 'Lost'].includes(l.stage))
    return {
      a, leads: mine.length, avg, viewings: viewings.filter((v) => v.agentId === a.id).length,
      conv: mine.length ? Math.round((won.length / mine.length) * 100) : 0, won: won.length,
      revenue: won.reduce((s, l) => s + (l.dealValue || 0), 0), closed: closed.length, target: 2,
    }
  }).filter((r) => session.role !== 'Agent' || r.a.id === session.agentId)
  const maxLeads = Math.max(...rows.map((r) => r.leads), 1)
  const best = [...rows].sort((x, y) => (x.avg ?? 999) - (y.avg ?? 999))[0]
  return (
    <>
      <PageTitle title="Team performance" text="This month. First reply time counts from the enquiry to the first message from a person." />
      {best && session.role !== 'Agent' && <p className="mb-5 inline-flex items-center gap-2 rounded-xl bg-brass/15 px-4 py-2.5"><Trophy className="h-5 w-5 text-brass-dark" /><span><strong>{best.a.name}</strong> has the fastest replies, {best.avg} minutes on average.</span></p>}
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[820px] text-[15px]">
          <thead className="bg-mist/60 text-left text-sm text-slate"><tr><th className="font-medium px-4 py-3">Agent</th><th className="font-medium px-4 py-3">New leads</th><th className="font-medium px-4 py-3">Avg first reply</th><th className="font-medium px-4 py-3">Viewings</th><th className="font-medium px-4 py-3">Conversion</th><th className="font-medium px-4 py-3">Deals vs target</th><th className="font-medium px-4 py-3">Revenue</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.a.id} className="border-t border-line">
                <td className="px-4 py-3"><span className="flex items-center gap-2.5"><Avatar agent={r.a} size={32} /><span className="font-semibold">{r.a.name}</span></span></td>
                <td className="px-4 py-3"><span className="flex items-center gap-2"><span className="num w-6">{r.leads}</span><span className="h-2 w-24 rounded-full bg-mist overflow-hidden"><span className="block h-full bg-ink rounded-full" style={{ width: `${(r.leads / maxLeads) * 100}%` }} /></span></span></td>
                <td className={clsx('num px-4 py-3 font-semibold', r.avg == null ? 'text-slate' : r.avg <= 15 ? 'text-ok' : 'text-brass-dark')}>{r.avg == null ? '—' : `${r.avg} min`}</td>
                <td className="num px-4 py-3">{r.viewings}</td>
                <td className="num px-4 py-3">{r.conv}%</td>
                <td className="num px-4 py-3">{r.won} of {r.target}</td>
                <td className="num px-4 py-3">{r.revenue ? pkr(r.revenue, { currency: 'PKR' }) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

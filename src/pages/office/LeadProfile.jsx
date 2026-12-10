import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Phone, Mail, MessageCircle, ArrowLeft, Send, StickyNote, ListChecks, Sparkles, CalendarDays, Bot, UserRound, Check } from 'lucide-react'
import clsx from 'clsx'
import { useStore } from '../../store/useStore'
import { ScoreBadge, SpeedToLead, STAGE_OPTIONS } from './bits'
import StatusMenu from '../../components/StatusMenu'
import { scoreLead } from '../../lib/score'
import { STAGES, LOST_REASONS } from '../../data/seedLeads'
import { listingById, listings } from '../../data/listings'
import { agentById, agents } from '../../data/agents'
import { Avatar, AiLabel, EmptyState, Icon360, Modal } from '../../components/ui'
import { ago, duration, fmtDateTime, pkr, priceLabel } from '../../lib/format'

function draftFollowUp(lead, listing, agent) {
  const first = lead.name.split(' ')[0]
  const me = agent.name.split(' ')[0]
  const rooms = lead.tour?.rooms ? [...lead.tour.rooms].sort((a, b) => b.seconds - a.seconds).slice(0, 2).map((r) => r.name.toLowerCase()) : []
  const askedPrice = /price|final|discount|offer/i.test(lead.message || '')
  if (!listing) return `Assalam o Alaikum ${first}, this is ${me} from EstateSphere. Thank you for getting in touch. Could you tell me your budget and preferred areas? I will send you a short list today.`
  switch (lead.stage) {
    case 'New':
    case 'Contacted':
    case 'Qualified':
      return `Assalam o Alaikum ${first}, this is ${me} from EstateSphere about ${listing.title}.${rooms.length ? ` I can see you spent time in the ${rooms.join(' and ')} on the 3D tour, those are the best parts of the home.` : ''}${askedPrice ? ` The asking price is ${priceLabel(listing)}${listing.priceHistory.length > 1 ? ', already reduced once' : ''}, and the owner will consider serious offers after a viewing.` : ''} Would Saturday at 11:00 or Sunday at 16:00 suit you for a viewing?`
    case 'Viewing Scheduled':
      return `Hi ${first}, a quick reminder of your viewing of ${listing.title}. I will meet you at ${listing.address}. Reply here if you need to change the time.`
    case 'Viewing Done':
      return `Hi ${first}, thank you for coming to see ${listing.title}. What did you think? If it is close but not quite right, tell me what was missing and I will send two similar options.`
    case 'Offer':
      return `Hi ${first}, I have passed your offer to the owner and expect an answer within 48 hours. I will call you as soon as I hear back.`
    default:
      return `Hi ${first}, just checking in. Are you still looking? New listings have come in that may suit you.`
  }
}

export default function LeadProfile() {
  const { id } = useParams()
  const lead = useStore((s) => s.leads.find((l) => l.id === id))
  const session = useStore((s) => s.session)
  const allViewings = useStore((s) => s.viewings)
  const viewings = useMemo(() => allViewings.filter((v) => v.leadId === id), [allViewings, id])
  const { moveStage, sendMessage, addNote, addTask, toggleTask, setScoreOverride, reassign, toast } = useStore.getState()
  const [note, setNote] = useState('')
  const [task, setTask] = useState('')
  const [lostOpen, setLostOpen] = useState(false)
  const [reason, setReason] = useState(LOST_REASONS[0])
  const [draft, setDraft] = useState(null)
  const [picked, setPicked] = useState([])
  const matches = useMatches(lead, listingById(lead?.listingId))
  if (!lead) return <EmptyState title="Lead not found" text="It may have been merged or removed when the demo was reset." action={<Link to="/office/inbox" className="btn btn-primary">Back to inbox</Link>} />
  if (session.role === 'Agent' && lead.agentId !== session.agentId) return <EmptyState title="This lead belongs to another agent" text="Agents can only open their own leads. Ask a manager to reassign it." action={<Link to="/office/inbox" className="btn btn-primary">Back to inbox</Link>} />

  const listing = listingById(lead.listingId)
  const agent = agentById(lead.agentId)
  const score = scoreLead(lead)
  const text = draft ?? draftFollowUp(lead, listing, agent)
  const maxSecs = Math.max(1, ...(lead.tour?.rooms || []).map((r) => r.seconds))

  return (
    <div>
      <Link to="/office/inbox" className="inline-flex items-center gap-1.5 text-sm text-slate hover:text-ink"><ArrowLeft className="h-4 w-4" />Lead inbox</Link>
      <div className="mt-3 flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3"><h1 className="text-3xl font-semibold">{lead.name}</h1>
            <StatusMenu size="md" label="Stage" value={lead.stage} options={STAGE_OPTIONS} onChange={(v) => (v === 'Lost' ? setLostOpen(true) : (moveStage(lead.id, v), toast(`Moved to ${v}.`)))} />
          </div>
          <p className="mt-1 text-slate">{lead.source} lead, {ago(lead.createdAt)}. Reference {lead.id}.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={`tel:${lead.phone.replace(/\s/g, '')}`} className="btn btn-outline btn-sm"><Phone className="h-4 w-4" />Call</a>
          <a href={`https://wa.me/${lead.phone.replace(/\D/g, '')}`} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm"><MessageCircle className="h-4 w-4" />WhatsApp</a>
          {lead.email && <a href={`mailto:${lead.email}`} className="btn btn-outline btn-sm"><Mail className="h-4 w-4" />Email</a>}
        </div>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6 min-w-0">
          {/* AI follow-up */}
          <section className="card p-5" aria-labelledby="fu-h">
            <div className="flex items-center justify-between gap-3">
              <h2 id="fu-h" className="text-lg font-semibold flex items-center gap-2"><Sparkles className="h-5 w-5 text-brass-dark" />Suggested reply <AiLabel>AI draft</AiLabel></h2>
              <SpeedToLead lead={lead} />
            </div>
            <p className="mt-1 text-sm text-slate">Written by the follow-up agent from the enquiry{lead.tour ? ', the tour activity' : ''} and the listing. Nothing is sent until you approve it.</p>
            <label htmlFor="draft" className="sr-only">Message draft</label>
            <textarea id="draft" rows={4} className="field mt-3 leading-relaxed" value={text} onChange={(e) => setDraft(e.target.value)} />
            <div className="mt-3 flex flex-wrap gap-2">
              <button className="btn btn-primary btn-sm" onClick={() => { sendMessage(lead.id, text); setDraft(null); toast(`Sent to ${lead.name} on WhatsApp.`) }}><Send className="h-4 w-4" />Approve and send on WhatsApp</button>
              <button className="btn btn-ghost btn-sm" onClick={() => setDraft(null)}>Regenerate</button>
            </div>
          </section>

          {/* Enquiry + requirements */}
          <section className="card p-5 grid gap-6 md:grid-cols-2" aria-label="Enquiry">
            <div>
              <h2 className="text-lg font-semibold">Enquiry</h2>
              <blockquote className="mt-2 border-l-2 border-brass pl-3 text-[15px] leading-relaxed">{lead.message || 'No message.'}</blockquote>
              {listing && (
                <Link to={`/property/${listing.slug}`} target="_blank" className="mt-4 flex gap-3 rounded-xl border border-line p-2.5 hover:shadow-lift">
                  <img src={listing.cover} alt="" className="h-16 w-20 rounded-lg object-cover" />
                  <span className="min-w-0"><span className="block font-semibold leading-snug">{listing.title}</span><span className="num text-sm text-slate">{priceLabel(listing, 'PKR')}</span></span>
                </Link>
              )}
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 content-start text-[15px]">
              <div className="col-span-2"><dt className="text-sm text-slate">Phone</dt><dd className="num">{lead.phone}</dd></div>
              <div className="col-span-2"><dt className="text-sm text-slate">Email</dt><dd className="truncate">{lead.email || '—'}</dd></div>
              <div><dt className="text-sm text-slate">Budget</dt><dd className="num">{lead.budget ? pkr(lead.budget, { currency: 'PKR' }) : '—'}</dd></div>
              <div><dt className="text-sm text-slate">Timeline</dt><dd>{lead.requirements?.timeline || '—'}</dd></div>
              <div><dt className="text-sm text-slate">Prefers</dt><dd>{lead.preferredContact}</dd></div>
              <div><dt className="text-sm text-slate">Source</dt><dd>{lead.source}</dd></div>
            </dl>
          </section>

          {/* Tour behaviour */}
          <section className="card p-5" aria-labelledby="tour-h">
            <h2 id="tour-h" className="text-lg font-semibold flex items-center gap-2"><Icon360 className="h-5 w-5 text-brass-dark" />3D tour activity</h2>
            {lead.tour?.opened ? (
              <>
                <p className="num mt-1 text-slate">{lead.tour.rooms.length} rooms, {duration(lead.tour.totalSeconds)} in total{lead.tour.actions?.length ? `. Clicked: ${lead.tour.actions.join(', ')}` : ''}.</p>
                <ul className="mt-4 space-y-2.5">
                  {[...lead.tour.rooms].sort((a, b) => b.seconds - a.seconds).map((r) => (
                    <li key={r.id} className="grid grid-cols-[140px_1fr_88px] items-center gap-3 text-[15px]">
                      <span className="truncate">{r.name}</span>
                      <span className="h-2.5 rounded-full bg-mist overflow-hidden"><span className="block h-full rounded-full bg-brass" style={{ width: `${(r.seconds / maxSecs) * 100}%` }} /></span>
                      <span className="num text-right text-sm text-slate">{duration(r.seconds)}</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : <p className="mt-1 text-slate">This lead has not opened a 3D tour yet. {listing?.tourId ? 'Send them the tour link with your reply.' : ''}</p>}
          </section>

          {/* Chat transcript */}
          {lead.chat && (
            <section className="card p-5" aria-labelledby="chat-h">
              <h2 id="chat-h" className="text-lg font-semibold flex items-center gap-2"><Bot className="h-5 w-5" />Assistant conversation</h2>
              <ul className="mt-3 space-y-2">
                {lead.chat.map((m, i) => (
                  <li key={i} className={clsx('flex', m.from === 'visitor' && 'justify-end')}>
                    <span className={clsx('max-w-[85%] rounded-2xl px-3.5 py-2 text-[15px]', m.from === 'visitor' ? 'bg-ink text-white' : 'bg-mist')}>{m.text}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Matched properties */}
          <section className="card p-5" aria-labelledby="match-h">
            <h2 id="match-h" className="text-lg font-semibold flex items-center gap-2">Matching properties <AiLabel>AI matched</AiLabel></h2>
            <p className="mt-1 text-sm text-slate">Based on budget, city and the type of property they asked about.</p>
            {matches.length ? (
              <>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {matches.map((m) => (
                    <li key={m.id}>
                      <label className={clsx('flex gap-3 rounded-xl border p-2.5 cursor-pointer', picked.includes(m.id) ? 'border-ink bg-mist/50' : 'border-line')}>
                        <input type="checkbox" className="sr-only" checked={picked.includes(m.id)} onChange={() => setPicked((p) => (p.includes(m.id) ? p.filter((x) => x !== m.id) : [...p, m.id]))} />
                        <img src={m.cover} alt="" className="h-14 w-16 rounded-lg object-cover" />
                        <span className="min-w-0 flex-1"><span className="block text-sm font-semibold leading-snug line-clamp-2">{m.title}</span><span className="num text-sm text-slate">{priceLabel(m, 'PKR')}</span></span>
                        <span className={clsx('grid h-5 w-5 place-items-center rounded border shrink-0', picked.includes(m.id) ? 'bg-ink border-ink text-white' : 'border-line')}>{picked.includes(m.id) && <Check className="h-3.5 w-3.5" />}</span>
                      </label>
                    </li>
                  ))}
                </ul>
                <button disabled={!picked.length} className="btn btn-outline btn-sm mt-3" onClick={() => { sendMessage(lead.id, `Shortlist: ${picked.map((p) => listingById(p).title).join('; ')}`); toast(`Shortlist of ${picked.length} sent to ${lead.name}.`); setPicked([]) }}><Send className="h-4 w-4" />Send shortlist ({picked.length})</button>
              </>
            ) : <p className="mt-3 text-slate">No other listings match yet. Matching listings will be suggested when they are published.</p>}
          </section>

          {/* Timeline */}
          <section className="card p-5" aria-labelledby="tl-h">
            <h2 id="tl-h" className="text-lg font-semibold">Activity timeline</h2>
            <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (note.trim()) { addNote(lead.id, note.trim()); setNote('') } }}>
              <label htmlFor="note" className="sr-only">Add a note</label>
              <input id="note" className="field" placeholder="Add a note, for example call outcome" value={note} onChange={(e) => setNote(e.target.value)} />
              <button className="btn btn-outline"><StickyNote className="h-4 w-4" />Add</button>
            </form>
            <ol className="mt-5 relative border-l border-line ml-2 space-y-4">
              {[...lead.timeline].reverse().map((e, i) => {
                const who = agentById(e.by)
                return (
                  <li key={i} className="pl-5 relative">
                    <span className={clsx('absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full', e.kind === 'tour' ? 'bg-brass' : e.kind === 'stage' ? 'bg-ink' : e.kind === 'auto' ? 'bg-brass-light' : 'bg-slate/50')} />
                    <p className="text-[15px] leading-snug">{e.text}</p>
                    <p className="text-xs text-slate mt-0.5">{who ? who.name : e.by === 'manager' ? 'Manager' : e.by}, {fmtDateTime(e.at)}</p>
                  </li>
                )
              })}
            </ol>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card p-5" aria-labelledby="score-h">
            <h2 id="score-h" className="text-lg font-semibold flex items-center gap-2">Lead score <AiLabel /></h2>
            <div className="mt-3"><ScoreBadge lead={lead} withReason /></div>
            <label htmlFor="ovr" className="label mt-4">Agent override</label>
            <StatusMenu id="ovr" variant="field" block label="Lead score" value={lead.override || ''} onChange={(v) => setScoreOverride(lead.id, v)}
              options={[
                { value: '', label: `Use AI score (${scoreLead({ ...lead, override: null }).label})`, hint: 'Updates as the lead tours, books or replies' },
                { value: 'Hot', label: 'Hot', hint: 'Ready to view or buy soon', dot: 'bg-bad' },
                { value: 'Warm', label: 'Warm', hint: 'Interested, still deciding', dot: 'bg-brass' },
                { value: 'Cold', label: 'Cold', hint: 'Early stage or not responding', dot: 'bg-slate/50' },
              ]} />
            {score.manual && <p className="mt-2 text-sm text-slate">Overridden by the agent.</p>}
          </section>

          <section className="card p-5" aria-labelledby="ag-h">
            <h2 id="ag-h" className="text-lg font-semibold">Assigned agent</h2>
            <div className="mt-3 flex items-center gap-3"><Avatar agent={agent} size={40} /><div><p className="font-semibold">{agent.name}</p><p className="text-sm text-slate">{agent.role}</p></div></div>
            {session.role !== 'Agent' && (
              <>
                <label htmlFor="re" className="label mt-4">Reassign</label>
                <StatusMenu id="re" variant="field" block label="Assigned agent" value={lead.agentId} onChange={(v) => { reassign(lead.id, v); toast('Lead reassigned. The new agent has been notified.') }}
                  options={agents.map((a) => ({ value: a.id, label: a.name, hint: `${a.city}, ${a.areas.slice(0, 2).join(', ')}`, avatar: <Avatar agent={a} size={28} /> }))} />
              </>
            )}
          </section>

          <section className="card p-5" aria-labelledby="vw-h">
            <h2 id="vw-h" className="text-lg font-semibold flex items-center gap-2"><CalendarDays className="h-5 w-5" />Viewings</h2>
            {viewings.length ? (
              <ul className="mt-3 space-y-2.5">{viewings.map((v) => <li key={v.id} className="text-[15px]"><p className="font-semibold">{fmtDateTime(v.at)}</p><p className="text-sm text-slate">{listingById(v.listingId)?.title}, {v.mode === 'video' ? 'video call' : 'in person'}, {v.status.toLowerCase()}</p>{v.feedback && <p className="text-sm mt-1">“{v.feedback}”</p>}</li>)}</ul>
            ) : <p className="mt-2 text-slate">No viewings yet.</p>}
          </section>

          <section className="card p-5" aria-labelledby="tk-h">
            <h2 id="tk-h" className="text-lg font-semibold flex items-center gap-2"><ListChecks className="h-5 w-5" />Tasks</h2>
            <ul className="mt-3 space-y-1.5">
              {lead.tasks.map((t) => (
                <li key={t.id}><label className="flex items-start gap-2.5 cursor-pointer text-[15px]"><input type="checkbox" className="mt-1 h-4 w-4 accent-[#12313A]" checked={t.done} onChange={() => toggleTask(lead.id, t.id)} /><span className={clsx(t.done && 'line-through text-slate')}>{t.text} <span className={clsx('text-xs', !t.done && new Date(t.due) < new Date() ? 'text-bad font-semibold' : 'text-slate')}>({new Date(t.due) < new Date() ? 'overdue' : `due ${fmtDateTime(t.due)}`})</span></span></label></li>
              ))}
            </ul>
            <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (task.trim()) { addTask(lead.id, task.trim(), new Date(Date.now() + 864e5).toISOString()); setTask('') } }}>
              <label htmlFor="task" className="sr-only">New task</label>
              <input id="task" className="field h-10" placeholder="Follow-up task, due tomorrow" value={task} onChange={(e) => setTask(e.target.value)} />
              <button className="btn btn-outline btn-sm h-10">Add</button>
            </form>
          </section>
        </aside>
      </div>

      <Modal open={lostOpen} onClose={() => setLostOpen(false)} title={`Mark ${lead.name} as lost`}>
        <form onSubmit={(e) => { e.preventDefault(); moveStage(lead.id, 'Lost', reason); setLostOpen(false) }}>
          <fieldset><legend className="label">Reason</legend>
            {LOST_REASONS.map((r) => <label key={r} className="flex items-center gap-2.5 py-1 cursor-pointer"><input type="radio" name="lr" className="h-4 w-4 accent-[#12313A]" checked={reason === r} onChange={() => setReason(r)} />{r}</label>)}
          </fieldset>
          <button className="btn btn-primary w-full mt-5">Mark as lost</button>
        </form>
      </Modal>
    </div>
  )
}

function useMatches(lead, listing) {
  return useMemo(() => {
    if (!lead) return []
    const budget = lead.budget || listing?.price
    if (!budget) return []
    return listings.filter((l) => l.id !== lead.listingId && l.status === 'Available' && (!listing || (l.purpose === listing.purpose && l.type === listing.type)) && l.price <= budget * 1.25 && l.price >= budget * 0.5).slice(0, 4)
  }, [lead?.id, lead?.budget, listing]) // eslint-disable-line
}
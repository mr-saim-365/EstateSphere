import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { DndContext, DragOverlay, PointerSensor, KeyboardSensor, TouchSensor, useDraggable, useDroppable, useSensor, useSensors, closestCorners } from '@dnd-kit/core'
import { Columns3, List as ListIcon, Clock3 } from 'lucide-react'
import clsx from 'clsx'
import { useStore } from '../../store/useStore'
import { useVisibleLeads } from './OfficeLayout'
import { ScoreBadge, PageTitle, STAGE_OPTIONS, filterOptions } from './bits'
import StatusMenu from '../../components/StatusMenu'
import { STAGES, LOST_REASONS } from '../../data/seedLeads'
import { listingById } from '../../data/listings'
import { agentById, agents } from '../../data/agents'
import { Avatar, Modal, Icon360 } from '../../components/ui'
import { ago, pkr } from '../../lib/format'

const countBy = (list, key) => list.reduce((m, x) => ({ ...m, [x[key]]: (m[x[key]] || 0) + 1 }), {})

export default function Pipeline() {
  const leads = useVisibleLeads()
  const session = useStore((s) => s.session)
  const moveStage = useStore((s) => s.moveStage)
  const toast = useStore((s) => s.toast)
  const [view, setView] = useState('board')
  const [agent, setAgent] = useState('')
  const [source, setSource] = useState('')
  const [active, setActive] = useState(null)
  const [lost, setLost] = useState(null)
  const [reason, setReason] = useState(LOST_REASONS[0])
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }), useSensor(KeyboardSensor))
  const list = useMemo(() => leads.filter((l) => (!agent || l.agentId === agent) && (!source || l.source === source)), [leads, agent, source])
  const sources = [...new Set(leads.map((l) => l.source))]

  const onEnd = ({ active: a, over }) => {
    setActive(null)
    if (!over) return
    const lead = leads.find((l) => l.id === a.id)
    const to = over.id
    if (!lead || lead.stage === to) return
    if (to === 'Lost') { setLost(lead); return }
    moveStage(lead.id, to)
    toast(`${lead.name} moved to ${to}.`)
  }

  return (
    <>
      <PageTitle title="Pipeline" text="Drag a card to move a lead to the next stage. Every move is logged on the lead’s timeline.">
        <div className="flex rounded-[10px] border border-line bg-white p-1" role="group" aria-label="View">
          <button onClick={() => setView('board')} aria-pressed={view === 'board'} className={clsx('inline-flex items-center gap-1.5 px-3 h-8 rounded-md text-sm font-medium', view === 'board' ? 'bg-ink text-white' : 'hover:bg-mist')}><Columns3 className="h-4 w-4" />Board</button>
          <button onClick={() => setView('list')} aria-pressed={view === 'list'} className={clsx('inline-flex items-center gap-1.5 px-3 h-8 rounded-md text-sm font-medium', view === 'list' ? 'bg-ink text-white' : 'hover:bg-mist')}><ListIcon className="h-4 w-4" />List</button>
        </div>
      </PageTitle>
      <div className="mb-4 flex flex-wrap gap-2">
        {session.role !== 'Agent' && (
          <StatusMenu variant="field" prefix="Agent" label="Filter by agent" value={agent} onChange={setAgent}
            options={filterOptions('Everyone', agents.map((a) => ({ value: a.id, label: a.name, avatar: <Avatar agent={a} size={22} /> })), countBy(leads, 'agentId'))} />
        )}
        <StatusMenu variant="field" prefix="Source" label="Filter by source" value={source} onChange={setSource}
          options={filterOptions('All', sources, countBy(leads, 'source'))} />
        {(agent || source) && <button onClick={() => { setAgent(''); setSource('') }} className="h-9 px-2 text-sm text-slate underline underline-offset-2 hover:text-ink">Clear filters</button>}
      </div>

      {view === 'board' ? (
        <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={({ active: a }) => setActive(a.id)} onDragEnd={onEnd} onDragCancel={() => setActive(null)}>
          <div className="-mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 overflow-x-auto pb-4">
            <div className="flex gap-3 min-w-max">
              {STAGES.map((st) => <Column key={st} stage={st} leads={list.filter((l) => l.stage === st)} />)}
            </div>
          </div>
          <DragOverlay dropAnimation={null}>{active ? <Card lead={leads.find((l) => l.id === active)} overlay /> : null}</DragOverlay>
        </DndContext>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px] text-[15px]">
            <thead className="bg-mist/60 text-left text-sm text-slate"><tr><th className="font-medium px-4 py-3">Lead</th><th className="font-medium px-4 py-3">Stage <span className="font-normal">(click to move)</span></th><th className="font-medium px-4 py-3">Budget</th><th className="font-medium px-4 py-3">Property</th><th className="font-medium px-4 py-3">Score</th><th className="font-medium px-4 py-3">Last activity</th></tr></thead>
            <tbody>
              {list.map((l) => (
                <tr key={l.id} className="border-t border-line">
                  <td className="px-4 py-3"><Link to={`/office/leads/${l.id}`} className="font-semibold hover:underline">{l.name}</Link></td>
                  <td className="px-4 py-3">
                    <StatusMenu label={`Stage of ${l.name}`} value={l.stage} options={STAGE_OPTIONS}
                      onChange={(v) => { if (v === 'Lost') return setLost(l); moveStage(l.id, v); toast(`${l.name} moved to ${v}.`) }} />
                  </td>
                  <td className="num px-4 py-3">{l.budget ? pkr(l.budget, { currency: 'PKR' }) : '—'}</td>
                  <td className="px-4 py-3 max-w-[220px] truncate">{listingById(l.listingId)?.title || '—'}</td>
                  <td className="px-4 py-3"><ScoreBadge lead={l} /></td>
                  <td className="px-4 py-3 text-slate">{ago(l.lastActivityAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={!!lost} onClose={() => setLost(null)} title={`Mark ${lost?.name} as lost`}>
        <form onSubmit={(e) => { e.preventDefault(); moveStage(lost.id, 'Lost', reason); toast(`${lost.name} marked as lost: ${reason}.`); setLost(null) }}>
          <fieldset>
            <legend className="label">Why was this lead lost? A reason is required for reporting.</legend>
            <div className="mt-2 space-y-1.5">
              {LOST_REASONS.map((r) => <label key={r} className="flex items-center gap-2.5 py-1 cursor-pointer"><input type="radio" name="lost" className="h-4 w-4 accent-[#0F1A2B]" checked={reason === r} onChange={() => setReason(r)} />{r}</label>)}
            </div>
          </fieldset>
          <div className="mt-6 flex gap-2"><button type="button" className="btn btn-outline flex-1" onClick={() => setLost(null)}>Cancel</button><button className="btn btn-primary flex-1">Mark as lost</button></div>
        </form>
      </Modal>
    </>
  )
}

function Column({ stage, leads }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage })
  const value = leads.reduce((a, l) => a + (l.budget || 0), 0)
  return (
    <section ref={setNodeRef} aria-label={`${stage}, ${leads.length} leads`} className={clsx('w-[272px] shrink-0 rounded-2xl p-2.5 transition-colors', isOver ? 'bg-brass/15 ring-2 ring-brass' : 'bg-mist/70')}>
      <header className="flex items-center justify-between px-1.5 pb-2.5">
        <h2 className="font-sans text-[15px] font-semibold tracking-normal">{stage}</h2>
        <span className="num text-sm text-slate">{leads.length}{value ? `, ${pkr(value, { currency: 'PKR' })}` : ''}</span>
      </header>
      <ul className="space-y-2 min-h-24">
        {leads.map((l) => <li key={l.id}><Card lead={l} /></li>)}
        {!leads.length && <li className="rounded-xl border border-dashed border-line px-3 py-6 text-center text-sm text-slate">Drop a lead here</li>}
      </ul>
    </section>
  )
}

function Card({ lead, overlay }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: lead.id })
  const lst = listingById(lead.listingId)
  const stale = !['Won', 'Lost'].includes(lead.stage) && Date.now() - new Date(lead.lastActivityAt) > 2 * 864e5
  return (
    <div ref={overlay ? undefined : setNodeRef} {...(overlay ? {} : listeners)} {...(overlay ? {} : attributes)}
      className={clsx('rounded-xl bg-white border p-3 touch-none cursor-grab active:cursor-grabbing', overlay ? 'shadow-float rotate-1 border-ink/30' : 'border-line hover:border-ink/30', isDragging && !overlay && 'opacity-30')}
      aria-roledescription="Draggable lead card">
      <div className="flex items-start justify-between gap-2">
        <Link to={`/office/leads/${lead.id}`} className="font-semibold leading-snug hover:underline" onPointerDown={(e) => e.stopPropagation()}>{lead.name}</Link>
        <ScoreBadge lead={lead} />
      </div>
      {lst && <p className="mt-1 text-sm text-slate leading-snug line-clamp-2">{lst.title}</p>}
      {lead.tour?.opened && <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-brass-dark"><Icon360 className="h-3.5 w-3.5" />3D tour, {lead.tour.rooms.length} rooms</p>}
      <div className="mt-2.5 flex items-center justify-between gap-2 text-sm">
        <span className="num font-semibold">{lead.budget ? pkr(lead.budget, { currency: 'PKR' }) : 'No budget yet'}</span>
        <Avatar agent={agentById(lead.agentId)} size={22} />
      </div>
      <p className={clsx('mt-1.5 inline-flex items-center gap-1 text-xs', stale ? 'text-bad font-semibold' : 'text-slate')}><Clock3 className="h-3.5 w-3.5" />{stale ? `No contact for ${Math.floor((Date.now() - new Date(lead.lastActivityAt)) / 864e5)} days` : `Last contact ${ago(lead.lastActivityAt)}`}</p>
    </div>
  )
}
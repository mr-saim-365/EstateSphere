import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Upload, Download, AlertTriangle, CalendarDays, Inbox as InboxIcon, ListChecks, Clock3 } from 'lucide-react'
import clsx from 'clsx'
import { useStore } from '../../store/useStore'
import { useVisibleLeads } from './OfficeLayout'
import { ScoreBadge, StageBadge, SpeedToLead, PageTitle, filterOptions } from './bits'
import StatusMenu from '../../components/StatusMenu'
import { scoreLead } from '../../lib/score'
import { STAGES } from '../../data/seedLeads'
import { listingById, listings } from '../../data/listings'
import { agentById, agents } from '../../data/agents'
import { Avatar, AiLabel, EmptyState, Modal, Field, Icon360 } from '../../components/ui'
import { ago, fmtTime, pkr, priceLabel } from '../../lib/format'
import { buildXlsx } from '../../lib/xlsx'

export function Dashboard() {
  const leads = useVisibleLeads()
  const session = useStore((s) => s.session)
  const viewings = useStore((s) => s.viewings)
  const [add, setAdd] = useState(false)
  const me = session.role === 'Agent' ? agentById(session.agentId) : null
  const today = new Date().toDateString()
  const myViewings = viewings.filter((v) => (!me || v.agentId === me.id) && v.status !== 'Cancelled')
  const todays = myViewings.filter((v) => new Date(v.at).toDateString() === today)
  const upcoming = myViewings.filter((v) => new Date(v.at) > new Date()).sort((a, b) => a.at.localeCompare(b.at))
  const newLeads = leads.filter((l) => l.stage === 'New')
  const overdue = leads.filter((l) => !['Won', 'Lost'].includes(l.stage) && (Date.now() - new Date(l.lastActivityAt)) > 2 * 864e5)
  const tasks = leads.flatMap((l) => l.tasks.filter((t) => !t.done).map((t) => ({ ...t, lead: l })))
  const hot = leads.filter((l) => !['Won', 'Lost'].includes(l.stage) && scoreLead(l).label === 'Hot')
  const replied = leads.filter((l) => l.firstReplyAt)
  const avgReply = replied.length ? Math.round(replied.reduce((a, l) => a + (new Date(l.firstReplyAt) - new Date(l.createdAt)), 0) / replied.length / 60000) : 0
  const activity = leads.flatMap((l) => l.timeline.map((e) => ({ ...e, lead: l }))).filter((e) => new Date(e.at) <= new Date()).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8)
  const pipeValue = leads.filter((l) => !['Won', 'Lost'].includes(l.stage)).reduce((a, l) => a + (listingById(l.listingId)?.purpose === 'sale' ? listingById(l.listingId).price : 0), 0)
  const hour = new Date().getHours()
  return (
    <>
      <PageTitle title={`Good ${hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'}${me ? `, ${me.name.split(' ')[0]}` : ', Imran'}`} text={me ? 'Your leads and viewings for today.' : 'The whole team’s leads and viewings for today.'}>
        <button className="btn btn-primary" onClick={() => setAdd(true)}><Plus className="h-5 w-5" />Add lead</button>
      </PageTitle>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 min-w-0">
        <Kpi icon={InboxIcon} label="New leads waiting" value={newLeads.length} to="/office/inbox" tone={newLeads.length ? 'brass' : ''} />
        <Kpi icon={AlertTriangle} label="Overdue follow-ups" value={overdue.length} to="/office/pipeline" tone={overdue.length ? 'bad' : ''} />
        <Kpi icon={CalendarDays} label="Viewings today" value={todays.length} to="/office/viewings" />
        <Kpi icon={Clock3} label="Average first reply" value={`${avgReply} min`} to="/office/performance" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] min-w-0">
        <section className="card p-4 sm:p-5 min-w-0" aria-labelledby="hot-h">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 id="hot-h" className="text-lg font-semibold flex items-center gap-2">Hot leads <AiLabel>AI scored</AiLabel></h2>
            <Link to="/office/inbox" className="text-sm font-semibold hover:underline shrink-0">All leads</Link>
          </div>
          {hot.length ? (
            <ul className="mt-3 divide-y divide-line">
              {hot.slice(0, 5).map((l) => {
                const s = scoreLead(l)
                return (
                  <li key={l.id} className="min-w-0">
                    <Link
                      to={`/office/leads/${l.id}`}
                      className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3 py-3.5 hover:bg-mist/50 -mx-2 px-2 rounded-lg transition-colors min-w-0"
                    >
                      <div className="flex items-start gap-2.5 sm:gap-3 min-w-0 flex-1">
                        <span className="shrink-0 pt-0.5"><ScoreBadge lead={l} /></span>
                        <div className="min-w-0 flex-1">
                          <span className="block font-semibold text-ink break-words">{l.name}</span>
                          <span className="mt-0.5 block text-sm text-slate line-clamp-2 break-words">{s.reason}</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-end shrink-0 sm:pl-2">
                        <SpeedToLead lead={l} compact />
                      </div>
                    </Link>
                  </li>
                )
              })}
            </ul>
          ) : <p className="mt-3 text-slate">No hot leads right now.</p>}
        </section>

        <section className="card p-4 sm:p-5 min-w-0" aria-labelledby="up-h">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 id="up-h" className="text-lg font-semibold">Upcoming viewings</h2>
            <Link to="/office/viewings" className="text-sm font-semibold hover:underline shrink-0">Calendar</Link>
          </div>
          {upcoming.length ? (
            <ul className="mt-3 space-y-3">
              {upcoming.slice(0, 5).map((v) => {
                const lead = leads.find((l) => l.id === v.leadId) || useStore.getState().leads.find((l) => l.id === v.leadId)
                const lst = listingById(v.listingId)
                return (
                  <li key={v.id} className="flex items-start gap-3 min-w-0">
                    <div className="num w-14 shrink-0 rounded-lg bg-mist text-center py-1.5">
                      <span className="block text-xs text-slate">{new Date(v.at).toLocaleDateString('en-GB', { weekday: 'short' })}</span>
                      <span className="block font-semibold">{fmtTime(v.at)}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link to={`/office/leads/${v.leadId}`} className="block font-semibold hover:underline break-words">{lead?.name}</Link>
                      <p className="text-sm text-slate line-clamp-2 break-words">{lst?.title}, {v.mode === 'video' ? 'video call' : 'in person'}</p>
                    </div>
                  </li>
                )
              })}
            </ul>
          ) : <p className="mt-3 text-slate">No viewings booked.</p>}
        </section>

        <section className="card p-4 sm:p-5 min-w-0" aria-labelledby="pipe-h">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 id="pipe-h" className="text-lg font-semibold">Pipeline snapshot</h2>
            <span className="num text-sm text-slate">Open sale value {pkr(pipeValue, { currency: 'PKR' })}</span>
          </div>
          <ul className="mt-4 space-y-2.5">
            {STAGES.map((st) => {
              const n = leads.filter((l) => l.stage === st).length
              const max = Math.max(...STAGES.map((x) => leads.filter((l) => l.stage === x).length), 1)
              return (
                <li key={st} className="min-w-0">
                  <Link to="/office/pipeline" className="grid grid-cols-[minmax(96px,120px)_1fr_28px] sm:grid-cols-[130px_1fr_28px] items-center gap-2 sm:gap-3 text-sm group min-w-0">
                    <span className="text-slate group-hover:text-ink truncate">{st}</span>
                    <span className="h-2.5 rounded-full bg-mist overflow-hidden min-w-0"><span className={clsx('block h-full rounded-full', st === 'Lost' ? 'bg-bad/50' : st === 'Won' ? 'bg-ok' : 'bg-ink')} style={{ width: `${(n / max) * 100}%` }} /></span>
                    <span className="num text-right font-semibold">{n}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>

        <section className="card p-4 sm:p-5 min-w-0" aria-labelledby="tasks-h">
          <h2 id="tasks-h" className="text-lg font-semibold flex items-center gap-2"><ListChecks className="h-5 w-5 shrink-0" />Tasks due</h2>
          {tasks.length ? (
            <ul className="mt-3 space-y-2.5">
              {tasks.map((t) => (
                <li key={t.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-3 text-[15px] min-w-0">
                  <span className="min-w-0 break-words">{t.text} <Link to={`/office/leads/${t.lead.id}`} className="text-slate hover:underline">({t.lead.name})</Link></span>
                  <span className={clsx('text-sm shrink-0', new Date(t.due) < new Date() ? 'text-bad font-semibold' : 'text-slate')}>{new Date(t.due) < new Date() ? 'Overdue' : ago(t.due)}</span>
                </li>
              ))}
            </ul>
          ) : <p className="mt-3 text-slate">Nothing due. Nice.</p>}
          <h2 className="mt-6 text-lg font-semibold">Recent activity</h2>
          <ul className="mt-3 space-y-2.5">
            {activity.map((e, i) => <li key={i} className="text-[14px] leading-snug break-words min-w-0"><Link to={`/office/leads/${e.lead.id}`} className="font-semibold hover:underline">{e.lead.name}</Link> <span className="text-slate">{e.text.charAt(0).toLowerCase() + e.text.slice(1)}, {ago(e.at)}</span></li>)}
          </ul>
        </section>
      </div>
      <AddLead open={add} onClose={() => setAdd(false)} />
    </>
  )
}

const Kpi = ({ icon: I, label, value, to, tone }) => (
  <Link to={to} className="card min-w-0 p-4 sm:p-5 hover:shadow-lift transition-shadow">
    <p className="flex items-center gap-2 text-sm text-slate min-w-0"><I className="h-4 w-4 shrink-0" /><span className="leading-snug">{label}</span></p>
    <p className={clsx('num mt-2 font-display text-2xl sm:text-3xl font-semibold', tone === 'bad' && 'text-bad', tone === 'brass' && 'text-brass-dark')}>{value}</p>
  </Link>
)

function AddLead({ open, onClose }) {
  const createLead = useStore((s) => s.createLead)
  const session = useStore((s) => s.session)
  const nav = useNavigate()
  const [v, setV] = useState({ name: '', phone: '', email: '', source: 'Phone', listingId: '', message: '', budget: '' })
  const [err, setErr] = useState({})
  const submit = (e) => {
    e.preventDefault()
    const er = {}
    if (!v.name.trim()) er.name = 'Enter a name.'
    if (!/^\+?[\d\s-]{10,16}$/.test(v.phone.trim())) er.phone = 'Enter a valid phone number.'
    setErr(er)
    if (Object.keys(er).length) return
    const l = createLead({ ...v, budget: +v.budget || null, listingId: v.listingId || null, agentId: session.role === 'Agent' ? session.agentId : undefined })
    onClose()
    nav(`/office/leads/${l.id}`)
  }
  return (
    <Modal open={open} onClose={onClose} title="Add a lead">
      <form onSubmit={submit} noValidate className="space-y-3.5">
        <Field label="Name" id="al-name" error={err.name}><input id="al-name" className="field" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></Field>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <Field label="Phone" id="al-phone" error={err.phone}><input id="al-phone" className="field" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} /></Field>
          <Field label="Source" id="al-src"><StatusMenu id="al-src" variant="field" size="md" block label="Source" value={v.source} onChange={(x) => setV({ ...v, source: x })} options={['Phone', 'Walk-in', 'Referral', 'Social', 'Portal'].map((x) => ({ value: x, label: x }))} /></Field>
        </div>
        <Field label="Property of interest" id="al-l"><StatusMenu id="al-l" variant="field" size="md" block label="Property of interest" value={v.listingId} onChange={(x) => setV({ ...v, listingId: x })} options={[{ value: '', label: 'None yet' }, ...listings.map((l) => ({ value: l.id, label: l.title, hint: `${l.area}, ${priceLabel(l)}` }))]} /></Field>
        <Field label="Budget in PKR (optional)" id="al-b"><input id="al-b" className="field" inputMode="numeric" value={v.budget} onChange={(e) => setV({ ...v, budget: e.target.value.replace(/\D/g, '') })} /></Field>
        <Field label="Notes" id="al-m"><textarea id="al-m" rows={3} className="field" value={v.message} onChange={(e) => setV({ ...v, message: e.target.value })} /></Field>
        <button className="btn btn-primary w-full">Add lead</button>
      </form>
    </Modal>
  )
}

export function Inbox() {
  const leads = useVisibleLeads()
  const session = useStore((s) => s.session)
  const createLead = useStore((s) => s.createLead)
  const toast = useStore((s) => s.toast)
  const [source, setSource] = useState('')
  const [agent, setAgent] = useState('')
  const [onlyNew, setOnlyNew] = useState(false)
  const [add, setAdd] = useState(false)
  const file = useRef(null)
  const sources = [...new Set(leads.map((l) => l.source))]
  const list = useMemo(() => leads
    .filter((l) => (!source || l.source === source) && (!agent || l.agentId === agent) && (!onlyNew || l.stage === 'New'))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [leads, source, agent, onlyNew])

  const importCsv = async (f) => {
    const text = await f.text()
    const rows = text.trim().split(/\r?\n/).map((r) => r.split(',').map((c) => c.trim().replace(/^"|"$/g, '')))
    const head = rows.shift().map((h) => h.toLowerCase())
    const col = (r, k) => r[head.indexOf(k)] || ''
    let n = 0
    rows.forEach((r) => { if (col(r, 'name') && col(r, 'phone')) { createLead({ name: col(r, 'name'), phone: col(r, 'phone'), email: col(r, 'email'), message: col(r, 'message'), source: 'Import', agentId: session.role === 'Agent' ? session.agentId : undefined }); n++ } })
    toast(n ? `Imported ${n} lead${n > 1 ? 's' : ''}. Duplicates were merged into existing contacts.` : 'No rows imported. The file needs name and phone columns.', n ? 'ok' : 'warn')
  }
  /** Exports exactly the leads shown in the table (current filters applied) as an Excel file. */
  const exportExcel = () => {
    const firstReply = (l) => {
      const start = new Date(l.createdAt).getTime()
      if (l.firstReplyAt) return `${Math.round((new Date(l.firstReplyAt) - start) / 60000)} min`
      const m = Math.round((Date.now() - start) / 60000)
      return `Waiting ${m < 60 ? `${m} min` : m < 1440 ? `${Math.floor(m / 60)} h` : `${Math.floor(m / 1440)} d`}`
    }
    const dt = (iso) => (iso ? new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '')
    const columns = [
      ['Lead ID', (l) => l.id],
      ['Name', (l) => l.name],
      ['Phone', (l) => l.phone],
      ['Email', (l) => l.email],
      ['Received', (l) => dt(l.createdAt)],
      ['Interested in', (l) => listingById(l.listingId)?.title || ''],
      ['Listing ref', (l) => l.listingId || ''],
      ['Asking price', (l) => (listingById(l.listingId) ? priceLabel(listingById(l.listingId), 'PKR') : '')],
      ['Budget (PKR)', (l) => l.budget || ''],
      ['3D tour rooms viewed', (l) => (l.tour?.opened ? l.tour.rooms.length : '')],
      ['3D tour time (min)', (l) => (l.tour?.opened ? Math.round(l.tour.totalSeconds / 60) : '')],
      ['Source', (l) => l.source],
      ['Score', (l) => scoreLead(l).label],
      ['Score reason', (l) => scoreLead(l).reason],
      ['First reply', firstReply],
      ['Stage', (l) => l.stage],
      ['Lost reason', (l) => l.lostReason || ''],
      ['Agent', (l) => agentById(l.agentId)?.name || ''],
      ['Preferred contact', (l) => l.preferredContact || ''],
      ['Timeline', (l) => l.requirements?.timeline || ''],
      ['Last activity', (l) => dt(l.lastActivityAt)],
      ['Message', (l) => l.message || ''],
    ]
    // Real .xlsx (not CSV) so the header can be bold. Built in the browser, no extra package needed.
    const meta = {
      Name: { width: 22 }, Phone: { width: 18 }, Email: { width: 28 }, Received: { width: 20 }, 'Interested in': { width: 36, wrap: true },
      'Budget (PKR)': { width: 16, type: 'number' }, '3D tour rooms viewed': { type: 'number' }, '3D tour time (min)': { type: 'number' },
      'Score reason': { width: 48, wrap: true }, Agent: { width: 20 }, 'Last activity': { width: 20 }, Message: { width: 60, wrap: true },
    }
    const blob = buildXlsx({
      sheetName: 'Leads',
      columns: columns.map(([h]) => ({ header: h, ...meta[h] })),
      rows: list.map((l) => columns.map(([, f]) => f(l))),
    })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `estatesphere-leads-${new Date().toISOString().slice(0, 10)}.xlsx`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    toast(`Downloaded ${list.length} lead${list.length === 1 ? '' : 's'}.`)
  }

  return (
    <>
      <PageTitle title="Lead inbox" text="Every enquiry from the website, the assistant, 3D tours, phone and imports.">
        <input ref={file} type="file" accept=".csv" className="sr-only" onChange={(e) => e.target.files[0] && importCsv(e.target.files[0])} aria-label="Import leads from CSV" />
        <button className="btn btn-outline" onClick={() => file.current.click()}><Upload className="h-4 w-4" />Import CSV</button>
        <button className="btn btn-primary" onClick={() => setAdd(true)}><Plus className="h-5 w-5" />Add lead</button>
      </PageTitle>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <StatusMenu variant="field" prefix="Source" label="Filter by source" value={source} onChange={setSource} options={filterOptions('All', sources)} />
        {session.role !== 'Agent' && <StatusMenu variant="field" prefix="Agent" label="Filter by agent" value={agent} onChange={setAgent} options={filterOptions('Everyone', agents.map((a) => ({ value: a.id, label: a.name, avatar: <Avatar agent={a} size={22} /> })))} />}
        <button onClick={() => setOnlyNew((x) => !x)} aria-pressed={onlyNew} className={clsx('chip h-9 border', onlyNew ? 'border-ink bg-white font-semibold' : 'border-transparent')}>Waiting for first reply</button>
        <button onClick={exportExcel} disabled={!list.length} className="ml-auto btn btn-outline btn-sm"><Download className="h-4 w-4" />Download Excel</button>
      </div>
      {list.length === 0 ? <EmptyState icon={InboxIcon} title="No leads match" text="Change the filters or add a lead." /> : (
        <div className="card overflow-hidden">
          <table className="w-full text-[15px] hidden md:table">
            <thead className="bg-mist/60 text-left text-sm text-slate">
              <tr><th className="font-medium px-4 py-3">Lead</th><th className="font-medium px-4 py-3">Interested in</th><th className="font-medium px-4 py-3">Source</th><th className="font-medium px-4 py-3">Score</th><th className="font-medium px-4 py-3">First reply</th><th className="font-medium px-4 py-3">Stage</th>{session.role !== 'Agent' && <th className="font-medium px-4 py-3">Agent</th>}</tr>
            </thead>
            <tbody>
              {list.map((l) => {
                const lst = listingById(l.listingId)
                return (
                  <tr key={l.id} className={clsx('border-t border-line hover:bg-mist/40 relative', l.stage === 'New' && 'bg-brass/5')}>
                    <td className="px-4 py-3"><Link to={`/office/leads/${l.id}`} className="font-semibold after:absolute after:inset-0">{l.name}</Link><span className="block text-sm text-slate">{ago(l.createdAt)}</span></td>
                    <td className="px-4 py-3 max-w-[240px]"><span className="block truncate">{lst?.title || '—'}</span>{l.tour?.opened && <span className="inline-flex items-center gap-1 text-xs font-semibold text-brass-dark"><Icon360 className="h-3.5 w-3.5" />Toured {l.tour.rooms.length} rooms</span>}</td>
                    <td className="px-4 py-3 text-slate">{l.source}</td>
                    <td className="px-4 py-3"><ScoreBadge lead={l} /></td>
                    <td className="px-4 py-3"><SpeedToLead lead={l} compact /></td>
                    <td className="px-4 py-3"><StageBadge stage={l.stage} /></td>
                    {session.role !== 'Agent' && <td className="px-4 py-3"><Avatar agent={agentById(l.agentId)} size={28} /></td>}
                  </tr>
                )
              })}
            </tbody>
          </table>
          <ul className="md:hidden divide-y divide-line">
            {list.map((l) => (
              <li key={l.id}><Link to={`/office/leads/${l.id}`} className="block p-4">
                <div className="flex items-center justify-between gap-2"><span className="font-semibold">{l.name}</span><ScoreBadge lead={l} /></div>
                <p className="text-sm text-slate truncate">{listingById(l.listingId)?.title || l.message}</p>
                <div className="mt-2 flex items-center justify-between gap-2"><StageBadge stage={l.stage} /><SpeedToLead lead={l} compact /></div>
              </Link></li>
            ))}
          </ul>
        </div>
      )}
      <AddLead open={add} onClose={() => setAdd(false)} />
    </>
  )
}

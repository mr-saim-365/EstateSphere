import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Inbox, Columns3, CalendarDays, Building, BarChart3, Bell, LogOut, Menu, X, Search, RotateCcw, ExternalLink } from 'lucide-react'
import clsx from 'clsx'
import { Avatar, Logo, Toasts } from '../../components/ui'
import { useStore } from '../../store/useStore'
import { agentById } from '../../data/agents'
import { ago } from '../../lib/format'

export function useVisibleLeads() {
  const leads = useStore((s) => s.leads)
  const session = useStore((s) => s.session)
  return useMemo(() => (session?.role === 'Agent' ? leads.filter((l) => l.agentId === session.agentId) : leads), [leads, session])
}

export default function OfficeLayout() {
  const session = useStore((s) => s.session)
  const leads = useVisibleLeads()
  const [menu, setMenu] = useState(false)
  const loc = useLocation()
  useEffect(() => { setMenu(false) }, [loc.pathname])
  if (!session) return <Navigate to="/office/login" replace state={{ from: loc.pathname }} />
  const newCount = leads.filter((l) => l.stage === 'New').length
  const nav = [
    ['/office', 'Today', LayoutDashboard, true],
    ['/office/inbox', 'Lead inbox', Inbox, false, newCount],
    ['/office/pipeline', 'Pipeline', Columns3],
    ['/office/viewings', 'Viewings', CalendarDays],
    ['/office/listings', 'Listings', Building],
    ['/office/performance', 'Team performance', BarChart3],
  ]
  const Nav = () => (
    <nav className="flex flex-col gap-0.5" aria-label="Back office">
      {nav.map(([to, label, I, end, badge]) => (
        <NavLink key={to} to={to} end={end} className={({ isActive }) => clsx('flex items-center gap-3 rounded-lg px-3 h-10 text-[15px] font-medium transition-colors', isActive ? 'bg-white/12 text-white' : 'text-white/70 hover:text-white hover:bg-white/6')}>
          <I className="h-[18px] w-[18px]" />{label}
          {badge > 0 && <span className="num ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-brass px-1.5 text-xs font-bold text-ink">{badge}</span>}
        </NavLink>
      ))}
    </nav>
  )
  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-stone">
      <div className="flex min-w-0 w-full">
        <aside className="hidden lg:flex sticky top-0 h-screen w-60 shrink-0 flex-col bg-ink px-3 py-5">
          <Link to="/office" className="px-3"><Logo light small /></Link>
          <p className="px-3 mt-1 text-xs text-white/50">Sales back office</p>
          <div className="mt-7"><Nav /></div>
          <div className="mt-auto px-3 space-y-2">
            <Link to="/" target="_blank" className="flex items-center gap-2 text-sm text-white/60 hover:text-white"><ExternalLink className="h-4 w-4" />View public website</Link>
          </div>
        </aside>
        {menu && (
          <div className="lg:hidden fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label="Menu">
            <div className="absolute inset-0 bg-ink/50" onClick={() => setMenu(false)} />
            <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] flex flex-col bg-ink px-3 py-5 animate-fade">
              <div className="flex items-center justify-between px-3"><Logo light small /><button onClick={() => setMenu(false)} className="text-white" aria-label="Close menu"><X /></button></div>
              <div className="mt-7 flex-1 overflow-y-auto"><Nav /></div>
              <div className="mt-auto px-3 pt-4 border-t border-white/10">
                <Link to="/" target="_blank" className="flex items-center gap-2 text-sm text-white/70 hover:text-white"><ExternalLink className="h-4 w-4" />View public website</Link>
              </div>
            </aside>
          </div>
        )}
        <div className="flex-1 min-w-0 w-full max-w-full">
          <TopBar onMenu={() => setMenu(true)} />
          <main className="px-4 sm:px-6 lg:px-8 py-6 w-full max-w-[1500px] min-w-0 overflow-x-hidden"><Outlet /></main>
        </div>
      </div>
      <Toasts />
    </div>
  )
}

function TopBar({ onMenu }) {
  const session = useStore((s) => s.session)
  const notifications = useStore((s) => s.notifications)
  const markAllRead = useStore((s) => s.markAllRead)
  const markRead = useStore((s) => s.markRead)
  const logout = useStore((s) => s.logout)
  const reset = useStore((s) => s.resetDemo)
  const leads = useVisibleLeads()
  const nav = useNavigate()
  const [open, setOpen] = useState(null)
  const [q, setQ] = useState('')
  const ref = useRef(null)
  const mine = notifications.filter((n) => session.role !== 'Agent' || n.agentId === session.agentId)
  const unread = mine.filter((n) => !n.read).length
  const me = session.role === 'Agent' ? agentById(session.agentId) : { name: 'Imran Sheikh', tone: '#12313A', role: 'Broker manager' }
  useEffect(() => {
    const h = (e) => !ref.current?.contains(e.target) && setOpen(null)
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])
  const hits = q.length > 1 ? leads.filter((l) => `${l.name} ${l.phone} ${l.email}`.toLowerCase().includes(q.toLowerCase())).slice(0, 6) : []
  return (
    <header ref={ref} className="sticky top-0 z-40 flex h-16 w-full max-w-full items-center gap-2 sm:gap-3 border-b border-line bg-white/95 backdrop-blur px-4 sm:px-6 lg:px-8">
      <button className="lg:hidden shrink-0 btn btn-ghost btn-sm -ml-1.5" onClick={onMenu} aria-label="Open menu"><Menu className="h-5 w-5" /></button>
      <div className="relative flex-1 min-w-0 max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate" />
        <input className="field h-10 w-full min-w-0 pl-9" placeholder="Search leads by name or phone" value={q} onChange={(e) => { setQ(e.target.value); setOpen('search') }} aria-label="Search leads" />
        {open === 'search' && hits.length > 0 && (
          <ul className="absolute mt-1.5 w-full rounded-xl border border-line bg-white py-1.5 shadow-float">
            {hits.map((l) => <li key={l.id}><button onClick={() => { nav(`/office/leads/${l.id}`); setQ(''); setOpen(null) }} className="w-full text-left px-3.5 py-2 hover:bg-mist"><span className="font-medium">{l.name}</span> <span className="text-sm text-slate">{l.phone}</span></button></li>)}
          </ul>
        )}
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-1.5">
        <div className="relative">
          <button className="btn btn-ghost btn-sm relative" onClick={() => setOpen(open === 'bell' ? null : 'bell')} aria-label={`Notifications, ${unread} unread`} aria-expanded={open === 'bell'}>
            <Bell className="h-5 w-5" />
            {unread > 0 && <span className="num absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-bad px-1 text-[10px] font-bold text-white">{unread}</span>}
          </button>
          {open === 'bell' && (
            <div className="absolute right-0 mt-2 w-[min(92vw,360px)] rounded-xl border border-line bg-white shadow-float">
              <div className="flex items-center justify-between px-4 py-3 border-b border-line"><p className="font-semibold">Notifications</p><button onClick={markAllRead} className="text-sm text-slate hover:text-ink">Mark all read</button></div>
              <ul className="max-h-96 overflow-y-auto">
                {mine.length === 0 && <li className="px-4 py-6 text-center text-slate">You are all caught up.</li>}
                {mine.slice(0, 12).map((n) => (
                  <li key={n.id}>
                    <button onClick={() => { markRead(n.id); setOpen(null); if (n.leadId) nav(`/office/leads/${n.leadId}`) }} className={clsx('w-full text-left px-4 py-3 hover:bg-mist flex gap-3', !n.read && 'bg-brass/8')}>
                      <span className={clsx('mt-1.5 h-2 w-2 rounded-full shrink-0', n.read ? 'bg-transparent' : 'bg-brass')} />
                      <span><span className="block text-[15px] leading-snug">{n.text}</span><span className="text-xs text-slate">{ago(n.at)}</span></span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="relative">
          <button onClick={() => setOpen(open === 'me' ? null : 'me')} className="flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-mist" aria-expanded={open === 'me'} aria-label="Account menu">
            <Avatar agent={me} size={34} />
            <span className="hidden sm:block text-left leading-tight"><span className="block text-sm font-semibold">{me.name}</span><span className="block text-xs text-slate">{session.role}</span></span>
          </button>
          {open === 'me' && (
            <div className="absolute right-0 mt-2 w-60 rounded-xl border border-line bg-white py-1.5 shadow-float">
              <button onClick={() => { reset(); setOpen(null) }} className="w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-mist text-left"><RotateCcw className="h-4 w-4" />Reset demo data</button>
              <button onClick={() => { logout(); nav('/office/login') }} className="w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-mist text-left"><LogOut className="h-4 w-4" />Sign out</button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

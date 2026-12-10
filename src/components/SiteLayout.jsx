import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Heart, Menu, X, Columns3 } from 'lucide-react'
import clsx from 'clsx'
import { Logo, Toasts } from './ui'
import { useStore } from '../store/useStore'
import { useCurrency } from '../context/CurrencyContext'
import Concierge from './Concierge'
import { CookieBanner } from '../pages/site/Pages'

const NAV = [
  { to: '/', label: 'Home', exact: true },
  { to: '/search?purpose=sale', label: 'Buy', match: 'sale' },
  { to: '/search?purpose=rent', label: 'Rent', match: 'rent' },
  { to: '/sell', label: 'Sell' },
  { to: '/agents', label: 'Agents' },
  { to: '/guides', label: 'Area guides' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
]

export default function SiteLayout() {
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  const favs = useStore((s) => s.favourites.length)
  const compare = useStore((s) => s.compare)
  const { currency, setCurrency } = useCurrency()
  useEffect(() => { setOpen(false); window.scrollTo({ top: 0 }) }, [loc.pathname])

  const isActive = (n) => {
    if (n.match) return loc.pathname === '/search' && new URLSearchParams(loc.search).get('purpose') === n.match
    if (n.exact) return loc.pathname === n.to
    return loc.pathname.startsWith(n.to)
  }

  return (
    <div className="min-h-screen flex flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] btn btn-primary">Skip to content</a>
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-line">
        <div className="wrap flex h-16 items-center gap-6">
          <Link to="/" aria-label="EstateSphere home"><Logo /></Link>
          <nav className="hidden lg:flex items-center gap-1 ml-4" aria-label="Main">
            {NAV.map((n) => (
              <Link key={n.label} to={n.to} className={clsx('px-3 h-9 inline-flex items-center rounded-lg text-[15px] font-medium transition-colors', isActive(n) ? 'bg-mist text-ink' : 'text-ink/75 hover:text-ink hover:bg-mist/60')}>{n.label}</Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <div className="inline-flex items-center rounded-lg border border-line bg-stone p-0.5 shrink-0" role="group" aria-label="Currency">
              {['PKR', 'USD'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCurrency(c)}
                  aria-pressed={currency === c}
                  className={clsx(
                    'px-2 sm:px-2.5 h-7 rounded-md text-xs font-semibold transition-colors',
                    currency === c ? 'bg-ink text-white' : 'text-slate hover:text-ink',
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
            <Link to="/favourites" className="btn btn-ghost btn-sm relative" aria-label={`Saved properties (${favs})`}>
              <Heart className="h-5 w-5" />
              <span className="hidden sm:inline">Saved</span>
              {favs > 0 && <span className="num absolute -top-0.5 left-6 sm:static grid place-items-center min-w-5 h-5 px-1 rounded-full bg-brass text-ink text-xs font-bold">{favs}</span>}
            </Link>
            <Link to="/office" className="hidden sm:inline-flex btn btn-outline btn-sm">Agent login</Link>
            <button className="lg:hidden btn btn-ghost btn-sm" onClick={() => setOpen(true)} aria-label="Open menu"><Menu className="h-5 w-5" /></button>
          </div>
        </div>
      </header>

      {open && (
        <div className="fixed inset-0 z-[60] bg-white animate-fade lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="wrap flex h-16 items-center justify-between border-b border-line">
            <Logo />
            <button className="btn btn-ghost btn-sm" onClick={() => setOpen(false)} aria-label="Close menu"><X className="h-5 w-5" /></button>
          </div>
          <nav className="wrap py-4 flex flex-col" aria-label="Mobile">
            {NAV.map((n) => <Link key={n.label} to={n.to} className="py-3.5 text-2xl font-display font-medium border-b border-line">{n.label}</Link>)}
            <Link to="/favourites" className="py-3.5 text-2xl font-display font-medium border-b border-line">Saved properties</Link>
            <Link to="/office" className="mt-6 btn btn-primary">Agent login</Link>
          </nav>
        </div>
      )}

      <main id="main" className="flex-1"><Outlet /></main>

      {compare.length > 0 && loc.pathname !== '/compare' && (
        <div className="fixed bottom-4 left-4 z-40 hidden sm:block animate-rise">
          <Link to="/compare" className="btn btn-primary shadow-float"><Columns3 className="h-5 w-5" />Compare {compare.length} {compare.length === 1 ? 'property' : 'properties'}</Link>
        </div>
      )}

      <Footer />
      <Concierge />
      <CookieBanner />
      <Toasts />
    </div>
  )
}

function Footer() {
  return (
    <footer className="bg-ink text-white/80 mt-24">
      <div className="wrap grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo light />
          <p className="mt-4 max-w-xs leading-relaxed">Homes, plots and offices across Lahore, Karachi and Islamabad. Walk through them in 3D before you book a viewing.</p>
          <p className="mt-4 text-sm text-white/60">Office 4, Main Boulevard, Gulberg III, Lahore<br />+92 42 3570 0000, open Mon to Sat, 10:00 to 19:00</p>
        </div>
        <FooterCol title="Find a property" links={[['Homes for sale', '/search?purpose=sale&type=House'], ['Apartments for rent', '/search?purpose=rent&type=Apartment'], ['Plots', '/search?type=Plot'], ['Commercial', '/search?type=Commercial'], ['Listings with 3D tours', '/search?tour=1']]} />
        <FooterCol title="Work with us" links={[['Sell or rent out', '/sell'], ['Our agents', '/agents'], ['Mortgage calculator', '/calculator'], ['Careers', '/careers']]} />
        <FooterCol title="Company" links={[['About', '/about'], ['Contact', '/contact'], ['Questions and answers', '/faq'], ['Privacy', '/privacy'], ['Terms', '/terms']]} />
      </div>
      <div className="border-t border-white/10">
        <div className="wrap flex flex-col sm:flex-row gap-2 justify-between py-5 text-sm text-white/55">
          <p>EstateSphere Sales, a Pen Technologies product demo. Sample data only.</p>
          <p>© 2026 Pen Technologies</p>
        </div>
      </div>
    </footer>
  )
}

const FooterCol = ({ title, links }) => (
  <div>
    <h2 className="font-display text-white text-base font-semibold">{title}</h2>
    <ul className="mt-4 space-y-2.5">
      {links.map(([l, h]) => <li key={l}><Link to={h} className="hover:text-white">{l}</Link></li>)}
    </ul>
  </div>
)

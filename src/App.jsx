import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import SiteLayout from './components/SiteLayout'
import Home from './pages/site/Home'
import Search from './pages/site/Search'
import Property from './pages/site/Property'
const Brochure = lazy(() => import('./pages/site/Brochure'))
import { Agents, AgentProfile, Contact, About, Faq, Favourites, Compare, Sell, CalculatorPage, Guides, Simple, NotFound } from './pages/site/Pages'
const OfficeLayout = lazy(() => import('./pages/office/OfficeLayout'))
const Login = lazy(() => import('./pages/office/Login'))
const Dashboard = lazy(() => import('./pages/office/Dashboard').then((m) => ({ default: m.Dashboard })))
const Inbox = lazy(() => import('./pages/office/Dashboard').then((m) => ({ default: m.Inbox })))
const Pipeline = lazy(() => import('./pages/office/Pipeline'))
const LeadProfile = lazy(() => import('./pages/office/LeadProfile'))
const Viewings = lazy(() => import('./pages/office/More').then((m) => ({ default: m.Viewings })))
const ListingsAdmin = lazy(() => import('./pages/office/More').then((m) => ({ default: m.ListingsAdmin })))
const NewListing = lazy(() => import('./pages/office/NewListing'))
const Performance = lazy(() => import('./pages/office/More').then((m) => ({ default: m.Performance })))

export default function App() {
  return (
    <Suspense fallback={<div className="min-h-screen grid place-items-center text-slate">Loading…</div>}>
    <Routes>
      <Route element={<SiteLayout />}>
        <Route index element={<Home />} />
        <Route path="search" element={<Search />} />
        <Route path="property/:slug" element={<Property />} />
        <Route path="agents" element={<Agents />} />
        <Route path="agents/:id" element={<AgentProfile />} />
        <Route path="sell" element={<Sell />} />
        <Route path="guides" element={<Guides />} />
        <Route path="calculator" element={<CalculatorPage />} />
        <Route path="favourites" element={<Favourites />} />
        <Route path="compare" element={<Compare />} />
        <Route path="about" element={<About />} />
        <Route path="contact" element={<Contact />} />
        <Route path="faq" element={<Faq />} />
        <Route path="careers" element={<Simple page="careers" />} />
        <Route path="privacy" element={<Simple page="privacy" />} />
        <Route path="terms" element={<Simple page="terms" />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route path="property/:slug/brochure" element={<Brochure />} />
      <Route path="office/login" element={<Login />} />
      <Route path="office" element={<OfficeLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="inbox" element={<Inbox />} />
        <Route path="pipeline" element={<Pipeline />} />
        <Route path="leads/:id" element={<LeadProfile />} />
        <Route path="viewings" element={<Viewings />} />
        <Route path="listings" element={<ListingsAdmin />} />
        <Route path="listings/new" element={<NewListing />} />
        <Route path="listings/:id/edit" element={<NewListing key="edit" />} />
        <Route path="performance" element={<Performance />} />
      </Route>
    </Routes>
    </Suspense>
  )
}

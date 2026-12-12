import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Avatar, Logo, Toasts } from '../../components/ui'
import { agents } from '../../data/agents'
import { useStore } from '../../store/useStore'

export default function Login() {
  const login = useStore((s) => s.login)
  const toast = useStore((s) => s.toast)
  const nav = useNavigate()
  const loc = useLocation()
  const [email, setEmail] = useState('imran@estatesphere.demo')
  const [pw, setPw] = useState('demo1234')
  const [err, setErr] = useState('')
  const go = (session) => { login(session); nav(loc.state?.from || '/office', { replace: true }) }
  const submit = (e) => {
    e.preventDefault()
    if (!email || !pw) return setErr('Enter your email and password.')
    const a = agents.find((x) => x.email === email.trim().toLowerCase())
    go(a ? { role: 'Agent', agentId: a.id } : { role: 'Manager' })
  }
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:block relative bg-ink">
        <img src="/media/t-garden/photo-living.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-50" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink to-ink/20" />
        <div className="absolute bottom-0 p-12 text-white max-w-lg">
          <Logo light />
          <p className="mt-6 font-display text-3xl font-semibold leading-tight">Every enquiry answered, every lead tracked to a deal.</p>
        </div>
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="lg:hidden mb-8"><Logo /></div>
          <h1 className="text-3xl font-semibold">Sign in to the back office</h1>
          <p className="mt-2 text-slate">Demo accounts are filled in. Pick one below to see the role differences.</p>
          <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
            <div><label htmlFor="em" className="label">Email</label><input id="em" className="field" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" /></div>
            <div><label htmlFor="pw" className="label">Password</label><input id="pw" type="password" className="field" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" /></div>
            {err && <p className="text-sm text-bad" role="alert">{err}</p>}
            <button className="btn btn-primary w-full">Sign in</button>
            <button type="button" onClick={() => toast('Password reset link sent to your email (demo).')} className="block text-sm text-slate hover:text-ink underline underline-offset-2">Forgot password?</button>
          </form>
          <div className="mt-8 border-t border-line pt-6">
            <p className="text-sm font-semibold">Quick demo sign-in</p>
            <ul className="mt-3 space-y-2">
              <li><button onClick={() => go({ role: 'Manager' })} className="w-full card flex items-center gap-3 p-3 text-left hover:shadow-lift"><Avatar agent={{ name: 'Imran Sheikh', tone: '#0F1A2B' }} size={36} /><span><span className="block font-semibold">Imran Sheikh</span><span className="text-sm text-slate">Broker manager, sees the whole team</span></span></button></li>
              {agents.slice(0, 2).map((a) => (
                <li key={a.id}><button onClick={() => go({ role: 'Agent', agentId: a.id })} className="w-full card flex items-center gap-3 p-3 text-left hover:shadow-lift"><Avatar agent={a} size={36} /><span><span className="block font-semibold">{a.name}</span><span className="text-sm text-slate">Agent, sees own leads only</span></span></button></li>
              ))}
            </ul>
          </div>
          <Link to="/" className="mt-8 inline-block text-sm text-slate hover:text-ink">Back to the public website</Link>
        </div>
      </div>
      <Toasts />
    </div>
  )
}

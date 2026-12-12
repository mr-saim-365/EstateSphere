
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, Eye, EyeOff } from 'lucide-react'
import { Logo, Toasts } from '../../components/ui'
import { agents } from '../../data/agents'
import { useStore } from '../../store/useStore'

const MANAGER_EMAIL = 'imran@estatesphere.demo'
const DEMO_PASSWORD = 'demo1234'

export default function Login() {
  const login = useStore((s) => s.login)
  const toast = useStore((s) => s.toast)

  const nav = useNavigate()
  const loc = useLocation()

  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [err, setErr] = useState('')

  const go = (session) => {
    login(session)
    nav(loc.state?.from || '/office', { replace: true })
  }

  const submit = (e) => {
    e.preventDefault()

    const cleanEmail = email.trim().toLowerCase()

    if (!cleanEmail || !pw) {
      setErr('Enter your email and password.')
      return
    }

    if (pw !== DEMO_PASSWORD) {
      setErr('Invalid email or password.')
      return
    }

    if (cleanEmail === MANAGER_EMAIL) {
      go({ role: 'Manager' })
      return
    }

    const agent = agents.find(
      (x) => x.email.toLowerCase() === cleanEmail
    )

    if (!agent) {
      setErr('Invalid email or password.')
      return
    }

    go({ role: 'Agent', agentId: agent.id })
  }

  return (
    <div className="min-h-screen lg:h-screen w-full lg:overflow-hidden grid lg:grid-cols-2 bg-stone">

      {/* Left Visual & Brand Panel (Desktop) */}
      <div className="hidden lg:block relative h-full overflow-hidden bg-ink">
        <img
          src="/media/t-garden/photo-living.jpg"
          alt="Sunlit family living room"
          className="absolute inset-0 h-full w-full object-cover"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/45 to-slate-950/25" />

        <div className="relative z-10 h-full flex flex-col justify-between p-8 lg:p-12 text-white">
          <div>
            <Logo light />
          </div>

          <div className="max-w-lg">
            <p className="font-display text-3xl xl:text-4xl font-semibold leading-tight text-white">
              Every enquiry answered, every lead tracked to a deal.
            </p>

            <p className="mt-3 text-sm text-white/75">
              EstateSphere CRM • Lahore, Karachi &amp; Islamabad
            </p>
          </div>
        </div>
      </div>

      {/* Right Login Form Panel */}
      <div className="flex items-center justify-center p-6 lg:p-10 min-h-screen lg:min-h-0 lg:h-full overflow-y-auto bg-white">

        <div className="w-full max-w-sm">

          {/* Mobile Logo */}
          <div className="lg:hidden mb-8">
            <Logo />
          </div>

          <h1 className="text-3xl font-semibold text-ink">
            Sign in to the back office
          </h1>

          <p className="mt-2 text-slate">
            Enter your credentials to access your workspace
          </p>

          {/* Login Form */}
          <form onSubmit={submit} className="mt-7 space-y-4" noValidate>

            {/* Email */}
            <div>
              <label htmlFor="em" className="label">
                Email
              </label>

              <input
                id="em"
                type="email"
                className="field"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (err) setErr('')
                }}
                placeholder="name@company.com"
                autoComplete="username"
              />
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="pw" className="label mb-0">
                  Password
                </label>

                <button
                  type="button"
                  onClick={() =>
                    toast('Password reset link sent to your email (demo).')
                  }
                  className="text-xs font-medium text-slate hover:text-ink underline underline-offset-2"
                >
                  Forgot password?
                </button>
              </div>

              <div className="relative">
                <input
                  id="pw"
                  type={showPw ? 'text' : 'password'}
                  className="field pr-11"
                  value={pw}
                  onChange={(e) => {
                    setPw(e.target.value)
                    if (err) setErr('')
                  }}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                />

                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 grid h-8 w-8 place-items-center rounded-lg text-slate hover:text-ink hover:bg-mist"
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                >
                  {showPw ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Error Message */}
            {err && (
              <p className="text-sm text-bad" role="alert">
                {err}
              </p>
            )}

            {/* Submit */}
            <button className="btn btn-primary w-full mt-2">
              Sign in
            </button>
          </form>

          {/* Back to Website */}
          <Link
            to="/"
            className="mt-7 inline-flex items-center gap-1.5 text-sm font-medium text-slate hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to the public website
          </Link>

        </div>
      </div>

      <Toasts />
    </div>
  )
}

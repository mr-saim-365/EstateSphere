import { lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
import {
  CheckCircle2,
  Clock3,
  Globe2,
  Hand,
  Languages,
  MapPin,
  ShieldCheck,
  Video,
  ArrowRight,
} from 'lucide-react'
import { Icon360 } from '../../components/ui'
import { usePageMeta } from '../../hooks/usePageMeta'

const HeroPano = lazy(() => import('../../components/HeroPano'))

const METRICS = [
  { value: '2016', label: 'Founded in Lahore' },
  { value: '3 Cities', label: 'Lahore, Karachi & Islamabad' },
  { value: '15 Min', label: 'Avg. Agent Response' },
  { value: '100%', label: 'Verified Prices & 3D Tours' },
]

const STORY_POINTS = [
  {
    icon: CheckCircle2,
    title: 'In-house 3D tours & floor plans',
    text: 'Filmed by our own team so you can walk through every room on your phone and book only when a place truly fits.',
  },
  {
    icon: Globe2,
    title: 'Built for overseas & busy buyers',
    text: 'Shortlist homes, plots and commercial property from abroad and take your first live viewing on a video call.',
  },
  {
    icon: ShieldCheck,
    title: 'Named agents & owner-confirmed prices',
    text: 'Every enquiry from the website, a phone call or a tour reaches a named local agent within 15 minutes, with price changes shown on each listing.',
  },
]

const HOW_IT_WORKS = [
  {
    icon: Icon360,
    title: 'Full 3D Tours & Floor Plans',
    text: 'Filmed by our own team so you only book viewings you already love. Walk every room on your phone and check layout dimensions before stepping out.',
  },
  {
    icon: Video,
    title: 'Built for Overseas Buyers',
    text: 'Shortlist from abroad and take your first live viewing on a video call. Our agents walk through the property in real time and answer every question.',
  },
  {
    icon: Clock3,
    title: '15-Minute Named Agent Reply',
    text: 'Every enquiry goes to a real local agent with owner-confirmed pricing and transparent price history—never an unmonitored inbox.',
  },
]

const OFFICES = [
  { city: 'Lahore', area: 'Main Boulevard, Gulberg III' },
  { city: 'Karachi', area: 'Block 5, Clifton' },
  { city: 'Islamabad', area: 'Jinnah Avenue, Blue Area' },
]

const LANGUAGES = ['Urdu', 'English', 'Punjabi', 'Sindhi', 'Pashto']

export default function About() {
  usePageMeta('About EstateSphere', 'A property agency built around honest pricing, fast replies and 3D tours.')

  return (
    <>
      {/* 1. Refined Hero + 4-Column Trust Bar */}
      <section className="wrap pt-10 sm:pt-14">
        <div className="max-w-4xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-mist border border-line px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-ink">
            <span className="h-2 w-2 rounded-full bg-brass" aria-hidden="true" />
            Est. 2016 • Lahore, Karachi &amp; Islamabad
          </span>
          <h1 className="mt-5 text-4xl sm:text-5xl lg:text-[56px] font-semibold leading-[1.08] max-w-[20ch]">
            We would rather you saw the home before you drove across town
          </h1>
          <p className="mt-5 text-lg sm:text-xl text-slate max-w-2xl leading-relaxed">
            EstateSphere started in Lahore in 2016 with one idea: buyers and tenants waste too many afternoons on viewings that were never going to work.
          </p>
        </div>

        <dl className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-px overflow-hidden rounded-2xl border border-line bg-line shadow-lift">
          {METRICS.map((m) => (
            <div key={m.label} className="bg-white p-5 sm:p-6">
              <dt className="text-sm text-slate">{m.label}</dt>
              <dd className="num mt-1.5 font-display text-2xl sm:text-3xl font-semibold text-ink">{m.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* 2. Split Story & Interactive Visual Showcase */}
      <section className="wrap mt-16 sm:mt-20 grid gap-10 lg:grid-cols-2 lg:gap-12 items-center" aria-labelledby="about-story-h">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brass-dark">Our story</p>
          <h2 id="about-story-h" className="mt-2 text-3xl sm:text-4xl font-semibold max-w-[20ch]">
            Honest listings across Pakistan’s three largest cities
          </h2>
          <p className="mt-4 text-[17px] text-ink/85 leading-relaxed max-w-[58ch]">
            Today we have offices in Lahore, Karachi and Islamabad and a team of local agents who between them speak Urdu, English, Punjabi, Sindhi and Pashto. We list homes, plots and commercial property for sale and to rent.
          </p>

          <ul className="mt-7 space-y-5">
            {STORY_POINTS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4 items-start">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-mist text-ink border border-line/70">
                  <Icon className="h-5 w-5 text-ink" />
                </span>
                <div>
                  <h3 className="font-sans text-base font-semibold tracking-normal text-ink">{title}</h3>
                  <p className="mt-1 text-[15px] text-slate leading-relaxed">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="card p-3 sm:p-4 shadow-float">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-ink">
            <Suspense
              fallback={
                <img
                  src="/media/t-oakwood/photo-living.jpg"
                  alt="Family lounge in one of our listed homes"
                  className="absolute inset-0 h-full w-full object-cover"
                />
              }
            >
              <HeroPano src="/media/t-oakwood/living.jpg" poster="/media/t-oakwood/photo-living.jpg" yaw={0.3} />
            </Suspense>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-ink/80 via-ink/25 to-transparent" />

            <div className="pointer-events-none absolute top-3 left-3 right-3 flex justify-start">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/95 backdrop-blur px-3 py-1.5 text-xs font-semibold text-ink shadow-lift">
                <Icon360 className="h-4 w-4 text-brass-dark shrink-0" />
                <span>In-House 3D Virtual Tours • Walk every room on your phone</span>
              </span>
            </div>

            <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white/95 backdrop-blur px-3.5 py-2.5 shadow-lift">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-xs text-slate">
                  <Hand className="h-3.5 w-3.5 shrink-0" />
                  Drag to look around this lounge
                </p>
                <p className="text-sm font-semibold text-ink truncate">Live 3D Tour Preview</p>
              </div>
              <Link to="/search?tour=1" className="btn btn-tour btn-sm shrink-0">
                <Icon360 className="h-4 w-4" />
                Browse 3D tours
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3. How EstateSphere Works (3-Column Grid) */}
      <section className="wrap mt-20 sm:mt-24" aria-labelledby="how-works-h">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-brass-dark">How it works</p>
          <h2 id="how-works-h" className="mt-2 text-3xl sm:text-4xl font-semibold">
            How EstateSphere works
          </h2>
          <p className="mt-2 text-lg text-slate">
            Clear information upfront, filmed in-house and backed by local specialists.
          </p>
        </div>

        <ul className="mt-8 grid gap-6 md:grid-cols-3">
          {HOW_IT_WORKS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="card p-6 sm:p-7 shadow-lift flex flex-col">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-mist text-ink border border-line/70">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="mt-5 font-display text-xl font-semibold text-ink">{title}</h3>
              <p className="mt-2.5 text-[15px] text-slate leading-relaxed">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* 4. Local Presence & Languages Strip */}
      <section className="wrap mt-16 sm:mt-20" aria-labelledby="presence-h">
        <div className="card p-6 sm:p-8 shadow-lift">
          <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:items-center">
            <div>
              <h2 id="presence-h" className="text-2xl font-semibold">
                Three offices, one connected team
              </h2>
              <p className="mt-1.5 text-[15px] text-slate">
                Visit us in person or speak with a local agent during office hours, Monday to Saturday, 10:00 to 19:00.
              </p>
              <ul className="mt-5 grid gap-3 sm:grid-cols-3">
                {OFFICES.map((o) => (
                  <li key={o.city} className="rounded-xl bg-stone border border-line/80 px-4 py-3">
                    <p className="flex items-center gap-1.5 font-semibold text-ink text-[15px]">
                      <MapPin className="h-4 w-4 text-brass-dark shrink-0" />
                      {o.city}
                    </p>
                    <p className="mt-0.5 text-xs text-slate">{o.area}</p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:border-l lg:border-line lg:pl-8">
              <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                <Languages className="h-4 w-4 text-brass-dark" />
                Languages our agents speak
              </p>
              <p className="mt-1 text-sm text-slate">
                Pick an agent who speaks your preferred language for viewings or calls.
              </p>
              <ul className="mt-4 flex flex-wrap gap-2" aria-label="Supported languages">
                {LANGUAGES.map((lang) => (
                  <li
                    key={lang}
                    className="inline-flex items-center rounded-full bg-mist border border-line px-3.5 py-1.5 text-sm font-medium text-ink"
                  >
                    {lang}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Polished Bottom CTA Banner */}
      <section className="wrap mt-16 sm:mt-20" aria-labelledby="about-cta-h">
        <div className="rounded-2xl bg-ink text-white p-8 sm:p-12 shadow-float flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-xl">
            <h2 id="about-cta-h" className="text-3xl sm:text-4xl font-semibold text-white">
              Ready to tour your next property?
            </h2>
            <p className="mt-3 text-lg text-white/80 leading-relaxed">
              Meet our local specialists across Lahore, Karachi and Islamabad, or send an enquiry for a 15-minute agent reply.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link to="/agents" className="btn bg-white text-ink hover:bg-mist">
              Meet the team
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/contact" className="btn border border-white/30 bg-transparent text-white hover:bg-white/10">
              Talk to an agent
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}

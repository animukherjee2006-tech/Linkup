import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import SnowCursor from '../components/SnowCursor'

const TRENDING_CIRCLES = [
  {
    rank: 1,
    title: 'Weekend Builders',
    members: '2.4k active',
    tag: 'Tech & Design',
    gradient: 'from-blue-600 via-indigo-700 to-slate-900',
  },
  {
    rank: 2,
    title: 'Late Night Cinema',
    members: '4.1k active',
    tag: 'Movies',
    gradient: 'from-indigo-600 via-blue-800 to-slate-900',
  },
  {
    rank: 3,
    title: 'Indie Dev Club',
    members: '1.8k active',
    tag: 'Coding',
    gradient: 'from-sky-500 via-blue-700 to-indigo-950',
  },
  {
    rank: 4,
    title: 'Trail Runners',
    members: '980 active',
    tag: 'Fitness',
    gradient: 'from-blue-500 via-sky-700 to-slate-900',
  },
]

const FEATURES = [
  {
    title: 'Private Circles',
    description:
      'Build focused groups for close friends, study squads, or local meetups with zero algorithmic noise.',
  },
  {
    title: 'Real-time Threads',
    description:
      'Jump from a quick DM to an active group conversation with fast, clean messaging.',
  },
  {
    title: 'Discover Communities',
    description:
      'Browse trending spaces built around movies, coding, music, books, and weekend hobbies.',
  },
  {
    title: 'Cross-Platform Ready',
    description:
      'Stay connected seamlessly whether you are on your laptop, tablet, or phone.',
  },
]

const FAQS = [
  {
    q: 'What is Linkup?',
    a: 'Linkup is a community and messaging platform designed for meaningful conversations without endless algorithmic feeds.',
  },
  {
    q: 'Is it free to join?',
    a: 'Yes. Creating an account, joining communities, and messaging friends is completely free.',
  },
  {
    q: 'Can I create my own private group?',
    a: 'Absolutely. You can spin up invite-only circles for your friends, team, or local club in seconds.',
  },
]

function Landing() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [openFaq, setOpenFaq] = useState(0)
  const [tilts, setTilts] = useState({})

  const handleGetStarted = (e) => {
    e.preventDefault()
    navigate('/register', { state: { email } })
  }

  const handleCardMove = (rank, e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width - 0.5
    const py = (e.clientY - rect.top) / rect.height - 0.5
    setTilts((prev) => ({
      ...prev,
      [rank]: {
        rx: (-py * 12).toFixed(2),
        ry: (px * 12).toFixed(2),
        gx: ((px + 0.5) * 100).toFixed(0),
        gy: ((py + 0.5) * 100).toFixed(0),
      },
    }))
  }

  const handleCardLeave = (rank) => {
    setTilts((prev) => ({ ...prev, [rank]: null }))
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 selection:bg-blue-600 selection:text-white">
      <SnowCursor />
      <Navbar />

      <main>
        {/* Hero Section */}
        <section className="relative flex min-h-[90vh] items-center justify-center overflow-hidden border-b-8 border-slate-200/80 px-4 pt-24 pb-16">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(59,130,246,0.22),_transparent_62%)]" />
          <div className="pointer-events-none absolute -top-32 left-1/2 h-[30rem] w-[48rem] -translate-x-1/2 rounded-full bg-gradient-to-tr from-blue-200/70 via-indigo-200/50 to-sky-100/70 blur-3xl" />

          <div
            className="pointer-events-none absolute inset-0 opacity-40"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(148,163,184,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.14) 1px, transparent 1px)',
              backgroundSize: '48px 48px',
            }}
          />

          <div className="relative z-10 mx-auto max-w-3xl text-center">
            <h1 className="text-4xl font-black tracking-tight text-slate-950 sm:text-5xl md:text-6xl lg:leading-[1.08]">
              Real conversations,{' '}
              <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-sky-500 bg-clip-text text-transparent">
                communities
              </span>
              , and circles.
            </h1>

            <p className="mt-5 text-lg font-medium text-slate-700 sm:text-xl">
              No algorithmic clutter. Just people who actually matter.
            </p>

            <p className="mt-4 text-sm text-slate-500 sm:text-base">
              Ready to join? Enter your email to create your account.
            </p>

            <form
              onSubmit={handleGetStarted}
              className="mx-auto mt-6 flex max-w-xl flex-col gap-3 sm:flex-row"
            >
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="w-full rounded-xl border border-slate-300/80 bg-white/75 px-4 py-3.5 text-base text-slate-900 placeholder-slate-400 shadow-sm backdrop-blur-md transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 sm:flex-1"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-7 py-3.5 text-base font-bold text-white shadow-lg shadow-blue-200 transition hover:-translate-y-0.5 hover:bg-blue-700 active:scale-[0.98]"
              >
                Get Started
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                </svg>
              </button>
            </form>
          </div>
        </section>

        {/* Trending Now Row */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-10">
          <h2 className="text-xl font-bold text-slate-950 sm:text-2xl">
            Trending Communities
          </h2>

          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4" style={{ perspective: '1000px' }}>
            {TRENDING_CIRCLES.map((circle) => {
              const t = tilts[circle.rank]
              return (
                <Link
                  key={circle.rank}
                  to="/register"
                  onMouseMove={(e) => handleCardMove(circle.rank, e)}
                  onMouseLeave={() => handleCardLeave(circle.rank)}
                  style={{
                    transform: t
                      ? `rotateX(${t.rx}deg) rotateY(${t.ry}deg) translateY(-6px)`
                      : 'rotateX(0deg) rotateY(0deg) translateY(0px)',
                  }}
                  className="group relative overflow-hidden rounded-2xl border border-white/60 shadow-lg shadow-slate-200/70 transition-[box-shadow,transform] duration-200 ease-out hover:shadow-xl hover:shadow-blue-200/70"
                >
                  {t && (
                    <div
                      className="pointer-events-none absolute inset-0 z-10 opacity-35 transition-opacity duration-200"
                      style={{
                        background: `radial-gradient(circle at ${t.gx}% ${t.gy}%, rgba(255,255,255,0.65), transparent 55%)`,
                      }}
                    />
                  )}
                  <div className={`relative z-0 flex h-52 flex-col justify-between bg-gradient-to-br ${circle.gradient} p-5`}>
                    <div className="flex items-start justify-between">
                      <span className="rounded-lg border border-white/20 bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
                        {circle.tag}
                      </span>
                      <span className="text-5xl font-black leading-none text-white/25 transition-colors group-hover:text-sky-300/90">
                        {circle.rank}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-white">
                        {circle.title}
                      </h3>
                      <p className="mt-1 text-xs font-medium text-sky-200">
                        {circle.members}
                      </p>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        </section>

        {/* More Reasons to Join */}
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-10">
          <h2 className="text-xl font-bold text-slate-950 sm:text-2xl">
            More Reasons to Join
          </h2>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="flex flex-col justify-between rounded-2xl border border-white/70 bg-white/60 p-6 shadow-sm backdrop-blur-xl ring-1 ring-slate-900/5 transition duration-300 hover:-translate-y-1 hover:bg-white/85 hover:shadow-md"
              >
                <div>
                  <h3 className="text-lg font-bold text-slate-950">
                    {feature.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">
                    {feature.description}
                  </p>
                </div>
                <div className="mt-6 h-1 w-10 rounded-full bg-gradient-to-r from-blue-600 to-indigo-500 transition-all duration-300 group-hover:w-16" />
              </div>
            ))}
          </div>
        </section>

        {/* FAQ Accordion */}
        <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-10">
          <h2 className="text-2xl font-bold text-slate-950 sm:text-3xl">
            Frequently Asked Questions
          </h2>

          <div className="mt-6 space-y-2.5">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx
              return (
                <div
                  key={item.q}
                  className="overflow-hidden rounded-xl border border-slate-200/80 bg-white/75 shadow-sm backdrop-blur-md transition"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between px-6 py-5 text-left text-base font-semibold text-slate-900 transition hover:bg-blue-50/50 sm:text-lg"
                  >
                    <span>{item.q}</span>
                    <span
                      className={`text-2xl font-light leading-none text-blue-600 transition-transform duration-200 ${
                        isOpen ? 'rotate-45' : ''
                      }`}
                    >
                      +
                    </span>
                  </button>
                  {isOpen && (
                    <div className="border-t border-slate-200/70 px-6 py-5 text-sm leading-relaxed text-slate-600 sm:text-base">
                      {item.a}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      </main>
    </div>
  )
}

export default Landing

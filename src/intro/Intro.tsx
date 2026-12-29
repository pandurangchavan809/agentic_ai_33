import gsap from 'gsap'
import Lenis from 'lenis'
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { ahead, modules, shows, steps, team, technology } from '../content'
import { calm, live, stage, whenReady } from '../stage'
import { apply, chapters, pinned } from './journey'

/** Darkens the picture behind the words, on the left on wide screens and below on narrow ones. */
const SIDE = 'bg-linear-to-t from-night/95 from-40% to-transparent to-80% lg:bg-linear-to-r lg:from-night/85 lg:from-10% lg:to-58%'

const SOLID = 'bg-white px-8 py-4 text-lg font-bold text-night transition-colors hover:bg-aqua'
/** The question, then the answer as the headline. */
function Heading({ ask, children }: { ask: string; children: ReactNode }) {
  return (
    <>
      <p className="mb-3 text-[clamp(1.05rem,1.35vw,1.35rem)] text-aqua">{ask}</p>
      <h2 className="title">{children}</h2>
    </>
  )
}

function Chapter({ index, children, className = '', scrim = SIDE }: { index: number; children: ReactNode; className?: string; scrim?: string }) {
  const { id, label, size } = chapters[index]
  return (
    <section id={id} data-chapter={index} aria-label={label} style={{ height: `${size * 100}svh` }}>
      <div data-content className={`sticky top-0 isolate flex h-svh px-[max(6vw,20px)] pt-20 pb-24 ${className}`}>
        {scrim && <div className={`absolute inset-0 -z-10 ${scrim}`} />}
        {children}
      </div>
    </section>
  )
}

function Count({ to, run }: { to: number; run: boolean }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!run) return
    const n = { v: 0 }
    const tween = gsap.to(n, {
      v: to, duration: calm() ? 0 : 1.6, ease: 'power3.out',
      onUpdate: () => void (ref.current && (ref.current.textContent = String(Math.round(n.v)))),
    })
    return () => void tween.kill()
  }, [to, run])
  return <span ref={ref}>{to}</span>
}

/** Names on the see-through car, each with a line to the part it belongs to. */
function Technology({ on }: { on: boolean }) {
  useEffect(() => () => void (live.tags = []), [])
  return (
    <ul className="pointer-events-none fixed inset-0 z-10 max-xl:hidden" aria-label="Visteon technology in the car" aria-hidden={!on}>
      {technology.map((t, i) => {
        const [x, y] = t.off
        const length = Math.hypot(x, y)
        return (
          <li
            key={t.name}
            ref={(el) => { if (el) live.tags[i] = { el, at: t.at } }}
            className="absolute top-0 left-0"
          >
            <div className="transition-opacity duration-500" style={{ opacity: on ? 1 : 0, transitionDelay: on ? `${300 + i * 160}ms` : '0ms' }}>
              <span className="absolute -top-[5px] -left-[5px] size-[10px] rounded-full border-2 border-white bg-sky" />
              <span
                className="absolute top-0 left-0 h-px origin-left bg-white/80 transition-transform duration-700"
                style={{ width: `${length}rem`, transform: `rotate(${Math.atan2(y, x)}rad) scaleX(${on ? 1 : 0})`, transitionDelay: on ? `${300 + i * 160}ms` : '0ms' }}
              />
              <span
                className="absolute border border-white/45 bg-night/85 px-3 py-1.5 text-[15px] font-semibold whitespace-nowrap"
                style={{ left: `${x}rem`, top: `${y}rem`, transform: `translate(-50%, ${y < 0 ? '-100%' : '0'})` }}
              >
                {t.name}
              </span>
            </div>
          </li>
        )
      })}
    </ul>
  )
}

/** A hand that shows how to begin. Leaves after four seconds, or at the first scroll. */
function ScrollHint() {
  const [state, setState] = useState<'wait' | 'show' | 'gone'>('wait')
  useEffect(() => {
    const timers: number[] = []
    const off = whenReady(() => {
      timers.push(window.setTimeout(() => setState((s) => (s === 'wait' ? 'show' : s)), 900))
      timers.push(window.setTimeout(() => setState('gone'), 4900))
    })
    const away = () => { if (window.scrollY > 24) setState('gone') }
    window.addEventListener('scroll', away, { passive: true })
    return () => {
      off()
      timers.forEach(window.clearTimeout)
      window.removeEventListener('scroll', away)
    }
  }, [])
  return (
    <div
      role="note"
      aria-hidden={state !== 'show'}
      className="pointer-events-none fixed right-[max(6vw,20px)] bottom-24 z-20 flex flex-col items-center gap-3 transition-opacity duration-500 max-md:right-auto max-md:bottom-[13.5rem] max-md:left-1/2 max-md:-translate-x-1/2 max-md:flex-row"
      style={{ opacity: state === 'show' ? 1 : 0 }}
    >
      <svg viewBox="0 0 48 72" className="h-28 max-md:h-16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path className="hint-trail" d="M20 6v30M13 29l7 7 7-7" stroke="var(--color-sky)" />
        <g className="hint-hand">
          <path fill="var(--color-night)" d="M17 34V13.500a3.500 3.500 0 0 1 7 0V26l0-2.500a3.300 3.300 0 0 1 6.600 0V27a3.200 3.200 0 0 1 6.400 0v2.500a3 3 0 0 1 6 0V37c0 8-5 13-12.500 13-6 0-9-2.500-11.700-7l-6-9.800c-2-3.400 2.600-6.200 4.900-3.200z" />
        </g>
      </svg>
      <span className="text-lg font-semibold">Scroll down</span>
    </div>
  )
}

export default function Intro() {
  const root = useRef<HTMLElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const lenis = useRef<Lenis | null>(null)
  const [chapter, setChapter] = useState(0)
  const [step, setStep] = useState(0)
  const [module, setModule] = useState(0)
  const [auto, setAuto] = useState(false)

  // Light builds the car as soon as the model is in.
  useEffect(() => {
    live.screen = 'modules'
    stage.party = -1
    stage.word = 0
    let timeline: gsap.core.Timeline | undefined
    // Whoever scrolls ahead should not find a half-built car.
    const hurry = () => {
      if (window.scrollY > window.innerHeight * 0.5) timeline?.timeScale(5)
    }
    window.addEventListener('scroll', hurry, { passive: true })
    const off = whenReady(() => {
      if (calm()) return void Object.assign(stage, { form: 1, points: 0, build: 3 })
      timeline = gsap
        .timeline()
        .to(stage, { form: 1, duration: 4.4, ease: 'power1.inOut' }, 0.7)
        .to(stage, { build: 3, duration: 2.6, ease: 'power1.inOut' }, 2.7)
        .to(stage, { points: 0, duration: 1.6, ease: 'power2.in' }, 4.2)
    })
    return () => {
      off()
      window.removeEventListener('scroll', hurry)
      timeline?.kill()
      Object.assign(stage, { form: 1, points: 0, build: 3 })
    }
  }, [])

  // Scroll position drives everything.
  useEffect(() => {
    const l = new Lenis({ lerp: calm() ? 1 : 0.085, autoRaf: false })
    lenis.current = l
    window.scrollTo(0, 0)
    const sections = [...root.current!.querySelectorAll<HTMLElement>('[data-chapter]')]
    const contents = sections.map((s) => s.querySelector<HTMLElement>('[data-content]')!)
    let last = { chapter: 0, step: 0 }
    const tick = (time: number) => {
      l.raf(time * 1000)
      const y = l.scroll
      const vh = window.innerHeight
      let i = sections.findIndex((s) => y < s.offsetTop + s.offsetHeight - 1)
      if (i < 0) i = sections.length - 1
      const f = i === sections.length - 1 ? 0 : (y - sections[i].offsetTop) / sections[i].offsetHeight
      const t = i + Math.max(0, f)
      apply(stage, t)
      const rush = calm() ? 0 : Math.min(1.6, Math.abs(l.velocity) / 45)
      stage.boost += (rush - stage.boost) * 0.08
      contents.forEach((el, k) => {
        const top = sections[k].offsetTop
        const come = k === 0 ? 1 : 1 - (top - y) / (vh * 0.3)
        const leave = k === sections.length - 1 ? 1 : 1 - (y - (top + sections[k].offsetHeight - vh)) / (vh * 0.26)
        const o = Math.min(1, Math.max(0, Math.min(come, leave)))
        el.style.opacity = String(o)
        el.style.visibility = o < 0.01 ? 'hidden' : 'visible'
      })
      if (bar.current) bar.current.style.transform = `scaleX(${l.limit ? y / l.limit : 0})`
      const nearest = f > (pinned(i) + 1) / 2 ? Math.min(i + 1, sections.length - 1) : i
      const s = i === 3 ? Math.min(3, Math.floor((f / pinned(3)) * 4)) : i < 3 ? 0 : 3
      if (nearest !== last.chapter) setChapter(nearest)
      if (s !== last.step) setStep(s)
      last = { chapter: nearest, step: s }
    }
    gsap.ticker.add(tick)
    return () => {
      gsap.ticker.remove(tick)
      stage.boost = 0
      l.destroy()
    }
  }, [])

  const jump = useCallback((i: number, duration = 3) => {
    const el = document.getElementById(chapters[Math.min(chapters.length - 1, Math.max(0, i))].id)
    if (el) lenis.current?.scrollTo(el.offsetTop, { duration, easing: (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2) })
  }, [])

  // Presenter mode: rest on each chapter, then travel to the next.
  useEffect(() => {
    if (!auto) return
    if (chapter >= chapters.length - 1) return void setAuto(false)
    const el = document.getElementById(chapters[chapter].id)!
    const l = lenis.current!
    const end = el.offsetTop + el.offsetHeight * pinned(chapter) * 0.97
    const dwell = chapter === 0 ? 5 : chapter === 3 ? 13 : 8
    const arrive = window.setTimeout(() => l.scrollTo(Math.max(end, l.scroll), { duration: dwell, easing: (x) => x }), 1500)
    const leave = window.setTimeout(() => jump(chapter + 1, 3.4), 1500 + dwell * 1000)
    return () => {
      window.clearTimeout(arrive)
      window.clearTimeout(leave)
    }
  }, [auto, chapter, jump])

  useEffect(() => {
    const stop = () => setAuto(false)
    const key = (e: KeyboardEvent) => {
      const move = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key]
      if (!move) return
      e.preventDefault()
      setAuto(false)
      jump(chapter + move)
    }
    window.addEventListener('wheel', stop, { passive: true })
    window.addEventListener('touchmove', stop, { passive: true })
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('wheel', stop)
      window.removeEventListener('touchmove', stop)
      window.removeEventListener('keydown', key)
    }
  }, [chapter, jump])

  // The car's display and the text beside it step through the modules together.
  useEffect(() => {
    if (chapter !== 2) return
    const timer = window.setInterval(() => setModule((m) => (m + 1) % modules.length), 1900)
    return () => window.clearInterval(timer)
  }, [chapter])
  useEffect(() => void (live.module = module), [module])

  return (
    <main ref={root} className="relative z-10">
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 px-[max(6vw,20px)] py-6">
        <p className="text-lg font-semibold">Visteon Tech Shows</p>
      </header>

      <Chapter index={0} scrim="" className="flex-col items-center justify-between text-center">
        <div className="mt-[2svh]">
          <h1 className="rise text-[clamp(3.6rem,9.5vw,9.5rem)] leading-none font-bold tracking-[-0.045em]">VShows</h1>
          <p className="rise mt-3 text-[clamp(1.2rem,1.9vw,1.9rem)]" style={{ animationDelay: '.15s' }}>
            Every Tech Show. One platform.
          </p>
        </div>
        <div className="rise flex flex-wrap items-center justify-center gap-3" style={{ animationDelay: '.5s' }}>
          <button onClick={() => jump(1)} className={SOLID}>Discover VShows</button>
        </div>
      </Chapter>

      <Chapter index={1} className="items-center max-lg:items-end">
        <div className="w-full max-w-[35rem]">
          <Heading ask="Why VShows?">Doubling our Tech Show footprint</Heading>
          <div className="mt-9 space-y-7">
            {shows.map((s) => (
              <div key={s.year}>
                <p className="flex items-baseline gap-4">
                  <span className="min-w-[1.8ch] text-[clamp(2.8rem,4.8vw,4.8rem)] leading-none font-bold tracking-[-0.03em] tabular-nums">
                    <Count to={s.count} run={chapter === 1} />
                  </span>
                  <span className="text-lg text-haze">Tech Shows in {s.year}</span>
                </p>
                <div className="mt-3 h-2 bg-white/12" aria-hidden="true">
                  <div
                    className="h-full origin-left transition-transform duration-[1600ms] ease-out"
                    style={{ width: `${(s.count / 101) * 100}%`, background: s.year === 2026 ? 'var(--color-sky)' : 'var(--color-violet)', transform: `scaleX(${chapter >= 1 ? 1 : 0})` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="lede mt-8">At this scale, requests, products, shipments and follow-ups need one connected system.</p>
        </div>
      </Chapter>

      <Chapter index={2} scrim="bg-linear-to-t from-night from-45% to-transparent to-80% lg:bg-linear-to-r lg:from-night/95 lg:from-36% lg:to-56%" className="items-center max-lg:items-end">
        <div className="max-w-[29rem]">
          <Heading ask="What is VShows?">One place for every Tech Show</Heading>
          <p className="lede mt-5">VShows is the single workspace for Visteon Tech Shows, from the first request to the final feedback.</p>
          <ul className="mt-7 grid grid-cols-2 gap-x-8 border-t border-white/20">
            {modules.map((m, i) => (
              <li key={m} className={`border-b border-white/20 py-2.5 transition-colors duration-500 ${i === module ? 'font-semibold text-aqua' : ''}`}>{m}</li>
            ))}
          </ul>
        </div>
      </Chapter>

      <Chapter index={3} className="items-center max-lg:items-end">
        <div className="w-full max-w-[33rem]">
          <Heading ask="How does it work?">The route from request to impact</Heading>
          <ol className="relative mt-5 space-y-3 pl-11 lg:mt-8 lg:space-y-6">
            <span className="absolute top-3 bottom-8 left-[9px] w-[2px] bg-white/25" aria-hidden="true">
              <span className="block h-full origin-top bg-sky transition-transform duration-700" style={{ transform: `scaleY(${step / 3})` }} />
            </span>
            {steps.map((s, i) => (
              <li key={s.title} className="relative transition-opacity duration-500" style={{ opacity: i <= step ? 1 : 0.6 }} aria-current={i === step ? 'step' : undefined}>
                <span className={`absolute top-1.5 -left-11 size-5 rounded-full border-2 transition-colors duration-500 ${i <= step ? 'border-sky bg-sky' : 'border-white/50 bg-night'}`} aria-hidden="true" />
                <h3 className="text-[clamp(1.25rem,1.7vw,1.6rem)] leading-tight font-bold">{s.title}</h3>
                <p className="mt-1 text-haze lg:text-lg">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </Chapter>

      <Chapter index={4} className="items-center max-lg:items-end">
        <div className="max-w-[33rem]">
          <Heading ask="What comes in Phase 2?">The road ahead</Heading>
          <ul className="mt-8 divide-y divide-white/20 border-y border-white/20">
            {ahead.map((a) => (
              <li key={a.title} className="py-5">
                <h3 className="text-[clamp(1.25rem,1.7vw,1.6rem)] leading-tight font-bold">{a.title}</h3>
                <p className="mt-1 text-haze lg:text-lg">{a.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </Chapter>

      <Chapter index={5} scrim="bg-linear-to-b from-night/70 from-50% to-transparent max-lg:to-night/70" className="flex-col justify-start">
        <h2 className="title mt-[2svh] lg:mt-[5svh]">Team VShows</h2>
        <ol className="mt-[3svh] grid lg:mt-[6svh] grid-cols-2 gap-x-[max(2vw,14px)] gap-y-6 lg:grid-cols-5">
          {team.map((g) => (
            <li key={g.group} className="relative border-t-2 border-sky pt-5">
              <h3 className="text-[clamp(1.05rem,1.3vw,1.35rem)] leading-snug font-bold lg:min-h-[2.8em]">{g.group}</h3>
              <ul className="mt-3 space-y-2 text-[clamp(.875rem,1.1vw,1.15rem)] text-haze">
                {g.members.map((m) => <li key={m}>{m}</li>)}
              </ul>
            </li>
          ))}
        </ol>
      </Chapter>

      <Technology on={chapter === 4} />
      <ScrollHint />

      <nav aria-label="Chapters" className="fixed inset-x-0 bottom-0 z-20 bg-night/85 px-[max(6vw,20px)]">
        <div className="absolute inset-x-0 top-0 h-[2px] bg-white/20">
          <div ref={bar} className="h-full origin-left bg-sky" style={{ transform: 'scaleX(0)' }} />
        </div>
        <div className="flex items-center justify-between gap-1 py-1.5">
          {chapters.map((c, i) => (
            <button
              key={c.id}
              onClick={() => { setAuto(false); jump(i) }}
              aria-current={i === chapter ? 'step' : undefined}
              className={`min-h-11 text-[15px] transition-colors max-md:hidden ${i === chapter ? 'font-bold text-white' : 'text-haze hover:text-white'}`}
            >
              {c.label}
            </button>
          ))}
          <span className="font-bold md:hidden">{chapters[chapter].label}</span>
          <button onClick={() => setAuto(!auto)} aria-pressed={auto} className="min-h-11 text-[15px] font-semibold text-aqua hover:text-white">
            {auto ? 'Pause' : 'Auto play'}
          </button>
        </div>
      </nav>
    </main>
  )
}

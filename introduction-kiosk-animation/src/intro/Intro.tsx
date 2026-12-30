import gsap from 'gsap'
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react'
import { ahead, modules, shows, steps, team, technology } from '../content'
import { live, stage, whenReady } from '../stage'
import { apply, LENGTH, locate, scenes, startOf, wrap } from './journey'

/** Darkens the picture behind the words, on the left on wide screens and below on narrow ones. */
const SIDE = 'bg-linear-to-t from-night/95 from-40% to-transparent to-80% wide:bg-linear-to-r wide:from-night/85 wide:from-10% wide:to-58%'

/** Words arrive one after another: the higher the number, the later. */
const r = (n: number) => ({ 'data-r': '', style: { '--n': n } as CSSProperties })

/** The question, then the answer as the headline. */
function Heading({ ask, children }: { ask: string; children: ReactNode }) {
  return (
    <>
      <p {...r(0)} className="mb-3 text-[clamp(1.05rem,1.35vw,1.35rem)] text-aqua">{ask}</p>
      <h2 {...r(1)} className="title">{children}</h2>
    </>
  )
}

function Chapter({ index, on, children, className = '', scrim = SIDE }: { index: number; on: boolean; children: ReactNode; className?: string; scrim?: string }) {
  const { id, label } = scenes[index]
  return (
    <section id={id} aria-label={label} aria-hidden={!on} data-on={on} className={`words fixed inset-0 isolate flex px-[max(6vw,20px)] pt-20 pb-24 ${className}`}>
      {scrim && <div className={`absolute inset-0 -z-10 ${scrim}`} />}
      {children}
    </section>
  )
}

function Count({ to, run }: { to: number; run: boolean }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!run) return
    const n = { v: 0 }
    const tween = gsap.to(n, {
      v: to, duration: 2.6, ease: 'power3.out',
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
                className="absolute border border-white/45 bg-night/85 px-3 py-1.5 text-[.94rem] font-semibold whitespace-nowrap"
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

/** Keeps the kiosk's screen awake, and starts over if the graphics driver drops the picture. */
function useKiosk() {
  useEffect(() => {
    const awake = () => {
      if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').catch(() => {})
    }
    const lost = () => window.setTimeout(() => window.location.reload(), 3000)
    awake()
    document.addEventListener('visibilitychange', awake)
    document.addEventListener('webglcontextlost', lost, true)
    return () => {
      document.removeEventListener('visibilitychange', awake)
      document.removeEventListener('webglcontextlost', lost, true)
    }
  }, [])
}

export default function Intro() {
  const bar = useRef<HTMLDivElement>(null)
  const film = useRef({ clock: 0, paused: false })
  const [scene, setScene] = useState(0)
  const [words, setWords] = useState(-1)
  const [step, setStep] = useState(0)
  const [module, setModule] = useState(0)
  useKiosk()

  // One clock drives the camera, the car and the words. It runs for as long as the page is open.
  useEffect(() => {
    live.screen = 'modules'
    Object.assign(stage, { party: -1, word: 0 })
    const f = film.current
    let alive = 0
    const show = () => {
      apply(stage, f.clock, alive)
      const at = locate(f.clock)
      setScene(at.scene)
      setWords(at.words)
      setStep(at.scene < 3 ? 0 : at.scene > 3 ? 3 : Math.min(3, Math.floor(at.progress * 4)))
      setModule(at.scene === 2 ? Math.min(modules.length - 1, Math.floor(at.progress * modules.length)) : 0)
      if (bar.current) bar.current.style.transform = `scaleX(${f.clock / LENGTH})`
    }
    const tick = (_: number, delta: number) => {
      const dt = Math.min(delta / 1000, 0.1) // after a stall, carry on from the same place
      alive += dt
      if (!f.paused) f.clock = wrap(f.clock + dt)
      show()
    }
    apply(stage, 0, 0)
    const off = whenReady(() => gsap.ticker.add(tick))
    if (import.meta.env.DEV) Object.assign(window, { film: f })
    return () => {
      off()
      gsap.ticker.remove(tick)
    }
  }, [])
  useEffect(() => void (live.module = module), [module])

  // For the operator: arrows change scene, Space pauses.
  useEffect(() => {
    const f = film.current
    const key = (e: KeyboardEvent) => {
      const move = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key]
      if (e.key === ' ') f.paused = !f.paused
      else if (move) {
        const to = Math.min(scenes.length - 1, Math.max(0, locate(f.clock).scene + move))
        gsap.to(f, { clock: startOf(to), duration: 2.4, ease: 'power2.inOut', overwrite: true })
      } else return
      e.preventDefault()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])

  return (
    <main className="fixed inset-0 z-10 overflow-hidden">
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 px-[max(6vw,20px)] py-6">
        <p className="text-lg font-semibold">Visteon Tech Shows</p>
      </header>

      <Chapter index={0} on={words === 0} scrim="" className="flex-col items-center text-center">
        <div className="mt-[2svh]">
          <h1 {...r(1)} className="text-[clamp(3.6rem,9.5vw,9.5rem)] leading-none font-bold tracking-[-0.045em]">VShows</h1>
          <p {...r(5)} className="mt-3 text-[clamp(1.2rem,1.9vw,1.9rem)]">Every Tech Show. One platform.</p>
        </div>
      </Chapter>

      <Chapter index={1} on={words === 1} className="items-center tall:items-end">
        <div className="w-full max-w-[35rem]">
          <Heading ask="Why VShows?">Doubling our Tech Show footprint</Heading>
          <div className="mt-9 space-y-7">
            {shows.map((s, i) => (
              <div key={s.year} {...r(3 + i * 3)}>
                <p className="flex items-baseline gap-4">
                  <span className="min-w-[1.8ch] text-[clamp(2.8rem,4.8vw,4.8rem)] leading-none font-bold tracking-[-0.03em] tabular-nums">
                    <Count to={s.count} run={words === 1} />
                  </span>
                  <span className="text-lg text-haze">Tech Shows in {s.year}</span>
                </p>
                <div className="mt-3 h-2 bg-white/12" aria-hidden="true">
                  <div
                    className="h-full origin-left transition-transform duration-[2600ms] ease-out"
                    style={{ width: `${(s.count / 101) * 100}%`, background: s.year === 2026 ? 'var(--color-sky)' : 'var(--color-violet)', transform: `scaleX(${words === 1 ? 1 : 0})` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p {...r(10)} className="lede mt-8">At this scale, requests, products, shipments and follow-ups need one connected system.</p>
        </div>
      </Chapter>

      <Chapter index={2} on={words === 2} scrim="bg-linear-to-t from-night from-45% to-transparent to-80% wide:bg-linear-to-r wide:from-night/95 wide:from-36% wide:to-56%" className="items-center tall:items-end">
        <div className="max-w-[29rem]">
          <Heading ask="What is VShows?">One place for every Tech Show</Heading>
          <p {...r(3)} className="lede mt-5">VShows is the single workspace for Visteon Tech Shows, from the first request to the final feedback.</p>
          <ul {...r(5)} className="mt-7 grid grid-cols-2 gap-x-8 border-t border-white/20">
            {modules.map((m, i) => (
              <li key={m} className={`border-b border-white/20 py-2.5 transition-colors duration-500 ${i === module ? 'font-semibold text-aqua' : ''}`}>{m}</li>
            ))}
          </ul>
        </div>
      </Chapter>

      <Chapter index={3} on={words === 3} className="items-center tall:items-end">
        <div className="w-full max-w-[33rem]">
          <Heading ask="How does it work?">The route from request to impact</Heading>
          <ol {...r(3)} className="relative mt-5 space-y-3 pl-11 wide:mt-8 wide:space-y-6">
            <span className="absolute top-3 bottom-8 left-[9px] w-[2px] bg-white/25" aria-hidden="true">
              <span className="block h-full origin-top bg-sky transition-transform duration-700" style={{ transform: `scaleY(${step / 3})` }} />
            </span>
            {steps.map((s, i) => (
              <li key={s.title} className="relative transition-opacity duration-500" style={{ opacity: i <= step ? 1 : 0.6 }} aria-current={i === step ? 'step' : undefined}>
                <span className={`absolute top-1.5 -left-11 size-5 rounded-full border-2 transition-colors duration-500 ${i <= step ? 'border-sky bg-sky' : 'border-white/50 bg-night'}`} aria-hidden="true" />
                <h3 className="text-[clamp(1.25rem,1.7vw,1.6rem)] leading-tight font-bold">{s.title}</h3>
                <p className="mt-1 text-haze wide:text-lg">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </Chapter>

      <Chapter index={4} on={words === 4} className="items-center tall:items-end">
        <div className="max-w-[33rem]">
          <Heading ask="What comes in Phase 2?">The road ahead</Heading>
          <ul className="mt-8 divide-y divide-white/20 border-y border-white/20">
            {ahead.map((a, i) => (
              <li key={a.title} {...r(3 + i * 4)} className="py-5">
                <h3 className="text-[clamp(1.25rem,1.7vw,1.6rem)] leading-tight font-bold">{a.title}</h3>
                <p className="mt-1 text-haze wide:text-lg">{a.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </Chapter>

      <Chapter index={5} on={words === 5} scrim="bg-linear-to-b from-night/70 from-50% to-transparent tall:to-night/70" className="flex-col justify-start">
        <h2 {...r(0)} className="title mt-[2svh] wide:mt-[5svh]">Team VShows</h2>
        <ol className="mt-[3svh] grid wide:mt-[6svh] grid-cols-2 gap-x-[max(2vw,14px)] gap-y-6 wide:grid-cols-5">
          {team.map((g, i) => (
            <li key={g.group} {...r(2 + i * 3)} className="relative border-t-2 border-sky pt-5">
              <h3 className="text-[clamp(1.05rem,1.3vw,1.35rem)] leading-snug font-bold wide:min-h-[2.8em]">{g.group}</h3>
              <ul className="mt-3 space-y-2 text-[clamp(.875rem,1.1vw,1.15rem)] text-haze">
                {g.members.map((m) => <li key={m}>{m}</li>)}
              </ul>
            </li>
          ))}
        </ol>
      </Chapter>

      <Technology on={words === 4} />

      <footer className="fixed inset-x-0 bottom-0 z-20 bg-night/85 px-[max(6vw,20px)]" aria-hidden="true">
        <div className="absolute inset-x-0 top-0 h-[2px] bg-white/20">
          <div ref={bar} className="h-full origin-left bg-sky" style={{ transform: 'scaleX(0)' }} />
        </div>
        <div className="flex items-center justify-between gap-1 py-4">
          {scenes.map((c, i) => (
            <span key={c.id} className={`text-[.94rem] transition-colors duration-700 ${i === scene ? 'font-bold text-white' : 'text-haze'}`}>{c.label}</span>
          ))}
        </div>
      </footer>
    </main>
  )
}

import gsap from 'gsap'
import { useCallback, useEffect, useRef, useState } from 'react'
import { calm, DISPLAY, displayPose, live, type Pose, stage, whenReady } from '../stage'
import visteon from '../visteon-logo.png'
import logo from '../vshows-logo.png'

/**
 * Parks the camera so the car's display is large and whole with the dashboard around it.
 * On tall screens the lens widens instead of backing away, or the seats would block the view.
 */
function parked(): Pose {
  const aspect = window.innerWidth / window.innerHeight
  const need = Math.max(DISPLAY.h / 0.72, DISPLAY.w / (0.92 * aspect)) / 2
  const distance = Math.min(need / Math.tan((23 * Math.PI) / 180), 0.72)
  return { ...displayPose(distance), fov: (Math.atan(need / distance) * 360) / Math.PI }
}

/** In front of the car, in the dark. `wheel: 1` keeps the steering wheel out of the car for the whole launch. */
const opening: Pose = {
  cx: -3.1, cy: 0.7, cz: 7, lx: 0, ly: 0.7, lz: 0.6, fov: 34, sx: 0, sy: 0, build: 3, cut: 3, xray: 0, door: 0, wheel: 1,
  form: 1, points: 0, headlights: 0, streams: 0, speed: 0, boost: 0, light: 0, screens: 0, ambient: 0.35, cabin: 0, word: 0, party: -1,
}
const seat: Pose = { cx: 0, cy: 0.95, cz: 0.36, lx: 0, ly: 0.84, lz: 1.25, fov: 54, light: 0.7, streams: 0 }

type Phase = 'drive' | 'armed' | 'party'

export default function Launch() {
  const [phase, setPhase] = useState<Phase>('drive')
  const [pressed, setPressed] = useState(false)
  const [flash, setFlash] = useState(false)
  const [entering, setEntering] = useState(false)
  const drive = useRef<gsap.core.Timeline | null>(null)

  // Lamps blink awake, light streams in, a turn around the car, then in through the door to the screen.
  useEffect(() => {
    document.title = 'Launch VShows'
    live.screen = 'launch'
    Object.assign(stage, opening)
    const off = whenReady(() => {
      const arm = () => setPhase('armed')
      if (calm()) {
        Object.assign(stage, seat, parked(), { cabin: 1, screens: 1, ambient: 0.8, headlights: 1, speed: 0 })
        return arm()
      }
      const flow = 'power2.inOut'
      const tl = gsap.timeline({ onComplete: arm })
      drive.current = tl
      tl.to(stage, { headlights: 1, duration: 0.06 }, 0.6)
        .to(stage, { headlights: 0.05, duration: 0.16 })
        .to(stage, { headlights: 1.2, duration: 0.06 }, '+=0.12')
        .to(stage, { headlights: 0.1, duration: 0.2 })
        .to(stage, { headlights: 1, duration: 0.7, ease: 'power2.out' }, '+=0.15')
        .to(stage, { light: 1, duration: 2.2, ease: 'power2.out' }, '<')
        .to(stage, { streams: 0.8, speed: 0.5, duration: 2 }, '<0.4')
        .to(stage, { cx: -1.7, cy: 0.58, cz: 6, duration: 2.6, ease: 'power1.out' }, 0.9)
        .to(stage, { cx: -6, cy: 1.2, cz: 3.4, lz: 0.3, speed: 1.1, duration: 2, ease: 'sine.in' })
        .to(stage, { cx: -4.6, cy: 1.2, cz: 0.9, lx: 0, ly: 0.8, lz: 0.6, speed: 0.1, duration: 1.7, ease: 'power2.out' })
        .to(stage, { door: 1, ambient: 1, duration: 1.4, ease: flow }, '-=1')
        .to(stage, { cx: -1.35, cy: 1, cz: 0.35, fov: 46, streams: 0.1, duration: 1.6, ease: 'power2.in' }, '-=0.3')
        .call(() => setEntering(true), [], '<')
        .to(stage, { ...seat, duration: 1.7, ease: 'power2.out' })
        .to(stage, { screens: 1, duration: 1.7, ease: 'none' }, '-=1')
        .to(stage, { door: 0, duration: 1.4, ease: flow }, '<')
        .to(stage, { ambient: 1.8, duration: 0.12, yoyo: true, repeat: 3 }, '<0.4')
        .set(stage, { cabin: 1 })
        .to(stage, { ...parked(), ambient: 0.8, duration: 1.9, ease: flow }, '-=0.5')
    })
    const fit = () => {
      if (stage.party < 0 && stage.cabin && !drive.current?.isActive()) Object.assign(stage, parked())
    }
    window.addEventListener('resize', fit)
    return () => {
      off()
      window.removeEventListener('resize', fit)
      drive.current?.kill()
      gsap.killTweensOf(stage)
      live.panel = null
    }
  }, [])

  const launch = useCallback(() => {
    if (pressed) return
    setPressed(true)
    const quiet = calm()
    const tl = gsap.timeline()
    if (!quiet) tl.to(stage, { ambient: 3.2, duration: 0.09, yoyo: true, repeat: 5 }, 0) // the whole cabin blinks
    tl.call(() => setFlash(!quiet), [], 0.5)
    tl.call(() => {
      // Cut outside while the screen is bright.
      setPhase('party')
      Object.assign(stage, {
        cabin: 0, door: 0, cx: -8.2, cy: 0.95, cz: 1.4, lx: 0, ly: 1.42, lz: 0.2, fov: 34, sx: 0, sy: 0,
        streams: 1.1, speed: quiet ? 0 : 1.5, headlights: 1, light: 1.15, points: 1, form: 1, word: quiet ? 1 : 0,
      })
      setFlash(false)
    }, [], 0.72)
    if (quiet) return
    tl.to(stage, { word: 1, duration: 2, ease: 'power1.inOut' }, 0.85)
      .to(stage, { cx: -9.6, cy: 1.3, cz: 0, duration: 4.2, ease: 'power2.out' }, 0.72)
      .to(stage, { headlights: 0.15, duration: 0.09, yoyo: true, repeat: 7 }, 1)
    // The finale never ends: fireworks return, the camera drifts, the car keeps driving.
    gsap.fromTo(stage, { party: 0 }, { party: 6, duration: 6, ease: 'none', repeat: -1, delay: 0.7, immediateRender: false })
    gsap.to(stage, { cz: 2.2, cy: 1.05, duration: 9, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 5 })
    gsap.to(stage, { cx: -8.9, duration: 13, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 5 })
    gsap.to(stage, { speed: 2, duration: 7, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 5 })
  }, [pressed])

  return (
    <main className="fixed inset-0 z-10 overflow-hidden">
      <h1 className="sr-only">Launch VShows</h1>
      {/* Outside the car only: the cockpit belongs to the Launch button. */}
      <img
        src={visteon}
        alt="Visteon"
        className={`absolute top-[max(2.6vh,18px)] left-[max(4vw,20px)] w-[clamp(135px,12vw,275px)] ${phase === 'party' || (phase === 'drive' && !entering) ? '' : 'opacity-0 transition-opacity duration-700'}`}
      />

      {phase === 'drive' && (
        <button
          onClick={() => drive.current?.progress(1)}
          className="absolute right-[max(6vw,20px)] bottom-6 min-h-11 px-2 text-haze transition hover:text-white"
        >
          Skip to the button
        </button>
      )}

      {phase !== 'party' && (
        <div ref={(el) => void (live.panel = el)} className="absolute [container-type:size]">
          <div
            className="flex h-full flex-col items-center justify-center gap-[7cqh] transition-opacity duration-700"
            style={{ opacity: phase === 'armed' ? 1 : 0 }}
            inert={phase !== 'armed'}
          >
            <img src={logo} alt="VShows" className="relative z-10 w-[34cqw]" />
            <button className="ignition w-[34cqw] max-w-[58cqh] text-[5cqw]" data-lit={pressed} onClick={launch}>
              Launch
            </button>
          </div>
        </div>
      )}

      {phase === 'party' && (
        // The particles above the car form the VShows logo; this finishes the sentence.
        <p role="status" className="rise title absolute inset-x-0 bottom-[6svh] text-center !text-[clamp(2.2rem,5vw,4.8rem)]" style={{ animationDelay: '1.6s' }}>
          <span className="sr-only">VShows </span>is now live
        </p>
      )}
      <div className="pointer-events-none absolute inset-0 bg-[#eef1ff] transition-opacity duration-200" style={{ opacity: flash ? 1 : 0 }} />
    </main>
  )
}

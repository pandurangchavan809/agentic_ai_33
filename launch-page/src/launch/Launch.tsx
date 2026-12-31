import gsap from 'gsap'
import { useCallback, useEffect, useRef, useState } from 'react'
import { calm, DISPLAY, displayPose, live, type Pose, stage, whenReady } from '../stage'
import visteon from '../visteon-logo.png'
import logo from '../vshows-logo.png'
import { sound, startAudio, stopAudio } from './audio'
import Opening from './Opening'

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
  const [opened, setOpened] = useState(false)
  const corner = useRef<HTMLImageElement>(null)
  /** Set once the car has loaded; the black opening screen calls it on the first click. */
  const begin = useRef(() => {})
  const home = useCallback(() => corner.current, [])
  const start = useCallback(() => begin.current(), [])
  const done = useCallback(() => setOpened(true), [])

  // Lamps blink awake, light streams in, a turn around the car, then in through the door to the screen.
  useEffect(() => {
    document.title = 'Launch VShows'
    live.screen = 'launch'
    Object.assign(stage, opening)
    startAudio()
    const off = whenReady(() => {
      const arm = () => {
        setPhase('armed')
        sound.ready()
      }
      if (calm()) {
        Object.assign(stage, seat, parked(), { cabin: 1, screens: 1, ambient: 0.8, headlights: 1, speed: 0 })
        begin.current = arm
        return
      }
      const flow = 'power2.inOut'
      const tl = gsap.timeline({ onComplete: arm, paused: true })
      drive.current = tl
      begin.current = () => void tl.play()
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
        .call(sound.doorOpen, [], '-=1')
        .to(stage, { door: 1, ambient: 1, duration: 1.4, ease: flow }, '<')
        .to(stage, { cx: -1.35, cy: 1, cz: 0.35, fov: 46, streams: 0.1, duration: 1.6, ease: 'power2.in' }, '-=0.3')
        .call(() => {
          setEntering(true)
          sound.enter()
        }, [], '<')
        .to(stage, { ...seat, duration: 1.7, ease: 'power2.out' })
        .addLabel('screens', '-=1')
        .to(stage, { screens: 1, duration: 1.7, ease: 'none' }, 'screens')
        .to(stage, { door: 0, duration: 1.4, ease: flow }, '<')
        .to(stage, { ambient: 1.8, duration: 0.12, yoyo: true, repeat: 3 }, '<0.4')
        .set(stage, { cabin: 1 })
        .to(stage, { ...parked(), ambient: 0.8, duration: 1.9, ease: flow }, '-=0.5')
      // Sound, placed by the same clock. The lamps blink at 0.6, 0.94 and 1.35.
      tl.call(sound.dark, [], 0.02).call(sound.lamp, [], 0.6).call(sound.lamp, [], 0.94).call(sound.awake, [], 1.35)
        .call(sound.pass, [], 3.5)
        .call(sound.screens, [], 'screens')
    })
    const fit = () => {
      if (stage.party < 0 && stage.cabin && !drive.current?.isActive()) Object.assign(stage, parked())
    }
    window.addEventListener('resize', fit)
    return () => {
      off()
      window.removeEventListener('resize', fit)
      drive.current?.kill()
      stopAudio()
      gsap.killTweensOf(stage)
      live.panel = null
    }
  }, [])

  const launch = useCallback(() => {
    if (pressed) return
    setPressed(true)
    const quiet = calm()
    sound.press()
    const tl = gsap.timeline()
    if (!quiet) tl.to(stage, { ambient: 3.2, duration: 0.09, yoyo: true, repeat: 5 }, 0) // the whole cabin blinks
    tl.call(() => setFlash(!quiet), [], 0.5)
    tl.call(() => {
      // Cut outside while the screen is bright.
      setPhase('party')
      sound.reveal()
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
    gsap.fromTo(stage, { party: 0 }, { party: 6, duration: 6, ease: 'none', repeat: -1, delay: 0.7, immediateRender: false, onStart: sound.round, onRepeat: sound.round })
    gsap.to(stage, { cz: 2.2, cy: 1.05, duration: 9, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 5 })
    gsap.to(stage, { cx: -8.9, duration: 13, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 5 })
    gsap.to(stage, { speed: 2, duration: 7, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 5 })
  }, [pressed])

  return (
    <main className="fixed inset-0 z-10 overflow-hidden">
      <h1 className="sr-only">Launch VShows</h1>
      <header className="absolute inset-x-[max(4vw,20px)] top-[max(2.2vh,14px)] flex min-h-[2.4em] items-center justify-between text-[clamp(1.05rem,1.5vw,2.3rem)] leading-none">
        {/* Outside the car only: the cockpit belongs to the Launch button. */}
        <img
          ref={corner}
          src={visteon}
          alt="Visteon"
          className={`w-[clamp(125px,11vw,250px)] ${opened ? '' : 'invisible'} ${phase === 'party' || (phase === 'drive' && !entering) ? '' : 'opacity-0 transition-opacity duration-700'}`}
        />
        {phase === 'party' && (
          <p role="status" className="on-air flex h-[2.4em] text-[max(0.75rem,0.68em)] items-center gap-[0.7em] pr-[1.15em] pl-[1em] font-semibold">
            <span className="on-air-dot" aria-hidden="true" />
            <span className="on-air-word"><span className="sr-only">VShows is </span>Now live</span>
          </p>
        )}
      </header>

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

      {!opened && <Opening home={home} onStart={start} onDone={done} />}

      <div className="pointer-events-none absolute inset-0 bg-[#eef1ff] transition-opacity duration-200" style={{ opacity: flash ? 1 : 0 }} />
    </main>
  )
}

import gsap from 'gsap'
import { useCallback, useEffect, useRef, useState } from 'react'
import { calm, whenReady } from '../stage'
import visteon from '../visteon-logo.png'
import { sound } from './audio'

/**
 * The black first screen: the Visteon logo alone, waiting for a click on it.
 * Browsers only allow sound after a click, so the same click starts the sound and the drive together.
 * The logo then glides to its place in the page header.
 */
export default function Opening({ home, onStart, onDone }: { home: () => HTMLElement | null; onStart: () => void; onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null)
  const logo = useRef<HTMLButtonElement>(null)
  const asked = useRef(false)
  const left = useRef(false)
  const [ready, setReady] = useState(false)
  useEffect(() => whenReady(() => setReady(true)), [])

  const open = useCallback(() => {
    asked.current = true // a click while the car is still loading counts as soon as it has loaded
    if (!ready || left.current) return
    left.current = true
    sound.open()
    const from = logo.current?.getBoundingClientRect()
    const to = home()?.getBoundingClientRect()
    if (calm() || !from || !to) {
      onStart()
      return onDone()
    }
    root.current!.dataset.leaving = 'true'
    gsap.timeline({ onComplete: onDone })
      .to(logo.current, {
        x: to.left + to.width / 2 - from.left - from.width / 2,
        y: to.top + to.height / 2 - from.top - from.height / 2,
        duration: 1.25,
        ease: 'power3.inOut',
      }, 0.35)
      .to(root.current, { backgroundColor: 'rgba(0,0,0,0)', duration: 0.9, ease: 'power1.inOut' }, 0.55)
      .call(onStart, [], 0.6)
  }, [ready, home, onStart, onDone])

  useEffect(() => {
    if (ready && asked.current) open()
  }, [ready, open])

  return (
    <div ref={root} className="opening fixed inset-0 z-[60] grid place-items-center bg-black">
      {/* Only the logo starts the show. Same width as the logo in the page header (Launch.tsx) */}
      <button
        ref={logo}
        type="button"
        aria-label="Visteon: begin"
        onClick={open}
        className="relative block w-[clamp(125px,11vw,250px)] before:absolute before:-inset-2.5"
      >
        <img src={visteon} alt="Visteon" className="opening-logo block w-full" />
        <span className="opening-sheen" style={{ maskImage: `url(${visteon})`, WebkitMaskImage: `url(${visteon})` }} aria-hidden="true" />
      </button>
    </div>
  )
}

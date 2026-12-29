import { useProgress } from '@react-three/drei'
import { Component, lazy, type ReactNode, Suspense, useEffect, useState } from 'react'
import { Redirect, Route, Switch } from 'wouter'
import Intro from './intro/Intro'
import Launch from './launch/Launch'
import { whenReady } from './stage'

// The word the particles form is sampled from the display font, so the font has to be there first.
const Scene = lazy(async () => {
  await document.fonts.load('700 40px "Inter Variable"').catch(() => {})
  return import('./scene/Scene')
})

/** If a machine cannot run WebGL, the pages still work on a plain background. */
class Fallback extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

function Loader() {
  const [done, setDone] = useState(false)
  const progress = useProgress((s) => s.progress)
  useEffect(() => whenReady(() => setDone(true)), [])
  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px] transition-opacity duration-700"
      style={{ opacity: done ? 0 : 1 }}
      role="progressbar"
      aria-label="Loading the car"
      aria-valuenow={Math.round(progress)}
      aria-hidden={done}
    >
      <div className="h-full origin-left bg-sky transition-transform duration-300" style={{ transform: `scaleX(${Math.max(0.06, progress / 100)})` }} />
    </div>
  )
}

export default function App() {
  return (
    <>
      <div className="stage">
        <Fallback>
          <Suspense fallback={null}>
            <Scene />
          </Suspense>
        </Fallback>
      </div>
      <Loader />
      <Switch>
        <Route path="/" component={Intro} />
        <Route path="/launch" component={Launch} />
        <Route><Redirect to="/" /></Route>
      </Switch>
    </>
  )
}

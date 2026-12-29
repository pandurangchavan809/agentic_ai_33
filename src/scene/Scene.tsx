import { PerformanceMonitor } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { Suspense, useState } from 'react'
import { stage } from '../stage'
import { Car } from './Car'
import { Cockpit, Electronics } from './Cockpit'
import { Fireworks, Particles } from './Particles'
import { Ready, Rig } from './Rig'
import { Streams, WheelRings } from './Streams'
import { Road, Sky, Studio } from './World'

export default function Scene() {
  const [quality, setQuality] = useState(2) // steps down on slower machines
  return (
    <Canvas
      dpr={quality === 2 ? [1, 1.5] : 1}
      camera={{ near: 0.03, far: 120, fov: 34, position: [stage.cx, stage.cy, stage.cz] }}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
      eventSource={document.documentElement}
      eventPrefix="client"
      aria-hidden="true"
    >
      <color attach="background" args={['#0d1440']} />
      <fog attach="fog" args={['#3a45a8', 14, 60]} />
      <PerformanceMonitor bounds={() => [28, 55]} onDecline={() => setQuality((q) => Math.max(0, q - 1))} />
      <Suspense fallback={null}>
        <Studio />
        <Sky />
        <Car />
        <Cockpit />
        <Electronics />
        <Particles />
        <Fireworks />
        <Streams />
        <WheelRings />
        <Road />
        <Rig />
        <Ready />
      </Suspense>
      <EffectComposer multisampling={quality ? 4 : 2}>
        <Bloom mipmapBlur intensity={0.4} luminanceThreshold={1} luminanceSmoothing={0.3} radius={0.72} />
        <Vignette offset={0.2} darkness={0.45} />
        <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      </EffectComposer>
    </Canvas>
  )
}

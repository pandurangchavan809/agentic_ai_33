import { useGLTF } from '@react-three/drei'
import { useFrame, useLoader } from '@react-three/fiber'
import { useMemo } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { stage } from '../stage'
import { HEAT, shared } from './shaders'

const BINS = 40
const RAYS = 24
const MID = 0.45

/** How far the bodywork reaches in each direction, slice by slice, so the light can hug it. */
function envelope(car: Float32Array) {
  const r = new Float32Array(BINS * RAYS)
  for (let i = 0; i < car.length; i += 3) {
    const x = car[i]
    if (Math.abs(x) > 1.14) continue // door mirrors
    const bin = Math.min(BINS - 1, Math.max(0, Math.floor(((car[i + 2] + 1.95) / 4.4) * BINS)))
    const y = car[i + 1] - MID
    const ray = Math.floor(((Math.atan2(y, x) + Math.PI) / (Math.PI * 2)) * RAYS) % RAYS
    const k = bin * RAYS + ray
    r[k] = Math.max(r[k], Math.hypot(x, y))
  }
  return (z: number, angle: number) => {
    const b = THREE.MathUtils.clamp(((z + 1.95) / 4.4) * BINS - 0.5, 0, BINS - 1.001)
    const a = ((((angle + Math.PI) / (Math.PI * 2)) * RAYS - 0.5 + RAYS) % RAYS)
    const [b0, a0] = [Math.floor(b), Math.floor(a)]
    const at = (i: number, j: number) => r[i * RAYS + (j % RAYS)] || 0.8
    const lerp = THREE.MathUtils.lerp
    return lerp(
      lerp(at(b0, a0), at(b0, a0 + 1), a - a0),
      lerp(at(b0 + 1, a0), at(b0 + 1, a0 + 1), a - a0),
      b - b0,
    )
  }
}

/** Filaments of light that trail in from behind, wrap the car and slip off the nose. */
export function Streams() {
  const buffer = useLoader(THREE.FileLoader, '/models/car-points.bin', (l) => l.setResponseType('arraybuffer')) as ArrayBuffer
  const { geometry, material, mirror } = useMemo(() => {
    const reach = envelope(new Float32Array(buffer))
    const parts: THREE.BufferGeometry[] = []
    const count = 52
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? 1 : -1
      const lift = Math.pow(Math.random(), 1.15) // mostly along the flanks, some over the roof
      const a0 = -0.12 + lift * 1.5
      const drift = (Math.random() - 0.5) * 0.55
      const seed = Math.random()
      const gap = 1.015 + Math.random() * 0.07
      const nose = 1.2 + Math.random() * 1.5
      const pts: THREE.Vector3[] = []
      for (let s = 0; s <= 46; s++) {
        const z = -13 + (s / 46) * (13 + nose)
        const along = THREE.MathUtils.clamp((z + 1.95) / 4.4, 0, 1)
        const a = THREE.MathUtils.clamp(a0 + drift * Math.sin(along * Math.PI * 1.3), -0.2, Math.PI / 2)
        const angle = side > 0 ? a : Math.PI - a
        const r = reach(z, angle) * gap
        const loose = THREE.MathUtils.smoothstep(-z, 1.7, 7)
        const wx = Math.sin(z * 0.6 + seed * 9) * 0.55 * loose
        const wy = Math.sin(z * 0.42 + seed * 7) * 0.42 * loose
        pts.push(new THREE.Vector3(Math.cos(angle) * r + wx, Math.max(0.04, MID + Math.sin(angle) * r * (1 - loose * 0.35) + wy), z))
      }
      const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 150, i % 9 === 0 ? 0.0075 : 0.0028, 4)
      tube.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(tube.attributes.position.count).fill(seed), 1))
      tube.deleteAttribute('normal')
      parts.push(tube)
    }
    const geometry = mergeGeometries(parts)!
    const material = new THREE.ShaderMaterial({
      uniforms: { uTime: shared.uTime, uOn: { value: 1 }, uFlow: { value: 0 }, uMirror: { value: 0 } },
      vertexShader: /* glsl */ `
        attribute float aSeed; uniform float uTime; varying float vU, vSeed, vZ, vY;
        void main() {
          vU = uv.x; vSeed = aSeed; vec3 p = position;
          float loose = smoothstep(1.9, 6.0, -p.z);
          p.y += sin(p.z * 1.3 + uTime * 1.6 + aSeed * 20.0) * 0.09 * loose;
          p.x += cos(p.z * 1.1 + uTime * 1.3 + aSeed * 14.0) * 0.12 * loose;
          vZ = p.z; vY = p.y;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uOn, uFlow, uMirror; varying float vU, vSeed, vZ, vY;
        ${HEAT}
        void main() {
          float head = fract(vU * 1.4 - uFlow * (0.7 + vSeed * 0.6) + vSeed * 7.0);
          float pulse = pow(max(1.0 - head, 0.0), 5.0) * smoothstep(0.0, 0.02, head) ;
          pulse = max(pulse, pow(head, 9.0));
          float ends = smoothstep(0.0, 0.25, vU) * smoothstep(1.0, 0.86, vU);
          float hue = clamp(0.08 + (vZ + 3.5) / 6.4 * 0.72 + (vSeed - 0.5) * 0.3, 0.0, 1.0);
          float a = (0.16 + pulse * 1.2) * ends * uOn * mix(1.0, 0.34 * smoothstep(1.25, 0.0, vY), uMirror);
          gl_FragColor = vec4(heat(hue) * (1.0 + pulse * 1.3), a);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    const mirror = material.clone()
    mirror.uniforms = { ...material.uniforms, uMirror: { value: 1 } }
    return { geometry, material, mirror }
  }, [buffer])
  useFrame((_, dt) => {
    material.uniforms.uOn.value = stage.streams
    material.uniforms.uFlow.value += Math.min(dt, 0.05) * (0.16 + (stage.speed + stage.boost) * 0.25)
  })
  return (
    <>
      <mesh geometry={geometry} material={material} frustumCulled={false} renderOrder={4} />
      {/* the same light again, upside down under the road, as its reflection */}
      <mesh geometry={geometry} material={mirror} scale-y={-1} frustumCulled={false} renderOrder={3} />
    </>
  )
}

/** The glowing hoops around the four wheels, centred on the model's own axles. */
export function WheelRings() {
  const { scene } = useGLTF('/models/car.glb')
  const material = useMemo(() => new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true }), [])
  const centres = useMemo(() => {
    scene.updateMatrixWorld(true)
    return ['FrontL', 'FrontR', 'RearL', 'RearR'].map((n) => scene.getObjectByName(`Wheel${n}`)!.getWorldPosition(new THREE.Vector3()))
  }, [scene])
  useFrame(() => {
    const on = stage.streams * THREE.MathUtils.smoothstep(stage.build, -2, 1)
    material.color.setRGB(0.6 * on, 1.5 * on, 2.4 * on)
    material.opacity = on
  })
  return centres.map((c, i) => (
    <mesh key={i} position={[Math.sign(c.x) * (Math.abs(c.x) + 0.15), c.y, c.z]} rotation-y={Math.PI / 2} material={material}>
      <torusGeometry args={[0.308, 0.007, 8, 72]} />
    </mesh>
  ))
}

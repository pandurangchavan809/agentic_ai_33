import { Environment, Lightformer } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { stage } from '../stage'

/** Studio light, built from panels so nothing is fetched from the internet. */
export function Studio() {
  return (
    <Environment resolution={256} frames={1}>
      <color attach="background" args={['#1a2160']} />
      <Lightformer form="rect" intensity={5} color="#ffffff" position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[2.6, 12, 1]} />
      <Lightformer form="rect" intensity={2.6} color="#dce8ff" position={[-7, 3.6, 0.5]} rotation-y={Math.PI / 2} scale={[13, 0.9, 1]} />
      <Lightformer form="rect" intensity={2.6} color="#dce8ff" position={[7, 3.6, 0.5]} rotation-y={-Math.PI / 2} scale={[13, 0.9, 1]} />
      <Lightformer form="rect" intensity={2} color="#8f7dff" position={[-5, 1.4, -7]} rotation-y={Math.PI / 5} scale={[7, 1.6, 1]} />
      <Lightformer form="rect" intensity={2} color="#5cc8ff" position={[5, 1.6, 7]} rotation-y={-Math.PI * 0.8} scale={[7, 1.2, 1]} />
      <Lightformer form="rect" intensity={1.6} color="#ffffff" position={[-4, 2.4, 8]} rotation-y={Math.PI * 0.85} scale={[6, 0.8, 1]} />
    </Environment>
  )
}

const beam = () =>
  new THREE.ShaderMaterial({
    uniforms: { uOn: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uOn; varying vec2 vUv;
      void main() {
        // uv.y runs away from the lamp; the pool widens and dies with distance
        float w = mix(0.12, 0.5, vUv.y);
        float across = smoothstep(w, 0.0, abs(vUv.x - 0.5));
        float along = smoothstep(0.0, 0.1, vUv.y) * pow(max(1.0 - vUv.y, 0.0), 1.6);
        gl_FragColor = vec4(vec3(0.75, 0.86, 1.0) * across * along * uOn * 0.2, 1.0);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })

/** Colours of the studio, in linear light: deep indigo overhead, violet and sky blue at the horizon. */
const AIR = /* glsl */ `
  vec3 horizon(vec2 dir) {
    float side = 0.5 + 0.5 * dir.y;
    return mix(vec3(0.115, 0.060, 0.44), vec3(0.050, 0.165, 0.50), side);
  }`

/** Smooth studio floor with the car's soft shadow. Drawn first and without depth, so reflections can sit "below" it. */
const asphalt = () =>
  new THREE.ShaderMaterial({
    uniforms: { uWarm: { value: 1 } },
    vertexShader: `varying vec2 vP; void main(){ vP = vec2(position.x, -position.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uWarm; varying vec2 vP;
      ${AIR}
      void main() {
        float d = length(vP);
        vec3 col = mix(vec3(0.030, 0.036, 0.165), horizon(vP / max(d, 0.001)), smoothstep(3.0, 40.0, d));
        col += vec3(0.05, 0.10, 0.34) * exp(-dot(vP / vec2(3.4, 4.6), vP / vec2(3.4, 4.6))) * uWarm * 0.7;
        vec2 q = abs(vP - vec2(0.0, 0.2)) - vec2(0.72, 1.9);
        float box = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
        col *= mix(0.12, 1.0, smoothstep(-0.25, 0.85, box));
        gl_FragColor = vec4(col, 1.0);
      }`,
    depthWrite: false,
  })

export function Sky() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: /* glsl */ `
          varying vec3 vD;
          ${AIR}
          void main() {
            vec3 d = normalize(vD);
            float up = pow(clamp(d.y * 1.9, 0.0, 1.0), 0.55);
            vec3 col = mix(horizon(normalize(d.xz)), vec3(0.0042, 0.0072, 0.052), up);
            gl_FragColor = vec4(col + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9, 78.2))) * 43758.5) - 0.5) / 400.0, 1.0);
          }`,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      }),
    [],
  )
  return (
    <mesh material={material} renderOrder={-20} frustumCulled={false}>
      <sphereGeometry args={[60, 32, 24]} />
    </mesh>
  )
}

const COUNT = 80
const tmp = new THREE.Object3D()

/** Mirror-dark road, lane marks and the lights that rush past. */
export function Road() {
  const group = useRef<THREE.Group>(null)
  const marks = useRef<THREE.InstancedMesh>(null)
  const rush = useRef<THREE.InstancedMesh>(null)
  const pool = useMemo(beam, [])
  const floor = useMemo(asphalt, [])
  const travel = useRef(0)
  const lights = useMemo(
    () =>
      Array.from({ length: COUNT }, (_, i) => ({
        x: (i % 2 ? 1 : -1) * (3.6 + Math.random() ** 1.5 * 13),
        y: 0.02 + Math.random() ** 3 * 1.6,
        z: Math.random() * 80,
        s: 0.6 + Math.random() * 0.9,
        c: new THREE.Color(['#5cc8ff', '#8f7dff', '#ffffff'][i % 3]).multiplyScalar(0.8),
      })),
    [],
  )
  const markMaterial = useMemo(() => new THREE.MeshBasicMaterial({ color: '#cfd9f2', transparent: true, fog: true }), [])
  const rushMaterial = useMemo(() => new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false }), [])

  useFrame((_, dt) => {
    const v = stage.speed + stage.boost
    travel.current += Math.min(dt, 0.05) * v * 17
    if (group.current) group.current.visible = !(Math.abs(stage.cx) < 0.9 && stage.cy < 1.15 && Math.abs(stage.cz) < 1.5)
    if (marks.current) {
      for (let i = 0; i < 44; i++) {
        const z = 33 - ((((Math.floor(i / 2) * 3 + travel.current) % 66) + 66) % 66)
        tmp.position.set(i % 2 ? 2.2 : -2.2, 0.006, z)
        tmp.scale.set(0.06, 1, 1.3)
        tmp.updateMatrix()
        marks.current.setMatrixAt(i, tmp.matrix)
      }
      marks.current.instanceMatrix.needsUpdate = true
      markMaterial.opacity = Math.min(1, v) * 0.5 * stage.light
    }
    if (rush.current) {
      // In the finale the camera stands beside the car (x -8 to -10, eye height 0.95 or more). Lights stay below its eye,
      // so none can cross the logo, and the ones that would pass close to the lens as thick bars are left out.
      const finale = stage.party >= 0
      lights.forEach((l, i) => {
        tmp.position.set(l.x, finale ? l.y * 0.5 : l.y, 40 - ((l.z + travel.current * l.s) % 80))
        const size = finale && l.x < -5.5 ? 0 : 0.014
        tmp.scale.set(size, size, size && 0.12 + v * 1.7 * l.s)
        tmp.updateMatrix()
        rush.current!.setMatrixAt(i, tmp.matrix)
        rush.current!.setColorAt(i, l.c)
      })
      rush.current.instanceMatrix.needsUpdate = true
      if (rush.current.instanceColor) rush.current.instanceColor.needsUpdate = true
      rushMaterial.opacity = THREE.MathUtils.clamp(v * 0.95 - 0.1, 0, 0.85)
    }
    pool.uniforms.uOn.value = stage.headlights
    floor.uniforms.uWarm.value = stage.streams * stage.light
  })
  return (
    <group ref={group}>
      <mesh rotation-x={-Math.PI / 2} material={floor} renderOrder={-10}>
        <planeGeometry args={[120, 120]} />
      </mesh>
      <instancedMesh ref={marks} args={[undefined, undefined, 44]} material={markMaterial} frustumCulled={false}>
        <boxGeometry args={[1, 0.002, 1]} />
      </instancedMesh>
      <instancedMesh ref={rush} args={[undefined, undefined, COUNT]} material={rushMaterial} frustumCulled={false}>
        <boxGeometry />
      </instancedMesh>
      {[0.62, -0.62].map((x) => (
        <mesh key={x} position={[x * 1.15, 0.012, 7.2]} rotation={[-Math.PI / 2, 0, Math.PI]} material={pool}>
          <planeGeometry args={[4.6, 10]} />
        </mesh>
      ))}
    </group>
  )
}

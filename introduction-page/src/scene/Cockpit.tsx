import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { DISPLAY, live, stage } from '../stage'
import { drawModules, drawPanorama } from './drawScreens'
import { shared } from './shaders'

function makeCanvas(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  // Kept in main memory: copying a GPU canvas into a texture every redraw cost 45 fps.
  return { g: canvas.getContext('2d', { willReadFrequently: true })!, texture }
}

/**
 * Wide panel bent towards the driver at the ends, built from upright strips. Its depth depends only on x,
 * so a frame placed behind it follows the same curve and cannot poke through.
 */
function curved(w: number, h: number, r: number, bend: number) {
  const xs: number[] = []
  for (let i = 0; i <= 8; i++) xs.push(-w / 2 + r * (1 - Math.cos((i / 8) * (Math.PI / 2))))
  for (let i = 1; i < 60; i++) xs.push(-w / 2 + r + ((w - 2 * r) * i) / 60)
  for (let i = 8; i >= 0; i--) xs.push(w / 2 - r * (1 - Math.cos((i / 8) * (Math.PI / 2))))
  const position: number[] = []
  const uv: number[] = []
  const index: number[] = []
  xs.forEach((x, i) => {
    const corner = Math.max(0, Math.abs(x) - (w / 2 - r))
    const y = h / 2 - r + Math.sqrt(Math.max(0, r * r - corner * corner))
    position.push(x, -y, bend * x * x, x, y, bend * x * x)
    uv.push(x / w + 0.5, 0.5 - y / h, x / w + 0.5, 0.5 + y / h)
    if (i) {
      const a = i * 2 - 2
      index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
    }
  })
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

/** Flat panel with rounded corners and 0..1 texture coordinates. */
function panel(w: number, h: number, r: number, bend: number) {
  const s = new THREE.Shape()
  const [x, y] = [w / 2, h / 2]
  s.moveTo(-x + r, -y)
  const line = (x0: number, y0: number, x1: number, y1: number) => {
    for (let i = 1; i <= 40; i++) s.lineTo(x0 + ((x1 - x0) * i) / 40, y0 + ((y1 - y0) * i) / 40)
  }
  line(-x + r, -y, x - r, -y)
  s.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false)
  s.lineTo(x, y - r)
  s.absarc(x - r, y - r, r, 0, Math.PI / 2, false)
  line(x - r, y, -x + r, y)
  s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false)
  s.lineTo(-x, -y + r)
  s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false)
  const geometry = new THREE.ShapeGeometry(s, 8)
  const p = geometry.attributes.position
  const uv = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) {
    uv[i * 2] = p.getX(i) / w + 0.5
    uv[i * 2 + 1] = p.getY(i) / h + 0.5
    p.setZ(i, bend * p.getX(i) ** 2)
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  geometry.computeVertexNormals()
  return geometry
}

export function Cockpit() {
  const pano = useMemo(() => makeCanvas(2720, 272), [])
  const centre = useMemo(() => makeCanvas(1200, 720), [])
  const last = useRef(0)
  const shown = useRef('')
  const group = useRef<THREE.Group>(null)
  const strip = useMemo(() => new THREE.MeshBasicMaterial({ toneMapped: false }), [])
  const doorLines = useRef<THREE.Group>(null)
  const cabin = useRef<THREE.PointLight>(null)
  const geo = useMemo(
    () => ({
      pano: curved(1.36, 0.136, 0.03, 0.16),
      panoBezel: curved(1.38, 0.156, 0.036, 0.16),
      centre: panel(DISPLAY.w, DISPLAY.h, 0.022, 0),
      centreBezel: panel(DISPLAY.w + 0.018, DISPLAY.h + 0.018, 0.028, 0),
    }),
    [],
  )
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (group.current) group.current.visible = stage.build > 1.5
    strip.color.setRGB(0.5 * stage.ambient, 1.3 * stage.ambient, 2.4 * stage.ambient)
    if (doorLines.current) doorLines.current.visible = stage.door < 0.02
    if (cabin.current) cabin.current.intensity = stage.ambient * 0.9
    const near = Math.hypot(stage.cx, stage.cy - 0.9, stage.cz) < 2.2
    if (t - last.current < (near ? (stage.screens < 1 ? 1 / 24 : 1 / 12) : 1)) return
    last.current = t
    drawPanorama(pano.g, t, stage.screens, stage.speed)
    pano.texture.needsUpdate = true
    // The centre display holds still between changes, so it is only redrawn when it has one.
    const shows = `${stage.screens} ${live.module} ${live.screen}`
    if (shows === shown.current) return
    shown.current = shows
    drawModules(centre.g, stage.screens, live.module, live.screen === 'launch')
    centre.texture.needsUpdate = true
  })
  return (
    <group ref={group}>
      <group position={[0, 0.885, 1.2]} rotation={[0.12, Math.PI, 0]} scale={0.84}>
        <mesh geometry={geo.panoBezel} position-z={-0.004}>
          <meshStandardMaterial color="#050608" roughness={0.3} metalness={0.6} side={THREE.DoubleSide} />
        </mesh>
        <mesh geometry={geo.pano}>
          <meshBasicMaterial map={pano.texture} toneMapped={false} />
        </mesh>
      </group>
      <group position={[0, DISPLAY.y, DISPLAY.z]} rotation={[DISPLAY.tilt, Math.PI, 0]}>
        <mesh geometry={geo.centreBezel} position-z={-0.004}>
          <meshStandardMaterial color="#07080c" roughness={0.25} metalness={0.7} side={THREE.DoubleSide} />
        </mesh>
        <mesh geometry={geo.centre}>
          <meshBasicMaterial map={centre.texture} toneMapped={false} />
        </mesh>
      </group>
      {/* ambient light lines along the dash and both doors */}
      <mesh position={[0, 0.815, 1.3]} material={strip}>
        <boxGeometry args={[1.42, 0.005, 0.005]} />
      </mesh>
      <group ref={doorLines}>
      {[1, -1].map((s) => (
        <mesh key={s} position={[s * 0.8, 0.7, 0.55]} material={strip}>
          <boxGeometry args={[0.005, 0.005, 1.1]} />
        </mesh>
      ))}
      </group>
      <pointLight ref={cabin} position={[0, 0.98, 0.75]} color="#dbe4ff" distance={2.2} decay={1.6} />
    </group>
  )
}

/** What the see-through car reveals: battery, domain controller, front sensor and the wiring between them. */
export function Electronics() {
  const group = useRef<THREE.Group>(null)
  const wires = useMemo(() => {
    const paths = [
      [[0.12, 0.54, 1.47], [0.3, 0.72, 1.44], [0.36, 0.86, 1.3]], // to the cluster
      [[0, 0.54, 1.44], [0, 0.6, 1.3], [0, 0.68, 1.12]], // to the centre display
      [[0.2, 0.5, 1.45], [0.45, 0.32, 1.15], [0.36, 0.27, 0.62]], // to the battery
      [[-0.2, 0.5, 1.45], [-0.45, 0.32, 1.15], [-0.36, 0.27, 0.62]],
      [[0, 0.5, 1.55], [0, 0.52, 1.9], [0, 0.45, 2.24]], // to the front sensor
    ]
    const material = new THREE.ShaderMaterial({
      uniforms: { uTime: shared.uTime, uXray: shared.uXray },
      vertexShader: `varying float vU; void main(){ vU = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float uTime, uXray; varying float vU; void main(){ float p = pow(fract(vU * 1.5 - uTime * 0.9), 6.0); gl_FragColor = vec4(vec3(0.4, 0.8, 1.0) * (0.55 + p * 3.0) * uXray, 1.0); }`,
    })
    return paths.map((p) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((v) => new THREE.Vector3(...(v as [number, number, number])))), 40, 0.009, 6), material))
  }, [])
  // The front sensor looks ahead: arcs that run away from the nose.
  const scan = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uTime: shared.uTime, uXray: shared.uXray },
        vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `uniform float uTime, uXray; varying vec2 vP; void main(){
          float r = length(vP) / 2.6; float a = abs(atan(vP.x, vP.y));
          float arc = smoothstep(0.86, 1.0, fract(r * 4.0 - uTime * 0.6)) + 0.10;
          gl_FragColor = vec4(vec3(0.36, 0.78, 1.0) * arc * smoothstep(0.55, 0.42, a) * smoothstep(1.0, 0.2, r) * uXray * 0.8, 1.0); }`,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    [],
  )
  const mats = useMemo(
    () => ({
      cell: new THREE.MeshStandardMaterial({ color: '#7a6bff', emissive: '#5a48e8', emissiveIntensity: 0.7, roughness: 0.35, metalness: 0.4 }),
      tray: new THREE.MeshStandardMaterial({ color: '#39445c', roughness: 0.4, metalness: 0.8 }),
      brain: new THREE.MeshStandardMaterial({ color: '#9be0ff', emissive: '#5cc8ff', emissiveIntensity: 1, roughness: 0.4 }),
    }),
    [],
  )
  useFrame(() => {
    if (!group.current) return
    group.current.visible = stage.xray > 0.02
    group.current.scale.setScalar(0.9 + 0.1 * Math.min(1, stage.xray))
  })
  return (
    <group ref={group}>
      <mesh position={[0, 0.14, -0.15]} material={mats.tray}>
        <boxGeometry args={[1.5, 0.04, 1.75]} />
      </mesh>
      {Array.from({ length: 10 }, (_, i) => (
        <mesh key={i} position={[i % 2 ? 0.37 : -0.37, 0.21, -0.83 + Math.floor(i / 2) * 0.34]} material={mats.cell}>
          <boxGeometry args={[0.68, 0.1, 0.29]} />
        </mesh>
      ))}
      <mesh position={[0, 0.5, 1.47]} material={mats.brain}>
        <boxGeometry args={[0.46, 0.06, 0.24]} />
      </mesh>
      {[-0.18, -0.09, 0, 0.09, 0.18].map((x) => (
        <mesh key={x} position={[x, 0.54, 1.47]} material={mats.tray}>
          <boxGeometry args={[0.02, 0.03, 0.22]} />
        </mesh>
      ))}
      <mesh position={[0, 0.45, 2.24]} material={mats.brain}>
        <boxGeometry args={[0.16, 0.07, 0.05]} />
      </mesh>
      <mesh position={[0, 0.44, 2.3]} rotation-x={Math.PI / 2} material={scan}>
        <circleGeometry args={[2.6, 40, Math.PI / 2 - 0.6, 1.2]} />
      </mesh>
      {wires.map((w, i) => (
        <primitive key={i} object={w} />
      ))}
    </group>
  )
}

import { useFrame, useLoader } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { stage } from '../stage'
import logo from '../vshows-logo.png'
import { HEAT, shared } from './shaders'

/** Points spread over the logo, floating above the car and facing the side camera. `tint` is 1 on its orange parts. */
function logoTargets(image: HTMLImageElement, count: number) {
  const [W, H] = [image.naturalWidth, image.naturalHeight]
  const width = 5.6
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const g = canvas.getContext('2d', { willReadFrequently: true })!
  g.drawImage(image, 0, 0)
  const { data } = g.getImageData(0, 0, W, H)
  const lit: number[] = []
  for (let i = 0; i < W * H; i++) if (data[i * 4 + 3] > 128) lit.push(i)
  const place = new Float32Array(count * 3)
  const tint = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    const p = lit[Math.floor(Math.random() * lit.length)] ?? 0
    place[i * 3] = (Math.random() - 0.5) * 0.1
    place[i * 3 + 1] = 2.35 - (((Math.floor(p / W) + Math.random()) / H - 0.5) * width * H) / W
    place[i * 3 + 2] = (((p % W) + Math.random()) / W - 0.5) * width
    tint[i] = data[p * 4 + 2] < 128 ? 1 : 0
  }
  return { place, tint }
}

/** Forty-two thousand points: loose waves, then the car, then the logo. */
export function Particles() {
  const buffer = useLoader(THREE.FileLoader, '/models/car-points.bin', (l) => l.setResponseType('arraybuffer')) as ArrayBuffer
  const image = useLoader(THREE.ImageLoader, logo)
  const { geometry, material } = useMemo(() => {
    const car = new Float32Array(buffer)
    const n = car.length / 3
    const rand = new Float32Array(n * 4).map(() => Math.random())
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(car, 3))
    const { place, tint } = logoTargets(image, n)
    geometry.setAttribute('aWord', new THREE.BufferAttribute(place, 3))
    geometry.setAttribute('aTint', new THREE.BufferAttribute(tint, 1))
    geometry.setAttribute('aRand', new THREE.BufferAttribute(rand, 4))
    const material = new THREE.ShaderMaterial({
      uniforms: { uTime: shared.uTime, uForm: { value: 0 }, uWord: { value: 0 }, uAlpha: { value: 1 }, uSize: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute vec3 aWord; attribute vec4 aRand; attribute float aTint;
        uniform float uTime, uForm, uWord, uAlpha, uSize;
        varying vec3 vCol; varying float vA, vSolid;
        ${HEAT}
        void main() {
          // Loose state: thirty ribbons rolling in from behind the car.
          float strand = floor(aRand.x * 30.0) / 30.0;
          float run = fract(aRand.y + uTime * (0.025 + 0.03 * aRand.z));
          float z = mix(-13.0, 9.0, run);
          float phase = strand * 6.0 + uTime * 0.7;
          vec3 wave = vec3(
            (strand - 0.5) * 3.4 + sin(z * 0.45 + phase) * 0.5,
            0.95 + sin(z * 0.55 + phase * 1.3) * 0.62 + (strand - 0.5) * 0.9 + (aRand.w - 0.5) * 0.05,
            z);
          wave.y = max(wave.y, 0.03);

          // The car assembles from the tail forward.
          float start = (position.z + 2.0) / 4.5 * 0.5 + aRand.w * 0.16;
          float k = smoothstep(start, start + 0.34, uForm);
          float e = k * k * (3.0 - 2.0 * k);
          vec3 p = mix(wave, position, e);
          float swirl = sin(k * 3.14159) * 0.5;
          p += swirl * vec3(sin(uTime + aRand.x * 40.0), cos(uTime * 1.2 + aRand.y * 40.0), 0.0) * 0.7;

          // The word: every point throws an arc up and over.
          float w = smoothstep(aRand.w * 0.45, aRand.w * 0.45 + 0.55, uWord);
          vec3 burst = normalize(vec3(aRand.x - 0.5, aRand.y * 0.9 + 0.1, aRand.z - 0.5)) * (2.0 + aRand.w * 3.0);
          p = mix(p, aWord, w * w * (3.0 - 2.0 * w)) + burst * sin(w * 3.14159) * 0.75;

          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float hot = sin(k * 3.14159) + w * 0.5;
          gl_PointSize = clamp((0.7 + aRand.z * 1.3 + hot * 0.8) * uSize / -mv.z, 1.0, 9.0);
          float hue = mix(strand * 0.95, clamp(0.12 + (position.z + 2.0) / 4.5 * 0.75, 0.0, 1.0), e);
          vCol = mix(heat(hue), mix(WORD, vec3(1.0), aRand.x), w) * (0.85 + hot * 0.9 + w * 0.5);
          vSolid = w * aTint;
          vCol = mix(vCol, vec3(0.9, 0.136, 0.009) * (0.9 + 0.45 * aRand.x), vSolid); // the logo's orange
          float edge = smoothstep(0.0, 0.12, run) * smoothstep(1.0, 0.85, run);
          vA = mix(0.55 * edge, 0.8, e) * uAlpha;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vCol; varying float vA, vSolid;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = vA * smoothstep(0.5, 0.1, d);
          // White and blue points add light; orange ones cover the blue sky, or they would turn pink.
          gl_FragColor = vec4(vCol * a, a * vSolid);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    })
    return { geometry, material }
  }, [buffer, image])

  const cloud = useRef<THREE.Points>(null)
  useFrame(({ size, viewport, camera }) => {
    if (cloud.current) cloud.current.visible = stage.points > 0.002
    const u = material.uniforms
    u.uForm.value = stage.form
    u.uWord.value = stage.word
    u.uAlpha.value = stage.points
    u.uSize.value = ((size.height * viewport.dpr) / 900) * 11 * (34 / (camera as THREE.PerspectiveCamera).fov)
  })
  return <points ref={cloud} geometry={geometry} material={material} frustumCulled={false} renderOrder={5} />
}

/** Bursts of sparks for the five seconds after launch. */
export function Fireworks() {
  const { geometry, material } = useMemo(() => {
    const bursts = 18
    // three more fill the far left, beside the logo: [depth, height, side, birth]
    const farLeft = [[4.4, 2.9, -6.2, 0.75], [3.6, 2.1, -5.5, 2], [5, 3.5, -6.8, 3.25]]
    const each = 190
    const n = (bursts + farLeft.length) * each * 2
    const centre = new Float32Array(n * 3)
    const velocity = new Float32Array(n * 3)
    const info = new Float32Array(n * 3) // birth, tail, hue
    const v = new THREE.Vector3()
    let i = 0
    for (let b = 0; b < bursts + farLeft.length; b++) {
      const extra = farLeft[b - bursts]
      const c = extra?.slice(0, 3) ?? [2.5 + Math.random() * 7, 1.8 + Math.random() * 3.4, (b % 2 ? 1 : -1) * (1.2 + Math.random() * 5.5)]
      const birth = extra ? extra[3] : 0.35 + (b / bursts) * 3.7
      const hue = Math.random()
      const power = 3.2 + Math.random() * 2.4
      for (let k = 0; k < each; k++) {
        v.randomDirection().multiplyScalar(power * (0.65 + Math.random() * 0.35))
        for (const tail of [0, 1]) {
          centre.set(c, i * 3)
          velocity.set([v.x, v.y, v.z], i * 3)
          info.set([birth, tail, hue + Math.random() * 0.12], i * 3)
          i++
        }
      }
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(centre, 3))
    geometry.setAttribute('aVel', new THREE.BufferAttribute(velocity, 3))
    geometry.setAttribute('aInfo', new THREE.BufferAttribute(info, 3))
    const material = new THREE.ShaderMaterial({
      uniforms: { uT: { value: -1 } },
      vertexShader: /* glsl */ `
        attribute vec3 aVel, aInfo; uniform float uT; varying vec4 vCol;
        ${HEAT}
        void main() {
          float t = uT - aInfo.x;
          float s = max(t - aInfo.y * 0.11, 0.0);
          vec3 p = position + aVel * (1.0 - exp(-2.3 * s)) / 2.3;
          p.y -= 0.55 * s * s;
          float a = step(0.0, t) * smoothstep(1.7, 0.35, t) * (1.0 - aInfo.y);
          vCol = vec4(mix(vec3(1.6), heat(fract(aInfo.z)) * 1.7, smoothstep(0.0, 0.35, t)), a);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `varying vec4 vCol; void main() { gl_FragColor = vCol; }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    return { geometry, material }
  }, [])
  const lines = useMemo(() => new THREE.LineSegments(geometry, material), [geometry, material])
  useFrame(() => {
    lines.visible = stage.party >= 0
    material.uniforms.uT.value = stage.party
  })
  return <primitive object={lines} frustumCulled={false} />
}

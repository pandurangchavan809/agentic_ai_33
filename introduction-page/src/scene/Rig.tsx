import { useFrame, useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import * as THREE from 'three'
import { DISPLAY, live, stage } from '../stage'

const target = new THREE.Vector3()
const v = new THREE.Vector3()
const sway = { x: 0, y: 0 }

/** Copies the stage onto the camera, then lines DOM panels up with the 3D parts they belong to. */
export function Rig() {
  const scene = useThree((s) => s.scene)
  useFrame(({ camera, pointer, size }, dt) => {
    const cam = camera as THREE.PerspectiveCamera
    const aspect = size.width / size.height
    const launching = live.screen === 'launch'
    const inside = launching ? stage.cabin > 0.5 : Math.abs(stage.cx) < 0.9 && stage.cy < 1.15 && Math.abs(stage.cz) < 1.6
    const ease = 1 - Math.exp(-dt * 3)
    sway.x += (pointer.x - sway.x) * ease
    sway.y += (pointer.y - sway.y) * ease
    const amount = launching && inside ? 0 : inside ? 0.02 : 0.16
    cam.position.set(stage.cx, stage.cy + sway.y * amount * 0.6, stage.cz)
    target.set(stage.lx, stage.ly, stage.lz)
    cam.lookAt(target)
    cam.translateX(sway.x * amount)
    cam.lookAt(target)
    // Narrow screens need a wider lens to keep the whole car in frame.
    const base = THREE.MathUtils.degToRad(stage.fov) / 2
    const widen = inside && launching ? 1 : Math.max(1, 1.55 / aspect)
    cam.fov = Math.min(100, THREE.MathUtils.radToDeg(Math.atan(Math.tan(base) * widen)) * 2)
    cam.aspect = aspect
    const sx = aspect < 1 ? 0 : stage.sx
    // On phones the text sits below, so the picture moves up instead of sideways.
    const lift = aspect < 1 ? Math.min(1, Math.abs(stage.sx) / 0.16) * (0.26 + 0.05 * stage.wheel) : 0
    const sy = stage.sy + lift
    cam.setViewOffset(size.width, size.height, sx * size.width, sy * size.height, size.width, size.height)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    scene.environmentIntensity = stage.light

    const place = (x: number, y: number, z: number) => {
      v.set(x, y, z).project(cam)
      return [((v.x + 1) / 2) * size.width, ((1 - v.y) / 2) * size.height] as const
    }
    for (const { el, at } of live.tags) {
      const [x, y] = place(...at)
      el.style.transform = `translate(${x}px, ${y}px)`
    }
    if (live.panel) {
      const up = (DISPLAY.h / 2) * Math.cos(DISPLAY.tilt)
      const back = (DISPLAY.h / 2) * Math.sin(DISPLAY.tilt)
      const [x0, y0] = place(DISPLAY.w / 2, DISPLAY.y + up, DISPLAY.z + back)
      const [x1, y1] = place(-DISPLAY.w / 2, DISPLAY.y - up, DISPLAY.z - back)
      Object.assign(live.panel.style, { left: `${x0}px`, top: `${y0}px`, width: `${x1 - x0}px`, height: `${y1 - y0}px` })
    }
  })
  return null
}

export function Ready() {
  useEffect(() => {
    live.ready = true
    live.onReady.forEach((fn) => fn())
    live.onReady.clear()
  }, [])
  return null
}

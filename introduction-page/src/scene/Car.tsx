import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import * as THREE from 'three'
import { stage } from '../stage'
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js'
import { ghostDepth, ghostLines, ghostSkin, paintable, shared } from './shaders'

const std = (p: THREE.MeshPhysicalMaterialParameters) => paintable(new THREE.MeshPhysicalMaterial(p))
const both = THREE.DoubleSide

const paint = std({ color: '#c9d3ea', metalness: 0.72, roughness: 0.27, clearcoat: 1, clearcoatRoughness: 0.05 })
const paint2 = std({ color: '#1b2148', metalness: 0.6, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.1 })
const trim = std({ color: '#14182e', metalness: 0.2, roughness: 0.62, side: both })
const leather = std({ color: '#2a2f4c', metalness: 0, roughness: 0.6, side: both })
const accent = std({ color: '#d9dce8', metalness: 0, roughness: 0.55, side: both })
const metal = std({ color: '#8b93a6', metalness: 1, roughness: 0.28 })
const rim = std({ color: '#aab4cc', metalness: 1, roughness: 0.3 })
const tyre = std({ color: '#08080a', metalness: 0, roughness: 0.85 })
const glass = std({
  color: '#26356f', metalness: 0.6, roughness: 0.04, transparent: true, opacity: 0.5, side: both, depthWrite: false,
})
const head = std({ color: '#ffffff', emissive: '#dcebff', emissiveIntensity: 0 })
const tail = std({ color: '#30040a', emissive: '#ff1d35', emissiveIntensity: 3 })

const pick: [RegExp, THREE.Material][] = [
  [/^Paint 1/, paint],
  [/^Paint 2/, paint2],
  [/^Glass/, glass],
  [/^Headlight/, head],
  [/^(Brakelight|Signallight)/, tail],
  [/^Rim/, rim],
  [/^Tire/, tyre],
  [/^(Hardware|Disc|Mirror)/, metal],
  [/^Interior 3/, accent],
  [/^(Interior|Dashboard|Panel)/, leather],
]
const X = new THREE.Vector3(1, 0, 0)
const Z = new THREE.Vector3(0, 0, 1)
const turn = new THREE.Quaternion()
/** The parts of the see-through car: its skin, its wheels, and nothing from inside. */
const skin = /^Body(?!HoodInterior|HoodUnder|Underside|WindshieldWipers|.*Gasket|.*Handle)|Rim|Tire/

export function Car() {
  const { scene } = useGLTF('/models/car.glb')
  const rig = useMemo(() => {
    const solid = scene.clone(true)
    // The sample ships with its front wheels turned; point them straight ahead.
    for (const s of ['L', 'R']) {
      const rear = solid.getObjectByName(`WheelRear${s}`)
      if (rear) solid.getObjectByName(`WheelFront${s}`)?.quaternion.copy(rear.quaternion)
    }
    solid.updateMatrixWorld(true)
    const ghost = new THREE.Group()
    const edges: number[] = []
    const spin: { o: THREE.Object3D; q: THREE.Quaternion }[] = []
    solid.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (/^Wheel(Front|Rear)[LR]$/.test(o.name))
        o.children.filter((c) => !/Brake/.test(c.name)).forEach((c) => spin.push({ o: c, q: c.quaternion.clone() }))
      if (!mesh.isMesh) return
      const name = (mesh.material as THREE.Material).name
      mesh.material = pick.find(([re]) => re.test(name))?.[1] ?? trim
      if (/Dash|SteeringWheel/.test(mesh.name)) mesh.material = leather
      if (mesh.material === glass) mesh.renderOrder = 2
      if (!skin.test(mesh.name) && !/^(Rim|Tire)/.test(name)) return
      for (const [material, order] of [[ghostDepth, 6], [ghostSkin, 7]] as const) {
        const g = new THREE.Mesh(mesh.geometry, material)
        g.matrixAutoUpdate = false
        g.matrix.copy(mesh.matrixWorld)
        g.renderOrder = order
        ghost.add(g)
      }
      const lines = new THREE.EdgesGeometry(mesh.geometry, 38).applyMatrix4(mesh.matrixWorld)
      for (const v of lines.attributes.position.array) edges.push(v)
    })
    const outline = new LineSegments2(new LineSegmentsGeometry().setPositions(edges), ghostLines)
    outline.frustumCulled = false
    outline.renderOrder = 8
    ghost.add(outline)
    const hold = (name: string) => {
      const o = solid.getObjectByName(name)
      if (!o) throw new Error(`Car part missing: ${name}`)
      return { o, q: o.quaternion.clone(), p: o.position.clone() }
    }
    const steering = ['Base', 'Cylinder', 'Dash', 'DashColumn', 'HandleL', 'HandleR'].map((n) => hold(`InteriorSteering${n}`))
    return { solid, ghost, spin, steering, right: hold('BodyDoorRColor1'), left: hold('BodyDoorLColor1') }
  }, [scene])

  useFrame((_, dt) => {
    shared.uTime.value += Math.min(dt, 0.05)
    shared.uCut.value = Math.min(stage.build, stage.cut)
    shared.uXray.value = stage.xray
    rig.ghost.visible = stage.xray > 0.01
    rig.solid.visible = shared.uCut.value > -2.1 // fully see-through: nothing solid left to draw
    ghostLines.opacity = Math.min(1, stage.xray) * 0.85
    glass.visible = !(Math.abs(stage.cx) < 0.9 && stage.cy < 1.15 && Math.abs(stage.cz) < 1.5) // clear view from the seat
    head.emissiveIntensity = stage.headlights * 9
    const roll = (stage.speed + stage.boost) * Math.min(dt, 0.05) * 14
    for (const s of rig.spin) {
      s.q.multiply(turn.setFromAxisAngle(X, roll))
      s.o.quaternion.copy(s.q)
    }
    rig.right.o.quaternion.copy(rig.right.q).multiply(turn.setFromAxisAngle(Z, stage.door * 1.15))
    rig.left.o.quaternion.copy(rig.left.q).multiply(turn.setFromAxisAngle(Z, -stage.door * 1.15))
    for (const s of rig.steering) {
      s.o.position.copy(s.p)
      s.o.position.z -= stage.wheel * 0.42
      s.o.visible = stage.wheel < 0.98
    }
  })
  return (
    <>
      <primitive object={rig.solid} />
      <primitive object={rig.ghost} />
    </>
  )
}
useGLTF.preload('/models/car.glb')

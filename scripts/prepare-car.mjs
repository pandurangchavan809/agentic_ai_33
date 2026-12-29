/**
 * Turns the Khronos "Car Concept" sample (CC BY 4.0) into the two assets the site uses:
 *   public/models/car.glb         geometry only: no textures, no third-party logos
 *   public/models/car-points.bin  points sampled on the bodywork, for the particle build
 *
 * Usage: node scripts/prepare-car.mjs path/to/CarConcept.glb
 */
import fs from 'node:fs'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { prune, weld } from '@gltf-transform/functions'

const source = process.argv[2]
if (!source) throw new Error('Pass the path to CarConcept.glb')

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
const doc = await io.read(source)
const root = doc.getRoot()

// Parts that carry logos or cost far more triangles than they are worth.
const remove = /^(License Plate|InteriorSteeringEmblem|BodyWindshieldWipers|InteriorFloormats)$/
for (const node of root.listNodes()) if (remove.test(node.getName())) node.setMesh(null)

for (const texture of root.listTextures()) texture.dispose()
root.listMaterials().forEach((m, i) => {
  if (!m.getName()) m.setName(`Trim ${i}`)
  for (const ext of m.listExtensions()) ext.dispose()
})
for (const mesh of root.listMeshes())
  for (const prim of mesh.listPrimitives()) {
    for (const ext of prim.listExtensions()) ext.dispose()
    for (const name of prim.listSemantics())
      if (name !== 'POSITION' && name !== 'NORMAL') prim.setAttribute(name, null)
  }
for (const ext of root.listExtensionsUsed()) ext.dispose()

await doc.transform(weld(), prune({ keepLeaves: true }))
fs.mkdirSync('public/models', { recursive: true })
await io.write('public/models/car.glb', doc)

// Area-weighted sampling of everything you can see from outside.
const COUNT = 42000
const tris = []
let total = 0
const apply = (m, [x, y, z]) => [
  m[0] * x + m[4] * y + m[8] * z + m[12],
  m[1] * x + m[5] * y + m[9] * z + m[13],
  m[2] * x + m[6] * y + m[10] * z + m[14],
]
const outside = /Paint|Glass|Rim|Tire|light|Mirror/i
for (const node of root.listNodes()) {
  const mesh = node.getMesh()
  if (!mesh) continue
  const matrix = node.getWorldMatrix()
  for (const prim of mesh.listPrimitives()) {
    const material = prim.getMaterial()?.getName() ?? ''
    if (!outside.test(material)) continue
    const boost = /light/i.test(material) ? 5 : /Rim|Tire/.test(material) ? 0.8 : 1
    const position = prim.getAttribute('POSITION')
    const index = prim.getIndices().getArray()
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => apply(matrix, position.getElement(index[i + k], [])))
      const u = b.map((v, k) => v - a[k])
      const w = c.map((v, k) => v - a[k])
      const area = Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) * boost
      total += area
      tris.push({ a, u, w, sum: total })
    }
  }
}
const out = new Float32Array(COUNT * 3)
const min = [9, 9, 9]
const max = [-9, -9, -9]
for (let i = 0; i < COUNT; i++) {
  const target = Math.random() * total
  let lo = 0
  let hi = tris.length - 1
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (tris[mid].sum < target) lo = mid + 1
    else hi = mid
  }
  let r = Math.random()
  let s = Math.random()
  if (r + s > 1) [r, s] = [1 - r, 1 - s]
  const { a, u, w } = tris[lo]
  for (let k = 0; k < 3; k++) {
    const v = a[k] + u[k] * r + w[k] * s
    out[i * 3 + k] = v
    min[k] = Math.min(min[k], v)
    max[k] = Math.max(max[k], v)
  }
}
fs.writeFileSync('public/models/car-points.bin', Buffer.from(out.buffer))
console.log('bounds', min.map((v) => v.toFixed(2)), max.map((v) => v.toFixed(2)))
console.log('car.glb', (fs.statSync('public/models/car.glb').size / 1e6).toFixed(1), 'MB')
for (const name of ['InteriorSteeringBase', 'InteriorDashMid', 'WheelFrontL', 'BodyDoorLColor1', 'BodyWindshield']) {
  const node = root.listNodes().find((n) => n.getName() === name)
  console.log(name, node.getWorldTranslation().map((v) => v.toFixed(2)))
}

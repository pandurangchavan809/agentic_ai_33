import type { Pose, Stage } from '../stage'

/** Chapters in scroll order. `size` is how many screens tall each one is. */
export const chapters = [
  { id: 'start', label: 'VShows', size: 1.9 },
  { id: 'why', label: 'Why', size: 2.3 },
  { id: 'what', label: 'What', size: 2.6 },
  { id: 'how', label: 'How', size: 4 },
  { id: 'next', label: 'Phase 2', size: 2.3 },
  { id: 'team', label: 'Team', size: 1 },
] as const

/** Share of a chapter during which its content is pinned and the camera rests. */
export const pinned = (i: number) => 1 - 1 / chapters[i].size

const base: Pose = { fov: 34, sx: 0, sy: 0, cut: 3, xray: 0, door: 0, wheel: 0, headlights: 0, streams: 0.6, speed: 0.4, light: 1, screens: 1, ambient: 0.35 }
type Key = { at: number; pose: Pose }
const rest = (i: number, pose: Pose): Key[] => [
  { at: i, pose: { ...base, ...pose } },
  { at: i + pinned(i), pose: { ...base, ...pose } },
]
const via = (at: number, pose: Pose): Key => ({ at, pose: { ...base, ...pose } })

const side = { cx: -7.4, cy: 1.25, cz: 0.3, lx: 0, ly: 0.75, lz: 0.3 }
const cabin = { cx: 0, cy: 0.95, cz: 0.36, lx: 0, ly: 0.8, lz: 1.2, fov: 52, wheel: 1, door: 0, streams: 0, speed: 0.6, ambient: 1, light: 0.55 }
const doorway = { cx: 1.5, cy: 1.02, cz: 0.35, lx: 0, ly: 0.82, lz: 0.9, fov: 46, door: 1, streams: 0, ambient: 1, wheel: 0.6 }
const keys: Key[] = [
  ...rest(0, { ...side, sy: -0.1, streams: 1, speed: 0.25, headlights: 0.7 }),
  ...rest(1, { cx: 3.9, cy: 1.05, cz: -6.4, lx: 0, ly: 0.7, lz: 0.2, sx: -0.2, streams: 0.8, speed: 1.1 }),
  via(1.72, { cx: 4.4, cy: 1.15, cz: 0.6, lx: 0, ly: 0.8, lz: 0.6, fov: 38, door: 0.7, streams: 0.3, ambient: 1, speed: 0.5 }),
  via(1.86, doorway),
  ...rest(2, { ...cabin, sx: -0.16 }),
  via(2.76, doorway),
  via(2.86, { cx: 4.6, cy: 2.2, cz: 0, lx: 0, ly: 0.8, lz: 0.6, fov: 38, door: 0.6, streams: 0.3 }),
  ...rest(3, { cx: 4.4, cy: 5.4, cz: -4.9, lx: 0, ly: 0.2, lz: 0.7, sx: -0.2, headlights: 1, streams: 0.45, speed: 0.8 }),
  ...rest(4, { cx: -5.1, cy: 3.5, cz: -4.9, lx: 0, ly: 0.55, lz: 0.4, sx: -0.19, cut: -3, xray: 1, streams: 0, speed: 0.4 }),
  via(5, { cx: -13, cy: 1.8, cz: -1, lx: 0, ly: 2.7, lz: 0, streams: 0.3, speed: 0.5, headlights: 0.6 }),
]

const smooth = (x: number) => x * x * x * (x * (x * 6 - 15) + 10)

/** Writes the camera, car and light for chapter position `t` onto the stage. */
export function apply(stage: Stage, t: number) {
  let i = keys.findIndex((k) => k.at > t) - 1
  if (i === -2) i = keys.length - 2
  const a = keys[Math.max(0, i)]
  const b = keys[Math.max(0, i) + 1]
  const raw = Math.min(1, Math.max(0, (t - a.at) / (b.at - a.at)))
  // Pass-through keys keep some pace so the camera does not stop at the door.
  const passing = !Number.isInteger(a.at) && !Number.isInteger(b.at) ? 1 : 0
  const k = passing ? raw : smooth(raw)
  for (const name of Object.keys(b.pose) as (keyof Stage)[]) {
    const from = a.pose[name] ?? b.pose[name]!
    stage[name] = from + (b.pose[name]! - from) * k
  }
}

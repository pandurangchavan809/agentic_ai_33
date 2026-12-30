import type { Pose, Stage } from '../stage'

/**
 * The film: one endless loop, measured in seconds.
 * `hold` is how long the words stay up. `travel` is the camera move to the next scene.
 * Change these two numbers to make a scene slower or faster; everything else follows.
 */
export const scenes = [
  { id: 'start', label: 'VShows', hold: 11, travel: 6 },
  { id: 'why', label: 'Why', hold: 13, travel: 7 },
  { id: 'what', label: 'What', hold: 18, travel: 6.5 },
  { id: 'how', label: 'How', hold: 22, travel: 6 },
  { id: 'next', label: 'Phase 2', hold: 17, travel: 6 },
  { id: 'team', label: 'Team', hold: 18, travel: 7 },
] as const

const starts: number[] = []
let sum = 0
for (const s of scenes) {
  starts.push(sum)
  sum += s.hold + s.travel
}
/** Length of one loop in seconds. */
export const LENGTH = sum
export const startOf = (i: number) => starts[i]
export const wrap = (clock: number) => ((clock % LENGTH) + LENGTH) % LENGTH

/** Where the film is: the scene, how far through its hold, and whether its words are up. */
export function locate(clock: number) {
  let i = scenes.length - 1
  while (starts[i] > clock) i--
  const { hold, travel } = scenes[i]
  const local = clock - starts[i]
  const move = Math.max(0, (local - hold) / travel)
  // The next words begin to appear just before the camera has settled.
  const arriving = i < scenes.length - 1 && local > hold + travel - 0.9
  return { scene: i, progress: Math.min(1, local / hold), move, words: local < hold ? i : arriving ? i + 1 : -1 }
}

const base: Pose = { fov: 34, sx: 0, sy: 0, cut: 3, xray: 0, door: 0, wheel: 0, headlights: 0, streams: 0.6, speed: 0.4, light: 1, screens: 1, ambient: 0.35 }
type Key = { at: number; pose: Pose }
/** The camera keeps gliding from `from` to `to` while the words are up. */
const hold = (i: number, shared: Pose, from: Pose, to: Pose): Key[] => [
  { at: starts[i], pose: { ...base, ...shared, ...from } },
  { at: starts[i] + scenes[i].hold, pose: { ...base, ...shared, ...to } },
]
const via = (i: number, share: number, pose: Pose): Key => ({ at: starts[i] + scenes[i].hold + scenes[i].travel * share, pose: { ...base, ...pose } })

const cabin = { cx: 0, cy: 0.95, cz: 0.36, lx: 0, ly: 0.8, lz: 1.2, sx: -0.16, wheel: 1, streams: 0, speed: 0.6, ambient: 1, light: 0.55 }
const doorway = { cx: 1.5, cy: 1.02, cz: 0.35, lx: 0, ly: 0.82, lz: 0.9, fov: 46, door: 1, streams: 0, ambient: 1, wheel: 0.6 }
const sill = { ...doorway, cx: 0.7, cy: 0.98, fov: 50, wheel: 0.9 }

const keys: Key[] = [
  ...hold(0, { lx: 0, ly: 0.75, lz: 0.3, sy: -0.1, streams: 1, speed: 0.25, headlights: 0.7 }, { cx: -8.3, cy: 1.4, cz: 1.4, fov: 36 }, { cx: -6.9, cy: 1.12, cz: -0.8, fov: 33 }),
  via(0, 0.5, { cx: -2.4, cy: 1.3, cz: -7.5, lx: 0, ly: 0.72, lz: 0.2, sx: -0.08, streams: 0.9, speed: 0.8 }),
  ...hold(1, { lx: 0, ly: 0.7, lz: 0.2, sx: -0.2, streams: 0.8, speed: 1.1 }, { cx: 3, cy: 0.95, cz: -7, fov: 37 }, { cx: 4.8, cy: 1.15, cz: -5.5, fov: 32.5 }),
  via(1, 0.4, { cx: 4.4, cy: 1.15, cz: 0.6, lx: 0, ly: 0.8, lz: 0.6, fov: 38, door: 0.8, streams: 0.3, ambient: 1, speed: 0.5 }),
  via(1, 0.68, doorway),
  via(1, 0.82, sill),
  ...hold(2, cabin, { fov: 56, cx: 0.07, cy: 0.97, cz: 0.3 }, { fov: 47, cx: -0.05, cy: 0.93, cz: 0.4 }),
  via(2, 0.18, sill),
  via(2, 0.34, doorway),
  via(2, 0.64, { cx: 4.6, cy: 2.2, cz: 0, lx: 0, ly: 0.8, lz: 0.6, fov: 38, door: 0.5, streams: 0.3 }),
  ...hold(3, { lx: 0, ly: 0.2, lz: 0.7, sx: -0.2, headlights: 1, streams: 0.45, speed: 0.8 }, { cx: 5.3, cy: 5, cz: -3.9, fov: 33.5 }, { cx: 3.5, cy: 5.5, cz: -5.5, fov: 37 }),
  ...hold(4, { lx: 0, ly: 0.55, lz: 0.4, sx: -0.19, cut: -3, xray: 1, streams: 0, speed: 0.4 }, { cx: -4.5, cy: 3.7, cz: -5.4, fov: 37 }, { cx: -5.6, cy: 3.2, cz: -4.2, fov: 34 }),
  ...hold(5, { lx: 0, ly: 2.7, lz: 0, streams: 0.3, speed: 0.5, headlights: 0.6 }, { cx: -13.2, cy: 1.85, cz: -1.6 }, { cx: -12.2, cy: 1.7, cz: 0.8 }),
]

/**
 * One smooth curve through every key, joined end to start. Unlike easing between keys, the camera
 * does not stop at them, and it never swings past a key, so it cannot drift through the bodywork.
 */
const names = Object.keys(keys[0].pose) as (keyof Stage)[]
const N = keys.length
const span = (k: number) => (k === N - 1 ? LENGTH - keys[k].at : keys[k + 1].at - keys[k].at)
const curves = names.map((name) => {
  const value = keys.map((k) => k.pose[name]!)
  const slope = value.map((v, k) => (value[(k + 1) % N] - v) / span(k))
  const tangent = value.map((_, k) => {
    const p = (k + N - 1) % N
    const [a, b, h0, h1] = [slope[p], slope[k], span(p), span(k)]
    return a * b <= 0 ? 0 : (3 * (h0 + h1)) / ((2 * h1 + h0) / a + (h1 + 2 * h0) / b)
  })
  return { name, value, tangent }
})

const smooth = (x: number) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c) }
const between = (x: number, from: number, to: number) => smooth((x - from) / (to - from))

/** Writes camera, car and light for `clock` seconds into the loop. `alive` always runs, even when paused. */
export function apply(stage: Stage, clock: number, alive: number) {
  let k = N - 1
  while (keys[k].at > clock) k--
  const h = span(k)
  const x = (clock - keys[k].at) / h
  const n = (k + 1) % N
  for (const { name, value, tangent } of curves)
    // A value that does not change stays exact: the car's screens redraw whenever theirs differs at all.
    stage[name] = value[k] === value[n] ? value[k] :
      (1 + 2 * x) * (1 - x) ** 2 * value[k] + x * (1 - x) ** 2 * h * tangent[k] + x * x * (3 - 2 * x) * value[n] + x * x * (x - 1) * h * tangent[n]

  // A camera operator's breath: slight, slow and never quite repeating.
  const reach = Math.min(1, Math.max(0.14, (Math.hypot(stage.cx, stage.cz) - 0.6) / 6))
  stage.cx += reach * (0.07 * Math.sin(alive * 0.41) + 0.04 * Math.sin(alive * 0.67 + 1))
  stage.cy += reach * (0.045 * Math.sin(alive * 0.53 + 2) + 0.02 * Math.sin(alive * 0.89))

  stage.fov += 0.45 * Math.sin(alive * 0.47) + 0.2 * Math.sin(alive * 0.83 + 1)

  // Light builds the car at the start of the loop, and takes it back at the end.
  const last = scenes[scenes.length - 1]
  const out = (clock - starts[scenes.length - 1] - last.hold) / last.travel
  stage.form = out > 0 ? 1 - between(out, 0.4, 1) : between(clock, 0.5, 5.2)
  stage.build = out > 0 ? 3 - 6 * between(out, 0.08, 0.6) : -3 + 6 * between(clock, 2.7, 5.8)
  stage.points = out > 0 ? between(out, 0, 0.25) : 1 - between(clock, 4.6, 6.6)

  const { move } = locate(clock)
  stage.boost = 0.7 * Math.sin(Math.PI * Math.min(1, move)) ** 2
}

/**
 * The one mutable object a page writes to and the 3D scene reads every frame.
 * It is deliberately not React state: it changes sixty times a second.
 */
export const stage = {
  // camera
  cx: -7.4, cy: 1.25, cz: 0.3,
  lx: 0, ly: 1.0, lz: 0.3,
  fov: 34,
  /** Slides the picture sideways or up, as a fraction of the screen, to make room for text. */
  sx: 0, sy: 0,
  // car
  /** Particles: 0 is loose waves, 1 is the finished car. */
  form: 0,
  points: 1,
  /** Bodywork is painted behind this z and see-through ahead of it. The car spans -2 to 2.5. */
  build: -3,
  cut: 3,
  xray: 0,
  door: 0,
  wheel: 0,
  headlights: 0,
  // world
  streams: 1,
  speed: 0.25,
  boost: 0,
  light: 1,
  // cockpit
  screens: 0,
  /** Launch page: 0 is outside the car, 1 is in the seat. */
  cabin: 0,
  ambient: 0.35,
  // celebration
  word: 0,
  party: -1,
}
export type Stage = typeof stage
export type Pose = Partial<Stage>

/** Things that are not numbers. */
export const live = {
  screen: 'modules' as 'modules' | 'launch',
  module: 0,
  /** The DOM panel that sits exactly on the car's centre display. */
  panel: null as HTMLElement | null,
  /** Labels pinned to a point on the car: element and position. */
  tags: [] as { el: HTMLElement; at: readonly [number, number, number] }[],
  ready: false,
  onReady: new Set<() => void>(),
}
if (import.meta.env.DEV) Object.assign(window, { stage, live })

export function whenReady(fn: () => void) {
  if (live.ready) {
    fn()
    return () => {}
  }
  live.onReady.add(fn)
  return () => void live.onReady.delete(fn)
}

export const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Centre display: position, size and tilt. The launch camera parks right in front of it. */
export const DISPLAY = { y: 0.735, z: 1.06, w: 0.56, h: 0.336, tilt: 0.2 }

export function displayPose(distance: number): Pose {
  return {
    cx: 0,
    cy: DISPLAY.y + Math.sin(DISPLAY.tilt) * distance,
    cz: DISPLAY.z - Math.cos(DISPLAY.tilt) * distance,
    lx: 0,
    ly: DISPLAY.y,
    lz: DISPLAY.z,
  }
}

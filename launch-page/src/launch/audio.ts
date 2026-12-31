import { stage } from '../stage'

/**
 * All sound on the launch page, made in code with the Web Audio API: no audio files and nothing to license.
 * Launch.tsx calls the cues below from the same timelines that move the picture.
 *
 * Browsers keep a page silent until the first click, tap or key. Cues that come due before that are skipped,
 * never saved up, so sound always joins in at the right place.
 */
type Shape = { at?: number; dur: number; gain: number; attack?: number; from: number; to?: number; pan?: number; wet?: number }

let ctx: AudioContext | null = null
let out: GainNode
let room: GainNode
let hiss: AudioBuffer
let bed: ReturnType<typeof makeBed>
let timer = 0
let muted = false

const LEVEL = 0.85
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

function buffer(c: AudioContext, seconds: number, channels: number, fill: (t: number) => number) {
  const b = c.createBuffer(channels, seconds * c.sampleRate, c.sampleRate)
  for (let ch = 0; ch < channels; ch++) {
    const d = b.getChannelData(ch)
    for (let i = 0; i < d.length; i++) d[i] = fill(i / c.sampleRate)
  }
  return b
}

/** Volume envelope, stereo position and a share of room echo for one sound. */
function voice(c: AudioContext, s: Shape) {
  const t = c.currentTime + (s.at ?? 0)
  const g = c.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(s.gain, t + (s.attack ?? 0.004))
  g.gain.exponentialRampToValueAtTime(0.0001, t + s.dur)
  const pan = c.createStereoPanner()
  pan.pan.value = s.pan ?? 0
  g.connect(pan).connect(out)
  if (s.wet) {
    const send = c.createGain()
    send.gain.value = s.wet
    pan.connect(send).connect(room)
  }
  return { t, g }
}
function tone(s: Shape & { type?: OscillatorType }) {
  const { t, g } = voice(ctx!, s)
  const o = ctx!.createOscillator()
  o.type = s.type ?? 'sine'
  o.frequency.setValueAtTime(s.from, t)
  if (s.to) o.frequency.exponentialRampToValueAtTime(s.to, t + s.dur)
  o.connect(g)
  o.start(t)
  o.stop(t + s.dur + 0.05)
}
function air(s: Shape & { type?: BiquadFilterType; q?: number; }) {
  const { t, g } = voice(ctx!, s)
  const n = ctx!.createBufferSource()
  n.buffer = hiss
  n.loop = true
  const f = ctx!.createBiquadFilter()
  f.type = s.type ?? 'lowpass'
  f.Q.value = s.q ?? 0.7
  f.frequency.setValueAtTime(s.from, t)
  if (s.to) f.frequency.exponentialRampToValueAtTime(s.to, t + s.dur)
  n.connect(f).connect(g)
  n.start(t, Math.random() * 2)
  n.stop(t + s.dur + 0.05)
}
/** A glassy bell: a note with two quiet overtones. */
function bell(midi: number, at: number, gain: number, dur = 1.8, pan = 0) {
  tone({ at, from: hz(midi), dur, gain, pan, wet: 0.5 })
  tone({ at, from: hz(midi) * 2.001, dur: dur * 0.6, gain: gain * 0.35, pan, wet: 0.5 })
  tone({ at, from: hz(midi) * 3.01, dur: dur * 0.25, gain: gain * 0.16, pan })
}

/** What never stops: a warm chord, the electric motor and the wind. */
function makeBed(c: AudioContext) {
  const chord = c.createBiquadFilter()
  chord.type = 'lowpass'
  chord.frequency.value = 260
  const chordLevel = c.createGain()
  chordLevel.gain.value = 0
  chord.connect(chordLevel).connect(out)
  const send = c.createGain()
  send.gain.value = 0.5
  chordLevel.connect(send).connect(room)
  const strings = [0, 1, 2, 3, 4].map((i) =>
    [-5, 5].map((detune) => {
      const o = c.createOscillator()
      o.type = 'sawtooth'
      o.detune.value = detune
      o.frequency.value = hz([38, 45, 50, 53, 57][i])
      const g = c.createGain()
      g.gain.value = 0.11
      const pan = c.createStereoPanner()
      pan.pan.value = i ? Math.sign(detune) * 0.5 : 0
      o.connect(g).connect(pan).connect(chord)
      o.start()
      return o
    }),
  )
  const cabin = c.createBiquadFilter() // closes when we are inside the car
  cabin.type = 'lowpass'
  cabin.connect(out)
  const wind = c.createBufferSource()
  wind.buffer = hiss
  wind.loop = true
  const windTone = c.createBiquadFilter()
  windTone.type = 'bandpass'
  windTone.Q.value = 0.5
  const windLevel = c.createGain()
  windLevel.gain.value = 0
  wind.connect(windTone).connect(windLevel).connect(cabin)
  wind.start()
  const motorLevel = c.createGain()
  motorLevel.gain.value = 0
  motorLevel.connect(cabin)
  const motor = [1, 1.5, 4.02].map((ratio, i) => {
    const o = c.createOscillator()
    o.type = i === 2 ? 'sine' : 'triangle'
    const g = c.createGain()
    g.gain.value = [0.6, 0.3, 0.09][i]
    o.connect(g).connect(motorLevel)
    o.start()
    return { o, ratio }
  })
  return { chord, chordLevel, strings, cabin, windTone, windLevel, motorLevel, motor }
}
/** The motor and the wind follow the speed of the picture. */
function follow() {
  if (ctx?.state !== 'running') return
  const t = ctx.currentTime
  const party = stage.party >= 0
  const inside = !party && Math.hypot(stage.cx, stage.cy - 0.9, stage.cz) < 1.7
  const v = stage.speed
  bed.cabin.frequency.setTargetAtTime(party ? 1500 : inside ? 320 : 5000, t, 0.25)
  bed.windTone.frequency.setTargetAtTime(280 + v * 420, t, 0.15)
  bed.windLevel.gain.setTargetAtTime(v * (party ? 0.012 : 0.12), t, 0.15)
  bed.motorLevel.gain.setTargetAtTime(Math.min(1, v * 1.4) * (party ? 0.05 : 0.1), t, 0.15)
  for (const m of bed.motor) m.o.frequency.setTargetAtTime((46 + v * 62) * m.ratio, t, 0.12)
}
function chord(notes: number[], level: number, bright: number, glide: number) {
  const t = ctx!.currentTime
  notes.forEach((n, i) => bed.strings[i].forEach((o) => o.frequency.setTargetAtTime(hz(n), t, 0.04)))
  bed.chordLevel.gain.setTargetAtTime(level, t, glide)
  bed.chord.frequency.setTargetAtTime(bright, t, glide)
}

const wake = () => void ctx?.resume()
const hidden = () => void (document.hidden ? ctx?.suspend() : ctx?.resume())
const keys = (e: KeyboardEvent) => {
  wake()
  if (!ctx || e.repeat || e.key.toLowerCase() !== 'm') return
  muted = !muted
  out.gain.setTargetAtTime(muted ? 0 : LEVEL, ctx.currentTime, 0.05)
}
const gestures = ['pointerdown', 'pointerup', 'click'] as const

export function startAudio() {
  if (!window.AudioContext) return
  const c = (ctx = new AudioContext())
  muted = false
  out = c.createGain()
  out.gain.value = LEVEL
  const limit = c.createDynamicsCompressor()
  limit.threshold.value = -14
  limit.knee.value = 10
  limit.ratio.value = 8
  limit.attack.value = 0.003
  limit.release.value = 0.22
  out.connect(limit).connect(c.destination)
  hiss = buffer(c, 4, 1, () => Math.random() * 2 - 1)
  const hall = c.createConvolver()
  hall.buffer = buffer(c, 2.8, 2, (t) => (Math.random() * 2 - 1) * Math.exp(-t * 2.4))
  room = c.createGain()
  room.connect(hall).connect(out)
  bed = makeBed(c)
  timer = window.setInterval(follow, 60)
  for (const g of gestures) window.addEventListener(g, wake)
  window.addEventListener('keydown', keys)
  document.addEventListener('visibilitychange', hidden)
  wake()
}
export function stopAudio() {
  clearInterval(timer)
  for (const g of gestures) window.removeEventListener(g, wake)
  window.removeEventListener('keydown', keys)
  document.removeEventListener('visibilitychange', hidden)
  void ctx?.close()
  ctx = null
}

/** Plays a cue now. The click on Launch may itself be what allows sound: that takes a moment, passed on as `late`. */
function cue(play: (late: number) => void, patience = 0.55) {
  return () => {
    const c = ctx
    if (!c) return
    if (c.state === 'running') return play(0)
    const asked = performance.now()
    void c.resume().then(() => {
      const late = (performance.now() - asked) / 1000
      if (c === ctx && late < patience) play(late)
    }, () => {})
  }
}

const fall = [[50, 57, 62, 66, 69], [49, 57, 61, 64, 69], [47, 54, 59, 62, 66], [43, 55, 59, 62, 67]] // D, A, Bm, G
let rounds = 0

export const sound = {
  /** The first click, on the black Visteon screen: a soft glass note as the logo starts to move. */
  open: cue(() => {
    bell(69, 0, 0.11, 2.6, -0.15)
    bell(76, 0.12, 0.08, 2.8, 0.15)
    air({ at: 0.2, from: 350, to: 2600, type: 'bandpass', dur: 1.4, attack: 0.8, gain: 0.07, wet: 0.5 })
  }, 1.2),
  /** Black screen: a deep, quiet chord rises. */
  dark: cue(() => {
    chord([38, 45, 50, 53, 57], 0.16, 300, 0.9)
    tone({ from: 55, to: 36, dur: 2.6, gain: 0.35, attack: 0.25, wet: 0.2 })
  }),
  /** One blink of the headlights. */
  lamp: cue(() => {
    air({ from: 2600, type: 'bandpass', q: 1.2, dur: 0.05, gain: 0.5, wet: 0.25 })
    tone({ from: 190, to: 70, dur: 0.16, gain: 0.4, wet: 0.25 })
    tone({ from: 1480, dur: 0.22, gain: 0.05, wet: 0.5 })
  }),
  /** The lights stay on and the car wakes up. */
  awake: cue(() => {
    chord([38, 45, 53, 57, 62], 0.24, 900, 0.8)
    air({ from: 300, to: 5200, type: 'bandpass', dur: 1.6, attack: 0.9, gain: 0.2, wet: 0.4 })
    tone({ from: 110, to: 440, dur: 1.5, attack: 0.8, gain: 0.07, wet: 0.5 })
    bell(74, 0.55, 0.09, 2.4, -0.3)
    bell(81, 0.75, 0.07, 2.4, 0.3)
  }),
  /** The camera sweeps round the car. */
  pass: cue(() => {
    air({ from: 240, to: 1500, type: 'bandpass', dur: 1.9, attack: 1.3, gain: 0.34, pan: -0.4, wet: 0.25 })
  }),
  doorOpen: cue(() => {
    air({ from: 1700, type: 'bandpass', q: 2, dur: 0.05, gain: 0.45 })
    tone({ from: 120, to: 62, dur: 0.14, gain: 0.4 })
    air({ at: 0.06, from: 420, to: 1300, type: 'bandpass', dur: 1.1, attack: 0.45, gain: 0.12, wet: 0.2 })
  }),
  /** In through the door. */
  enter: cue(() => {
    chord([34, 46, 50, 57, 62], 0.2, 520, 0.7)
    air({ from: 300, to: 2400, type: 'bandpass', dur: 1.8, attack: 1.5, gain: 0.4, wet: 0.2 })
    tone({ from: 48, to: 90, dur: 1.7, attack: 1.4, gain: 0.3 })
  }),
  /** Displays switch on, the door swings shut and the cabin lights blink. */
  screens: cue(() => {
    ;[62, 69, 74, 78, 81].forEach((n, i) => bell(n, 0.1 + i * 0.13, 0.08, 1.6, (i - 2) * 0.25))
    air({ from: 900, to: 7000, type: 'bandpass', dur: 0.8, attack: 0.5, gain: 0.06, wet: 0.4 })
    // soft, heavy thud as the door meets the body
    tone({ at: 1.25, from: 105, to: 42, dur: 0.3, gain: 0.75 })
    air({ at: 1.25, from: 700, to: 140, dur: 0.16, gain: 0.5 })
  }),
  /** The Launch button is ready. */
  ready: cue(() => {
    chord([43, 50, 55, 59, 66], 0.13, 620, 0.9)
    bell(74, 0, 0.12, 2)
    bell(81, 0.16, 0.12, 2.6)
  }),
  /** The press: a solid click, then everything rises into the flash at 0.5 to 0.72 seconds. */
  press: cue((late) => {
    rounds = 0
    const rise = Math.max(0.2, 0.72 - late)
    air({ from: 3200, type: 'bandpass', q: 1.5, dur: 0.03, gain: 0.9 })
    tone({ from: 230, to: 52, dur: 0.2, gain: 0.9 })
    air({ at: 0.09, from: 2100, type: 'bandpass', q: 2, dur: 0.025, gain: 0.35 })
    air({ at: 0.04, from: 260, to: 7500, type: 'bandpass', dur: rise, attack: rise - 0.08, gain: 0.55, wet: 0.2 })
    tone({ at: 0.04, from: 73, to: 587, type: 'sawtooth', dur: rise, attack: rise - 0.1, gain: 0.13, wet: 0.2 })
  }),
  /** The flash: one big hit, then the logo gathers note by note and lands on a full chord. */
  reveal: cue(() => {
    chord(fall[0], 0.36, 2600, 0.12)
    tone({ from: 120, to: 30, dur: 2.4, gain: 1.1, wet: 0.15 })
    air({ from: 1400, to: 90, dur: 1.4, attack: 0.02, gain: 0.3, wet: 0.5 })
    // the car pulls away: its motor sweeps up and settles into the drive
    for (const [ratio, gain] of [[1, 0.26], [1.5, 0.13], [3, 0.05]]) {
      tone({ at: 0.1, from: 62 * ratio, to: 215 * ratio, type: 'triangle', dur: 2.3, attack: 1.1, gain, pan: 0.15, wet: 0.2 })
    }
    for (const n of [50, 57, 62, 66, 69]) tone({ from: hz(n), type: 'triangle', dur: 2.2, gain: 0.13, wet: 0.5 })
    ;[62, 66, 69, 74, 78, 81, 86, 90].forEach((n, i) => bell(n, 0.3 + i * 0.2, 0.075 + i * 0.006, 1.7, i % 2 ? 0.4 : -0.4))
    air({ at: 1.2, from: 1200, to: 9000, type: 'bandpass', dur: 0.95, attack: 0.85, gain: 0.14, wet: 0.4 })
    tone({ at: 2.12, from: 98, to: 36, dur: 1.4, gain: 0.7, wet: 0.2 })
    for (const n of [50, 57, 62, 66, 69, 74]) tone({ at: 2.12, from: hz(n), type: 'triangle', dur: 3, gain: 0.12, attack: 0.02, wet: 0.6 })
    bell(86, 2.12, 0.14, 3.4)
    bell(93, 2.2, 0.07, 3.4, 0.3)
  }),
  /**
   * One six-second round of the finale: a warm chord, light bells and a few soft, distant fireworks. They follow
   * bursts of `Fireworks` in Particles.tsx (same moment, same side), a different few each round so nothing repeats.
   */
  round: cue(() => {
    const calmer = rounds === 0 ? 1 : rounds < 3 ? 0.6 : 0.3
    const picks = [[3, 7, 12, 16], [2, 9, 15], [5, 13], [1, 10], [8, 17], [4, 11]][rounds < 3 ? rounds : 3 + (rounds % 3)]
    for (const b of picks) {
      const at = 0.35 + (b / 18) * 3.7
      const pan = (b % 2 ? 1 : -1) * (0.25 + Math.random() * 0.4)
      tone({ at, from: 88 + Math.random() * 24, to: 40, dur: 0.9, attack: 0.025, gain: 0.3 * calmer, pan: pan * 0.5, wet: 0.5 })
      air({ at, from: 700, to: 120, dur: 0.8, attack: 0.03, gain: 0.16 * calmer, pan, wet: 0.7 })
      // the sparks: a soft shimmer that falls away
      air({ at: at + 0.1, from: 7500, to: 3200, type: 'bandpass', q: 0.9, dur: 1.7, attack: 0.18, gain: 0.05 * calmer, pan, wet: 0.7 })
    }
    // two chords a round, with a light run of bells over them
    const first = (rounds % 2) * 2
    if (rounds) chord(fall[first], rounds < 3 ? 0.24 : 0.1, rounds < 3 ? 1700 : 1100, 0.5)
    const now = rounds
    window.setTimeout(cue(() => {
      if (now === rounds - 1) chord(fall[first + 1], now < 3 ? 0.24 : 0.1, now < 3 ? 1700 : 1100, 0.5)
    }), 3000)
    if (rounds) {
      for (let i = 0; i < 16; i++) {
        const notes = fall[first + (i > 7 ? 1 : 0)]
        bell(notes[[1, 2, 3, 4, 3, 2, 4, 3][i % 8]] + 12, i * 0.375, rounds < 3 ? 0.04 : 0.026, 1.3, i % 2 ? 0.45 : -0.45)
      }
    }
    rounds++
  }),
}

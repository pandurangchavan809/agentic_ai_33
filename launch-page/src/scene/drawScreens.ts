import { modules } from '../content'

type G = CanvasRenderingContext2D
const font = (px: number, weight = 400) => `${weight} ${px}px "Inter Variable", sans-serif`
const SKY = '#5cc8ff'
const ICE = '#dfe9ff'
const MUTE = '#7f8db4'

function text(g: G, s: string, x: number, y: number, px: number, color = ICE, weight = 400, align: CanvasTextAlign = 'center') {
  g.font = font(px, weight)
  g.fillStyle = color
  g.textAlign = align
  g.textBaseline = 'middle'
  g.fillText(s, x, y)
}

function dial(g: G, x: number, y: number, r: number, value: number, label: string, unit: string, color: string) {
  const a0 = Math.PI * 0.75
  const a1 = Math.PI * 2.25
  g.lineCap = 'round'
  for (let i = 0; i <= 40; i++) {
    const a = a0 + ((a1 - a0) * i) / 40
    const long = i % 5 === 0
    g.strokeStyle = i / 40 <= value ? '#ffffff' : '#37436b'
    g.lineWidth = long ? 3 : 1.5
    g.beginPath()
    g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r)
    g.lineTo(x + Math.cos(a) * (r - (long ? 14 : 8)), y + Math.sin(a) * (r - (long ? 14 : 8)))
    g.stroke()
  }
  g.lineWidth = 7
  g.strokeStyle = '#18203c'
  g.beginPath()
  g.arc(x, y, r - 24, a0, a1)
  g.stroke()
  g.strokeStyle = color
  g.beginPath()
  g.arc(x, y, r - 24, a0, a0 + (a1 - a0) * Math.max(0.001, value))
  g.stroke()
  text(g, label, x, y - 4, r * 0.62, '#ffffff', 300)
  text(g, unit, x, y + r * 0.42, 18, MUTE)
}

/** Dashboard-wide strip: dials, driver assistance view, route and app row. 2720 x 272. */
export function drawPanorama(g: G, t: number, boot: number, speed: number) {
  const [W, H] = [2720, 272]
  g.globalAlpha = 1
  const bg = g.createLinearGradient(0, 0, W, 0)
  bg.addColorStop(0, '#0a0f33')
  bg.addColorStop(0.3, '#141d5c')
  bg.addColorStop(0.7, '#1a1f6b')
  bg.addColorStop(1, '#0a0f33')
  g.fillStyle = bg
  g.fillRect(0, 0, W, H)
  if (boot < 1) {
    // boot: a line of light opens into the picture
    g.fillStyle = '#02030a'
    g.fillRect(0, 0, W, H)
    const w = W * Math.min(1, boot * 1.6)
    g.fillStyle = SKY
    g.fillRect((W - w) / 2, H / 2 - 2, w, 4)
    if (boot < 0.55) return
    g.save()
    g.beginPath()
    const h = H * ((boot - 0.55) / 0.45)
    g.rect(0, (H - h) / 2, W, h)
    g.clip()
    g.fillStyle = bg
    g.fillRect(0, 0, W, H)
  }
  const sweep = boot < 1 ? Math.sin(((boot - 0.55) / 0.45) * Math.PI) : 0
  const v = Math.max(sweep, Math.min(1, 0.36 + speed * 0.2 + Math.sin(t * 0.7) * 0.02))
  dial(g, 200, 140, 116, Math.max(sweep, 0.5 + Math.sin(t * 0.9) * 0.03), (5.2 + Math.sin(t * 0.9) * 0.2).toFixed(1), 'kWh/100km', '#8f7dff')
  dial(g, 850, 140, 116, v, String(Math.round(v * 220)), 'km/h', SKY)

  // driver assistance: our lane, the car ahead
  const cx = 525
  g.lineWidth = 4
  for (const s of [-1, 1]) {
    const lane = g.createLinearGradient(0, 40, 0, 240)
    lane.addColorStop(0, 'rgba(90,167,255,0)')
    lane.addColorStop(1, 'rgba(90,167,255,1)')
    g.strokeStyle = lane
    g.beginPath()
    g.moveTo(cx + s * 24, 52)
    g.lineTo(cx + s * 128, 244)
    g.stroke()
  }
  for (let i = 0; i < 6; i++) {
    const p = (i / 6 + ((t * 0.6) % 1) / 6) ** 1.6
    g.fillStyle = `rgba(255,255,255,${p * 0.5})`
    g.fillRect(cx - 40 - p * 60, 60 + p * 180, 80 + p * 120, 1 + p * 2)
  }
  const car = (x: number, y: number, k: number, body: string) => {
    g.fillStyle = body
    g.beginPath()
    g.roundRect(x - 34 * k, y - 16 * k, 68 * k, 34 * k, 9 * k)
    g.fill()
    g.beginPath()
    g.roundRect(x - 24 * k, y - 36 * k, 48 * k, 28 * k, 10 * k)
    g.fill()
    g.fillStyle = '#ff3048'
    g.fillRect(x - 30 * k, y - 6 * k, 16 * k, 5 * k)
    g.fillRect(x + 14 * k, y - 6 * k, 16 * k, 5 * k)
  }
  car(cx + Math.sin(t * 0.5) * 5, 92, 0.55, '#8ea2cf')
  car(cx, 214, 1, '#e8eefc')

  // route
  const pts = [[1090, 206], [1190, 214], [1260, 170], [1370, 178], [1440, 112], [1560, 104], [1650, 66]]
  g.lineJoin = 'round'
  g.strokeStyle = '#1b2748'
  g.lineWidth = 2
  for (let i = 0; i < 7; i++) {
    g.beginPath()
    g.moveTo(1050 + i * 100, 20)
    g.lineTo(1000 + i * 110, 252)
    g.stroke()
  }
  const path = () => {
    g.beginPath()
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
  }
  g.strokeStyle = '#2b3a68'
  g.lineWidth = 12
  path()
  g.stroke()
  g.strokeStyle = SKY
  g.lineWidth = 6
  g.setLineDash([620, 800])
  g.lineDashOffset = 620 - ((t * 0.12) % 1) * 720
  path()
  g.stroke()
  g.setLineDash([])

  // app row; the last two stay in view beside the Launch screen
  ;['Calendar', 'Requests', 'Product Map', 'Action Items'].forEach((name, i) => {
    const x = 1850 + i * 172
    g.fillStyle = i === Math.floor(t / 2) % 4 ? 'rgba(92,200,255,.24)' : 'rgba(255,255,255,.05)'
    g.beginPath()
    g.roundRect(x - 72, 52, 144, 164, 22)
    g.fill()
    icon(g, modules.indexOf(name), x, name.includes(' ') ? 104 : 114, 26, i === Math.floor(t / 2) % 4 ? '#9be0ff' : ICE)
    // Two words take two lines, so the Launch screen does not cut into them.
    const words = name.split(' ')
    words.forEach((w, k) => text(g, w, x, 184 + (k - (words.length - 1) / 2) * 26, 22, ICE))
  })
  text(g, new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), 2610, 140, 40, '#ffffff', 300)
  if (boot < 1) g.restore()
}

export function icon(g: G, i: number, x: number, y: number, r: number, color: string) {
  g.save()
  g.translate(x, y)
  g.scale(r / 12, r / 12)
  g.strokeStyle = color
  g.lineWidth = 1.7
  g.lineCap = g.lineJoin = 'round'
  g.stroke(new Path2D(ICONS[i % ICONS.length]))
  g.restore()
}
/** Line icons on a 24 unit grid centred on 0,0, in the order of `modules`. */
export const ICONS = [
  'M-9 -7h18v16h-18zM-9 -2h18M-4 -10v5M4 -10v5M-5 3h3M2 3h3',
  'M-7 -10h9l5 5v15h-14zM2 -10v5h5M-3 1h6M-3 5h6',
  'M-10 -7h20v12h-20zM-4 9h8M0 5v4M-5 -1l3 -2 3 3 4 -4',
  'M-11 -6h12v11h-12zM1 -2h5l4 4v3h-9M-6 5a2.2 2.2 0 1 0 .1 0M6 5a2.2 2.2 0 1 0 .1 0',
  'M-9 -6l2 2 3 -4M-9 1l2 2 3 -4M-9 8l2 2 3 -4M0 -5h9M0 2h9M0 9h9',
  'M0 10c-5 -6 -7 -8 -7 -12a7 7 0 0 1 14 0c0 4 -2 6 -7 12zM0 -5a3 3 0 1 0 .1 0',
  'M-4 -8a3.5 3.5 0 1 0 .1 0M-10 8c0 -5 3 -7 6 -7s6 2 6 7M5 -6a3 3 0 1 1 -1 5.500M6 2c3 0 4 2 4 6',
  'M-10 -8h20v13h-11l-5 5v-5h-4zM-5 -3h10M-5 1h6',
]

/** Centre display, module view. 1200 x 720. */
export function drawModules(g: G, boot: number, active: number, plain: boolean) {
  const [W, H] = [1200, 720]
  const bg = g.createLinearGradient(0, 0, W, H)
  bg.addColorStop(0, '#1d2a7a')
  bg.addColorStop(1, '#0d1440')
  g.globalAlpha = 1
  g.fillStyle = '#02030a'
  g.fillRect(0, 0, W, H)
  g.globalAlpha = Math.max(0, Math.min(1, boot * 2 - 1))
  g.fillStyle = bg
  g.fillRect(0, 0, W, H)
  const glow = g.createRadialGradient(W * 0.5, H * 1.05, 0, W * 0.5, H * 1.05, 700)
  glow.addColorStop(0, 'rgba(120,96,255,0.36)')
  glow.addColorStop(1, 'rgba(120,96,255,0)')
  g.fillStyle = glow
  g.fillRect(0, 0, W, H)
  if (plain) return void (g.globalAlpha = 1)
  text(g, 'VShows', 56, 66, 50, '#ffffff', 600, 'left')
  text(g, new Date().toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }), W - 56, 66, 28, MUTE, 400, 'right')
  modules.forEach((m, i) => {
    const x = 56 + (i % 4) * 276
    const y = 134 + Math.floor(i / 4) * 276
    const on = i === active
    g.fillStyle = on ? '#2f7de6' : 'rgba(255,255,255,.075)'
    g.beginPath()
    g.roundRect(x, y, 260, 256, 30)
    g.fill()
    icon(g, i, x + 62, y + 72, 32, on ? '#fff' : '#b9c8f0')
    const words = m.length > 14 ? m.split(' & ').map((w, k) => (k ? w : `${w} &`)) : [m]
    words.forEach((w, k) => text(g, w, x + 28, y + 214 - (words.length - 1 - k) * 32, 28, '#ffffff', 500, 'left'))
  })
  g.globalAlpha = 1
}

import {
  at,
  outer,
  inner,
  eyes,
  oval,
  details,
  clock,
  indexAt,
  type Face,
  type Frame,
  type Reading,
} from './analysis.ts'
import { trace, type Mode } from './vision.ts'
import type { Source, Media } from './media.ts'

type C = CanvasRenderingContext2D
type Box = { x: number; y: number; w: number; h: number }
export type Layers = {
  points: boolean
  lips: boolean
  scan: boolean
  all: boolean
  zoom: number
  gaze: Mode
  period: number
}
export const mint = '#65ffb0'
const blue = '#69c9ff'
const panel = '#101819'
const mono = '"IBM Plex Mono",monospace'
const sans = '"Manrope Variable",sans-serif'
const rect = (x: number, y: number, w: number, h: number) => ({ x, y, w, h })
const whole = (c: C) => rect(0, 0, c.canvas.width, c.canvas.height)
const fill = (c: C, b: Box, col: string) => {
  c.fillStyle = col
  c.fillRect(b.x, b.y, b.w, b.h)
}
function label(
  c: C,
  text: string,
  x: number,
  y: number,
  size: number,
  color = '#ebf6f4',
  align: CanvasTextAlign = 'left',
  font = mono,
  max?: number,
) {
  c.font = (font === sans ? '750 ' : '400 ') + size + 'px ' + font
  c.textAlign = align
  c.fillStyle = color
  c.textBaseline = 'middle'
  c.fillText(text, x, y, max)
}

function corners(c: C, b: Box, size: number, weight: number) {
  c.strokeStyle = mint
  c.lineWidth = weight
  for (const [x, dx] of [
    [b.x, size],
    [b.x + b.w, -size],
  ])
    for (const [y, dy] of [
      [b.y, size],
      [b.y + b.h, -size],
    ]) {
      c.beginPath()
      c.moveTo(x + dx, y)
      c.lineTo(x, y)
      c.lineTo(x, y + dy)
      c.stroke()
    }
}

function overlay(
  c: C,
  b: Box,
  f: Face,
  t: number,
  mode: 'source' | 'lips' | 'eyes',
  opt: Layers,
  unit: number,
) {
  if (!opt.all) return
  const x = (i: number) => b.x + at(f, i).x * b.w,
    y = (i: number) => b.y + at(f, i).y * b.h
  const bounds = (ids: number[]) => {
    const xs = ids.map(x),
      ys = ids.map(y)
    const l = Math.min(...xs),
      r = Math.max(...xs),
      u = Math.min(...ys),
      d = Math.max(...ys)
    return rect(l, u, r - l, d - u)
  }
  const trace = (ids: number[], color: string, width: number, dot: number, closed = true) => {
    c.strokeStyle = color
    c.lineWidth = width * unit
    c.beginPath()
    for (const i of ids) c.lineTo(x(i), y(i))
    if (closed) c.closePath()
    c.stroke()
    c.fillStyle = color
    if (dot)
      for (const i of ids) {
        c.beginPath()
        c.arc(x(i), y(i), dot * unit, 0, Math.PI * 2)
        c.fill()
      }
  }
  if (mode === 'source') {
    const a = bounds(oval),
      p = a.w * 0.1
    if (opt.points) {
      corners(c, rect(a.x - p, a.y - p, a.w + p * 2, a.h + p * 2), Math.min(27 * unit, p), 2.4 * unit)
      trace(oval, '#a5ffdfae', 0.95, 1.9)
      for (const ids of details) trace(ids, '#baffdfb8', 0.85, 1.7, false)
      for (const ids of eyes) trace(ids, '#bdffe2ce', 1.2, 1.5)
      for (const ids of [
        [127, 70, 168, 336, 356],
        [33, 50, 61, 152, 291, 280, 263],
        [50, 98, 61, 1, 291, 327, 280],
        [133, 98, 1, 327, 362],
        [234, 50, 172],
        [454, 280, 397],
      ])
        trace(ids, '#a1fcd851', 0.95, 0, false)
    }
    if (opt.scan) {
      const line = a.y + a.h * (0.5 + 0.49 * Math.sin(t * 2.1 + 0.36))
      const band = c.createLinearGradient(0, line - 50 * unit, 0, line)
      band.addColorStop(0, '#34ff9600')
      band.addColorStop(1, '#34ff962a')
      c.fillStyle = band
      c.fillRect(a.x - p, line - 50 * unit, a.w + p * 2, 50 * unit)
      fill(c, rect(a.x - p, line, a.w + p * 2, 1.5 * unit), '#60f8ae99')
    }
  }
  if (mode === 'eyes' && opt.points) {
    for (const ids of eyes) trace(ids, '#94ffca', 1.35, 2.1)
    for (const id of [468, 473]) {
      c.beginPath()
      c.arc(x(id), y(id), Math.abs(x(263) - x(33)) * 0.034, 0, Math.PI * 2)
      c.strokeStyle = mint
      c.stroke()
      fill(c, rect(x(id) - 2 * unit, y(id) - 2 * unit, 4 * unit, 4 * unit), mint)
    }
  }
  if (mode !== 'eyes' && opt.lips) {
    c.shadowColor = '#091b14'
    c.shadowBlur = 3 * unit
    trace(outer, mint, mode === 'lips' ? 2.1 : 1.9, mode === 'lips' ? 3.5 : 1.9)
    trace(inner, '#adffda', 1.5, 1.5)
    if (mode === 'lips') trace([13, 14], '#f3fff8', 1.5, 3, false)
    if (mode === 'source') {
      const a = bounds(outer),
        p = a.w * 0.16
      corners(c, rect(a.x - p, a.y - p, a.w + p * 2, a.h + p * 2), Math.min(p, 16 * unit), 2 * unit)
    }
    c.shadowBlur = 0
  }
}

function eyeLayer(
  c: C,
  b: Box,
  slot: Box,
  frames: Frame[],
  i: number,
  opt: Layers,
  unit: number,
  detail: boolean,
) {
  const f = frames[i],
    g = f.gaze
  if (!g || !f.face || !opt.all || opt.gaze === 'off') return
  c.save()
  c.lineWidth = 2.5 * unit
  for (const [id, d] of [
    [468, g.right],
    [473, g.left],
  ] as const) {
    const iris = at(f.face, id)
    const a = at(f.face, id === 468 ? 33 : 362),
      z = at(f.face, id === 468 ? 133 : 263)
    const angle = Math.atan2((z.y - a.y) * b.h, (z.x - a.x) * b.w)
    const x = b.x + iris.x * b.w,
      y = b.y + iris.y * b.h,
      scale = unit * (detail ? 45 : 70)
    c.strokeStyle = blue
    c.beginPath()
    c.moveTo(x, y)
    const tx = x + (d.x * Math.cos(angle) - d.y * Math.sin(angle)) * scale
    const ty = y + (d.y * Math.cos(angle) + d.x * Math.sin(angle)) * scale
    c.lineTo(tx, ty)
    c.stroke()
    c.fillStyle = '#ffcc80'
    c.beginPath()
    c.arc(tx, ty, 3.5 * unit, 0, 2 * Math.PI)
    c.fill()
  }
  if (!detail && opt.gaze !== 'vectors') {
    const data = trace(frames, i, opt.period)
    const size = 172 * unit,
      x = slot.x + slot.w - size - 26 * unit,
      y = slot.y + slot.h - size - 24 * unit
    fill(c, rect(x - 7 * unit, y - 33 * unit, size + 14 * unit, size + 40 * unit), 'rgba(6,18,18,.86)')
    label(c, 'EYE · ' + opt.period + ' s', x, y - 16 * unit, 16 * unit, mint)
    const cell = size / 3,
      peak = Math.max(1, ...data.ms)
    for (const [k, ms] of data.ms.entries()) {
      const u = x + (k % 3) * cell,
        v = y + Math.floor(k / 3) * cell
      fill(
        c,
        rect(u + unit, v + unit, cell - 2 * unit, cell - 2 * unit),
        opt.gaze === 'heat' ? 'rgba(33,228,153,' + (0.08 + (0.47 * ms) / peak) + ')' : '#1d3532',
      )
      if (opt.gaze === 'heat')
        label(c, (ms / 1000).toFixed(2), u + cell / 2, v + cell / 2, 16 * unit, '#fff', 'center')
    }
    if (opt.gaze === 'trail') {
      c.beginPath()
      for (const p of data.points) c.lineTo(x + size * (0.5 + 0.47 * p.x), y + size * (0.5 + 0.47 * p.y))
      c.strokeStyle = mint
      c.stroke()
      c.beginPath()
      c.arc(
        x + size * (0.5 + 0.47 * g.relative.x),
        y + size * (0.5 + 0.47 * g.relative.y),
        5 * unit,
        0,
        Math.PI * 2,
      )
      c.fillStyle = '#ffcc80'
      c.fill()
    }
  }
  c.restore()
}

export function view(
  c: C,
  s: Source,
  m: Media,
  f: Frame,
  opt: Layers,
  mode: 'source' | 'lips' | 'eyes' = 'source',
  slot = whole(c),
  frames: Frame[] = [f],
  i = 0,
) {
  c.save()
  const { x, y, w, h } = slot,
    unit = w / (mode === 'source' ? 1280 : 640)
  c.beginPath()
  c.rect(x, y, w, h)
  c.clip()
  fill(c, slot, '#080d0e')
  let scale = Math.min(w / m.w, h / m.h),
    cx = 0.5,
    cy = 0.5
  if (mode !== 'source') {
    const face = f.face
    if (!face) {
      label(c, '—', x + w / 2, y + h / 2, 40 * unit, '#78928d', 'center')
      c.restore()
      return
    }
    const ids = mode === 'lips' ? outer : eyes.flat()
    const xs = ids.map((i) => at(face, i).x),
      ys = ids.map((i) => at(face, i).y)
    const l = Math.min(...xs),
      r = Math.max(...xs),
      u = Math.min(...ys),
      d = Math.max(...ys)
    cx = (l + r) / 2
    cy = (u + d) / 2
    // Smooth only the scale of inspection crops. Never alter model input or mouth centre.
    let span = r - l
    if (!f.jump && !f.cut && span > 0) {
      let total = span,
        weight = 1
      for (let j = i - 1; j >= 0 && f.t - frames[j].t <= 0.12; j--) {
        const prior = frames[j]
        if (!prior.face || prior.cut || prior.jump || prior.face.quality !== face.quality) break
        const positions = ids.map((k) => at(prior.face!, k).x),
          width = Math.max(...positions) - Math.min(...positions)
        if (Math.abs(width / span - 1) > 0.22) break
        const k = Math.exp((prior.t - f.t) / 0.07)
        total += k * width
        weight += k
      }
      span = total / weight
    }
    const padding = mode === 'eyes' ? 1.4 : 1.75
    scale = opt.zoom * Math.min(w / (m.w * span * padding), h / (m.h * Math.max(d - u, 0.001) * 1.42))
  }
  const b = rect(x + w / 2 - cx * scale * m.w, y + h / 2 - cy * scale * m.h, m.w * scale, m.h * scale)
  c.drawImage(s, b.x, b.y, b.w, b.h)
  if (f.face) overlay(c, b, f.face, f.t, mode, opt, unit)
  if (mode !== 'lips') eyeLayer(c, b, slot, frames, i, opt, unit, mode === 'eyes')
  c.restore()
}

export type Plot = 'gap' | 'change' | 'light'
export function chart(c: C, frames: Frame[], index: number, kind: Plot, hist?: Uint32Array, b = whole(c)) {
  const { x, y, w, h } = b
  c.save()
  c.beginPath()
  c.rect(x, y, w, h)
  c.clip()
  fill(c, b, panel)
  for (let i = 1; i < 12; i++) fill(c, rect(x + (i * w) / 12, y, 1, h), '#243331')
  for (let i = 1; i < 5; i++) fill(c, rect(x, y + (i * h) / 5, w, 1), '#243331')
  if (hist) {
    const max = Math.max(...hist, 1)
    hist.forEach((n, i) => {
      const size = h * Math.sqrt(n / max) * 0.93
      fill(c, rect(x + (w * i) / 64, y + h - size, w / 64 - 2, size), '#69efb8')
    })
  } else if (frames.length) {
    const t = frames[index].t,
      from = Math.max(frames[0].t, t - 5),
      to = Math.max(from + 6, t + 1)
    const xp = (time: number) => x + ((time - from) / (to - from)) * w
    const line = (color: string, get: (f: Frame) => number | undefined) => {
      c.beginPath()
      c.strokeStyle = color
      c.lineWidth = 2.8
      let move = true
      for (let i = indexAt(frames, from); i < frames.length && frames[i].t <= to; i++) {
        const f = frames[i],
          v = get(f)
        if (f.cut || f.jump || v === undefined) move = true
        if (v === undefined) continue
        const px = xp(f.t),
          py = y + h * (0.95 - 0.9 * Math.min(v, 1))
        if (move) c.moveTo(px, py)
        else c.lineTo(px, py)
        move = false
      }
      c.stroke()
    }
    if (kind === 'gap') {
      line(blue, (f) => f.face?.jaw)
      line(mint, (f) => (f.face ? f.face.gap * 2 : undefined))
    } else line(mint, (f) => (kind === 'light' ? f.light : f.change * 4))
    fill(c, rect(xp(t) - 1, y, 2, h), '#f2fcfcaa')
  }
  c.restore()
}

export function cinema(
  c: C,
  media: Media,
  image: Source,
  frames: Frame[],
  i: number,
  layers: Layers,
  plot: Plot,
  reading: Reading | undefined,
  hist?: Uint32Array,
) {
  const f = frames[i],
    face = f.face
  fill(c, whole(c), '#080e10')
  label(c, 'OWL', 48, 55, 38, mint, 'left', sans)
  label(c, 'Image Analysis', 152, 55, 36, '#effaf8', 'left', sans)
  label(c, 'VISUAL ONLY    /    NO AUDIO', 974, 55, 22, '#91b4ad', 'center')
  label(c, clock(f.t) + '    #' + String(i + 1).padStart(6, '0'), 1872, 55, 26, '#f5faf8', 'right')
  view(c, image, media, f, layers, 'source', rect(48, 112, 1280, 720), frames, i)
  const side = (title: string, y: number, value: string) => {
    fill(c, rect(1350, y, 522, 226), panel)
    label(c, title, 1370, y + 27, 20, mint)
    label(c, value, 1850, y + 27, 19, '#bacdc9', 'right')
  }
  side('LIP CONTOUR', 112, face ? Math.round(face.mouthPx) + ' PX' : '—')
  view(c, image, media, f, layers, 'lips', rect(1350, 166, 522, 172), frames, i)
  side('EYE REGION', 357, face ? 'ROI 02' : '—')
  view(c, image, media, f, layers, 'eyes', rect(1350, 411, 522, 172), frames, i)
  side(
    hist ? 'LUMINANCE' : plot === 'gap' ? 'LIP GAP / JAW' : plot === 'change' ? 'SCENE CHANGE' : 'LIGHT',
    606,
    '',
  )
  chart(c, frames, i, plot, hist, rect(1350, 660, 522, 172))
  const progress = (f.t - frames[0].t) / Math.max(0.001, frames.at(-1)!.t - frames[0].t)
  fill(c, rect(48, 861, 1824, 3), '#203634')
  fill(c, rect(48, 861, 1824 * progress, 3), mint)
  const title =
    reading?.source === 'import'
      ? 'IMPORTED HYPOTHESIS   /   UNVERIFIED'
      : reading
        ? 'VISUAL HYPOTHESIS   /   UNVERIFIED'
        : media.video
          ? 'VISUAL ANALYSIS   /   NO VERIFIED DIALOGUE'
          : 'SINGLE IMAGE   /   NO SPEECH ESTIMATE'
  label(c, title, 960, 912, 23, reading ? '#f5c486' : mint, 'center')
  const line =
    reading?.english ||
    (reading?.text
      ? '[English translation unavailable]'
      : media.video
        ? '[Speech not reliably readable]'
        : '[Still frame]')
  c.font = '750 52px ' + sans
  const words = line.split(/\s+/)
  const split = c.measureText(line).width > 1720 && words.length > 1 ? Math.ceil(words.length / 2) : 0
  const lines = split ? [words.slice(0, split).join(' '), words.slice(split).join(' ')] : [line]
  lines.forEach((l, n) =>
    label(c, l, 960, lines.length === 1 ? 989 : 968 + 55 * n, 52, '#f3faf8', 'center', sans, 1750),
  )
  // Fade the instrument border after a cut, never blend, replace or interpolate source frames.
  for (let j = i; j >= 0 && f.t - frames[j].t < 0.38; j--)
    if (frames[j].cut) {
      c.globalAlpha = 1 - (f.t - frames[j].t) / 0.38
      corners(c, rect(44, 108, 1288, 728), 44, 3)
      c.globalAlpha = 1
      break
    }
}

import { at, type Frame, type Point, type Face } from './analysis.ts'
export type Region = { x: number; y: number; w: number; h: number }
export type Mode = 'off' | 'vectors' | 'trail' | 'heat'
export type Pose = { yaw: number; pitch: number; roll: number }
export type Gaze = {
  left: Point
  right: Point
  relative: Point
  cell: number
  anchor: Point
  since: number
  state: 'sample' | 'fixation' | 'saccade'
}
const clip = (x: number, min = -1) => Math.min(1, Math.max(min, x))
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const rad = Math.PI / 180
export function region(a: Point, b: Point): Region | undefined {
  const x = clip(Math.min(a.x, b.x), 0),
    y = clip(Math.min(a.y, b.y), 0)
  const w = clip(Math.max(a.x, b.x), 0) - x,
    h = clip(Math.max(a.y, b.y), 0) - y
  if (w >= 0.06 && h >= 0.06) return { x, y, w, h }
}
// Remove uniform scale before ZYX decomposition. Translation identifies storage order.
export function rotation(m?: ArrayLike<number>): Pose | undefined {
  if (!m || m.length !== 16 || !Array.from(m).every(Number.isFinite) || Math.abs(m[15] - 1) > 0.01) return
  const rows =
    Math.abs(m[3]) + Math.abs(m[7]) + Math.abs(m[11]) > Math.abs(m[12]) + Math.abs(m[13]) + Math.abs(m[14])
  const r = (i: number, j: number) => m[rows ? 4 * i + j : 4 * j + i]
  const k = Math.hypot(r(0, 0), r(1, 0), r(2, 0))
  if (k < 1e-5 || Math.hypot(r(2, 1), r(2, 2)) < 1e-5) return
  return {
    yaw: Math.asin(clip(-r(2, 0) / k)) / rad,
    pitch: Math.atan2(r(2, 1), r(2, 2)) / rad,
    roll: Math.atan2(r(1, 0), r(0, 0)) / rad,
  }
}
function eye(face: Face, w: number, h: number, ids: number[]) {
  const [a, b, t, l, p] = ids.map((k) => {
    const v = at(face, k)
    return { x: v.x * w, y: v.y * h }
  })
  const span = dist(a, b),
    height = dist(t, l)
  if (span < 15 || height < 3 || height / span < 0.11) return
  // Corner axis removes image roll. Vertical reference follows eyelids.
  const u = (b.x - a.x) / span,
    v = (b.y - a.y) / span
  const x = ((p.x - (a.x + b.x) / 2) * u + (p.y - (a.y + b.y) / 2) * v) / span
  const y = (-(p.x - (t.x + l.x) / 2) * v + (p.y - (t.y + l.y) / 2) * u) / height
  if (!Number.isFinite(x + y) || Math.abs(x) > 0.42 || Math.abs(y) > 0.62) return
  return { x: clip(x * 4), y: clip(y * 2) }
}
export function signal(f: Frame, prev: Frame | undefined, w: number, h: number) {
  delete f.gaze
  const face = f.face,
    p = face?.pose,
    q = prev?.face?.pose,
    dt = prev ? f.t - prev.t : 0
  if (!face || face.quality !== 'ok' || f.jump || f.cut) return 'tracking'
  if (!p || Math.abs(p.yaw) > 38 || Math.abs(p.pitch) > 32 || Math.abs(p.roll) > 40) return 'pose'
  if (
    q &&
    dt > 0 &&
    dt <= 0.1 &&
    Math.hypot(p.yaw - q.yaw, p.pitch - q.pitch, p.roll - q.roll) > Math.max(4, dt * 110)
  )
    return 'turn'
  if (face.blink > 0.38) return 'blink'
  const left = eye(face, w, h, [362, 263, 386, 374, 473]),
    right = eye(face, w, h, [33, 133, 159, 145, 468])
  if (!left || !right || dist(left, right) > 0.68) return 'eyes'
  const relative = {
    x: clip(((left.x + right.x) / 2) * Math.cos(p.yaw * rad)),
    y: clip(((left.y + right.y) / 2) * Math.cos(p.pitch * rad)),
  }
  const bin = (n: number) => (n < -0.22 ? 0 : n > 0.22 ? 2 : 1)
  const g: Gaze = {
    left,
    right,
    relative,
    cell: 3 * bin(relative.y) + bin(relative.x),
    state: 'sample',
    anchor: relative,
    since: f.t,
  }
  const last = prev?.gaze
  if (last && dt > 0 && dt <= 0.1 && (!f.still || f.change > 0)) {
    const step = dist(relative, last.relative)
    if (
      step >= 0.32 &&
      step / dt >= 5 &&
      dt <= 0.06 &&
      dist(left, last.left) > 0.2 &&
      dist(right, last.right) > 0.2
    )
      g.state = 'saccade'
    else if (dist(relative, last.anchor) < 0.18) {
      g.anchor = last.anchor
      g.since = last.since
      if (f.t - g.since >= 0.12 - 1e-6) g.state = 'fixation'
    }
  }
  f.gaze = g
  return 'ok'
}
export function trace(frames: Frame[], i: number, seconds: number) {
  const end = frames[i].t + frames[i].duration,
    start = end - Math.min(3, Math.max(1, seconds))
  const points: Point[] = [],
    ms = Array<number>(9).fill(0)
  for (let j = i; j >= 0; j--) {
    const f = frames[j],
      g = f.gaze
    if (!g || f.cut || f.jump || f.t + f.duration <= start || (j < i && frames[j + 1].t - f.t > 0.1)) break
    points.push(g.relative)
    ms[g.cell] += 1000 * Math.max(0, Math.min(end, f.t + Math.min(f.duration, 0.1)) - Math.max(start, f.t))
  }
  return { points: points.reverse(), ms: ms.map(Math.round) }
}
export function gazeReport(frames: Frame[]) {
  const ms = Array<number>(9).fill(0),
    events: { kind: 'fixation' | 'saccade'; cell: number; start: number; end: number }[] = []
  let valid = 0,
    last: (typeof events)[number] | undefined
  for (const f of frames) {
    const g = f.gaze
    if (!g || f.jump || f.cut) {
      last = undefined
      continue
    }
    valid++
    const duration = Math.max(0, Math.min(0.1, f.duration))
    ms[g.cell] += duration * 1000
    if (g.state === 'sample') {
      last = undefined
      continue
    }
    if (g.state === 'fixation' && last?.kind === 'fixation' && f.t - last.end < 0.001)
      last.end = f.t + duration
    else {
      last = {
        kind: g.state,
        cell: g.cell,
        start: g.state === 'fixation' ? Math.max(frames[0].t, g.since, events.at(-1)?.end ?? 0) : f.t,
        end: f.t + duration,
      }
      events.push(last)
    }
  }
  return {
    source: 'OWL / Face Landmarker',
    relativeTo:
      'eye axes +x right +y down, 3x3 row-major, candidate events only, no target or physical distance',
    valid,
    dwell_ms: ms.map(Math.round),
    events,
  }
}

import type { Pose, Gaze } from './vision.ts'
// Pure geometry and frame statistics. All stored positions refer to the original, unmirrored frame.
export const outer = [
  61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146,
]
export const inner = [
  78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95,
]
export const eyes = [
  [33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7],
  [362, 398, 384, 385, 386, 387, 388, 466, 263, 249, 390, 373, 374, 380, 381, 382],
]
export const oval = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149,
  150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109,
]
export const details = [
  [70, 63, 105, 66, 107],
  [336, 296, 334, 293, 300],
  [168, 6, 197, 195, 5, 4, 1],
  [98, 97, 2, 326, 327],
  [50, 205, 206, 216, 212, 57, 43],
  [280, 425, 426, 436, 432, 287, 273],
  [468],
  [473],
]
export const ids = [...new Set([...outer, ...inner, ...eyes.flat(), ...oval, ...details.flat()])]
const indices = new Map(ids.map((id, i) => [id, i * 2]))
export type Point = { x: number; y: number }
export type Face = {
  pose?: Pose
  xy: Float32Array
  gap: number
  width: number
  jaw: number
  round: number
  stretch: number
  blink: number
  mouthPx: number
  quality: 'ok' | 'small' | 'profile' | 'clipped' | 'dark' | 'multiple' | 'blur'
}
export type Frame = {
  t: number
  duration: number
  light: number
  change: number
  cut: boolean
  still: boolean
  gaze?: Gaze
  gazeStatus?: string
  face?: Face
  count: number
  jump: boolean
}
export const at = (face: Face, id: number) => {
  const i = indices.get(id)!
  return { x: face.xy[i], y: face.xy[i + 1] }
}
export function geometry(p: Point[], scores: Record<string, number>, w: number, h: number): Face {
  const dist = (a: number, b: number) => Math.hypot((p[a].x - p[b].x) * w, (p[a].y - p[b].y) * h)
  const width = Math.max(1, dist(61, 291))
  const left = dist(1, 234),
    right = dist(1, 454)
  const clipped = [...outer, 152, 33, 263].some((i) => p[i].x < 0 || p[i].x > 1 || p[i].y < 0 || p[i].y > 1)
  const gap = (dist(13, 14) * 2 + dist(82, 87) + dist(312, 317)) / (4 * width)
  return {
    xy: Float32Array.from(ids.flatMap((id) => [p[id].x, p[id].y])),
    gap,
    width: width / Math.max(1, dist(33, 263)),
    mouthPx: width,
    jaw: scores.jawOpen ?? 0,
    round: Math.max(scores.mouthPucker ?? 0, scores.mouthFunnel ?? 0),
    stretch: ((scores.mouthStretchLeft ?? 0) + (scores.mouthStretchRight ?? 0)) / 2,
    blink: ((scores.eyeBlinkLeft ?? 0) + (scores.eyeBlinkRight ?? 0)) / 2,
    quality: clipped
      ? 'clipped'
      : width < 38
        ? 'small'
        : Math.min(left, right) < Math.max(left, right) * 0.43
          ? 'profile'
          : 'ok',
  }
}

export type Focus = 'auto' | 'left' | 'right' | 'center' | 'scene'
export function chooseFace(faces: Face[], focus: Focus, prev?: Face) {
  const distance = (f: Face) =>
    prev ? Math.hypot(at(f, 1).x - at(prev, 1).x, at(f, 1).y - at(prev, 1).y) : 0
  const rank = (f: Face) =>
    prev
      ? distance(f)
      : focus === 'auto'
        ? -f.mouthPx
        : Math.abs(at(f, 1).x - { left: 0, center: 0.5, right: 1, scene: 0.5 }[focus])
  const face = faces.sort((a, b) => rank(a) - rank(b))[0] as Face | undefined
  if (face && focus === 'auto' && faces.length > 1) face.quality = 'multiple'
  const jump = !!(
    face &&
    prev &&
    (distance(face) > 0.13 || Math.abs(Math.log(face.mouthPx / prev.mouthPx)) > 0.35)
  )
  return { face, jump }
}

export function luminance(data: Uint8ClampedArray, previous?: Uint8Array) {
  const pixels = new Uint8Array(data.length / 4)
  const hist = new Uint32Array(64)
  let sum = 0,
    change = 0
  for (let i = 0; i < pixels.length; i++) {
    const l = (pixels[i] = (54 * data[4 * i] + 183 * data[4 * i + 1] + 19 * data[4 * i + 2]) >> 8)
    hist[l >> 2]++
    sum += l
    if (previous) change += Math.abs(l - previous[i])
  }
  const norm = 255 * pixels.length
  return {
    pixels,
    hist,
    light: sum / norm,
    change: change / norm,
    still: !!previous && change / norm < 0.001,
    cut: change / norm > 0.225,
  }
}

export function clock(seconds: number, separator = '.') {
  const ms = Math.max(0, Math.round(seconds * 1000))
  const pad = (n: number) => String(Math.floor(n)).padStart(2, '0')
  return (
    [pad(ms / 3600000), pad((ms / 60000) % 60), pad((ms / 1000) % 60)].join(':') +
    separator +
    String(ms % 1000).padStart(3, '0')
  )
}

export function indexAt(frames: Frame[], time: number) {
  let lo = 0,
    hi = frames.length
  while (lo < hi) {
    const m = (lo + hi) >>> 1
    if (frames[m].t <= time + 1e-6) lo = m + 1
    else hi = m
  }
  return Math.max(0, lo - 1)
}

export function shape(f: Face) {
  if (f.quality !== 'ok') return 'unknown'
  if (f.gap < 0.036) return 'closed'
  if (f.round > 0.38 && f.width < 0.54) return 'rounded'
  if (f.gap > 0.205 || f.jaw > 0.36) return 'open'
  if (f.stretch > 0.18 || f.width > 0.585) return 'spread'
  return 'neutral'
}

// Possible phonetic neighbours, never claims about actual sounds or words.
export function phones(form: ReturnType<typeof shape>, lang: string) {
  switch (form) {
    case 'closed':
      return lang === 'ar' ? 'ب /b/  ·  م /m/' : '/p/  ·  /b/  ·  /m/'
    case 'rounded':
      return lang === 'ar' ? 'و /w/  ·  /u/' : '/u/  ·  /o/  ·  /w/'
    case 'open':
      return lang === 'ar' ? '/a/  ·  /aː/' : '/a/  ·  /ɑ/'
    case 'spread':
      return lang === 'ar' ? '/i/  ·  /iː/' : '/i/  ·  /e/'
    default:
      return ''
  }
}
export type Span = { start: number; end: number; kind: 'motion' | 'unknown' | 'quiet' }
// Group adjacent frames using actual presentation time. Never bridge lost faces, cuts or gaps.
export function spans(frames: Frame[]): Span[] {
  const list: Span[] = []
  let activeUntil = -1
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i],
      p = frames[i - 1],
      group = list.at(-1)
    const boundary = !p || f.cut || f.jump || f.t - p.t > 0.125
    if (boundary || f.face?.quality !== 'ok') activeUntil = -1
    else if (
      p?.face?.quality === 'ok' &&
      (Math.abs(f.face.gap - p.face.gap) > 0.021 ||
        Math.abs(f.face.round - p.face.round) > 0.06 ||
        Math.abs(f.face.width - p.face.width) > 0.025)
    )
      activeUntil = f.t + 0.32
    const kind = f.face?.quality !== 'ok' ? 'unknown' : activeUntil >= f.t ? 'motion' : 'quiet'
    if (!boundary && group?.kind === kind) group.end = i
    else list.push({ start: i, end: i, kind })
  }
  return list
}

export function enoughEvidence(frames: Frame[]) {
  if (frames.length < 6 || frames.at(-1)!.t - frames[0].t < 0.22) return false
  let max = 0,
    min = 1
  for (const [i, f] of frames.entries()) {
    if (f.face?.quality !== 'ok' || (i > 0 && (f.cut || f.jump || f.t - frames[i - 1].t > 0.125)))
      return false
    max = Math.max(max, f.face.gap)
    min = Math.min(min, f.face.gap)
  }
  return max - min >= 0.075
}

export type Reading = {
  start: number
  end: number
  language: string
  source: 'ctc' | 'reference' | 'import' | 'avsr'
  review?: { original: string; rank: number }
  accuracy?: { wordEdits: number; referenceWords: number; charEdits: number; referenceChars: number }
  route?: 'AVSR/process' | 'AVSR/session'
  mode?: string
  text: string
  english: string
  alternatives: string[]
  verified: false
  translations?: Record<string, string>
}
export function subtitle(readings: Reading[], start: number, end: number, language = 'en') {
  const [gap, external, visual, missing] =
    language === 'pt'
      ? [
          '[Ilegível]',
          '[Hipótese importada sem verificação] ',
          '[Hipótese visual sem verificação] ',
          '[Tradução indisponível]',
        ]
      : language === 'es'
        ? [
            '[Ilegible]',
            '[Hipótesis importada sin verificar] ',
            '[Hipótesis visual sin verificar] ',
            '[Traducción no disponible]',
          ]
        : [
            '[Unreadable]',
            '[Unverified imported hypothesis] ',
            '[Unverified visual hypothesis] ',
            '[English translation unavailable]',
          ]
  const out: string[] = []
  let cursor = start
  const add = (to: number, line: string) => {
    const stop = Math.min(to, end)
    if (stop - cursor < 0.001) return
    out.push(
      [out.length + 1, clock(cursor - start, ',') + ' --> ' + clock(stop - start, ','), line].join('\n'),
    )
    cursor = stop
  }
  for (const r of readings) {
    if (r.end <= start || r.start >= end) continue
    add(r.start, gap)
    const translated = language === 'en' ? r.english : r.translations?.[language]
    const line = (r.language === language ? r.text : translated)?.replace(/[<>\r\n]/g, ' ').trim()
    add(r.end, line ? (r.source === 'import' ? external : visual) + line : r.text ? missing : gap)
  }
  add(end, gap)
  return out.join('\n\n') + '\n'
}

// Group stable visual forms only inside observed motion. Short transitions, loss of
// tracking and sustained still shapes never become inferred words.
export type Viseme = { start: number; end: number; form: ReturnType<typeof shape> }
export function visemes(frames: Frame[]) {
  const groups: Viseme[] = []
  for (const interval of spans(frames)) {
    if (interval.kind !== 'motion') continue
    let last: Viseme | undefined
    for (let i = interval.start; i <= interval.end; i++) {
      const form = shape(frames[i].face!)
      if (last?.form === form) last.end = i
      else {
        last = { start: i, end: i, form }
        groups.push(last)
      }
    }
  }
  return groups.filter(
    (g) => g.end > g.start && frames[g.end].t + frames[g.end].duration - frames[g.start].t >= 0.055,
  )
}

// Partition at measured low-motion boundaries, discontinuities and missing faces.
// Every retained frame belongs to at most one batch. Only clear motion reaches the model.
export function speechWindows(frames: Frame[], boundaries: number[]) {
  const parts: Frame[][] = []
  let segment: Frame[] = []
  let boundary = 0
  function flush() {
    if (enoughEvidence(segment) && segment.length - 1 >= (segment.at(-1)!.t - segment[0].t) * 23)
      parts.push(segment)
    segment = []
  }
  for (const f of frames) {
    const prev = segment.at(-1)
    if (f.t + 1e-6 >= boundaries[boundary]) {
      flush()
      while (f.t + 1e-6 >= boundaries[boundary]) boundary++
    }
    if (f.face?.quality !== 'ok' || f.cut || f.jump) {
      flush()
      continue
    }
    if (prev && (f.t - prev.t > 0.125 || (segment.length && f.t - segment[0].t >= 6))) flush()
    segment.push(f)
  }
  flush()
  return parts
}

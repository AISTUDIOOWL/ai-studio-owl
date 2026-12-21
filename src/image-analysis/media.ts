import { BlobSource, CanvasSink, Input, MP4, MATROSKA, QTFF, WEBM, MPEG_TS, OGG } from 'mediabunny'
import { at, chooseFace, luminance, type Face, type Focus, type Frame } from './analysis.ts'

import type { Region } from './vision.ts'
export type Source = HTMLCanvasElement | OffscreenCanvas | ImageBitmap | HTMLVideoElement
export type Sample = { image: Source; t: number; duration: number }
export type Media = {
  w: number
  h: number
  video: boolean
  sampled: boolean
  seconds: number
  samples: (start: number, end: number) => AsyncGenerator<Sample>
  get: (t: number, full?: boolean) => Promise<Source>
  dispose: () => void
}
export function canvas(w: number, h: number, read = false) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  return el.getContext('2d', { alpha: false, willReadFrequently: read })!
}
const size = (w: number, h: number, limit: number) => Math.min(1, limit / Math.max(w, h))
export async function openMedia(file: File): Promise<Media> {
  if (file.type.startsWith('image/') || /\.(png|webp|jpg|jpeg|bmp|avif|gif|heif|heic)$/i.test(file.name)) {
    const image = await createImageBitmap(file)
    return {
      w: image.width,
      h: image.height,
      video: false,
      sampled: false,
      seconds: 0,
      async *samples() {
        yield { image, t: 0, duration: 0 }
      },
      get: async () => image,
      dispose: () => image.close(),
    }
  }
  // No network playlists, audio sinks, captions, filename hints or language metadata.
  const input = new Input({
    source: new BlobSource(file),
    formats: [MP4, MATROSKA, QTFF, WEBM, MPEG_TS, OGG],
  })
  try {
    const track = await input.getPrimaryVideoTrack()
    if (!track || !(await track.canDecode())) throw Error('codec')
    const w = await track.getDisplayWidth(),
      h = await track.getDisplayHeight()
    const startTime = await track.getFirstTimestamp()
    const seconds = (await track.computeDuration()) - startTime
    if (!Number.isFinite(seconds) || seconds <= 0) throw Error('duration')
    const sink = new CanvasSink(track, { poolSize: 3, width: Math.max(1, Math.round(w * size(w, h, 1920))) })
    return {
      w,
      h,
      video: true,
      seconds,
      sampled: false,
      async *samples(start, end) {
        for await (const c of sink.canvases(start + startTime, end + startTime)) {
          // A range request can also return the preceding frame at a boundary.
          const t = Math.max(0, c.timestamp - startTime)
          if (t + 1e-7 < start) continue
          yield { image: c.canvas, t, duration: c.duration }
        }
      },
      async get(t, full = false) {
        const reader = full && Math.max(w, h) > 1920 ? new CanvasSink(track) : sink
        const frame = await reader.getCanvas(startTime + t + 0.000001)
        if (!frame) throw Error('frame')
        return frame.canvas
      },
      dispose: () => input.dispose(),
    }
  } catch {
    input.dispose()
    return nativeVideo(file)
  }
}

// Fallback for native-only codecs. Sampling is explicitly labelled, never used for word recognition.
async function nativeVideo(file: File): Promise<Media> {
  if (/\.(m3u8?|mpd|html?|svg)$/i.test(file.name)) throw Error('format')
  const v = document.createElement('video'),
    url = URL.createObjectURL(file)
  v.muted = v.defaultMuted = v.playsInline = true
  v.volume = 0
  v.preload = 'auto'
  const dispose = () => {
    v.removeAttribute('src')
    v.load()
    URL.revokeObjectURL(url)
  }
  function waitFor(event: string) {
    return new Promise<void>((resolve, reject) => {
      const finish = (success: boolean) => {
        clearTimeout(timeout)
        v.removeEventListener(event, done)
        v.removeEventListener('error', fail)
        if (success) resolve()
        else reject(Error('decode'))
      }
      const done = () => finish(true),
        fail = () => finish(false)
      const timeout = setTimeout(fail, 15000)
      v.addEventListener(event, done)
      v.addEventListener('error', fail)
    })
  }
  try {
    const loaded = waitFor('loadeddata')
    v.src = url
    await loaded
    if (!v.videoWidth || !Number.isFinite(v.duration) || v.duration <= 0) throw Error('format')
    for (const track of Array.from(v.textTracks)) track.mode = 'disabled'
    const get = async (t: number) => {
      if (Math.abs(v.currentTime - t) > 0.000001 || v.seeking) {
        const ready = waitFor('seeked')
        v.currentTime = t
        await ready
      }
      return v
    }
    return {
      w: v.videoWidth,
      h: v.videoHeight,
      seconds: v.duration,
      video: true,
      sampled: true,
      get,
      dispose,
      async *samples(start, end) {
        for (let i = Math.ceil(start * 25 - 0.00001); i / 25 < end; i++)
          yield { t: i / 25, duration: Math.min(0.04, v.duration - i / 25), image: await get(i / 25) }
      },
    }
  } catch (err) {
    dispose()
    throw err
  }
}

export class Tracker {
  private worker = new Worker(new URL('./tracker.worker.ts', import.meta.url), { type: 'module' })
  private pending?: { ok: (v: Face[]) => void; fail: () => void }
  ready: Promise<Face[]>
  constructor() {
    this.ready = this.response()
    this.worker.onmessage = ({ data }) =>
      data.error ? this.pending?.fail() : this.pending?.ok(data.faces ?? [])
    this.worker.onerror = () => this.pending?.fail()
  }
  private response() {
    return new Promise<Face[]>((resolve, reject) => {
      const timer = setTimeout(() => this.pending?.fail(), 45000)
      this.pending = {
        ok: (v) => {
          clearTimeout(timer)
          resolve(v)
        },
        fail: () => {
          clearTimeout(timer)
          reject(Error('tracker'))
        },
      }
    })
  }
  async faces(image: Source, w: number, h: number, region?: Region) {
    const iw = image instanceof HTMLVideoElement ? image.videoWidth : image.width
    const ih = image instanceof HTMLVideoElement ? image.videoHeight : image.height
    const x = Math.round((region?.x ?? 0) * iw),
      y = Math.round((region?.y ?? 0) * ih)
    const cw = Math.max(1, Math.min(iw - x, Math.round((region?.w ?? 1) * iw)))
    const ch = Math.max(1, Math.min(ih - y, Math.round((region?.h ?? 1) * ih)))
    const sw = region ? cw : w,
      sh = region ? ch : h
    const ratio = size(sw, sh, 960)
    const options = {
      resizeWidth: Math.max(1, Math.round(sw * ratio)),
      resizeHeight: Math.max(1, Math.round(sh * ratio)),
    }
    const bitmap = region
      ? await createImageBitmap(image, x, y, cw, ch, options)
      : await createImageBitmap(image, options)
    const actual = region ? { x: x / iw, y: y / ih, w: cw / iw, h: ch / ih } : undefined
    const response = this.response()
    this.worker.postMessage({ image: bitmap, w, h, region: actual }, [bitmap])
    return response
  }
  close() {
    this.pending?.fail()
    this.worker.terminate()
  }
}

export class Scanner {
  private tiny = canvas(64, 36, true)
  private mouth = canvas(48, 24, true)
  private previous?: Uint8Array
  hist = new Uint32Array(64)
  async measure(
    s: Sample,
    media: Media,
    focus: Focus,
    prev?: Frame,
    tracker?: Tracker,
    region?: Region,
  ): Promise<Frame> {
    this.tiny.drawImage(s.image, 0, 0, 64, 36)
    const { hist, pixels, cut, light, change, still } = luminance(
      this.tiny.getImageData(0, 0, 64, 36).data,
      this.previous,
    )
    this.previous = pixels
    this.hist = hist
    const faces = tracker ? await tracker.faces(s.image, media.w, media.h, region) : []
    const { face, jump } = chooseFace(faces, focus, cut ? undefined : prev?.face)
    if (face?.quality === 'ok') {
      const a = at(face, 13),
        b = at(face, 14)
      const w = s.image instanceof HTMLVideoElement ? s.image.videoWidth : s.image.width
      const h = s.image instanceof HTMLVideoElement ? s.image.videoHeight : s.image.height
      const m = (face.mouthPx * w) / media.w
      this.mouth.drawImage(
        s.image,
        ((a.x + b.x) * w) / 2 - m * 0.6,
        ((a.y + b.y) * h) / 2 - m * 0.3,
        m * 1.2,
        m * 0.6,
        0,
        0,
        48,
        24,
      )
      const lum = luminance(this.mouth.getImageData(0, 0, 48, 24).data)
      let gradient = 0
      for (let i = 48; i < lum.pixels.length; i++) gradient += Math.abs(lum.pixels[i] - lum.pixels[i - 48])
      if (lum.light < 0.09 || lum.light > 0.95) face.quality = 'dark'
      else if (gradient / lum.pixels.length < 2.2) face.quality = 'blur'
    }
    return { t: s.t, duration: s.duration, count: faces.length, cut, light, change, still, face, jump }
  }
}

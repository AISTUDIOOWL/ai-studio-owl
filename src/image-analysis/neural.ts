import { at, indexAt, enoughEvidence, type Frame, type Face } from './analysis.ts'
import { canvas, type Media } from './media.ts'
import type { decode } from './speech.ts'

// Four-point least-squares similarity to the Auto-AVSR 256px reference.
// Only model inputs are rectified. The original image and export are never warped.
function anchors(f: Face, w: number, h: number) {
  return [
    [33, 133],
    [362, 263],
    [2, 98, 327],
    [13, 14, 61, 291],
  ].map((group) => {
    let x = 0,
      y = 0
    for (const id of group) {
      const p = at(f, id)
      x += p.x * w
      y += p.y * h
    }
    return [x / group.length, y / group.length]
  })
}
function transform(seq: number[][][], i: number) {
  const target = [
    [102.07, 94.27],
    [156.36, 93.58],
    [129, 135.9],
    [129.31, 157.82],
  ]
  const k = Math.min(6, i, seq.length - i - 1)
  const avg = (p: number[][], d: number) => p.reduce((s, v) => s + v[d], 0) / 4
  const smooth = seq[i].map((_, j) =>
    [0, 1].map((d) => {
      let value = 0
      for (let m = i - k; m <= i + k; m++) value += seq[m][j][d] - avg(seq[m], d)
      return value / (2 * k + 1) + avg(seq[i], d)
    }),
  )
  let norm = 0,
    dot = 0,
    cross = 0
  for (let j = 0; j < 4; j++) {
    const x = smooth[j][0] - avg(smooth, 0),
      y = smooth[j][1] - avg(smooth, 1)
    const u = target[j][0] - avg(target, 0),
      v = target[j][1] - avg(target, 1)
    norm += x * x + y * y
    dot += x * u + y * v
    cross += x * v - y * u
  }
  const a = dot / norm,
    b = cross / norm,
    [mx, my] = smooth[3]
  return [a, b, -b, a, 44 - a * mx + b * my, 44 - b * mx - a * my] as const
}
async function recognize(
  worker: Worker,
  media: Media,
  frames: Frame[],
  model: File,
  vocab: File,
  signal: AbortSignal,
) {
  const duration = frames.at(-1)!.t - frames[0].t
  if (media.sampled || duration > 19.96 || frames.length - 1 < duration * 23 || !enoughEvidence(frames))
    throw Error('evidence')
  if (vocab.size > 4e6 || model.size > 800e6) throw Error('size')
  const samples = Array.from({ length: Math.floor(duration * 25) + 1 }, (_, i) =>
    indexAt(frames, frames[0].t + i / 25),
  )
  const seq = samples.map((i) => anchors(frames[i].face!, media.w, media.h))
  const input = canvas(88, 88, true),
    video = new Float32Array(samples.length * 7744)
  let cursor = 0
  for await (const s of media.samples(frames[0].t - 0.000001, frames.at(-1)!.t + 0.0001)) {
    signal.throwIfAborted()
    while (cursor < samples.length && Math.abs(frames[samples[cursor]].t - s.t) < 0.00001) {
      input.resetTransform()
      input.fillStyle = 'black'
      input.fillRect(0, 0, 88, 88)
      input.setTransform(...transform(seq, cursor))
      input.drawImage(s.image, 0, 0, media.w, media.h)
      const px = input.getImageData(0, 0, 88, 88).data
      for (let j = 0; j < 7744; j++)
        video[cursor * 7744 + j] =
          ((0.299 * px[j * 4] + 0.587 * px[j * 4 + 1] + 0.114 * px[j * 4 + 2]) / 255 - 0.421) / 0.165
      cursor++
    }
  }
  if (cursor !== samples.length) throw Error('gap')
  signal.throwIfAborted()
  return new Promise<ReturnType<typeof decode>>((resolve, reject) => {
    function stop() {
      clearTimeout(timer)
      signal.removeEventListener('abort', fail)
      worker.onmessage = worker.onerror = null
    }
    function fail() {
      stop()
      reject(Error('inference'))
    }
    const timer = setTimeout(fail, 120000)
    signal.addEventListener('abort', fail)
    worker.onerror = fail
    worker.onmessage = ({ data }) => {
      stop()
      if (data.error) reject(Error('model'))
      else resolve(data)
    }
    worker.postMessage({ model, vocab, video }, [video.buffer])
  })
}

// Reuse one WASM session for the entire run. Keep only one aligned clip in memory.
export async function readWindows(
  media: Media,
  groups: Frame[][],
  model: File,
  vocab: File,
  signal: AbortSignal,
  progress: (n: number) => void,
  required = groups.length,
) {
  if (!groups.length) throw Error('evidence')
  const worker = new Worker(new URL('./neural.worker.ts', import.meta.url), { type: 'module' })
  const readings = []
  try {
    for (const group of groups) {
      signal.throwIfAborted()
      try {
        const reading = await recognize(worker, media, group, model, vocab, signal)
        const last = group.at(-1)!
        readings.push({ ...reading, start: group[0].t, end: last.t + last.duration })
      } catch (err) {
        if (signal.aborted || readings.length < required) throw err
        break
      }
      progress(readings.length / groups.length)
    }
    return readings
  } finally {
    worker.terminate()
  }
}

import {
  BufferTarget,
  CanvasSource,
  canEncodeVideo,
  Mp4OutputFormat,
  Output,
  WebMOutputFormat,
} from 'mediabunny'
import { canvas, type Media } from './media.ts'
import { cinema, type Layers, type Plot } from './draw.ts'
import { clock, ids, shape, phones, type Frame, type Reading } from './analysis.ts'

export function save(file: Blob, name: string) {
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
export function still(c: HTMLCanvasElement, name: string) {
  return new Promise<void>((resolve, reject) =>
    c.toBlob((blob) => {
      if (!blob) {
        reject(Error('png'))
        return
      }
      save(blob, name + '.png')
      resolve()
    }, 'image/png'),
  )
}
export const endTime = (f: Frame) => f.t + Math.max(0.001, f.duration)
export async function movie(
  media: Media,
  frames: Frame[],
  from: number,
  to: number,
  opt: Layers,
  plot: Plot,
  readings: Reading[],
  signal: AbortSignal,
  progress: (n: number) => void,
  name: string,
) {
  const config = { width: 1920, height: 1080, bitrate: 6_000_000 }
  const codec = (await canEncodeVideo('avc', config))
    ? 'avc'
    : (await canEncodeVideo('vp9', config))
      ? 'vp9'
      : (await canEncodeVideo('vp8', config))
        ? 'vp8'
        : null
  if (!codec) throw Error('encoder')
  const isMP4 = codec === 'avc'
  const target = new BufferTarget()
  const output = new Output({ format: isMP4 ? new Mp4OutputFormat() : new WebMOutputFormat(), target })
  const c = canvas(1920, 1080)
  const source = new CanvasSource(c.canvas, { codec, bitrate: config.bitrate })
  output.addVideoTrack(source)
  await output.start()
  let i = from
  try {
    const start = frames[from].t
    for await (const s of media.samples(start - 0.000001, frames[to].t + 0.00001)) {
      signal.throwIfAborted()
      const frame = frames[i]
      // A second decode must match the exact stored presentation timestamp.
      if (!frame || Math.abs(frame.t - s.t) > 0.00001) throw Error('time')
      const r = readings.find((r) => r.start <= s.t && s.t < r.end)
      cinema(c, media, s.image, frames, i, opt, plot, r)
      const duration = i < to ? frames[i + 1].t - frame.t : frame.duration
      await source.add(Math.max(0, s.t - start), Math.max(0.001, duration))
      progress((i - from + 1) / (to - from + 1))
      i++
    }
    if (i !== to + 1) throw Error('missing')
    signal.throwIfAborted()
    source.close()
    await output.finalize()
    signal.throwIfAborted()
    save(
      new Blob([target.buffer!], { type: isMP4 ? 'video/mp4' : 'video/webm' }),
      name + (isMP4 ? '.mp4' : '.webm'),
    )
  } catch (e) {
    if (output.state === 'started') await output.cancel()
    throw e
  }
}
export function report(
  frames: Frame[],
  media: Media,
  language: string,
  focus: string,
  readings: Reading[],
  fileHash: string,
  offset: number,
) {
  return {
    timeBase: 'Seconds from first video presentation frame. Index relative to analysis window.',
    tool: 'OWL Image Analysis / 0.5.1',
    mode: 'visual-only',
    verifiedDialogue: null,
    sha256: fileHash || null,
    notes:
      'Scene and articulation thresholds are heuristics. Initial scan excludes audio, OCR, captions and external context. Imported hypotheses are a separate unverified layer. Scores are not speech probabilities.',
    width: media.w,
    height: media.h,
    sourceDuration: media.seconds,
    sampled: media.sampled,
    focus,
    language,
    firstAnalyzedIndex: offset,
    poseUnits: 'estimated degrees, ZYX; mouthPx is apparent size in source pixels',
    coordinates: 'normalized x,y; MediaPipe Face Landmarker v1, retained subset',
    ids,
    readings,
    frames: frames.map((f) => ({
      ...f,
      face: f.face
        ? {
            ...f.face,
            xy: Array.from(f.face.xy, (v) => +v.toFixed(6)),
            shape: shape(f.face),
            possiblePhones: media.video ? phones(shape(f.face), language) : '',
          }
        : null,
    })),
  }
}
export function csv(frames: Frame[], offset: number) {
  return [
    'frame,time,seconds,duration,faces,quality,lip_gap_over_width,mouth_px,jaw_open,pucker_or_funnel,stretch,blink,luminance,change,possible_cut,near_duplicate,track_jump,yaw_deg,pitch_deg,roll_deg,gaze_status,left_x,left_y,right_x,right_y,eye_zone_0_to_8,eye_candidate',
    ...frames.map((f, i) =>
      [
        i + offset + 1,
        clock(f.t),
        f.t,
        f.duration,
        f.count,
        f.face?.quality ?? 'unreadable',
        f.face?.gap,
        f.face?.mouthPx,
        f.face?.jaw,
        f.face?.round,
        f.face?.stretch,
        f.face?.blink,
        f.light,
        f.change,
        +f.cut,
        +f.still,
        +f.jump,
        f.face?.pose?.yaw,
        f.face?.pose?.pitch,
        f.face?.pose?.roll,
        f.gazeStatus,
        f.gaze?.left.x,
        f.gaze?.left.y,
        f.gaze?.right.x,
        f.gaze?.right.y,
        f.gaze?.cell,
        f.gaze?.state,
      ]
        .map((v) => (typeof v === 'number' ? +v.toFixed(6) : v))
        .join(','),
    ),
  ].join('\r\n')
}

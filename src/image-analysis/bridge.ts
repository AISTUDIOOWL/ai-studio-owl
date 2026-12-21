import type { Region } from './vision.ts'
import { importLab } from './import.ts'
import type { Frame } from './analysis.ts'
import { compareReadings } from './fusion.ts'

export const bridgeOrigin = 'https://aistudioowl.vercel.app'
const endpoint = 'http://127.0.0.1:18741/v1/'
const sizes: Record<string, number> = { pt: 43, en: 41, es: 37 }
type Model = { language: string; symbols: number; lm_weight: number }
type Command = { language: string; mode: string; sha256: string; roi: number[] | null }
export type Stage = 'segments' | 'contexts' | 'tracking'
type Step = { state: Stage; current?: number; total?: number }

async function request(
  token: string,
  action: 'pair' | 'start' | 'status' | 'cancel',
  body: object,
  signal?: AbortSignal,
) {
  if (!/^[0-9a-f]{32}$/.test(token)) throw Error('token')
  const limit = AbortSignal.timeout(action === 'pair' ? 60000 : 15000)
  const response = await fetch(endpoint + action, {
    method: 'POST',
    mode: 'cors',
    credentials: 'omit',
    redirect: 'error',
    cache: 'no-store',
    referrerPolicy: 'no-referrer',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: signal ? AbortSignal.any([limit, signal]) : limit,
  })
  if (Number(response.headers.get('content-length')) > 6 * 1024 * 1024) throw Error('size')
  const data = await response.json()
  if (!response.ok) throw Error(data.error || 'connection')
  return data
}

export async function pair(token: string, signal: AbortSignal): Promise<Model[]> {
  const res = await request(token, 'pair', {}, signal)
  if (
    res.protocol !== 1 ||
    !Array.isArray(res.models) ||
    !res.models.length ||
    res.models.length > 3 ||
    res.models.some(
      (m: Model) =>
        !m ||
        !Object.hasOwn(sizes, m.language) ||
        m.symbols !== sizes[m.language] ||
        !Number.isFinite(m.lm_weight) ||
        m.lm_weight <= 0,
    )
  )
    throw Error('mismatch')
  return res.models
}

export function command(language: string, mode: string, sha256: string, roi?: Region): Command {
  if (!Object.hasOwn(sizes, language)) throw Error('language')
  if (!/^[0-9a-f]{64}$/.test(sha256) || !['fast', 'advanced', 'deep'].includes(mode)) throw Error('schema')
  return { language, mode, sha256, roi: roi ? [roi.x, roi.y, roi.w, roi.h] : null }
}

export function validatedReadings(raw: any, cmd: Command, frames: Frame[], seconds: number) {
  if (
    raw?.complete !== true ||
    raw.audio_used !== false ||
    raw.visual_only !== true ||
    raw.language !== cmd.language ||
    raw.mode !== cmd.mode ||
    raw.source_sha256 !== cmd.sha256 ||
    (raw.roi == null) !== (cmd.roi === null) ||
    !Array.isArray(raw.contexts) ||
    !Array.isArray(raw.segments) ||
    !raw.segments.length
  )
    throw Error('mismatch')
  const r = cmd.roi
  const roi = r ? { x: r[0], y: r[1], w: r[2], h: r[3] } : undefined
  const read = (segments: any[]) => {
    if (
      segments.some(
        (s) =>
          !s ||
          !Object.hasOwn(s, 'best_hypothesis') ||
          'best' in s ||
          'hypothesis' in s ||
          (s.best_hypothesis == null
            ? s.alternatives?.length
            : typeof s.best_hypothesis !== 'string' || !['AVSR/process', 'AVSR/session'].includes(s.route)),
      )
    )
      throw Error('mismatch')
    const list = importLab(JSON.stringify({ ...raw, segments }), frames, seconds, cmd.sha256, roi)
    const byStart = new Map(segments.map((s) => [s.start, s]))
    for (const row of list) {
      row.source = 'avsr'
      row.route = byStart.get(row.start).route
      row.mode = cmd.mode
    }
    return list
  }
  const list = read(raw.segments)
  let blocks: typeof list = []
  if (raw.contexts.length) {
    try {
      blocks = read(raw.contexts).filter((b) => b.end - b.start <= 20.001)
    } catch {
      // A missing or invalid secondary context must never suppress a valid short reading.
    }
  }
  const audits = compareReadings(list, blocks)
  return {
    list,
    audits,
    excluded: raw.segments.length - list.length,
    unavailable: raw.contexts.length - audits.length,
  }
}

export async function runBridge(
  token: string,
  cmd: Command,
  signal: AbortSignal,
  update: (step: Step) => void,
) {
  const job = crypto.randomUUID().replaceAll('-', '')
  let running = false
  signal.throwIfAborted()
  try {
    await request(token, 'start', { ...cmd, job }, signal)
    running = true
    for (;;) {
      signal.throwIfAborted()
      const res = await request(token, 'status', { job }, signal)
      if (res.state === 'done') {
        running = false
        return res.report
      }
      if (
        res.state !== 'tracking' &&
        (!['segments', 'contexts'].includes(res.state) ||
          !Number.isSafeInteger(res.current) ||
          !Number.isSafeInteger(res.total) ||
          res.current < 1 ||
          res.current > res.total)
      )
        throw Error('mismatch')
      update(res)
      await new Promise((resolve) => setTimeout(resolve, 1000))
    }
  } finally {
    if (running || signal.aborted) await request(token, 'cancel', { job }).catch(() => {})
  }
}

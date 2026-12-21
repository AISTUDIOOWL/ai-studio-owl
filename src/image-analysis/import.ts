import type { Region } from './vision.ts'
import type { Frame, Reading } from './analysis.ts'
import { enoughEvidence, indexAt } from './analysis.ts'

function clean(v: unknown) {
  const x =
    typeof v === 'string'
      ? v
      : v && typeof v === 'object' && 'text' in v
        ? v.text
        : v && typeof v === 'object' && 'hypothesis' in v
          ? v.hypothesis
          : ''
  if (typeof x !== 'string' || x.length > 1000) throw Error('length')
  // Keep external text out of the SRT control channel.
  return x
    .replace(/[\x00-\x1F\x7F\u202A-\u202E\u2066-\u2069<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

// Imported reports are never input to the visual model. Unsupported or partially
// scanned time ranges must not acquire captions from another file or another take.
export function importLab(
  json: string,
  frames: Frame[],
  seconds: number,
  digest = '',
  roi?: Region,
): Reading[] {
  const raw = JSON.parse(json.replace(/^\uFEFF/, ''))
  if (
    !raw ||
    raw.visual_only !== true ||
    raw.audio_used === true ||
    !Array.isArray(raw.segments) ||
    !raw.segments.length ||
    raw.segments.length > 5000 ||
    typeof raw.language !== 'string' ||
    !/^[a-z]{2,3}(-[A-Za-z]{2,8})?$/.test(raw.language)
  )
    throw Error('schema')
  if (raw.source_sha256 !== undefined && (!digest || raw.source_sha256 !== digest))
    throw Error('different-source')
  if (
    raw.roi != null &&
    (!roi ||
      (['x', 'y', 'w', 'h'] as const).some(
        (k) => !Number.isFinite(raw.roi[k]) || Math.abs(raw.roi[k] - roi[k]) > 0.00051,
      ))
  )
    throw Error('different-roi')
  const last = frames.at(-1)!
  const result: Reading[] = []
  let previous = 0
  for (const r of raw.segments) {
    if (
      !Number.isFinite(r.start) ||
      !Number.isFinite(r.end) ||
      r.start < previous ||
      r.end <= r.start ||
      r.end > seconds + 0.06
    )
      throw Error('times')
    previous = r.end
    if (r.start < frames[0].t - 0.0001 || r.end > last.t + last.duration + 0.06) continue
    const start = r.start,
      end = Math.min(r.end, seconds, last.t + last.duration)
    const text = clean(r.best_hypothesis ?? r.best ?? r.hypothesis ?? '')
    const alternatives = Array.isArray(r.alternatives)
      ? r.alternatives.slice(0, 10).map(clean).filter(Boolean)
      : []
    if (!text && !alternatives.length) continue
    const first = indexAt(frames, start),
      final = indexAt(frames, end - 0.00001)
    if (!enoughEvidence(frames.slice(first, final + 1))) continue
    result.push({
      start,
      end,
      text,
      language: raw.language,
      source: 'import',
      alternatives,
      english: raw.language === 'en' ? text : '',
      verified: false,
    })
  }
  if (!result.length) throw Error('unreadable')
  return result
}

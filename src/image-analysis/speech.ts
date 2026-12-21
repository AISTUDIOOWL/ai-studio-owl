import { enoughEvidence, indexAt, type Frame, type Reading } from './analysis.ts'

// Isolated visual references are opt-in *after* geometric analysis. No text or sound enters the feature vector.
export type Example = {
  language: string
  label: string
  english: string
  series: number[][]
  duration: number
}
export function features(frames: Frame[]) {
  if (!enoughEvidence(frames)) return
  const start = frames[0].t,
    duration = frames.at(-1)!.t - start
  if (duration > 5) return
  const series = Array.from({ length: Math.round(duration * 25) + 1 }, (_, i) => {
    const f = frames[indexAt(frames, start + i / 25)].face!
    return [f.gap * 3, f.width * 1.5, f.round, f.jaw, f.stretch]
  })
  return { series, duration }
}

// Banded dynamic time warping. Strongly dissimilar, short or ambiguous matches abstain.
function distance(a: number[][], b: number[][]) {
  const band = Math.max(4, Math.abs(a.length - b.length), Math.ceil(a.length * 0.18))
  let row = new Float64Array(b.length + 1).fill(Infinity)
  row[0] = 0
  for (let i = 1; i <= a.length; i++) {
    const next = new Float64Array(b.length + 1).fill(Infinity)
    for (let j = Math.max(1, i - band); j <= Math.min(i + band, b.length); j++) {
      const cost = Math.sqrt(a[i - 1].reduce((s, v, k) => s + (v - b[j - 1][k]) ** 2, 0))
      next[j] = cost + Math.min(row[j - 1], row[j] + 0.035, next[j - 1] + 0.035)
    }
    row = next
  }
  return row[b.length] / Math.max(a.length, b.length)
}

export function match(frames: Frame[], library: Example[], language: string) {
  const target = features(frames)
  const entries = library.filter((e) => e.language === language)
  if (!target || new Set(entries.map((e) => e.label)).size < 2) return
  const ranked = entries
    .map((e) => ({
      e,
      d:
        Math.abs(Math.log(e.duration / target.duration)) > 0.42
          ? Infinity
          : distance(e.series, target.series),
    }))
    .sort((a, b) => a.d - b.d)
  const best = ranked[0]
  // An exact replay of a labelled sample cannot independently corroborate its label.
  if (best.d < 1e-9 || best.d > 0.145) return
  const others = ranked.filter((x) => x.e.label !== best.e.label && x.d < 0.19 && x.d - best.d < 0.06)
  if (others.length)
    return { alternatives: [...new Set([best.e.label, ...others.map((x) => x.e.label)])].slice(0, 4) }
  return { chosen: best.e, alternatives: [] }
}

// A CTC blank is not evidence of a missing word. Unknown or low-support tokens block a
// whole word, including adjacent subword pieces. Never fill gaps with a language model.
export function decode(logs: Float32Array, tokens: string[]) {
  const n = tokens.length
  if (n < 3 || logs.length % n) throw Error('vocabulary')
  let last = -1,
    weak = false,
    skipped = false
  const alternatives = new Set<string>(),
    words: string[] = []
  let word = ''
  function finish() {
    if (weak) {
      words.push('[…]')
      skipped = true
    } else if (word) words.push(word)
    word = ''
    weak = false
  }
  for (let i = 0; i < logs.length; i += n) {
    if (!Number.isFinite(logs[i]) || logs[i] > 0.001) throw Error('expected log probabilities')
    let best = 0,
      second = 1
    for (let j = 1; j < n; j++) {
      if (!Number.isFinite(logs[i + j]) || logs[i + j] > 0.001) throw Error('expected log probabilities')
      if (logs[i + j] > logs[i + best]) {
        second = best
        best = j
      } else if (best === second || logs[i + j] > logs[i + second]) second = j
    }
    if (best !== last && best !== 0 && best !== n - 1) {
      const token = tokens[best]
      if (token.startsWith('▁')) finish()
      if (logs[i + best] < Math.log(0.72) || logs[i + best] - logs[i + second] < 1.2 || /[<>]/.test(token)) {
        weak = true
        if (second !== 0 && second !== n - 1 && logs[i + second] > -2.4)
          alternatives.add(token + ' / ' + tokens[second])
      }
      word += token.replaceAll('▁', '')
    }
    last = best
  }
  finish()
  const text = words.some((w) => w !== '[…]') ? words.join(' ') : ''
  return { text, skipped, alternatives: [...alternatives].slice(0, 4) }
}

type LocalTranslator = { translate: (s: string) => Promise<string>; destroy: () => void }
type TranslateAPI = {
  create: (o: { sourceLanguage: string; targetLanguage: string }) => Promise<LocalTranslator>
}
export async function translate(reading: Reading, target = 'en') {
  if (!reading.text || reading.text.includes('[…]')) throw Error('gap')
  if (reading.language === target) return reading.text
  const [result] = await translateWindows([reading], reading.language, target)
  return result.text
}

async function translateWindows(rows: Reading[], source: string, target: string, signal?: AbortSignal) {
  if (!rows.length) return []
  signal?.throwIfAborted()
  const api = (globalThis as typeof globalThis & { Translator?: TranslateAPI }).Translator
  if (!api) throw Error('unavailable')
  const translator = await api.create({ sourceLanguage: source, targetLanguage: target })
  try {
    const results: { row: Reading; text: string }[] = []
    for (const row of rows) {
      signal?.throwIfAborted()
      const text = (await translator.translate(row.text)).trim()
      signal?.throwIfAborted()
      if (!text || text.length > 4000) throw Error('empty')
      results.push({ row, text })
    }
    return results
  } finally {
    translator.destroy()
  }
}

export function translateReviewed(rows: Reading[], source: string, target: string, signal: AbortSignal) {
  const selected = rows.filter(
    (v) =>
      v.review?.rank &&
      v.language === source &&
      source !== target &&
      v.text &&
      !v.text.includes('[…]') &&
      !v.translations?.[target] &&
      !(target === 'en' && v.english),
  )
  return translateWindows(selected, source, target, signal)
}

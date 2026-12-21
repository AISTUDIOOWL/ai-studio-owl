import type { Reading } from './analysis.ts'
import type { Fusion } from './fusion.ts'

// Word comparison ignores case and punctuation, but retains diacritics and internal apostrophes.
const words = (s: string) =>
  s
    .normalize('NFC')
    .toLowerCase()
    .replaceAll('’', "'")
    .match(/[\p{L}\p{M}\p{N}]+(?:'[\p{L}\p{M}\p{N}]+)*/gu) ?? []

function edits(a: string[], b: string[]) {
  const row = Uint32Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let diagonal = row[0]
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const above = row[j]
      row[j] = Math.min(above + 1, row[j - 1] + 1, diagonal + Number(a[i - 1] !== b[j - 1]))
      diagonal = above
    }
  }
  return row[b.length]
}

export function measure(reference: string, prediction: string) {
  if (reference.length > 1000 || prediction.length > 1000) throw Error('length')
  const a = words(reference),
    b = words(prediction)
  if (!a.length || /\[|…/.test(reference + prediction)) throw Error('incomplete')
  const chars = Array.from(a.join(''))
  return {
    wordEdits: edits(a, b),
    referenceWords: a.length,
    charEdits: edits(chars, Array.from(b.join(''))),
    referenceChars: chars.length,
  }
}

export const original = (r: Reading) => r.review?.original ?? r.text

// Compare each candidate by replacing just one window in the original block.
// A context from the same model is not ground truth. Never auto-select by distance.
export function choices(r: Reading, rows: Reading[], audits: Fusion[]) {
  const block = audits.find(
    (a) =>
      a.source === r.source &&
      a.language === r.language &&
      a.start <= r.start + 0.0001 &&
      a.end >= r.end - 0.0001,
  )
  const group = block
    ? rows.filter((item) => item.start >= block.start - 0.0001 && item.end <= block.end + 0.0001)
    : []
  const context = words(block?.context ?? '')
  const compatible =
    block &&
    group.includes(r) &&
    group.map(original).join(' ') === block.windows &&
    context.length > 0 &&
    context.length <= 320 &&
    !/\[|…/.test(block.context + block.windows)
  const candidates = [original(r), ...r.alternatives].map((text, i) => {
    const candidate = compatible ? words(group.map((v) => (v === r ? text : original(v))).join(' ')) : []
    return {
      text,
      rank: i + 1,
      distance:
        candidate.length && candidate.length <= 320 && !/\[|…/.test(text)
          ? edits(candidate, context)
          : undefined,
    }
  })
  return candidates.sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity) || a.rank - b.rank)
}

export function choose(r: Reading, rank: number) {
  const first = original(r)
  const text = rank === 0 ? '' : [first, ...r.alternatives][rank - 1]
  if (text === undefined) throw Error('rank')
  if (text !== r.text) {
    r.text = text
    r.english = r.language === 'en' ? text : ''
    delete r.translations
  }
  r.review = { original: first, rank }
  r.verified = false
}

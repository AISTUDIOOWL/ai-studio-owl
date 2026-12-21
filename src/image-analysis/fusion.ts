import { enoughEvidence, type Frame, type Reading } from './analysis.ts'
export function contexts(groups: Frame[][]) {
  const result: Frame[][] = []
  let batch: Frame[][] = []
  function flush() {
    if (batch.length > 1) {
      const group = batch.flat()
      if (enoughEvidence(group)) result.push(group)
    }
    batch = []
  }
  for (const group of groups) {
    if (!group.length) {
      flush()
      continue
    }
    const prev = batch.at(-1)?.at(-1)
    if (
      prev &&
      (Math.abs(prev.t + prev.duration - group[0].t) > 0.0001 ||
        group.at(-1)!.t - batch[0][0].t > 19.96 ||
        group[0].cut ||
        group[0].jump)
    )
      flush()
    batch.push(group)
  }
  flush()
  return result
}
const key = (w: string) =>
  w
    .normalize('NFC')
    .toLowerCase()
    .replace(/^[.,!?¡¿;:]+|[.,!?¡¿;:]+$/gu, '')
// Align only primary hypotheses. Neither alternatives nor a raw decoder score cast extra votes.
export function agreement(parts: Reading[], block: Reading) {
  if (
    parts.length < 2 ||
    !block.text ||
    parts.some(
      (r, i) =>
        !r.text ||
        r.language !== block.language ||
        r.source !== block.source ||
        Math.abs(r.start - (i ? parts[i - 1].end : block.start)) > 0.0001,
    ) ||
    Math.abs(parts.at(-1)!.end - block.end) > 0.0001
  )
    return
  const windows = parts.map((r) => r.text).join(' '),
    a = windows.trim().split(/\s+/),
    b = block.text.trim().split(/\s+/)
  if (a.length > 320 || b.length > 320) return
  const u = a.map(key),
    v = b.map(key)
  const dp = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1))
  for (let i = 0; i <= a.length; i++) dp[i][0] = i
  for (let j = 0; j <= b.length; j++) dp[0][j] = j
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + Number(u[i - 1] !== v[j - 1]),
      )
  let i = a.length,
    j = b.length,
    matched = 0
  const aligned: { window: string | null; context: string | null; agreed: boolean }[] = []
  while (i || j) {
    if (i && j && dp[i][j] === dp[i - 1][j - 1] + Number(u[i - 1] !== v[j - 1])) {
      const agreed = u[i - 1] === v[j - 1] && !!u[i - 1] && !/\[|…|<unk>/.test(u[i - 1])
      if (agreed) matched++
      aligned.push({ window: a[--i], context: b[--j], agreed })
    } else if (i && dp[i][j] === dp[i - 1][j] + 1)
      aligned.push({ window: a[--i], context: null, agreed: false })
    else aligned.push({ window: null, context: b[--j], agreed: false })
  }
  aligned.reverse()
  return {
    start: block.start,
    end: block.end,
    source: block.source,
    language: block.language,
    context: block.text,
    alternatives: block.alternatives,
    aligned,
    matched,
    windows,
    consensus: aligned.map((x) => (x.agreed ? x.window : '[…]')).join(' '),
    verified: false as const,
  }
}
export type Fusion = NonNullable<ReturnType<typeof agreement>>
export function compareReadings(rows: Reading[], blocks: Reading[]) {
  const result: Fusion[] = []
  let i = 0
  for (const b of blocks) {
    while (i < rows.length && rows[i].start < b.start - 0.0001) i++
    const start = i
    while (i < rows.length && rows[i].end <= b.end + 0.0001) i++
    const audit = agreement(rows.slice(start, i), b)
    if (audit) result.push(audit)
  }
  return result
}

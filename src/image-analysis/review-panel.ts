import type { Reading } from './analysis.ts'
import type { Fusion } from './fusion.ts'
import { $, input, button, select, t } from './ui.ts'
import { choices, choose, original, measure } from './review.ts'

export function setupReview(change: () => void) {
  const group = $('review'),
    options = select('candidate'),
    reference = input('reference')
  let current: Reading | undefined
  let context: Fusion[] | undefined
  const score = () => {
    const acc = current?.accuracy
    const ratio = (errors: number, total: number) =>
      ((100 * errors) / total).toFixed(1) + '% (' + errors + '/' + total + ')'
    $('accuracy').textContent = acc
      ? 'WER ' +
        ratio(acc.wordEdits, acc.referenceWords) +
        ' · CER ' +
        ratio(acc.charEdits, acc.referenceChars)
      : ''
  }
  button('applyCandidate').onclick = () => {
    if (!current) return
    choose(current, Number(options.value))
    current = undefined
    change()
  }
  button('compareReference').onclick = () => {
    if (!current) return
    try {
      current.accuracy = measure(reference.value, original(current))
      score()
      reference.value = ''
    } catch {
      $('accuracy').textContent = t(
        'Use a complete reference and an estimate without gaps.',
        'Use uma referência completa e uma hipótese sem lacunas.',
        'Usa una referencia completa y una hipótesis sin huecos.',
      )
    }
  }
  function refresh(busy: boolean) {
    reference.disabled =
      options.disabled =
      button('applyCandidate').disabled =
      button('compareReference').disabled =
        busy
  }
  function show(row: Reading | undefined, rows: Reading[], audits: Fusion[]) {
    const next = row && (row.source === 'avsr' || row.source === 'import') && original(row) ? row : undefined
    if (next === current && audits === context) return
    context = audits
    current = next
    group.hidden = !current
    reference.value = ''
    options.replaceChildren()
    score()
    if (!current) return
    for (const candidate of choices(current, rows, audits)) {
      const diff = candidate.distance === undefined ? '' : 'Δ ' + candidate.distance + ' · '
      const label = diff + '#' + candidate.rank + ' · ' + candidate.text
      options.add(new Option(label, String(candidate.rank)))
    }
    options.add(new Option(t('[…] Omit window', '[…] Omitir janela', '[…] Omitir intervalo'), '0'))
    options.value = String(current.review?.rank ?? 1)
    $('primaryReading').textContent = t('Original', 'Original', 'Original') + ' · ' + original(current)
  }
  return { show, refresh }
}

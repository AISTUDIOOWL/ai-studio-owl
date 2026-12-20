import test from 'node:test'
import assert from 'node:assert/strict'
import {
  clock,
  luminance,
  indexAt,
  shape,
  phones,
  spans,
  enoughEvidence,
  subtitle,
  chooseFace,
  ids,
} from '../src/image-analysis/analysis.ts'
import { decode, features, match } from '../src/image-analysis/speech.ts'

const sequence = (bias = 0) =>
  Array.from({ length: 16 }, (_, i) => ({
    t: i * 0.04,
    duration: 0.04,
    count: 1,
    cut: false,
    jump: false,
    light: 0.5,
    change: 0.05,
    still: false,
    face: {
      gap: 0.025 + 0.22 * Math.sin((Math.PI * i) / 15) + bias,
      quality: 'ok',
      width: 0.47,
      round: 0.18,
      jaw: 0.16,
      stretch: 0.06,
    },
  }))
test('timestamps use the presentation time, including variable frame rates and long media', () => {
  assert.equal(clock(3661.9996), '01:01:02.000')
  assert.equal(indexAt([{ t: 0 }, { t: 0.04 }, { t: 0.12 }, { t: 0.5 }], 0.11), 1)
  assert.equal(indexAt([{ t: 0 }, { t: 0.04 }, { t: 0.12 }, { t: 0.5 }], 0.12), 2)
})
test('a cut and a still frame are different from missing samples', () => {
  const a = luminance(Uint8ClampedArray.of(0, 0, 0, 255))
  const b = luminance(Uint8ClampedArray.of(255, 255, 255, 255), a.pixels)
  assert.equal(a.still, false)
  assert.equal(b.cut, true)
  assert.equal(luminance(Uint8ClampedArray.of(255, 255, 255, 255), b.pixels).still, true)
})
test('a single image, missing observations, jumps, bad angles and long gaps block a reading', () => {
  assert.equal(enoughEvidence(sequence()), true)
  assert.equal(enoughEvidence(sequence().slice(0, 1)), false)
  for (const patch of [
    { cut: true },
    { jump: true },
    { t: 3 },
    { face: undefined },
    { face: { quality: 'profile' } },
  ]) {
    const bad = sequence()
    Object.assign(bad[7], patch)
    assert.equal(enoughEvidence(bad), false)
    assert.equal(features(bad), undefined)
    assert.ok(spans(bad).every((x) => x.start >= 7 || x.end < 7))
  }
  assert.equal(enoughEvidence(sequence().map((f) => ({ ...f, face: { ...f.face, gap: 0.01 } }))), false)
})
test('face focus uses spatial continuity and auto mode abstains on multiple faces', () => {
  const make = (x) => ({ xy: new Float32Array(ids.flatMap(() => [x, 0.5])), mouthPx: 55, quality: 'ok' })
  assert.equal(chooseFace([make(0.7), make(0.25)], 'auto').face.quality, 'multiple')
  const a = make(0.7),
    b = make(0.25)
  assert.equal(chooseFace([a, b], 'left').face, b)
  assert.equal(chooseFace([a, b], 'right').face, a)
  assert.equal(chooseFace([a, b], 'right', b).face, b)
  assert.equal(chooseFace([a], 'right', b).jump, true)
})
test('visual alternatives for a closure stay ambiguous, including Arabic', () => {
  assert.equal(shape(sequence()[0].face), 'closed')
  assert.match(phones('closed', 'ar'), /ب.*م/)
  assert.match(phones('closed', 'pt'), /p.*b.*m/)
  assert.equal(phones('unknown', 'ar'), '')
})
test('isolated reference matcher rejects missing classes, ambiguous neighbours and unrelated motion', () => {
  const example = (label, bias) => ({ language: 'pt', label, english: label, ...features(sequence(bias)) })
  const a = example('A', 0.003),
    b = example('B', 0.23),
    c = example('C', 0.004)
  assert.equal(match(sequence(), [a], 'pt'), undefined)
  assert.equal(match(sequence(0.003), [a, b], 'pt'), undefined)
  assert.equal(match(sequence(), [a, b], 'ar'), undefined)
  assert.equal(match(sequence(), [a, b], 'pt').chosen.label, 'A')
  assert.deepEqual(match(sequence(), [a, c], 'pt').alternatives, ['A', 'C'])
  assert.equal(match(sequence(0.4), [a, b], 'pt'), undefined)
})
test('visual CTC collapses repeats and preserves missing words without completing their subwords', () => {
  const tokens = ['<blank>', '▁A', '▁B', 'C', '<eos>']
  const row = (n) => tokens.map((_, i) => (i === n ? 0 : -40))
  const logs = Float32Array.from([...row(1), ...row(1), ...row(0), ...row(2), ...row(3), ...row(4)])
  assert.equal(decode(logs, tokens).text, 'A BC')
  const weak = Float32Array.from([...row(1), -8, -0.9, -0.6, -8, -8, ...row(3), ...row(0)])
  const result = decode(weak, tokens)
  assert.equal(result.text, 'A […]')
  assert.equal(result.alternatives.length, 1)
  assert.equal(decode(Float32Array.from(row(0)), tokens).text, '')
})
test('SRT rebases the interval and labels unverified text and every unreadable gap', () => {
  const text = subtitle([{ start: 11, end: 12, english: 'Example', verified: false }], 10, 13)
  assert.equal((text.match(/Unreadable/g) || []).length, 2)
  assert.match(text, /00:00:01,000 --> 00:00:02,000\n\[Unverified visual hypothesis\] Example/)
  assert.equal(subtitle([], 6, 7.5), '1\n00:00:00,000 --> 00:00:01,500\n[Unreadable]\n')
})

import { importLab } from '../src/image-analysis/import.ts'
import { speechWindows, visemes } from '../src/image-analysis/analysis.ts'
test('lab imports require a visual report, a matching interval and clear visual coverage', () => {
  const frames = sequence()
  const segment = { start: 0, end: 0.6, best_hypothesis: { text: 'A' }, alternatives: ['B'] }
  function read(changes = {}) {
    return importLab(
      JSON.stringify({ language: 'en', visual_only: true, segments: [segment], ...changes }),
      frames,
      0.64,
    )
  }
  assert.equal(read()[0].verified, false)
  assert.equal(read()[0].english, 'A')
  assert.equal(read({ language: 'ar' })[0].english, '')
  assert.match(subtitle(read(), 0, 0.64), /Unverified imported hypothesis/)
  assert.deepEqual(read()[0].alternatives, ['B'])
  assert.throws(() => read({ visual_only: false }))
  assert.throws(() => read({ segments: [segment, segment] }))
  assert.throws(() => read({ segments: [{ ...segment, end: 7 }] }))
  frames[5].face = undefined
  assert.throws(() => read())
})
test('sustained visemes require an observed motion sequence', () => {
  assert.ok(visemes(sequence()).length)
  assert.equal(visemes(sequence().map((f) => ({ ...f, face: { ...f.face, gap: 0.01 } }))).length, 0)
})

test('hash-bound lab reports do not attach to a different file', () => {
  const json = JSON.stringify({
    language: 'pt',
    visual_only: true,
    source_sha256: 'a'.repeat(64),
    segments: [{ start: 0, end: 0.6, best_hypothesis: { text: 'teste' } }],
  })
  assert.throws(() => importLab(json, sequence(), 0.64, 'b'.repeat(64)), /different-source/)
  assert.equal(importLab(json, sequence(), 0.64, 'a'.repeat(64))[0].source, 'import')
})

test('batch processing reuses adaptive boundaries but never bridges an unusable frame', () => {
  const frames = [...sequence(), ...sequence(), ...sequence()].map((f, i) => ({ ...f, t: i * 0.04 }))
  const cuts = [0.64, 1.28, 1.92]
  assert.deepEqual(
    speechWindows(frames, cuts).map((g) => g.length),
    [16, 16, 16],
  )
  frames[23].face = undefined
  frames[24].jump = true
  frames[42].cut = true
  const batches = speechWindows(frames, cuts)
  assert.ok(batches.every((b) => enoughEvidence(b) && b.every((f) => !f.cut && !f.jump && f.face)))
  assert.equal(new Set(batches.flat()).size, batches.flat().length)
  assert.match(subtitle([{ start: 0, end: 1, text: '', english: '', verified: false }], 0, 1), /Unreadable/)
})

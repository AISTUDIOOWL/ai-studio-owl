import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ids, subtitle } from '../src/image-analysis/analysis.ts'
import { contexts, agreement, compareReadings } from '../src/image-analysis/fusion.ts'
import { rotation, region, signal, trace, gazeReport } from '../src/image-analysis/vision.ts'
import { importLab } from '../src/image-analysis/import.ts'
function frame(i, shift = 0) {
  const xy = new Float32Array(ids.length * 2)
  const set = (k, x, y) => xy.set([x / 1000, y / 500], ids.indexOf(k) * 2)
  for (const [offset, a, b, t, l, k] of [
    [100, 33, 133, 159, 145, 468],
    [250, 362, 263, 386, 374, 473],
  ]) {
    set(a, offset, 100)
    set(b, offset + 50, 100)
    set(t, offset + 25, 92)
    set(l, offset + 25, 108)
    set(k, offset + 25 + shift, 100)
  }
  return {
    t: i * 0.04,
    duration: 0.04,
    cut: false,
    jump: false,
    still: false,
    change: 0.01,
    face: { xy, gap: i % 2 ? 0.16 : 0, quality: 'ok', blink: 0, pose: { yaw: 0, pitch: 0, roll: 0 } },
  }
}
const read = (start, end, text) => ({
  start,
  end,
  text,
  source: 'import',
  alternatives: [],
  verified: false,
  language: 'pt',
  english: '',
})
const run = (f, p) => signal(f, p, 1000, 500)
test('004B preserves raw hypotheses, abstains on disagreements and rejects unrelated context', () => {
  const a = [read(0, 3, 'uma tarde'), read(3, 8, 'de sol')]
  const b = read(0, 8, 'UMA manhã de sol')
  a[0].alternatives = ['uma manhã']
  const original = JSON.stringify(a)
  const [result] = compareReadings(a, [b])
  assert.equal(result.matched, 3)
  assert.equal(result.consensus, 'uma […] de sol')
  assert.equal(result.verified, false)
  assert.equal(JSON.stringify(a), original)
  assert.equal(agreement(a, { ...b, language: 'en' }), undefined)
  assert.equal(agreement(a, { ...b, source: 'ctc' }), undefined)
  assert.equal(agreement(a, { ...b, end: 10 }), undefined)
})
test('004B insertions, deletions, unknown tokens and gaps are not evidence', () => {
  const a = [read(0, 1, 'uma […]'), read(1, 2, 'luz')]
  assert.equal(agreement(a, read(0, 2, 'uma […] grande luz')).consensus, 'uma […] […] luz')
  assert.equal(agreement(a, read(0, 2, 'uma luz')).consensus, 'uma […] luz')
  a[1].start = 1.2
  assert.equal(agreement(a, read(0, 2, 'uma luz')), undefined)
})
test('004B context requires motion and continuity within 20 seconds', () => {
  const parts = Array.from({ length: 5 }, (_, k) => Array.from({ length: 120 }, (_, i) => frame(k * 120 + i)))
  assert.deepEqual(
    contexts(parts).map((g) => g.length),
    [480],
  )
  const [a, b, c] = parts
  assert.equal(contexts([a, c]).length, 0)
  b[0].jump = true
  assert.equal(contexts([a, b]).length, 0)
  b[0].jump = false
  b[10].cut = true
  assert.equal(contexts([a, b]).length, 0)
  assert.equal(contexts([a]).length, 0)
})
test('004B multilingual subtitles retain attribution and missing text', () => {
  const r = read(0.2, 0.5, 'olá')
  r.translations = { es: 'hola' }
  assert.match(subtitle([r], 0, 1, 'pt'), /Hipótese importada sem verificação\] olá/)
  assert.match(subtitle([r], 0, 1, 'es'), /sin verificar\] hola/)
  assert.match(subtitle([r], 0, 1, 'en'), /English translation unavailable/)
  assert.match(subtitle([r], 0, 1, 'pt'), /Ilegível/)
})
test('004C clamps reversed selection and refuses degenerate regions', () => {
  assert.deepEqual(region({ x: 0.75, y: 1.1 }, { x: 0.25, y: 0.5 }), { x: 0.25, y: 0.5, w: 0.5, h: 0.5 })
  assert.equal(region({ x: 0.5, y: 0.5 }, { x: 0.53, y: 0.52 }), undefined)
})
test('004C refuses mismatched crops, audio and file hashes', () => {
  const rows = Array.from({ length: 25 }, (_, i) => frame(i)),
    roi = { x: 0.2, y: 0.1, w: 0.4, h: 0.6 }
  const report = {
    language: 'pt',
    visual_only: true,
    roi,
    source_sha256: 'a'.repeat(64),
    segments: [{ start: 0, end: 1, best_hypothesis: 'teste' }],
  }
  const load = (r, b = roi) => importLab(JSON.stringify(r), rows, 1, report.source_sha256, b)
  assert.equal(load(report)[0].text, 'teste')
  assert.throws(() => load(report, { ...roi, x: 0.4 }), /different-roi/)
  assert.throws(() => load({ ...report, audio_used: true }), /schema/)
  assert.throws(() => load({ ...report, source_sha256: 'b'.repeat(64) }), /different-source/)
})
test('004C strips scale and translation in either storage order', () => {
  const m = [Math.sqrt(3), 0, -1, 0, 0, 2, 0, 0, 1, 0, Math.sqrt(3), 0, 20, 10, -40, 1]
  const rows = m.map((_, i) => m[(i % 4) * 4 + Math.floor(i / 4)])
  for (const a of [m, rows]) assert.ok(Math.abs(rotation(a).yaw - 30) < 1e-6)
  assert.equal(rotation(), undefined)
  assert.equal(rotation(new Float32Array(16)), undefined)
})
test('004D bilateral relative vectors, fixation and saccade candidates', () => {
  const frames = Array.from({ length: 6 }, (_, i) => frame(i, i === 5 ? 7 : 0))
  for (const [i, f] of frames.entries()) assert.equal(run(f, frames[i - 1]), 'ok')
  assert.equal(frames[0].gaze.state, 'sample')
  assert.equal(frames[4].gaze.state, 'fixation')
  assert.equal(frames[5].gaze.state, 'saccade')
  assert.ok(frames[5].gaze.left.x > 0.5 && frames[5].gaze.right.x > 0.5)
  const report = gazeReport(frames)
  assert.equal(report.dwell_ms[4], 200)
  assert.equal(report.events.length, 2)
  assert.equal(report.events[0].start, 0)
})
test('004D rejects poor pose, blink, jumps, rapid head motion and ambiguity', () => {
  const p = frame(0)
  run(p)
  const f = frame(1)
  f.face.pose.yaw = 12
  assert.equal(run(f, p), 'turn')
  f.face.pose.yaw = 60
  assert.equal(run(f, p), 'pose')
  f.face.pose.yaw = 0
  f.face.blink = 0.8
  assert.equal(run(f, p), 'blink')
  f.face.blink = 0
  f.jump = true
  assert.equal(run(f, p), 'tracking')
  f.jump = false
  f.face.quality = 'multiple'
  assert.equal(run(f, p), 'tracking')
  delete f.face
  assert.equal(run(f, p), 'tracking')
  assert.equal(f.gaze, undefined)
})
test('004D dwell is clipped to window and history resets across gaps and cuts', () => {
  const frames = Array.from({ length: 90 }, (_, i) => frame(i))
  for (const [i, f] of frames.entries()) run(f, frames[i - 1])
  assert.equal(trace(frames, 89, 1).ms[4], 1000)
  assert.equal(trace(frames, 89, 3).ms[4], 3000)
  delete frames[84].gaze
  assert.equal(trace(frames, 89, 2).ms[4], 200)
  frames[88].cut = true
  assert.equal(trace(frames, 89, 2).ms[4], 40)
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { currentRelease, roadmap, stageFromHash } from '../src/image-analysis/roadmap-data.ts'

const pt = roadmap((en, pt) => pt)
test('Roadmap links land on one of the ten public stages and ignore unrelated hashes', () => {
  assert.equal(pt.length, 10)
  for (const [i, stage] of pt.entries()) {
    assert.equal(stage.code, String(i + 1).padStart(3, '0'))
    assert.equal(stageFromHash(pt, '#roadmap-' + stage.code), i)
  }
  assert.equal(pt.filter((s) => s.phase === 'next').length, 1)
  assert.equal(pt[stageFromHash(pt, '#roadmap')].phase, 'next')
  for (const hash of ['', '#guide', '#roadmap-005junk', '#roadmap-000', '#roadmap-99']) {
    assert.equal(stageFromHash(pt, hash), -1)
  }
})
test('The UI release matches the visual report and keeps speech validation distinct from shipped tools', () => {
  const report = readFileSync(new URL('../src/image-analysis/export.ts', import.meta.url), 'utf8')
  assert.ok(report.includes('OWL Image Analysis / ' + currentRelease))
  assert.deepEqual(
    pt.find((s) => s.code === '004').tasks.map((t) => [t.code, t.phase]),
    [
      ['004A', 'testing'],
      ['004B', 'live'],
      ['004C', 'live'],
      ['004D', 'live'],
    ],
  )
  assert.equal(pt.find((s) => s.phase === 'next').code, '005')
  assert.deepEqual(
    pt[4].tasks.map((t) => t.code),
    Array.from('ABCDEFGHI', (c) => '005' + c),
  )
  assert.equal(pt.at(-1).target, '1.0.0')
  assert.ok(pt.filter((s) => s.phase === 'planned').every((s) => s.target && !s.action))
})
test('All three localizations supply the same stages, task codes and fully populated copy', () => {
  for (let i = 0; i < 3; i++) {
    const data = roadmap((...variants) => {
      assert.equal(variants.length, 3)
      assert.ok(variants[i].trim())
      return variants[i]
    })
    const structure = (rows) =>
      rows.map((s) => [s.code, s.phase, s.target, s.action, s.tasks?.map((t) => [t.code, t.phase])])
    assert.deepEqual(structure(data), structure(pt))
    for (const s of data) {
      assert.ok(s.title && s.short && s.overview && s.tip)
      for (const t of s.tasks ?? []) assert.ok(t.name && t.text)
    }
  }
})

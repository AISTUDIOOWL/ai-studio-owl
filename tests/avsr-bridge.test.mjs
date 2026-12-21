import { test } from 'node:test'
import assert from 'node:assert/strict'
import { command, validatedReadings, pair, runBridge } from '../src/image-analysis/bridge.ts'
import { choose, choices, original, measure } from '../src/image-analysis/review.ts'
import { translateReviewed } from '../src/image-analysis/speech.ts'
import { subtitle } from '../src/image-analysis/analysis.ts'

const sha = 'ab'.repeat(32)
const frames = Array.from({ length: 50 }, (_, i) => ({
  t: i / 25,
  duration: 0.04,
  face: { quality: 'ok', gap: i % 2 ? 0.14 : 0 },
}))
const row = (start, end, text, alternatives = []) => ({
  start,
  end,
  best_hypothesis: text,
  alternatives,
  route: 'AVSR/session',
})
const data = {
  complete: true,
  audio_used: false,
  visual_only: true,
  source_sha256: sha,
  mode: 'advanced',
  language: 'pt',
  roi: null,
  segments: [row(0, 1, 'um prato', [{ text: 'um pato' }, { text: 'um pato branco' }]), row(1, 2, 'na lagoa')],
  contexts: [row(0, 2, 'um pato na lagoa')],
}
const cmd = command('pt', 'advanced', sha)
const read = (change = {}) => validatedReadings({ ...data, ...change }, cmd, frames, 2)

test('005A rejects incomplete, mismatched or unsupported results and preserves safe windows', () => {
  for (const fix of [
    { language: 'es' },
    { mode: 'fast' },
    { source_sha256: undefined },
    { roi: {} },
    { visual_only: false },
    { audio_used: true },
    { complete: false },
    { segments: [{ ...row(0, 1, 'hello'), route: 'other' }] },
    { segments: [{ ...row(0, 1, null), best: 'invented' }] },
  ])
    assert.throws(() => read(fix))
  const result = read({ contexts: [row(0, 20, 'invalid')] })
  assert.equal(result.list.length, 2)
  assert.equal(result.unavailable, 1)
  assert.equal(result.list[0].route, 'AVSR/session')
  assert.equal(result.list[0].source, 'avsr')
  assert.equal(result.list[0].verified, false)
  const sub = { ...cmd, roi: [0.25, 0.1, 0.5, 0.7] }
  assert.throws(() => validatedReadings(data, sub, frames, 2))
  const cropped = { ...data, roi: { x: 0.25, y: 0.1, w: 0.5, h: 0.7 } }
  assert.equal(validatedReadings(cropped, sub, frames, 2).audits.length, 1)
})

test('005B only explicitly selected routes with matching language are accepted', () => {
  for (const language of ['pt', 'en', 'es']) {
    const req = command(language, 'advanced', sha)
    assert.equal(validatedReadings({ ...data, language }, req, frames, 2).list[0].language, language)
  }
  assert.throws(() => command('fr', 'fast', sha))
  assert.throws(() => command('pt', 'bad', sha))
  assert.throws(() => command('pt', 'deep', 'a'))
})

test('005A client uses authenticated loopback only, sends no file and cancels its own job', async (t) => {
  const calls = [],
    token = 'e'.repeat(32)
  const c = new AbortController()
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    assert.match(url, /^http:\/\/127\.0\.0\.1:18741\/v1\//)
    assert.equal(opts.headers.Authorization, 'Bearer ' + token)
    assert.equal(opts.credentials, 'omit')
    assert.equal(opts.redirect, 'error')
    const path = url.split('/').at(-1)
    calls.push([path, JSON.parse(opts.body)])
    if (path === 'pair')
      return Response.json({ protocol: 1, models: [{ language: 'pt', lm_weight: 0.3, symbols: 43 }] })
    if (path === 'status') {
      c.abort()
      c.signal.throwIfAborted()
    }
    return Response.json({ state: 'tracking' })
  })
  await assert.rejects(pair('bad', c.signal))
  assert.equal((await pair(token, c.signal)).length, 1)
  await assert.rejects(runBridge(token, cmd, c.signal, () => {}))
  assert.deepEqual(
    calls.map(([path]) => path),
    ['pair', 'start', 'status', 'cancel'],
  )
  assert.deepEqual(calls[1][1], { ...cmd, job: calls[3][1].job })
  assert(!JSON.stringify(calls).includes(token))
})

test('005C keeps original text and native rank when the context favours an alternative', () => {
  const { list, audits } = read()
  const r = list[0]
  const candidates = choices(r, list, audits)
  assert.equal(candidates[0].rank, 2)
  assert.equal(candidates[0].distance, 0)
  assert.equal(r.text, 'um prato')
  r.english = 'a plate'
  r.translations = { es: 'un plato' }
  choose(r, 2)
  assert.equal(r.text, 'um pato')
  assert.equal(original(r), 'um prato')
  assert.equal(r.english, '')
  assert.equal(r.translations, undefined)
  assert.equal(r.verified, false)
  assert.deepEqual(choices(r, list, audits), candidates)
  assert.equal(choices(r, list, [])[0].rank, 1)
  assert.throws(() => choose(r, 7))
  choose(r, 1)
  assert.equal(r.text, 'um prato')
})

test('005E rejects small mouths, profiles, occlusions and tracking gaps without borrowing text', () => {
  for (const quality of ['small', 'profile', 'clipped', 'blur', 'multiple']) {
    const copy = structuredClone(frames)
    copy[10].face.quality = quality
    const result = validatedReadings(data, cmd, copy, 2)
    assert.equal(result.list.length, 1)
    assert.equal(result.excluded, 1)
    assert.equal(result.audits.length, 0)
    assert.equal(result.list[0].start, 1)
  }
})

test('005F and 005G translate reviewed rows in one session and preserve timing and missing rows', async (t) => {
  let created = 0,
    destroyed = 0
  const old = globalThis.Translator
  t.after(() => {
    if (old === undefined) delete globalThis.Translator
    else globalThis.Translator = old
  })
  globalThis.Translator = {
    async create({ sourceLanguage, targetLanguage }) {
      assert.equal(sourceLanguage, 'pt')
      assert.equal(targetLanguage, 'es')
      created++
      return {
        translate: async (s) => 'es ' + s,
        destroy: () => {
          destroyed++
        },
      }
    },
  }
  const { list } = read(),
    signal = new AbortController().signal
  assert.equal((await translateReviewed(list, 'pt', 'es', signal)).length, 0)
  choose(list[0], 2)
  choose(list[1], 1)
  const out = await translateReviewed(list, 'pt', 'es', signal)
  assert.deepEqual(
    out.map((x) => x.text),
    ['es um pato', 'es na lagoa'],
  )
  assert.equal(created, 1)
  assert.equal(destroyed, 1)
  choose(list[1], 0)
  assert.equal((await translateReviewed(list, 'pt', 'es', signal)).length, 1)
  const srt = subtitle(list, 0, 2, 'pt')
  assert.match(srt, /um pato/)
  assert.doesNotMatch(srt, /um prato|na lagoa/)
  assert.match(srt, /00:00:01,000 --> 00:00:02,000\n\[Ilegível\]/)
})

test('005H computes word and character edit counts against a separate reference, preserving accents', () => {
  assert.deepEqual(measure('Olá, MUNDO!', 'ola mundo'), {
    wordEdits: 1,
    referenceWords: 2,
    charEdits: 1,
    referenceChars: 8,
  })
  assert.equal(measure('hola', 'hola buen día').wordEdits, 2)
  assert.equal(measure('I’m here', "i'm here").wordEdits, 0)
  assert.equal(measure('hello there', 'hello').wordEdits, 1)
  assert.throws(() => measure('', 'um'))
  assert.throws(() => measure('a […]', 'a'))
})

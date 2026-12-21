import './style.css'
import { setupRoadmap } from './roadmap.ts'
import { setupReview } from './review-panel.ts'
import { setupAVSR } from './avsr-panel.ts'
import { coreConfigured, requestCore, validBetaKey, type CoreLang } from '../owl-core-client'
import { cloudMetrics } from './cloud-metrics.ts'
import { region, signal, trace, gazeReport, type Region, type Mode } from './vision.ts'
import { contexts, compareReadings, type Fusion } from './fusion.ts'
import { importLab } from './import.ts'
import {
  clock,
  indexAt,
  phones,
  shape,
  spans,
  speechWindows,
  subtitle,
  visemes,
  type Viseme,
  type Focus,
  type Point,
  type Frame,
  type Reading,
} from './analysis.ts'
import { canvas, openMedia, Scanner, Tracker, type Media, type Source } from './media.ts'
import { view, chart, cinema, type Plot, type Layers } from './draw.ts'
import { save, still, csv, report, movie, endTime } from './export.ts'
import { features, match, translate, translateReviewed, type Example } from './speech.ts'
import { readWindows } from './neural.ts'
import { $, button, icon, input, select, setup, symbols, t } from './ui.ts'

setup()
setupRoadmap()
const dialog = (id: string) => $<HTMLDialogElement>(id)
const txt = (id: string, value: string) => {
  $(id).textContent = value
}
const ctx = (id: string) => $<HTMLCanvasElement>(id).getContext('2d', { alpha: false })!
const shortTime = (s: number) => clock(s).slice(s >= 3600 ? 0 : 3)
const pct = (value: number) => (Number.isFinite(value) ? (value * 100).toFixed(1) + '%' : '—')
const say = (message = '') => {
  $('notice').hidden = !message
  txt('message', message)
  if (message && $('notice').getBoundingClientRect().top < 0) $('notice').scrollIntoView({ block: 'center' })
}
const unknown = t('Unreadable', 'Ilegível', 'Ilegible')
const speechUnavailable = t(
  'No reliable speech reconstruction.',
  'Sem reconstrução confiável da fala.',
  'No hay una reconstrucción fiable del habla.',
)
const sample = t(
  'Sampled at 25 Hz. Frame positions are approximate.',
  'Amostragem a 25 Hz. Posições aproximadas.',
  'Muestreo a 25 Hz. Posiciones aproximadas.',
)
const loading = t('Opening media…', 'Abrindo mídia…', 'Abriendo archivo…')
const tracking = t('Analyzing', 'Analisando', 'Analizando')
const failed = t(
  'Cannot decode this file. Try an MP4 (H.264), WebM (VP9), JPG or PNG supported by your browser.',
  'O navegador não abriu este arquivo. Tente MP4 (H.264), WebM (VP9), JPG ou PNG compatível.',
  'El navegador no pudo abrir este archivo. Prueba un MP4 (H.264), WebM (VP9), JPG o PNG compatible.',
)
const reason = {
  small: t('Small mouth', 'Boca pequena', 'Boca pequeña'),
  profile: t('Side view', 'Perfil', 'Perfil'),
  clipped: t('Cropped face', 'Rosto cortado', 'Rostro cortado'),
  dark: t('Poor lighting', 'Luz insuficiente', 'Luz insuficiente'),
  multiple: t('Choose a face', 'Escolha um rosto', 'Elige un rostro'),
  blur: t('Low detail', 'Pouco detalhe', 'Poco detalle'),
  ok: t('Face tracked', 'Rosto rastreado', 'Rostro rastreado'),
}
const noFace = t('No face', 'Sem rosto', 'Sin rostro')
const noMotion = t(
  'Still image. Speech requires a sequence of frames.',
  'Imagem estática. A fala exige uma sequência de quadros.',
  'Imagen fija. El habla requiere varios fotogramas.',
)
const photo = t('Photo', 'Foto', 'Foto')
const gap = t('Lip gap', 'Abertura', 'Apertura')
const jaw = t('Jaw', 'Mandíbula', 'Mandíbula')
const status = (f: Frame) =>
  focus === 'scene' ? t('Scene', 'Cena', 'Escena') : f.face ? reason[f.face.quality] : noFace
const lang = () =>
  select('lang').value === 'other' ? input('customLang').value.trim() : select('lang').value

let files: File[] = [],
  active: File,
  media: Media | undefined,
  tracker: Tracker | undefined
let groups: Viseme[] = [],
  scanStart = 0,
  scanEnd = 0
let hasFace = false,
  demo = true,
  frames: Frame[] = [],
  index = 0,
  from = 0,
  to = 0,
  hash = '',
  playing = false,
  version = 0
let scanner = new Scanner(),
  work: AbortController | undefined,
  epoch = 0
let readings: Reading[] = [],
  examples: Example[] = [],
  focus: Focus = 'auto',
  plot: Plot = 'gap'
let roi: Region | undefined
let audits: Fusion[] = []
let layers: Layers = {
  gaze: 'off',
  period: 2,
  points: true,
  lips: true,
  scan: !matchMedia('(prefers-reduced-motion: reduce)').matches,
  all: true,
  zoom: 1,
}
let screen = canvas(1, 1),
  current: Source = screen.canvas
const data = () => frames.slice(from, to + 1)
let cloudReady = false
let cloudJob: AbortController | undefined
const cloudDialog = dialog('cloudSummaryDialog')
const updateCloud = () => {
  button('cloudSummarySend').disabled =
    !cloudReady || !!cloudJob || !!work || !frames.length || !input('cloudSummaryConsent').checked
}
button('cloudSummary').onclick = () => {
  cloudReady = false
  txt(
    'cloudSummaryState',
    t('Checking availability…', 'Verificando disponibilidade…', 'Comprobando disponibilidad…'),
  )
  txt('cloudSummaryResult', '')
  input('cloudSummaryKey').value = ''
  input('cloudSummaryConsent').checked = false
  updateCloud()
  cloudDialog.showModal()
  void coreConfigured().then((ready) => {
    if (!cloudDialog.open) return
    cloudReady = ready
    txt(
      'cloudSummaryState',
      ready
        ? t('Private beta available', 'Beta privado disponível', 'Beta privada disponible')
        : t(
            'Cloud unavailable; local analysis remains available.',
            'Nuvem indisponível; a análise local continua disponível.',
            'Nube no disponible; el análisis local sigue disponible.',
          ),
    )
    updateCloud()
  })
}
input('cloudSummaryConsent').onchange = updateCloud
cloudDialog.addEventListener('close', () => {
  cloudJob?.abort()
  input('cloudSummaryKey').value = ''
  input('cloudSummaryConsent').checked = false
  txt('cloudSummaryResult', '')
})
button('cloudSummarySend').onclick = async () => {
  const key = input('cloudSummaryKey').value
  if (!cloudReady || cloudJob || work || !media || !frames.length || !input('cloudSummaryConsent').checked)
    return
  if (!validBetaKey(key)) {
    txt(
      'cloudSummaryResult',
      t('Private beta key required', 'Chave beta privada obrigatória', 'Clave beta privada requerida'),
    )
    return
  }
  const job = new AbortController()
  cloudJob = job
  updateCloud()
  txt('cloudSummaryResult', t('Generating…', 'Gerando…', 'Generando…'))
  try {
    const metrics = cloudMetrics(data(), !!media.video)
    const result = await requestCore(
      { project: 'owl-image-analysis', mode: 'free', lang: t('en', 'pt-BR', 'es') as CoreLang, metrics },
      key,
      job.signal,
    )
    if (!job.signal.aborted && cloudDialog.open)
      txt('cloudSummaryResult', result.output + '\n\nFREE · ' + result.provider + ' · ' + result.model)
  } catch (err) {
    if (!job.signal.aborted && cloudDialog.open) {
      const kind = err instanceof Error ? err.message : 'error'
      txt(
        'cloudSummaryResult',
        kind === 'rate'
          ? t('Free quota exhausted', 'Cota gratuita esgotada', 'Cuota gratuita agotada')
          : kind === 'auth'
            ? t(
                'Invalid or expired beta key',
                'Chave beta inválida ou expirada',
                'Clave beta inválida o caducada',
              )
            : t(
                'Cloud unavailable. No paid service was used.',
                'Nuvem indisponível. Nenhum serviço pago foi utilizado.',
                'Nube no disponible. No se utilizó ningún servicio de pago.',
              ),
      )
    }
  } finally {
    if (cloudJob === job) cloudJob = undefined
    input('cloudSummaryConsent').checked = false
    updateCloud()
  }
}
const target = () => select('targetLang').value
const activeReading = () => readings.find((r) => r.start <= frames[index]?.t && frames[index]?.t < r.end)
const plotType = () => ((focus === 'scene' || !hasFace) && plot === 'gap' ? 'change' : plot)
function showPanel(key: string) {
  for (const name of ['metrics', 'speech', 'events']) {
    $(name + 'Panel').hidden = name !== key
    button(name + 'Tab').setAttribute('aria-pressed', String(name === key))
  }
}
for (const name of ['metrics', 'speech', 'events']) button(name + 'Tab').onclick = () => showPanel(name)
showPanel('metrics')

const review = setupReview(updateReadings)
const avsr = setupAVSR({
  source: () => {
    if (
      !media?.video ||
      media.sampled ||
      !frames.length ||
      focus === 'scene' ||
      frames[0].t > 0.001 ||
      endTime(frames.at(-1)!) < media.seconds - 0.06
    )
      return
    return { frames, seconds: media.seconds, roi, language: lang() }
  },
  begin,
  finish: finishJob,
  approve: () => confirmReplace(),
  progress,
  async digest(signal) {
    const value = hash || (await digestFile(active, false, signal))
    signal.throwIfAborted()
    hash = value
    txt('digest', hash)
    return hash
  },
  show({ list, audits: blocks }) {
    readings = list
    audits = blocks
    updateReadings()
    void seek(frames.findIndex((frame) => frame.t >= list[0].start - 1e-6))
  },
})

function refresh() {
  const have = !!media && !!frames.length
  const busy = !!work
  avsr.refresh(busy)
  review.refresh(busy)
  select('targetLang').disabled = busy
  const video = !!media?.video
  button('cloudSummary').disabled = busy || !have
  updateCloud()
  for (const id of ['export', 'overlay', 'layers', 'settings', 'full']) button(id).disabled = busy || !have
  for (const id of ['play', 'prev', 'next', 'resetRange', 'markIn', 'markOut'])
    button(id).disabled = busy || !video || !have
  $('vision').hidden = focus === 'scene'
  button('region').disabled = busy || !have || focus === 'scene'
  button('region').setAttribute('aria-pressed', String(!!roi))
  select('gaze').disabled = busy || !have || !video
  select('period').disabled = busy || !have || !video || !['heat', 'trail'].includes(layers.gaze)
  for (const id of ['compare', 'learn', 'recognize', 'batchRead', 'fusionRead'])
    button(id).disabled = busy || !video || !!media?.sampled || !have || focus === 'scene'
  input('reportFile').disabled = busy || !video || !have || !!media?.sampled || focus === 'scene'
  translationButton()
  button('removeReadings').disabled = busy || !readings.length
  button('forget').disabled = busy || !examples.length
  input('seek').disabled = busy || !have
  button('film').disabled = button('srt').disabled = !video
  $('transport').hidden = !video
  $('queue').hidden = demo
  select('pick').hidden = files.length < 2
  $('progress').hidden = !busy
  $('busy').hidden = !busy || have
  button('play').innerHTML = icon(playing ? symbols.Pause : symbols.Play)
  button('overlay').setAttribute('aria-pressed', String(layers.all))
  button('overlay').innerHTML =
    icon(layers.all ? symbols.Eye : symbols.EyeOff) +
    '<span>' +
    (layers.all ? t('Original', 'Original', 'Original') : t('Overlay', 'Contornos', 'Contornos')) +
    '</span>'
}
function progress(value: number, label: string) {
  const bar = $('progress').querySelector('progress')!
  if (value >= 0) bar.value = value
  else bar.removeAttribute('value')
  $('progress').querySelector('span')!.textContent =
    label + (value >= 0 ? ' · ' + Math.round(value * 100) + '%' : '')
  txt('busyTxt', label)
}
function pause() {
  version++
  if (playing) {
    playing = false
    button('play').innerHTML = icon(symbols.Play)
  }
}
function begin(label: string) {
  pause()
  work?.abort()
  work = new AbortController()
  progress(-1, label)
  refresh()
  return work
}
function finishJob(job: AbortController) {
  if (job !== work) return
  work = undefined
  refresh()
}
function graph() {
  if (!media || !frames.length) return
  const f = frames[index],
    kind = plotType()
  const still = !media.video
  const caption = still
    ? t('Light distribution', 'Distribuição de luz', 'Distribución de luz')
    : kind === 'gap'
      ? t('Lip motion', 'Movimento labial', 'Movimiento labial')
      : kind === 'change'
        ? t('Scene motion', 'Movimento da cena', 'Movimiento de escena')
        : t('Luminance', 'Luminância', 'Luminancia')
  txt('plotTitle', caption)
  $('plot').setAttribute('aria-label', caption)
  txt(
    'plotValue',
    still || kind === 'light'
      ? pct(f.light)
      : kind === 'change'
        ? pct(f.change)
        : f.face
          ? pct(f.face.gap)
          : '—',
  )
  chart(ctx('plot'), frames, index, kind, still ? scanner.hist : undefined)
  if (still)
    $('legend').innerHTML =
      '<span>' +
      t('Shadows', 'Sombras', 'Sombras') +
      '</span><span>' +
      t('Highlights', 'Realces', 'Luces') +
      '</span>'
  else if (kind === 'gap')
    $('legend').innerHTML = '<span><i></i>' + gap + ' ×2</span><span><i class="blue"></i>' + jaw + '</span>'
  else
    txt(
      'legend',
      kind === 'change'
        ? t('Frame difference ×4', 'Diferença entre quadros ×4', 'Diferencia entre fotogramas ×4')
        : '0 – 100%',
    )
}
function translationButton() {
  const r = activeReading()
  button('translateReviewed').disabled =
    !!work ||
    !readings.some(
      (v) =>
        v.review?.rank &&
        v.text &&
        !v.text.includes('[…]') &&
        v.language === lang() &&
        v.language !== target() &&
        !v.translations?.[target()] &&
        !(target() === 'en' && v.english),
    )
  button('translate').disabled =
    !!work ||
    !r?.text ||
    r.language === target() ||
    !!r.translations?.[target()] ||
    (target() === 'en' && !!r.english) ||
    r.text.includes('[…]')
}
select('targetLang').onchange = translationButton
function speech() {
  const f = frames[index],
    r = activeReading()
  review.show(r, readings, audits)
  const ok = media?.video && f?.face?.quality === 'ok' && !media.sampled
  const possible = ok ? phones(shape(f.face!), lang()) : ''
  txt(
    'speechInfo',
    !media?.video
      ? noMotion
      : media.sampled
        ? sample
        : !ok
          ? unknown + ' · ' + status(f)
          : possible
            ? t(
                'Possible sounds at this frame',
                'Sons possíveis neste quadro',
                'Sonidos posibles en este fotograma',
              ) +
              '   ' +
              possible
            : unknown,
  )
  txt(
    'hypothesis',
    r?.review?.rank === 0
      ? '[…]'
      : r?.text
        ? [r.text, r.english === r.text ? null : r.english].filter(Boolean).join('\n')
        : speechUnavailable,
  )
  txt(
    'alternate',
    r?.alternatives.length
      ? t('Alternatives', 'Alternativas', 'Alternativas') + ' · ' + r.alternatives.join('   /   ')
      : '',
  )
  $('caption').hidden = !r?.english
  txt(
    'caption',
    r?.english ? (r.source === 'import' ? '[Imported · Unverified] ' : '[Unverified] ') + r.english : '',
  )
  txt(
    'translations',
    Object.entries(r?.translations ?? {})
      .filter(([l]) => l !== 'en')
      .map(([l, v]) => l.toUpperCase() + ' · ' + v)
      .join('\n'),
  )
  translationButton()
}
const eventText = {
  sample: t('Observation', 'Amostra', 'Muestra'),
  fixation: t('Possible fixation', 'Possível fixação', 'Posible fijación'),
  saccade: t('Possible saccade', 'Possível sacada', 'Posible sacada'),
}
const missing: Record<string, string> = {
  pose: t('Pose outside range or missing', 'Pose fora da faixa ou ausente', 'Pose fuera de rango o ausente'),
  blink: t('Eye closure', 'Olhos fechados', 'Ojos cerrados'),
  eyes: t('Insufficient eye detail', 'Olhos sem detalhe suficiente', 'Detalle ocular insuficiente'),
  turn: t('Rapid head turn', 'Giro rápido da cabeça', 'Giro rápido de cabeza'),
  tracking: t('Interrupted tracking', 'Rastreamento interrompido', 'Rastreo interrumpido'),
}
select('gaze').onchange = select('period').onchange = () => {
  layers.gaze = select('gaze').value as Mode
  layers.period = parseInt(select('period').value, 10)
  $('gazeNote').hidden = layers.gaze === 'off'
  refresh()
  summary()
  paint()
}
function telemetry(f: Frame) {
  const pose = f.face?.pose
  const angles = pose ? [pose.yaw, pose.pitch, pose.roll].map((v) => Math.round(v) + '°').join(' / ') : '—'
  txt('pose', 'Yaw / Pitch / Roll  ' + angles)
  txt(
    'roiInfo',
    roi ? '--roi ' + [roi.x, roi.y, roi.w, roi.h].map((v) => (100 * v).toFixed(1)).join(',') : '',
  )
  $('roiInfo').hidden = !roi
  const hint = !f.face
    ? t(
        'Small face? Select the video area.',
        'Rosto pequeno? Selecione a área do vídeo.',
        '¿Cara pequeña? Selecciona la zona del vídeo.',
      )
    : status(f)
  const g = f.gaze
  txt(
    'gazeInfo',
    layers.gaze === 'off'
      ? hint
      : g
        ? eventText[g.state] +
          ' · ' +
          t('Zone', 'Zona', 'Zona') +
          ' ' +
          (g.cell + 1) +
          (layers.gaze === 'heat' || layers.gaze === 'trail'
            ? ' · ' + trace(frames, index, layers.period).ms[g.cell] + ' ms'
            : '')
        : (missing[f.gazeStatus ?? ''] ?? hint),
  )
}
const preview = $<HTMLCanvasElement>('cropPreview')
const fields = [0, 1, 2, 3].map((i) => input('roi' + i))
let draft: Region | undefined, origin: Point | undefined
function showCrop(box?: Region, write = true) {
  const c = ctx('cropPreview'),
    w = preview.width,
    h = preview.height
  c.drawImage(current, 0, 0, w, h)
  draft = box
  if (write)
    [box?.x ?? 0, box?.y ?? 0, box?.w ?? 1, box?.h ?? 1].forEach(
      (n, i) => (fields[i].value = (100 * n).toFixed(1)),
    )
  button('applyCrop').disabled = false
  if (!box) return
  c.beginPath()
  c.rect(0, 0, w, h)
  c.rect(box.x * w, box.y * h, box.w * w, box.h * h)
  c.fillStyle = '#030c10ad'
  c.fill('evenodd')
  c.strokeStyle = '#65ffb0'
  c.lineWidth = 3
  c.strokeRect(box.x * w, box.y * h, box.w * w, box.h * h)
}
button('region').onclick = () => {
  if (!media || work) return
  pause()
  const scale = Math.min(1, 960 / Math.max(media.w, media.h))
  preview.width = Math.max(1, Math.round(media.w * scale))
  preview.height = Math.max(1, Math.round(media.h * scale))
  showCrop(roi)
  dialog('cropDialog').showModal()
}
const position = (e: PointerEvent) => {
  const b = preview.getBoundingClientRect()
  return { x: (e.clientX - b.left) / b.width, y: (e.clientY - b.top) / b.height }
}
preview.onpointerdown = (e) => {
  preview.setPointerCapture(e.pointerId)
  origin = position(e)
}
preview.onpointermove = (e) => {
  if (origin) showCrop(region(origin, position(e)))
}
preview.onpointerup = (e) => {
  if (origin) showCrop(region(origin, position(e)))
  origin = undefined
}
preview.onpointercancel = () => {
  origin = undefined
  showCrop(roi)
}
for (const field of fields)
  field.oninput = () => {
    const [x, y, w, h] = fields.map((f) => f.valueAsNumber / 100)
    if (!(x >= 0 && y >= 0 && w >= 0.06 && h >= 0.06 && x + w <= 1.00000001 && y + h <= 1.00000001)) {
      button('applyCrop').disabled = true
      return
    }
    showCrop(w === 1 && h === 1 ? undefined : { x, y, w, h }, false)
  }
button('resetCrop').onclick = () => showCrop()
button('applyCrop').onclick = () => {
  if (work || !media) return
  dialog('cropDialog').close()
  if (JSON.stringify(draft) === JSON.stringify(roi) || !confirmReplace()) return
  roi = draft
  void load(active, demo, scanStart, scanEnd)
}

function paint() {
  const f = frames[index]
  if (!media || !f) return
  view(ctx('main'), current, media, f, layers, 'source', undefined, frames, index)
  telemetry(f)
  view(ctx('mouth'), current, media, f, layers, 'lips', undefined, frames, index)
  view(ctx('eyes'), current, media, f, layers, 'eyes', undefined, frames, index)
  const face = f.face
  txt('trackState', layers.all ? status(f) : t('Original', 'Original', 'Original'))
  $('trackState').parentElement!.classList.toggle(
    'uncertain',
    layers.all && focus !== 'scene' && face?.quality !== 'ok',
  )
  txt('stamp', media.video ? clock(f.t) : photo.toUpperCase())
  txt(
    'frameId',
    media.video
      ? (media.sampled ? '≈ ' : '') + '#' + String(index + 1).padStart(5, '0')
      : face
        ? '478 ' + t('points', 'pontos', 'puntos')
        : '',
  )
  txt('lipValue', face ? Math.round(face.mouthPx) + ' px' : '—')
  txt('eyesValue', face ? pct(face.blink) : '—')
  $('eyesValue').title = t('Eye closure', 'Fechamento dos olhos', 'Cierre de ojos')
  txt('faces', String(f.count) + (f.count === 4 ? '+' : ''))
  txt('opening', face ? pct(face.gap) : '—')
  txt('jaw', face ? pct(face.jaw) : '—')
  txt('pucker', face ? pct(face.round) : '—')
  txt('light', pct(f.light))
  txt('motion', index ? pct(f.change) : '—')
  input('seek').max = String(frames.length - 1)
  input('seek').value = String(index)
  txt('timecode', shortTime(f.t) + ' / ' + shortTime(endTime(frames.at(-1)!)))
  graph()
  speech()
}
function show(image: Source, i: number) {
  if (!media) return
  index = i
  screen.drawImage(image, 0, 0, screen.canvas.width, screen.canvas.height)
  current = screen.canvas
  paint()
}
function strip() {
  if (!frames.length || !media?.video) return
  const c = ctx('strip'),
    w = c.canvas.width,
    h = c.canvas.height
  c.fillStyle = '#0a1214'
  c.fillRect(0, 0, w, h)
  const n = frames.length
  c.fillStyle = '#18382f'
  c.fillRect((w * from) / n, 0, (w * (to - from + 1)) / n, h)
  for (let x = 0; x < w; x += 3) {
    const f = frames[Math.floor((x * n) / w)]
    const v = Math.max(2, Math.min(h, (f.face ? f.face.gap * 2 : f.change * 4) * h))
    c.fillStyle = f.face?.quality === 'ok' ? '#58c792' : '#668283'
    c.fillRect(x, (h - v) / 2, 2, v)
  }
  frames.forEach((f, i) => {
    if (f.cut || f.jump) {
      c.fillStyle = '#ffba6b'
      c.fillRect((w * i) / n, 0, 3, h)
    }
  })
  txt('selection', shortTime(frames[from].t) + ' – ' + shortTime(endTime(frames[to])))
}
function jumpItem(target: HTMLElement, i: number, label: string) {
  const item = document.createElement('button'),
    time = document.createElement('time')
  time.textContent = clock(frames[i].t)
  item.append(time, document.createTextNode(label))
  item.onclick = () => seek(i)
  target.append(item)
}
type WindowCue = { start: number; end: number; endBoundary: string }
let windows: WindowCue[] = []
async function adaptive() {
  // Keep the v0.4 laboratory's segmentation algorithm shared between both views.
  const path = '/tools/owl-image-analysis/articulation.mjs'
  const { adaptiveTimeline } = await import(/* @vite-ignore */ path)
  if (!frames.length || !media?.video || work || !hasFace) return
  const origin = frames[0].t
  const rows = frames.map((f) => ({
    time: f.t - origin,
    faces:
      f.face?.quality === 'ok' && !f.cut && !f.jump
        ? [
            {
              trackId: 1,
              motionFeatures: [f.face.gap, f.face.width, f.face.jaw, f.face.round, f.face.stretch],
            },
          ]
        : [],
  }))
  const cues: WindowCue[] = adaptiveTimeline(rows, 1, endTime(frames.at(-1)!) - origin)
  windows = cues.map((cue) => ({ ...cue, start: cue.start + origin, end: cue.end + origin }))
  $('windows').replaceChildren()
  $('adaptivePanel').hidden = !windows.length
  for (const win of windows) {
    const b = document.createElement('button')
    b.textContent = shortTime(win.start) + ' – ' + shortTime(win.end)
    b.title = win.endBoundary
    b.onclick = () => {
      if (work) return
      from = indexAt(frames, win.start)
      to = Math.max(from, indexAt(frames, win.end - 0.00001))
      strip()
      void seek(from)
    }
    $('windows').append(b)
  }
}
$('plot').onclick = (ev) => {
  if (!media?.video || !frames.length || work) return
  const bounds = $('plot').getBoundingClientRect(),
    t = frames[index].t
  const start = Math.max(frames[0].t, t - 5),
    end = Math.max(start + 6, t + 1)
  void seek(indexAt(frames, start + ((end - start) * (ev.clientX - bounds.left)) / bounds.width))
}
function patternList() {
  const list = $('segments')
  list.replaceChildren()
  $('patterns').hidden = !groups.length || !!media?.sampled
  if ($('patterns').hidden) return
  let page = 0
  const more = document.createElement('button')
  more.textContent = t('More', 'Mais', 'Más')
  more.onclick = () => {
    more.remove()
    for (const g of groups.slice(page, page + 60)) {
      const item = document.createElement('button')
      item.textContent = shortTime(frames[g.start].t) + '   ' + (phones(g.form, lang()) || '[…]')
      item.onclick = () => seek(g.start)
      list.append(item)
    }
    page += 60
    if (page < groups.length) list.append(more)
  }
  more.click()
}
function summary() {
  $('events').replaceChildren()
  if (!frames.length || !media) return
  if (!media.video) {
    txt('summary', status(frames[0]) + ' · ' + noMotion)
    txt('eventSummary', noMotion)
    return
  }
  const seen = frames.filter((f) => f.face).length
  const cuts = frames.filter((f) => f.cut).length
  const activity = spans(frames)
  groups = visemes(frames)
  patternList()
  const list: { i: number; label: string }[] = []
  const cut = t('Possible cut', 'Possível corte', 'Posible corte')
  for (const [i, f] of frames.entries()) {
    if (f.cut) list.push({ i, label: cut })
    if (f.jump)
      list.push({
        i,
        label: t(
          'Check face continuity',
          'Confira a continuidade do rosto',
          'Revisa la continuidad del rostro',
        ),
      })
    if (f.still && !frames[i - 1]?.still)
      list.push({
        i,
        label: t('Nearly identical frames', 'Quadros quase idênticos', 'Fotogramas casi idénticos'),
      })
  }
  if (focus !== 'scene')
    for (const g of activity) {
      if (g.kind === 'quiet') continue
      const label =
        g.kind === 'unknown'
          ? unknown + ' · ' + status(frames[g.start])
          : t('Lip movement', 'Movimento labial', 'Movimiento labial')
      list.push({ i: g.start, label: label + '  →  ' + clock(endTime(frames[g.end])) })
    }
  if (layers.gaze !== 'off')
    for (const e of gazeReport(frames).events) {
      list.push({
        i: indexAt(frames, e.start),
        label: eventText[e.kind] + ' · ' + Math.round(1000 * (e.end - e.start)) + ' ms',
      })
    }
  const stats = [
    frames.length + ' ' + t('frames', 'quadros', 'fotogramas'),
    cuts + ' ' + t('possible cuts', 'possíveis cortes', 'posibles cortes'),
    focus !== 'scene' ? pct(seen / frames.length) + ' ' + t('with a face', 'com rosto', 'con rostro') : '',
    media.sampled ? sample : '',
  ]
    .filter(Boolean)
    .join('   ·   ')
  txt('summary', stats)
  txt('eventSummary', stats + '   ·   ' + list.length + ' ' + t('events', 'eventos', 'eventos'))
  list.sort((a, b) => a.i - b.i)
  let page = 0
  const more = document.createElement('button')
  more.textContent = t('Show more', 'Mostrar mais', 'Mostrar más')
  more.onclick = () => {
    more.remove()
    for (const e of list.slice(page, page + 100)) jumpItem($('events'), e.i, e.label)
    page += 100
    if (page < list.length) $('events').append(more)
  }
  more.click()
}
function clearView() {
  avsr.reset()
  review.show(undefined, [], [])
  windows = []
  $('adaptivePanel').hidden = true
  $('windows').replaceChildren()
  txt('translations', '')
  groups = []
  patternList()
  index = from = to = 0
  frames = []
  hash = ''
  readings = []
  audits = []
  $('fusion').hidden = true
  txt('audits', '')
  txt('pose', '')
  txt('gazeInfo', '')
  $('roiInfo').hidden = true
  scanner = new Scanner()
  for (const id of ['main', 'mouth', 'eyes', 'plot', 'strip']) {
    const c = ctx(id)
    c.clearRect(0, 0, c.canvas.width, c.canvas.height)
  }
  for (const id of [
    'summary',
    'trackState',
    'dimensions',
    'stamp',
    'frameId',
    'lipValue',
    'eyesValue',
    'plotValue',
    'speechInfo',
    'alternate',
    'eventSummary',
    'hypothesis',
    'readings',
    'events',
    'selection',
    'digest',
    'legend',
    'timecode',
    'plotTitle',
  ])
    txt(id, '')
  for (const id of ['faces', 'opening', 'jaw', 'pucker', 'light', 'motion']) txt(id, '—')
  $('caption').hidden = true
  $('trackState').parentElement!.hidden = true
  $('stamp').hidden = true
}
async function load(file: File, isDemo = false, start = 0, stop = 0) {
  const run = ++epoch
  if (file !== active) roi = undefined
  active = file
  demo = isDemo
  if (work) {
    work.abort()
    tracker?.close()
    tracker = undefined
  }
  hasFace = false
  media?.dispose()
  media = undefined
  clearView()
  say()
  const job = begin(loading)
  txt('filename', isDemo ? 'Aurea · OWL Twins' : file.name)
  $('demo').hidden = !isDemo
  let interrupted = false
  try {
    const source = await openMedia(file)
    if (run !== epoch) {
      source.dispose()
      return
    }
    media = source
    scanStart = start
    scanEnd = stop || source.seconds
    const scale = Math.min(1, 1920 / Math.max(media.w, media.h))
    screen = canvas(Math.max(1, Math.round(media.w * scale)), Math.max(1, Math.round(media.h * scale)))
    txt('dimensions', media.w + ' × ' + media.h)
    $('fileicon').innerHTML = icon(media.video ? symbols.FileVideo : symbols.FileImage)
    refresh()
    if (focus !== 'scene') {
      progress(-1, t('Loading face model…', 'Carregando modelo…', 'Cargando modelo…'))
      try {
        tracker ??= new Tracker()
        await tracker.ready
      } catch {
        if (run !== epoch) return
        tracker?.close()
        tracker = undefined
      }
    }
    if (run !== epoch) return
    let last = 0,
      trackerFailed = !tracker && focus !== 'scene'
    for await (const s of source.samples(scanStart, scanEnd || 1)) {
      if (run !== epoch) return
      if (job.signal.aborted && frames.length) {
        interrupted = true
        break
      }
      let result: Frame
      try {
        result = await scanner.measure(
          s,
          source,
          focus,
          frames.at(-1),
          focus === 'scene' ? undefined : tracker,
          roi,
        )
      } catch {
        if (run !== epoch) return
        tracker?.close()
        tracker = undefined
        trackerFailed = true
        result = await scanner.measure(s, source, focus, frames.at(-1))
      }
      if (run !== epoch) return
      const prev = frames.at(-1)
      if (prev) prev.duration = s.t - prev.t
      if (result.face) hasFace = true
      if (result.face && source.video) result.gazeStatus = signal(result, prev, source.w, source.h)
      frames.push(result)
      to = frames.length - 1
      if (!to || performance.now() - last > 45 || !source.video) {
        last = performance.now()
        $('busy').hidden = true
        $('trackState').parentElement!.hidden = $('stamp').hidden = false
        show(s.image, to)
        progress(
          Math.min(1, (endTime(result) - scanStart) / (scanEnd - scanStart || 1)),
          tracking + ' · ' + frames.length,
        )
        if (!tracker) await new Promise((r) => setTimeout(r, 0))
      }
    }
    if (run !== epoch) return
    if (!frames.length) throw Error('empty')
    if (trackerFailed)
      say(
        t(
          'Face model unavailable. Only scene analysis was performed. Reload to retry.',
          'Modelo facial indisponível. Só a cena foi analisada. Recarregue para tentar novamente.',
          'Modelo facial no disponible. Solo se analizó la escena. Recarga para reintentar.',
        ),
      )
    else if (interrupted)
      say(
        t(
          'Partial analysis. Only the scanned range is available.',
          'Análise parcial. Só o trecho processado está disponível.',
          'Análisis parcial. Solo está disponible el intervalo procesado.',
        ),
      )
    else if (media.sampled) say(sample)
    if (source.video) {
      if (!frames[to].duration) frames[to].duration = frames[to - 1]?.duration || 0.04
      const first = await source.get(frames[0].t)
      if (run !== epoch) return
      show(first, 0)
    }
    summary()
    strip()
    if (media.video && hasFace)
      void adaptive().catch(() => {
        $('adaptivePanel').hidden = true
      })
  } catch {
    if (run !== epoch) return
    if (!frames.length) {
      media?.dispose()
      media = undefined
      clearView()
    } else {
      to = frames.length - 1
      summary()
      strip()
    }
    say(failed)
  } finally {
    finishJob(job)
  }
}

async function seek(i: number) {
  if (!media?.video || work || !frames.length) return
  pause()
  const id = version
  i = Math.max(0, Math.min(frames.length - 1, i))
  try {
    const image = await media.get(frames[i].t)
    if (id === version) show(image, i)
  } catch {
    if (id === version) say(failed)
  }
}
async function play() {
  if (!media?.video || work || !frames.length) return
  if (playing) {
    pause()
    return
  }
  pause()
  const id = version
  playing = true
  button('play').innerHTML = icon(symbols.Pause)
  let i = index >= to || index < from ? from : index
  const start = frames[i].t,
    rate = Number(select('speed').value)
  let origin = 0
  try {
    for await (const s of media.samples(start - 0.000001, frames[to].t + 0.00001)) {
      if (version !== id) return
      if (!origin) origin = performance.now()
      const delay = origin + ((s.t - start) * 1000) / rate - performance.now()
      if (delay > 1) await new Promise((r) => setTimeout(r, delay))
      if (version !== id) return
      if (i > to || Math.abs(s.t - frames[i].t) > 0.00001) throw Error('sync')
      show(s.image, i++)
    }
  } catch {
    if (version === id) say(failed)
  } finally {
    if (version === id) pause()
  }
}
input('seek').oninput = () => seek(+input('seek').value)
button('prev').onclick = () => seek(index - 1)
button('next').onclick = () => seek(index + 1)
button('play').onclick = play
select('speed').onchange = () => {
  if (playing) {
    pause()
    void play()
  }
}
button('markIn').onclick = () => {
  pause()
  from = index
  to = Math.max(to, from)
  strip()
}
button('markOut').onclick = () => {
  pause()
  to = index
  from = Math.min(from, to)
  strip()
}
button('resetRange').onclick = () => {
  pause()
  from = 0
  to = frames.length - 1
  strip()
}
window.addEventListener('keydown', (e) => {
  if (!media?.video || work || document.querySelector('dialog[open]') || e.altKey || e.metaKey || e.ctrlKey)
    return
  if (
    (e.target as Element).closest('input,select,textarea,summary') ||
    (e.key === ' ' && (e.target as Element).closest('button'))
  )
    return
  if (['ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
    e.preventDefault()
    if (e.key === ' ') void play()
    else void seek(index + (e.key === 'ArrowLeft' ? -1 : 1))
  }
})
button('cancel').onclick = () => work?.abort()
button('hideNotice').onclick = () => say()
button('overlay').onclick = () => {
  layers.all = !layers.all
  refresh()
  paint()
}
button('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await $('viewer').requestFullscreen()
  } catch {
    say(t('Fullscreen is unavailable.', 'Tela cheia indisponível.', 'Pantalla completa no disponible.'))
  }
}
document.onfullscreenchange = () =>
  (button('full').innerHTML = icon(document.fullscreenElement ? symbols.Minimize2 : symbols.Maximize2))
function settings() {
  pause()
  for (const key of ['points', 'lips', 'scan'] as const) input(key).checked = layers[key]
  input('zoom').value = String(layers.zoom)
  select('focus').value = focus
  select('graph').value = plot
  select('graph').disabled = !media?.video
  $('limits').hidden = !media?.video
  input('scanStart').value = String(scanStart)
  input('scanEnd').value = String(scanEnd)
  for (const field of [input('scanStart'), input('scanEnd')]) {
    field.max = String(media?.seconds || 0)
    field.oninput = () => field.setCustomValidity('')
    field.setCustomValidity('')
  }
  dialog('config').showModal()
}
button('layers').onclick = button('settings').onclick = settings
button('apply').onclick = () => {
  const start = +input('scanStart').value,
    stop = +input('scanEnd').value
  if (media?.video && (start < 0 || stop <= start || stop > media.seconds)) {
    const field = input('scanEnd')
    field.setCustomValidity(t('Check range', 'Confira o intervalo', 'Verifica el intervalo'))
    field.reportValidity()
    field.setCustomValidity('')
    return
  }
  dialog('config').close()
  layers = {
    gaze: layers.gaze,
    period: layers.period,
    points: input('points').checked,
    lips: input('lips').checked,
    scan: input('scan').checked,
    zoom: +input('zoom').value,
    all: true,
  }
  plot = select('graph').value as Plot
  if (focus !== select('focus').value || start !== scanStart || stop !== scanEnd) {
    focus = select('focus').value as Focus
    void load(active, demo, start, stop)
  } else {
    refresh()
    paint()
  }
}
button('help').onclick = () => {
  pause()
  dialog('guide').showModal()
}
if (location.hash === '#guide') dialog('guide').showModal()
button('choose').onclick = () => {
  dialog('guide').close()
  input('files').click()
}
button('open').onclick = () => input('files').click()
function openFiles(items: FileList | null) {
  if (!items?.length) return
  files = Array.from(items)
  select('pick').replaceChildren(
    ...files.map((f, i) => new Option(i + 1 + ' / ' + files.length + '   ' + f.name, String(i))),
  )
  void load(files[0])
}
input('files').onchange = () => {
  openFiles(input('files').files)
  input('files').value = ''
}
select('pick').onchange = () => void load(files[+select('pick').value])
button('clear').onclick = () => {
  history.replaceState(null, '', location.pathname)
  location.reload()
}
select('ui').onchange = () => {
  const value = select('ui').value
  if (
    !demo &&
    !confirm(
      t(
        'Changing language will clear the current session. Continue?',
        'A troca de idioma limpa a sessão atual. Continuar?',
        'Cambiar el idioma borra la sesión actual. ¿Continuar?',
      ),
    )
  ) {
    select('ui').value = t('en', 'pt', 'es')
    return
  }
  localStorage.setItem('owl-image-ui', value)
  location.reload()
}
window.addEventListener('dragover', (e) => {
  e.preventDefault()
  if (!document.querySelector('dialog[open]') && e.dataTransfer?.types.includes('Files'))
    $('drop').hidden = false
})
window.addEventListener('dragleave', (e) => {
  if (!e.relatedTarget) $('drop').hidden = true
})
window.addEventListener('drop', (e) => {
  e.preventDefault()
  $('drop').hidden = true
  if (!document.querySelector('dialog[open]')) openFiles(e.dataTransfer?.files ?? null)
})
function updateReadings() {
  $('fusion').hidden = !audits.length
  $('audits').replaceChildren()
  for (const a of audits) {
    const differences = a.aligned
      .filter((w) => !w.agreed)
      .map((w) => (w.window ?? '∅') + ' / ' + (w.context ?? '∅'))
      .join(' · ')
    jumpItem(
      $('audits'),
      indexAt(frames, a.start),
      [
        a.language.toUpperCase() + ' · ' + a.matched + '/' + a.aligned.length + ' · ' + a.consensus,
        t('Context', 'Contexto', 'Contexto') + ' · ' + a.context,
        differences,
      ]
        .filter(Boolean)
        .join('\n'),
    )
  }
  patternList()
  $('readings').replaceChildren()
  for (const r of readings) {
    const i = frames.findIndex((f) => f.t >= r.start - 1e-6)
    if (i >= 0)
      jumpItem(
        $('readings'),
        i,
        [
          r.language.toUpperCase(),
          r.source === 'import'
            ? t('Imported', 'Importado', 'Importado')
            : r.source === 'avsr'
              ? 'AVSR'
              : r.source === 'ctc'
                ? 'CTC'
                : 'DTW',
          r.review ? t('Reviewed', 'Revisada', 'Revisada') : '',
          r.text || unknown,
          r.english === r.text ? null : r.english,
          r.alternatives.join(' / '),
        ]
          .filter(Boolean)
          .join(' · '),
      )
  }
  txt(
    'examples',
    examples
      .filter((e) => e.language === lang())
      .map((e) => e.label)
      .join('   ·   '),
  )
  refresh()
  speech()
}
function record(
  text: string,
  english: string,
  alternatives: string[],
  source: Reading['source'],
  language: string,
) {
  const start = frames[from].t,
    end = endTime(frames[to])
  audits = audits.filter((r) => r.start >= end || r.end <= start)
  readings = readings.filter((r) => r.start >= end || r.end <= start)
  readings.push({
    start,
    end,
    language,
    text,
    english: language === 'en' ? text : english,
    alternatives,
    source,
    verified: false,
  })
  readings.sort((a, b) => a.start - b.start)
  updateReadings()
  if (index < from || index > to) void seek(from)
}
function validLanguage() {
  if (lang() !== 'und' && /^[A-Za-z]{2,3}(-[a-zA-Z]{2,8})?$/.test(lang())) return true
  say(t('Choose a spoken language.', 'Escolha o idioma falado.', 'Elige el idioma hablado.'))
  return false
}
select('lang').onchange = () => {
  input('customLang').hidden = select('lang').value !== 'other'
  updateReadings()
}
input('customLang').oninput = updateReadings
const insufficient = t(
  'Use a short, continuous segment with a single clear face and visible changes in lip opening.',
  'Use um trecho curto e contínuo com um único rosto nítido e variação visível na abertura da boca.',
  'Usa un intervalo corto y continuo con un rostro nítido y cambios visibles en la apertura de la boca.',
)
button('learn').onclick = () => {
  pause()
  say()
  if (!validLanguage()) return
  const feat = features(data()),
    label = input('refText').value.trim()
  if (!feat) return say(insufficient)
  if (!label) return input('refText').focus()
  examples.push({ ...feat, label, english: input('refEn').value.trim(), language: lang() })
  input('refText').value = input('refEn').value = ''
  updateReadings()
}
button('forget').onclick = () => {
  examples = []
  updateReadings()
}
button('compare').onclick = () => {
  pause()
  say()
  if (!validLanguage()) return
  if (!features(data())) return say(insufficient)
  if (new Set(examples.filter((e) => e.language === lang()).map((e) => e.label)).size < 2)
    return say(
      t(
        'Add at least two distinct examples.',
        'Adicione pelo menos dois exemplos distintos.',
        'Añade al menos dos ejemplos distintos.',
      ),
    )
  const result = match(data(), examples, lang())
  record(
    result?.chosen?.label ?? '',
    result?.chosen?.english ?? '',
    result?.alternatives ?? [],
    'reference',
    lang(),
  )
}
button('recognize').onclick = () => readModel(false)
button('batchRead').onclick = () => readModel(true)
button('fusionRead').onclick = () => readModel(true, true)
const confirmReplace = () =>
  !readings.length ||
  confirm(
    t(
      'Replace the current estimates?',
      'Substituir as hipóteses atuais?',
      '¿Reemplazar las hipótesis actuales?',
    ),
  )
async function readModel(batch: boolean, fuse = false) {
  if (!media || !validLanguage()) return
  const model = input('model').files?.[0],
    tokens = input('tokens').files?.[0],
    language = lang()
  if (!model || !tokens)
    return say(
      t('Select both model files.', 'Selecione o modelo e os tokens.', 'Selecciona el modelo y sus tokens.'),
    )
  if (batch && !confirmReplace()) return
  say()
  const label = t('Reading lips…', 'Lendo os lábios…', 'Leyendo los labios…')
  const job = begin(label)
  try {
    const ranges = batch
      ? speechWindows(
          frames,
          windows.map((w) => w.end),
        )
      : [data()]
    const extra = fuse ? contexts(ranges) : []
    const result = await readWindows(
      media,
      [...ranges, ...extra],
      model,
      tokens,
      job.signal,
      (n) => progress(n, label),
      ranges.length,
    )
    if (work !== job || job.signal.aborted) return
    if (batch) {
      const all: Reading[] = result.map(({ start, end, text, alternatives }) => ({
        start,
        end,
        text,
        alternatives,
        source: 'ctc',
        language,
        english: language === 'en' ? text : '',
        verified: false,
      }))
      readings = all.slice(0, ranges.length)
      audits = compareReadings(readings, all.slice(ranges.length))
      if (fuse && (audits.length === 0 || audits.length < extra.length))
        say(
          t(
            'Context unavailable for some windows. Original estimates retained.',
            'Faltou contexto para algumas janelas. Hipóteses originais mantidas.',
            'Falta contexto en algunos intervalos. Se conservan las hipótesis originales.',
          ),
        )
      updateReadings()
    } else {
      const [r] = result
      record(r.text, '', r.alternatives, 'ctc', language)
    }
  } catch (e) {
    if (work === job && !job.signal.aborted)
      say(
        e instanceof Error && e.message === 'evidence'
          ? insufficient
          : t(
              'Model, vocabulary or device incompatible. No new reading.',
              'Modelo, vocabulário ou dispositivo incompatível. Nenhuma nova leitura.',
              'Modelo, vocabulario o dispositivo incompatible. Sin nueva lectura.',
            ),
      )
  } finally {
    finishJob(job)
  }
}
button('translateReviewed').onclick = async () => {
  const language = target()
  const job = begin(t('Translating…', 'Traduzindo…', 'Traduciendo…'))
  try {
    const results = await translateReviewed(readings, lang(), language, job.signal)
    if (job.signal.aborted || job !== work) return
    for (const { row, text } of results) {
      row.translations = { ...row.translations, [language]: text }
      if (language === 'en') row.english = text
    }
    select('srtLanguage').value = language
    updateReadings()
    say(t('Translated windows', 'Janelas traduzidas', 'Intervalos traducidos') + ' · ' + results.length)
  } catch {
    if (job === work && !job.signal.aborted)
      say(
        t(
          'Local translation unavailable.',
          'Tradução local indisponível.',
          'Traducción local no disponible.',
        ),
      )
  } finally {
    finishJob(job)
  }
}
button('translate').onclick = async () => {
  const r = activeReading()
  if (!r) return
  const job = begin(t('Translating…', 'Traduzindo…', 'Traduciendo…'))
  try {
    const language = target()
    const translated = await translate(r, language)
    if (work === job && !job.signal.aborted) {
      r.translations = { ...r.translations, [language]: translated }
      if (language === 'en') r.english = translated
      updateReadings()
    }
  } catch {
    if (work === job)
      say(
        t(
          'Local translation is unavailable for this segment or language pair.',
          'Tradução local indisponível para este trecho ou par de idiomas.',
          'Traducción local no disponible para este intervalo o par de idiomas.',
        ),
      )
  } finally {
    finishJob(job)
  }
}
input('reportFile').onchange = async () => {
  const field = input('reportFile'),
    file = field.files?.[0]
  field.value = ''
  if (!file || !media || work || !frames.length) return
  pause()
  say()
  const source = media
  try {
    if (file.size > 5 * 1024 * 1024) throw Error('size')
    const json = await file.text()
    if (source !== media || work) return
    const evidence = JSON.parse(json.replace(/^\uFEFF/, ''))
    if (evidence.source_sha256 && !hash) {
      const value = await digestFile(active)
      if (source !== media) return
      hash = value
      txt('digest', hash)
    }
    if (source !== media || work) return
    const list = importLab(json, frames, source.seconds, hash, roi)
    if (
      !evidence.source_sha256 &&
      !confirm(
        t(
          'Legacy report without a file fingerprint. Does it refer to this exact video?',
          'Relatório antigo sem SHA-256. Ele pertence a este mesmo vídeo?',
          'Informe antiguo sin SHA-256. ¿Corresponde a este mismo vídeo?',
        ),
      )
    )
      return
    if (!confirmReplace()) return
    audits = []
    if (hash && evidence.source_sha256 === hash && evidence.contexts?.length) {
      try {
        const blocks = importLab(
          JSON.stringify({ ...evidence, segments: evidence.contexts }),
          frames,
          source.seconds,
          hash,
          roi,
        )
        audits = compareReadings(
          list,
          blocks.filter((r) => r.end - r.start <= 20.001),
        )
      } catch {
        say(
          t(
            'Invalid context. Windows only.',
            'Contexto inválido. Apenas janelas.',
            'Contexto inválido. Solo intervalos.',
          ),
        )
      }
    }
    readings = list
    if (list.length !== evidence.segments.length)
      say(
        t(
          'Some segments were excluded for timing or tracking gaps.',
          'Alguns trechos foram excluídos por falhas de tempo ou rastreamento.',
          'Se omitieron intervalos con fallos de tiempo o rastreo.',
        ),
      )
    const language = list[0].language
    const supported = Array.from(select('lang').options).some((o) => o.value === language)
    select('lang').value = supported ? language : 'other'
    input('customLang').hidden = supported
    if (!supported) input('customLang').value = language
    updateReadings()
    await seek(frames.findIndex((f) => f.t >= list[0].start - 1e-6))
  } catch (error) {
    if (source === media)
      say(
        error instanceof Error && error.message === 'different-roi'
          ? t(
              'Match the focus area to the report before importing.',
              'Ajuste a área de foco para coincidir com a do relatório.',
              'Ajusta el área de enfoque para que coincida con el informe.',
            )
          : error instanceof Error && error.message === 'different-source'
            ? t(
                'The report fingerprint does not match this file. No text imported.',
                'O SHA-256 do relatório não corresponde ao arquivo. Nenhum texto foi importado.',
                'El SHA-256 del informe no coincide con el archivo. No se importó texto.',
              )
            : t(
                'Check the visual-only lab report, its timestamps and face coverage. No text imported.',
                'Confira o relatório visual, os tempos e a visibilidade do rosto. Nenhum texto foi importado.',
                'Revisa el informe visual, los tiempos y la cobertura del rostro. No se importó texto.',
              ),
      )
  }
}
button('removeReadings').onclick = () => {
  audits = []
  readings = []
  updateReadings()
}

button('export').onclick = () => {
  pause()
  txt('exportRange', media?.video ? ($('selection').textContent ?? '') : photo)
  dialog('exports').showModal()
}
async function digestFile(file: File, display = false, signal?: AbortSignal) {
  const { sha256 } = await import('@noble/hashes/sha2')
  const sum = sha256.create(),
    step = 2 ** 21
  for (let i = 0; i < file.size; i += step) {
    signal?.throwIfAborted()
    if (active !== file || (display && !dialog('exports').open)) throw Error('cancelled')
    sum.update(new Uint8Array(await file.slice(i, i + step).arrayBuffer()))
    if (display) txt('digest', pct(Math.min(1, (i + step) / file.size)))
  }
  return Array.from(sum.digest(), (x) => x.toString(16).padStart(2, '0')).join('')
}
button('hash').onclick = async () => {
  const file = active
  button('hash').disabled = true
  try {
    const digest = await digestFile(file, true)
    if (active === file) {
      hash = digest
      txt('digest', hash)
    }
  } catch {
    txt('digest', unknown)
  } finally {
    button('hash').disabled = false
  }
}
for (const id of ['film', 'png', 'raw', 'json', 'csv', 'srt'])
  button(id).onclick = async () => {
    if (!media || work) return
    say()
    dialog('exports').close()
    const job = begin(t('Exporting', 'Exportando', 'Exportando'))
    const name = 'OWL-Analysis-' + String(index + 1).padStart(5, '0')
    const start = frames[from].t,
      end = endTime(frames[to])
    const selected = readings.filter((r) => r.start >= start && r.end <= end)
    try {
      if (id === 'film') {
        await movie(
          media,
          frames,
          from,
          to,
          layers,
          plotType(),
          selected,
          job.signal,
          (n) => progress(n, '1080p'),
          name,
        )
      } else if (id === 'raw') {
        const source = media
        const clean = canvas(source.w, source.h)
        const frame = await source.get(frames[index].t, true)
        job.signal.throwIfAborted()
        clean.drawImage(frame, 0, 0, source.w, source.h)
        await still(clean.canvas, name + '-clean')
      } else if (id === 'png') {
        const out = canvas(1920, 1080)
        cinema(
          out,
          media,
          current,
          frames,
          index,
          layers,
          plotType(),
          activeReading(),
          media.video ? undefined : scanner.hist,
        )
        await still(out.canvas, name)
      } else if (id === 'csv')
        save(new Blob([csv(data(), from)], { type: 'text/csv;charset=utf-8' }), name + '.csv')
      else if (id === 'srt')
        save(
          new Blob([subtitle(selected, start, end, select('srtLanguage').value)], {
            type: 'application/x-subrip',
          }),
          name + '.' + select('srtLanguage').value + '.srt',
        )
      else
        save(
          new Blob(
            [
              JSON.stringify({
                ...report(data(), media, lang(), focus, selected, hash, from),
                region: focus === 'scene' ? null : (roi ?? null),
                fusion: audits.filter((r) => r.start >= start && r.end <= end),
                gaze:
                  media.video && focus !== 'scene'
                    ? { ...gazeReport(data()), mode: layers.gaze, windowSeconds: layers.period }
                    : null,
                adaptiveTimeline: windows.filter((w) => w.start >= start && w.end <= end),
              }),
            ],
            { type: 'application/json' },
          ),
          name + '.json',
        )
    } catch {
      if (!job.signal.aborted)
        say(
          t(
            'Export failed. Try a shorter range or another browser with WebCodecs.',
            'Falha na exportação. Tente um trecho menor ou outro navegador com WebCodecs.',
            'Error de exportación. Prueba un intervalo más corto u otro navegador con WebCodecs.',
          ),
        )
    } finally {
      finishJob(job)
    }
  }
refresh()
async function samplePhoto() {
  try {
    const response = await fetch('/images/owl-twins/aurea-portrait.webp')
    if (!response.ok) throw Error()
    const blob = await response.blob()
    if (epoch === 0) await load(new File([blob], 'aurea.webp', { type: 'image/webp' }), true)
  } catch {
    if (epoch === 0) say(failed)
  }
}
void samplePhoto()

import { $, input, button, select, t } from './ui.ts'
import { bridgeOrigin, command, pair, runBridge, validatedReadings } from './bridge.ts'
import type { Region } from './vision.ts'
import type { Frame } from './analysis.ts'

type Source = { language: string; frames: Frame[]; seconds: number; roi?: Region }
type Panel = {
  source: () => Source | undefined
  begin: (label: string) => AbortController
  finish: (job: AbortController) => void
  approve: () => boolean
  digest: (signal: AbortSignal) => Promise<string>
  show: (results: ReturnType<typeof validatedReadings>) => void
  progress: (n: number, message: string) => void
}

const labels = {
  tracking: t('Checking face visibility…', 'Verificando o rosto…', 'Comprobando el rostro…'),
  segments: t('Window', 'Janela', 'Intervalo'),
  contexts: t('Context', 'Contexto', 'Contexto'),
}
const errors: Record<string, string> = {
  token: t(
    'Check the current PowerShell code.',
    'Confira o código atual no PowerShell.',
    'Comprueba el código actual en PowerShell.',
  ),
  'different-source': t(
    'Choose the same file in Python and the browser.',
    'Escolha o mesmo arquivo no Python e no navegador.',
    'Elige el mismo archivo en Python y en el navegador.',
  ),
  busy: t('Another job is running.', 'Já existe uma análise em curso.', 'Ya hay un análisis en curso.'),
  language: t(
    'Check the selected language in the lab.',
    'Confira o idioma no laboratório.',
    'Comprueba el idioma en el laboratorio.',
  ),
  engine: t(
    'Check the engine error in PowerShell.',
    'Confira o erro do motor no PowerShell.',
    'Revisa el error del motor en PowerShell.',
  ),
  timeout: t(
    'Time limit reached. Try a shorter clip.',
    'Tempo esgotado. Tente um vídeo mais curto.',
    'Tiempo agotado. Prueba un vídeo más corto.',
  ),
  unreadable: t(
    'Insufficient visual evidence. Check the focus area and lip movement.',
    'Evidência visual insuficiente. Confira a área de foco e o movimento labial.',
    'Evidencia visual insuficiente. Comprueba el enfoque y el movimiento labial.',
  ),
  size: t(
    'Report over 5 MiB. Try a shorter clip.',
    'Relatório acima de 5 MiB. Use um vídeo mais curto.',
    'Informe de más de 5 MiB. Usa un vídeo más corto.',
  ),
}
const offline = t(
  'Check Python and local network permission. You can still import a JSON report.',
  'Confira o Python e a permissão de rede local. A importação de JSON continua disponível.',
  'Comprueba Python y el permiso de red local. Puedes importar un informe JSON.',
)

export function setupAVSR(app: Panel) {
  const panel = $<HTMLDetailsElement>('avsr')
  const code = input('avsrCode')
  const connect = button('avsrConnect'),
    leave = button('avsrLeave'),
    start = button('avsrRead')
  const mode = select('avsrMode')
  let token = ''
  let models: Awaited<ReturnType<typeof pair>> = []
  function message(text = '', error = false) {
    $('avsrStatus').textContent = text
    $('avsrStatus').dataset.error = String(error)
  }
  function refresh(busy: boolean) {
    const source = app.source()
    const model = models.find((item) => item.language === source?.language)
    $('avsrSession').hidden = !token
    $('avsrPair').hidden = !!token
    mode.disabled = leave.disabled = connect.disabled = code.disabled = busy
    start.disabled = busy || !token || !model || !source
    select('lang').disabled = input('customLang').disabled = busy
    $('avsrHint').textContent = !source
      ? t(
          'Scan a full video in face mode first.',
          'Analise o vídeo inteiro no modo de rosto.',
          'Analiza el vídeo completo en modo de rostro.',
        )
      : !model
        ? t(
            'Choose an available spoken language above.',
            'Selecione acima um idioma falado disponível.',
            'Elige arriba un idioma hablado disponible.',
          )
        : model.language.toUpperCase() +
          ' · ' +
          model.symbols +
          t(' symbols', ' símbolos', ' símbolos') +
          ' · LM ' +
          model.lm_weight +
          ' · CPU · ' +
          t('Visual only', 'Só imagem', 'Solo imagen')
  }
  function disconnect() {
    code.value = token = ''
    models = []
    $('avsrModels').textContent = ''
    message()
  }
  leave.onclick = () => {
    disconnect()
    refresh(false)
  }
  code.onkeydown = (event) => {
    if (event.key === 'Enter') connect.click()
  }
  function failure(err: unknown, job: AbortController) {
    if (job.signal.aborted) {
      message(t('Stopped.', 'Interrompido.', 'Detenido.'))
      return
    }
    const name = err instanceof Error ? err.message : ''
    if (name === 'token' || err instanceof TypeError) disconnect()
    message(
      Object.hasOwn(errors, name)
        ? errors[name]
        : err instanceof TypeError || err instanceof DOMException
          ? offline
          : t(
              'Invalid response. Check the lab report.',
              'Resposta incompatível. Confira o relatório local.',
              'Respuesta incompatible. Revisa el informe local.',
            ),
      true,
    )
  }
  connect.onclick = async () => {
    if (location.origin !== bridgeOrigin)
      return message(
        t('Open the official studio at ', 'Abra o estúdio oficial em ', 'Abre el estudio oficial en ') +
          bridgeOrigin,
        true,
      )
    const key = code.value.trim()
    code.value = ''
    const label = t('Connecting…', 'Conectando…', 'Conectando…')
    const job = app.begin(label)
    message(label)
    try {
      const found = await pair(key, job.signal)
      job.signal.throwIfAborted()
      token = key
      models = found
      $('avsrModels').textContent =
        t('Connected', 'Conectado', 'Conectado') +
        ' · ' +
        models.map((m) => m.language.toUpperCase()).join(' / ')
      message()
    } catch (err) {
      failure(err, job)
    } finally {
      app.finish(job)
    }
  }
  start.onclick = async () => {
    const source = app.source()
    if (!source || !token || !app.approve()) return
    const label = t('Checking SHA-256…', 'Conferindo SHA-256…', 'Comprobando SHA-256…')
    const job = app.begin(label)
    message(label)
    let result: ReturnType<typeof validatedReadings> | undefined
    try {
      const digest = await app.digest(job.signal)
      job.signal.throwIfAborted()
      const cmd = command(source.language, mode.value, digest, source.roi)
      const report = await runBridge(token, cmd, job.signal, ({ state, current, total }) => {
        if (job.signal.aborted) return
        const text = labels[state] + (current ? ' ' + current + '/' + total : '')
        message(text)
        app.progress(-1, text)
      })
      job.signal.throwIfAborted()
      result = validatedReadings(report, cmd, source.frames, source.seconds)
    } catch (err) {
      failure(err, job)
    } finally {
      app.finish(job)
    }
    if (result && !job.signal.aborted) {
      app.show(result)
      message(
        [
          t('Windows with estimates', 'Janelas com hipóteses', 'Intervalos con hipótesis') +
            ' · ' +
            result.list.length,
          t('Excluded', 'Excluídas', 'Excluidos') + ' · ' + result.excluded,
          t('Comparisons', 'Comparações', 'Comparaciones') + ' · ' + result.audits.length,
          result.unavailable
            ? t('Unavailable contexts', 'Contextos indisponíveis', 'Contextos no disponibles') +
              ' · ' +
              result.unavailable
            : '',
        ]
          .filter(Boolean)
          .join('   /   '),
      )
    }
  }
  function openLink() {
    if (location.hash !== '#avsr') return
    button('speechTab').click()
    panel.open = true
    requestAnimationFrame(() => panel.scrollIntoView({ block: 'center' }))
  }
  openLink()
  window.addEventListener('hashchange', openLink)
  window.addEventListener('pagehide', disconnect)
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) refresh(false)
  })
  return { refresh, reset: () => message() }
}

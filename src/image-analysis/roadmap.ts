import './roadmap.css'
import {
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  ChartNoAxesCombined,
  ChevronDown,
  Cloud,
  FlaskConical,
  Layers,
  Mic,
  PanelsTopLeft,
  Rocket,
  Route,
  ScanEye,
  ScanFace,
  Speech,
  type IconNode,
} from 'lucide'
import { $, button, icon, t } from './ui.ts'
import { currentRelease, roadmap, stageFromHash, type Milestone, type Phase } from './roadmap-data.ts'
import { agreement } from './fusion.ts'
import type { Reading } from './analysis.ts'

const stages = roadmap(t)
const next = stages.findIndex((s) => s.phase === 'next')
const glyphs: Record<string, IconNode> = {
  '001': PanelsTopLeft,
  '002': ScanFace,
  '003': AudioLines,
  '004': ScanEye,
  '005': Speech,
  '006': Mic,
  '007': Layers,
  '008': Cloud,
  '009': ChartNoAxesCombined,
  '010': Rocket,
}
const phases: Record<Phase, string> = {
  live: t('Available', 'Disponível', 'Disponible'),
  testing: t('In validation', 'Em validação', 'En validación'),
  next: t('Up next', 'Próxima etapa', 'Próxima etapa'),
  planned: t('Planned', 'Planejada', 'Prevista'),
}
const actions = {
  help: t('Open guide', 'Abrir guia', 'Abrir guía'),
  metrics: t('See measurements', 'Ver medições', 'Ver medidas'),
  events: t('See events', 'Ver eventos', 'Ver eventos'),
  speech: t('Explore lip reading', 'Explorar leitura labial', 'Explorar lectura labial'),
}
const mission = t('Stage', 'Missão', 'Misión')
const tag = (phase: Phase) => `<span class="rm-tag rm-${phase}">${phases[phase]}</span>`

// A tiny built-in example runs the same alignment as the studio, without touching session data.
function example(same: boolean) {
  const phrase = t('I spoke to', 'Falei com a', 'Hablé con')
  const a = t('Bea', 'Bia', 'Bia'),
    b = same ? a : t('Mia', 'Mia', 'Mía')
  const reading = (start: number, end: number, text: string): Reading => ({
    start,
    end,
    text,
    language: t('en', 'pt', 'es'),
    source: 'ctc',
    english: '',
    alternatives: [],
    verified: false,
  })
  const audit = agreement([reading(0, 1, phrase), reading(1, 2, a)], reading(0, 2, phrase + ' ' + b))!
  const line = (label: string, word: string) =>
    `<div><span>${label}</span><strong>${phrase} <mark>${word}</mark></strong></div>`
  return `${line(t('Short clips', 'Trechos curtos', 'Tramos cortos'), a)}
 ${line(t('Full clip', 'Trecho inteiro', 'Tramo completo'), b)}
 <div><span>${t('Agreement', 'Consenso', 'Coincidencia')}</span><strong>${audit.consensus}</strong></div>
 <p>${
   same
     ? t(
         'Both readings agree. The words are still unverified.',
         'As leituras coincidem. As palavras ainda precisam de confirmação.',
         'Las lecturas coinciden. Las palabras aún necesitan confirmación.',
       )
     : t(
         'The names differ. […] preserves the uncertainty.',
         'Os nomes divergem. […] marca a dúvida.',
         'Los nombres difieren. […] marca la duda.',
       )
 }</p>`
}
function aside(s: Milestone) {
  if (s.code === '005')
    return `<div class="rm-sample">
   <div class="rm-sample-head"><b>${icon(FlaskConical)}${t('Fictional example', 'Exemplo fictício', 'Ejemplo ficticio')}</b>
   <label><input id="rm-match" type="checkbox">${t('Match names', 'Igualar nomes', 'Igualar nombres')}</label></div>
   <div class="rm-lines" id="rm-lines" aria-live="polite" aria-atomic="true">${example(false)}</div></div>`
  if (s.code === '009')
    return `<div class="rm-sample"><b>${t('Proposed targets', 'Metas propostas', 'Metas propuestas')}</b>
 <div class="rm-goals">
 <div><strong>≥ 98%</strong>${t('Face detection', 'Detecção facial', 'Detección facial')}</div>
 <div><strong>≤ 20%</strong>${t('Word error rate', 'Taxa de erro de palavras', 'Tasa de error de palabras')}</div>
 <div><strong>≤ 100 ms</strong>${t('Sync offset', 'Desvio de sincronia', 'Desfase de sincronía')}</div>
 </div></div>`
  const label =
    s.code === '004'
      ? t('Focus area test', 'Teste da área de foco', 'Prueba de enfoque')
      : s.code === '008'
        ? t('Available today', 'Disponível hoje', 'Disponible hoy')
        : s.code === '010'
          ? t('Planned workflow', 'Fluxo previsto', 'Flujo previsto')
          : s.phase === 'live'
            ? t('Try it', 'Experimente', 'Pruébalo')
            : t('Example', 'Exemplo', 'Ejemplo')
  return `<div class="rm-sample rm-note"><b>${label}</b><p>${s.tip}</p></div>`
}
function details(s: Milestone) {
  return `<div class="rm-feature">
 <div class="rm-copy">
   <div class="rm-meta"><span>${mission} ${s.code}</span>${tag(s.phase)}
   ${s.target ? `<span>${t('Target', 'Meta', 'Objetivo')} v${s.target}</span>` : ''}</div>
   <h3>${s.title}</h3><p>${s.overview}</p>
   ${s.code === '005' || s.code === '009' ? `<p class="rm-today">${s.tip}</p>` : ''}
   ${s.action ? `<button type="button" id="rm-action">${actions[s.action]}${icon(ArrowUpRight)}</button>` : ''}
 </div>
 ${aside(s)}
 </div>
 ${
   s.tasks
     ? `<details class="rm-tasks">
   <summary>${icon(ChevronDown)}${t('Inside stage', 'Detalhes da missão', 'Detalles de la misión')} ${s.code} <span>${s.tasks.length} ${t('steps', 'partes', 'partes')}</span></summary>
   <ol>${s.tasks.map((task) => `<li><div><span>${task.code}</span>${task.phase ? tag(task.phase) : ''}</div><h4>${task.name}</h4><p>${task.text}</p></li>`).join('')}</ol>
 </details>`
     : ''
 }`
}

export function setupRoadmap() {
  const root = $('roadmap')
  root.innerHTML = `<h2><button type="button" id="rm-toggle" aria-expanded="false" aria-controls="rm-body">
 <span class="rm-brand">${icon(Route)} Roadmap</span>
 <span class="rm-version">v${currentRelease} ${icon(ArrowRight)} v${stages.at(-1)!.target}</span>
 <span class="rm-mini" aria-hidden="true">${stages.map((s) => `<i class="rm-${s.phase}"></i>`).join('')}</span>
 <span class="rm-upcoming"><span>${phases.next}</span> ${stages[next].code} · ${stages[next].title}</span>
 <span class="rm-caret">${icon(ChevronDown)}</span>
 </button></h2>
 <div id="rm-body" hidden>
   <div class="rm-key">${(Object.keys(phases) as Phase[]).map(tag).join('')}</div>
   <div class="rm-rail" role="tablist" aria-label="${t('Development stages', 'Etapas do desenvolvimento', 'Etapas de desarrollo')}">
   ${stages
     .map(
       (
         s,
       ) => `<button type="button" role="tab" class="rm-${s.phase}" id="rm-tab-${s.code}" aria-controls="rm-panel"
   aria-label="${mission} ${s.code} · ${s.short} · ${phases[s.phase]}">
    <span class="rm-node">${icon(glyphs[s.code] ?? Route)}</span><span class="rm-code">${s.code}</span><span class="rm-short">${s.short}</span>
   </button>`,
     )
     .join('')}
   </div>
   <div id="rm-panel" role="tabpanel" tabindex="0"></div>
 </div>`
  const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>('[role=tab]'))
  const toggle = button('rm-toggle'),
    body = $('rm-body'),
    panel = $('rm-panel')
  let selected = next
  const isRoadmap = () => stageFromHash(stages, location.hash) >= 0
  function updateHash(hash: string) {
    history.replaceState(history.state, '', location.pathname + location.search + hash)
  }
  function selectStage(index: number) {
    const s = stages[index]
    selected = index
    tabs.forEach((tab, i) => {
      tab.tabIndex = i === index ? 0 : -1
      tab.setAttribute('aria-selected', String(i === index))
    })
    panel.setAttribute('aria-labelledby', tabs[index].id)
    panel.innerHTML = details(s)
    const checkbox = panel.querySelector<HTMLInputElement>('#rm-match')
    if (checkbox)
      checkbox.onchange = () => {
        $('rm-lines').innerHTML = example(checkbox.checked)
      }
    const action = s.action
    if (action)
      button('rm-action').onclick = () => {
        const dest = button(action === 'help' ? 'help' : action + 'Tab')
        dest.click()
        if (action !== 'help') {
          dest.focus({ preventScroll: true })
          dest.closest('.details')?.scrollIntoView({ block: 'start' })
        }
      }
  }
  function show(open: boolean) {
    body.hidden = !open
    toggle.setAttribute('aria-expanded', String(open))
    if (open && !panel.hasChildNodes()) selectStage(selected)
  }
  function close() {
    show(false)
    if (isRoadmap()) updateHash('')
    toggle.focus({ preventScroll: true })
  }
  function choose(i: number) {
    if (i !== selected) selectStage(i)
    updateHash('#roadmap-' + stages[i].code)
    tabs[i].focus({ preventScroll: true })
  }
  toggle.onclick = () => {
    if (!body.hidden) return close()
    show(true)
    updateHash('#roadmap-' + stages[selected].code)
    if (root.getBoundingClientRect().bottom > innerHeight) root.scrollIntoView({ block: 'start' })
  }
  tabs.forEach((tab, i) => {
    tab.onclick = () => choose(i)
    tab.onkeydown = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      const keys: Record<string, number> = {
        ArrowLeft: (i + tabs.length - 1) % tabs.length,
        ArrowRight: (i + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      }
      if (Object.hasOwn(keys, e.key)) {
        e.preventDefault()
        choose(keys[e.key])
      }
    }
  })
  // The player also has page-wide arrow and space shortcuts.
  root.addEventListener('keydown', (e) => {
    e.stopPropagation()
    if (e.key === 'Escape' && !body.hidden) close()
  })
  function fromHash() {
    const i = stageFromHash(stages, location.hash)
    if (i < 0) return
    selectStage(i)
    show(true)
    requestAnimationFrame(() => root.scrollIntoView({ block: 'start' }))
  }
  window.addEventListener('hashchange', fromHash)
  fromHash()
}

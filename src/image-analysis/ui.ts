import {
  createElement,
  ArrowLeft,
  BookOpen,
  ChevronDown,
  Upload,
  Download,
  ScanFace,
  Eye,
  EyeOff,
  ScanLine,
  Activity,
  VideoOff,
  ShieldCheck,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  StepBack,
  StepForward,
  FileImage,
  FileVideo,
  SlidersHorizontal,
  Focus,
  Captions,
  ChartNoAxesCombined,
  ListVideo,
  FileJson,
  Table2,
  Film,
  Image,
  Camera,
  Trash2,
  RotateCcw,
  X,
  Flag,
  AudioLines,
  Check,
  VolumeX,
  Fingerprint,
  Plus,
  FolderOpen,
  Layers,
} from 'lucide'
import type { IconNode } from 'lucide'
export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
export const button = (id: string) => $<HTMLButtonElement>(id)
export const input = (id: string) => $<HTMLInputElement>(id)
export const select = (id: string) => $<HTMLSelectElement>(id)
const stored = localStorage.getItem('owl-image-ui')
export const lang = stored || navigator.language.slice(0, 2)
export const t = (en: string, pt: string, es: string) => (lang === 'pt' ? pt : lang === 'es' ? es : en)
export const icon = (node: IconNode) =>
  createElement(node, { 'aria-hidden': 'true', 'stroke-width': 1.75 }).outerHTML
export const symbols = {
  Pause,
  Play,
  FileImage,
  FileVideo,
  Eye,
  EyeOff,
  Minimize2,
  Maximize2,
  Check,
  VideoOff,
  AudioLines,
}
const b = (id: string, i: IconNode, label: string, style = '') =>
  `<button type="button" id="${id}" class="${style}" title="${label}" aria-label="${label}">${icon(i)}${style.includes('icon') ? '' : label}</button>`
const hint = (id: string, label: string) => `<span>${label}</span><strong id="${id}">—</strong>`
const close = () =>
  `<form method="dialog"><button class="icon" aria-label="${t('Close', 'Fechar', 'Cerrar')}">${icon(X)}</button></form>`
const file = t('Import media', 'Importar mídia', 'Importar archivo')
const guide = t('How to use', 'Como usar', 'Cómo usar')
const exportLabel = t('Export', 'Exportar', 'Exportar')
const speech = t('Visual speech', 'Leitura labial', 'Lectura labial')
const source = t('Source', 'Original', 'Original')
const focus = t('Track', 'Rastrear', 'Rastrear')
const mouth = t('Lip contour', 'Contorno labial', 'Contorno labial')
const area = t('Eye region', 'Região dos olhos', 'Región de los ojos')
const timeline = t('Timeline', 'Linha do tempo', 'Línea de tiempo')
const open = t('Lip gap', 'Abertura labial', 'Apertura labial')
const jaw = t('Jaw', 'Mandíbula', 'Mandíbula')

const mode = t('Layers', 'Camadas', 'Capas')
const prev = t('Previous frame', 'Quadro anterior', 'Fotograma anterior')
const next = t('Next frame', 'Próximo quadro', 'Siguiente fotograma')
const full = t('Full screen', 'Tela cheia', 'Pantalla completa')
const local = t('Processed on this device', 'Processamento local', 'Procesamiento local')
const light = t('Luminance', 'Luminância', 'Luminancia')
const reference = t('Visual references', 'Referências visuais', 'Referencias visuales')
const aria = t('Interface language', 'Idioma da interface', 'Idioma de interfaz')
export function setup() {
  document.documentElement.lang = t('en', 'pt-BR', 'es')
  $('app').innerHTML = `
  <header><div class="wrap head">
    <a class="back" href="/tools/">${icon(ArrowLeft)}Tools</a>
    <a href="/" class="studio">AI STUDIO <b>OWL</b></a>
    <div class="spacer"></div>
    <span class="secure">${icon(ShieldCheck)}${local}</span>
    ${b('help', BookOpen, guide, 'subtle')}
    <label class="language"><select id="ui" aria-label="${aria}"><option value="en">EN</option><option value="pt">PT</option><option value="es">ES</option></select>${icon(ChevronDown)}</label>
  </div></header>
  <main class="wrap">
    <section class="hero">
      <div class="brand"><div class="emblem"><img src="/images/analysis/emblem.webp" alt=""></div>
      <div><h1>OWL Image Analysis</h1>
      <p>${t('Frame-by-frame visual analysis', 'Análise visual quadro a quadro', 'Análisis visual fotograma a fotograma')}</p></div></div>
      <div class="actions">
        <input id="files" type="file" accept="video/*,image/*,.mkv,.mov,.ts,.m4v,.webm,.avi" multiple hidden>
        ${b('open', Upload, file, 'primary')}
        ${b('export', Download, exportLabel)}
        ${b('cloudSummary', Activity, t('Cloud FREE summary', 'Resumo FREE na nuvem', 'Resumen FREE en nube'))}
      </div>
    </section>
    <section id="roadmap" aria-label="Roadmap"></section>
    <div id="queue" hidden><select id="pick" aria-label="${file}"></select>${b('clear', Trash2, t('Clear session', 'Limpar sessão', 'Borrar sesión'), 'subtle')}</div>
    <div id="notice" hidden role="alert"><span id="message"></span>${b('hideNotice', X, t('Dismiss', 'Dispensar', 'Cerrar'), 'icon')}</div>
    <section id="workspace">
      <section class="grid">
        <div class="viewer card" id="viewer">
          <div class="bar">
            <span class="filename"><span id="fileicon">${icon(FileImage)}</span><strong id="filename">Aurea</strong></span>
            <span class="badge" id="demo">DEMO</span>
            <div class="spacer"></div>
            <button id="overlay" class="subtle" aria-pressed="true" title="${source}">${icon(Eye)}<span>${source}</span></button>
            ${b('layers', Layers, mode, 'icon')}
            ${b('full', Maximize2, full, 'icon')}
          </div>
          <div class="stage" id="stage">
            <canvas id="main" width="1536" height="864" aria-label="${source}"></canvas>
            <div class="signal"><i></i><span id="trackState"></span></div>
            <span class="clock" id="stamp"></span>
            <div id="caption" hidden></div>
            <div id="busy" hidden><span class="spinner"></span><span id="busyTxt"></span></div>
          </div>
          <div class="foot">
            <span id="dimensions"></span><span id="frameId"></span><span class="spacer"></span>
            <span>${icon(VolumeX)}${t('Visual only', 'Só imagem', 'Solo imagen')}</span>
          </div>
        </div>
        <aside>
          <div class="card roi"><div class="bar">${icon(ScanLine)}<h2>${mouth}</h2><output id="lipValue"></output></div>
            <canvas id="mouth" width="720" height="214" aria-label="${mouth}"></canvas></div>
          <div class="card roi"><div class="bar">${icon(Eye)}<h2>${area}</h2><output id="eyesValue"></output></div>
            <canvas id="eyes" width="720" height="190" aria-label="${area}"></canvas></div>
          <div class="card plot"><div class="bar">${icon(Activity)}<h2 id="plotTitle"></h2><output id="plotValue"></output></div>
            <canvas id="plot" width="720" height="160" aria-label="${light}"></canvas>
            <div class="legend" id="legend"></div></div>
        </aside>
      </section>
      <div id="progress" hidden><progress max="1"></progress><span></span>${b('cancel', X, t('Stop', 'Parar', 'Parar'), 'small')}</div>
      <section id="transport" class="card" hidden>
        <div class="scrub"><canvas width="1600" height="48" id="strip"></canvas>
          <input type="range" id="seek" min="0" max="0" value="0" aria-label="${timeline}"></div>
        <div class="row transport">
          ${b('prev', StepBack, prev, 'icon') + b('play', Play, t('Play / pause', 'Reproduzir / pausar', 'Reproducir / pausar'), 'icon play') + b('next', StepForward, next, 'icon')}
          <span id="timecode"></span>
          <select id="speed" aria-label="${t('Speed', 'Velocidade', 'Velocidad')}">${[0.25, 0.5, 1, 1.5, 2].map((n) => `<option ${n === 1 ? 'selected' : ''} value="${n}">${n}×</option>`).join('')}</select>
          <div class="spacer"></div>
          ${b('markIn', Flag, t('In', 'Início', 'Inicio'), 'small') + b('markOut', Flag, t('Out', 'Fim', 'Fin'), 'small')}
          <span id="selection"></span>
          ${b('resetRange', RotateCcw, t('Full range', 'Trecho completo', 'Todo el intervalo'), 'icon')}
        </div>
      </section>
      <section class="details card">
        <div class="tabs">
          ${b('metricsTab', ChartNoAxesCombined, t('Measurements', 'Medições', 'Medidas'))}
          ${b('speechTab', Captions, speech)}
          ${b('eventsTab', ListVideo, t('Events', 'Eventos', 'Eventos'))}
          <span class="spacer"></span>
          ${b('settings', SlidersHorizontal, t('Settings', 'Ajustes', 'Ajustes'))}
        </div>
        <div id="metricsPanel">
          <div class="values">
            <div>${hint('faces', t('Faces', 'Rostos', 'Rostros'))}</div>
            <div>${hint('opening', open)}</div>
            <div>${hint('jaw', jaw)}</div>
            <div>${hint('pucker', t('Rounding', 'Arredondamento', 'Redondeo'))}</div>
            <div>${hint('light', light)}</div>
            <div>${hint('motion', t('Scene change', 'Variação da cena', 'Cambio de escena'))}</div>
          </div>
          <p id="summary" class="note"></p>
          <div id="vision">
            <div class="row">
              <h3>${t('Head & gaze', 'Cabeça e olhar', 'Cabeza y mirada')}</h3>
              <span id="pose"></span><span class="spacer"></span>
              <label>${t('Gaze', 'Olhar', 'Mirada')}
              <select id="gaze">
                <option value="off">${t('Hidden', 'Oculto', 'Oculta')}</option>
                <option value="vectors">${t('Eye vectors', 'Vetores', 'Vectores')}</option>
                <option value="trail">${t('Trail', 'Trajetória', 'Trayectoria')}</option>
                <option value="heat">${t('Dwell map', 'Permanência', 'Permanencia')}</option>
              </select></label>
              <select id="period" aria-label="${t('History', 'Histórico', 'Historial')}" disabled><option>1 s</option><option selected>2 s</option><option>3 s</option></select>
              ${b('region', Focus, t('Focus area', 'Área de foco', 'Área de enfoque'), 'small')}
            </div>
            <code id="roiInfo" hidden></code>
            <p id="gazeInfo" class="note"></p>
            <p id="gazeNote" hidden class="note">${t('Eye motion relative to the face. Events are estimates. The grid does not locate objects.', 'Movimento relativo ao rosto. Os eventos são estimativas. A grade não identifica o objeto observado.', 'Movimiento relativo al rostro. Los eventos son estimaciones. La cuadrícula no identifica objetos.')}</p>
          </div>
        </div>
        <div id="speechPanel" hidden>
          <div class="row"><h3>${speech}</h3><span class="badge warm">${t('Unverified', 'Sem verificação', 'Sin verificar')}</span>
          <div class="spacer"></div>
          <label>${t('Spoken language', 'Idioma falado', 'Idioma hablado')} <select id="lang">
          <option value="und">${t('Unspecified', 'Não definido', 'Sin definir')}</option>
          ${['pt', 'en', 'es', 'ar', 'fr', 'de', 'it', 'zh', 'ja', 'ko', 'ru', 'hi', 'tr', 'nl', 'pl', 'fa', 'ur', 'id', 'sv', 'uk', 'he', 'bn', 'el', 'vi', 'th', 'sw', 'ta', 'other'].map((code) => `<option value="${code}">${code === 'other' ? t('Other', 'Outro', 'Otro') : new Intl.DisplayNames([t('en', 'pt', 'es')], { type: 'language' }).of(code)}</option>`).join('')}</select></label>
          <input id="customLang" hidden placeholder="ISO 639" maxlength="12" aria-label="BCP 47"></div>
          <p id="speechInfo"></p>
          <div id="hypothesis" dir="auto"></div><div id="translations" dir="auto"></div><div id="alternate" dir="auto"></div>
          <details id="review" hidden>
            <summary>${t('Review this window', 'Revisar esta janela', 'Revisar este intervalo')}</summary>
            <p id="primaryReading" dir="auto"></p>
            <div class="row">
              <select id="candidate" aria-label="${t('Estimate','Hipótese','Hipótesis')}"></select>
              ${b('applyCandidate', Check, t('Use for subtitles', 'Usar na legenda', 'Usar en subtítulos'))}
            </div>
            <p class="note">${t(
              '# shows the original order. Δ counts word differences across the whole context after replacing this window. A smaller difference does not prove accuracy. Omitting a window marks a gap.',
              '# indica a ordem original. Δ conta as diferenças de palavras no bloco inteiro ao trocar esta janela. Menos diferenças não comprovam acerto. Omitir a janela marca uma lacuna.',
              '# indica el orden original. Δ cuenta las diferencias de palabras en todo el bloque al cambiar este intervalo. Menos diferencias no garantizan acierto. Omitir marca un hueco.',
            )}</p>
            <h3>${t('Check the original estimate','Avaliar a hipótese original','Evaluar la hipótesis original')}</h3>
            <p class="note">${t(
              'Use an independent transcript of this window. WER counts word edits and CER counts character edits. Only counts are saved in the JSON.',
              'Use uma transcrição independente desta janela. WER mede erros por palavra e CER por caractere. O JSON guarda só as contagens desta avaliação.',
              'Usa una transcripción independiente del intervalo. WER mide errores por palabra y CER por carácter. El JSON solo guarda los recuentos de la evaluación.',
            )}</p>
            <div class="row">
              <input type="text" autocomplete="off" spellcheck="false" maxlength="1000" id="reference" placeholder="${t('Reference transcript','Transcrição de referência','Transcripción de referencia')}" aria-label="${t('Reference transcript','Transcrição de referência','Transcripción de referencia')}">
              ${b('compareReference', ChartNoAxesCombined, t('Measure', 'Medir', 'Medir'))}
            </div>
            <p id="accuracy" role="status"></p>
          </details>
          <div id="fusion" hidden><h3>${t('Window comparison', 'Comparação de janelas', 'Comparación de intervalos')}</h3>
          <p class="note">${t('Two passes of the same model. […] marks uncertainty. Original estimates are preserved.', 'Duas leituras do mesmo modelo. […] indica incerteza. As hipóteses originais foram mantidas.', 'Dos lecturas del mismo modelo. […] indica incertidumbre. Se conservan las hipótesis originales.')}</p><div id="audits"></div></div>
          <div id="readings"></div>
          <details id="avsr">
            <summary>${t('Connect to AVSR on this PC', 'Conectar ao AVSR deste PC', 'Conectar al AVSR de este PC')} <span>PT · EN · ES</span></summary>
            <div id="avsrPair">
              <ol>
                <li><a class="labLink" href="/tools/owl-image-analysis/owl_bridge.py" download>${t('Download the Python connector', 'Baixar conector Python', 'Descargar conector Python')} ↓</a>
                ${t('Run it in PowerShell on the PC with your installed lab.', 'Execute no PowerShell do PC com o laboratório instalado.', 'Ejecútalo en PowerShell en el PC con el laboratorio instalado.')}
                <code>python -I "$env:USERPROFILE\\Downloads\\owl_bridge.py"</code></li>
                <li>${t('Choose the same video in Python and here. Keep PowerShell open.', 'Escolha o mesmo vídeo no Python e aqui. Deixe o PowerShell aberto.', 'Elige el mismo vídeo en Python y aquí. Deja PowerShell abierto.')}</li>
                <li>${t('Paste the private code below. Allow local access if prompted.', 'Cole o código privado abaixo. Permita o acesso local se o navegador pedir.', 'Pega el código privado. Permite el acceso local si el navegador lo solicita.')}</li>
              </ol>
              <div class="row">
                <input id="avsrCode" type="password" maxlength="40" autocomplete="off" spellcheck="false" placeholder="${t('Session code','Código da sessão','Código de sesión')}" aria-label="${t('Session code','Código da sessão','Código de sesión')}">
                ${b('avsrConnect', ShieldCheck, t('Connect', 'Conectar', 'Conectar'))}
              </div>
            </div>
            <div id="avsrSession" hidden>
              <p id="avsrModels"></p>
              <div class="row">
                <label>${t('Search', 'Busca', 'Búsqueda')} <select id="avsrMode">
                  <option value="fast">${t('Fast', 'Rápida', 'Rápida')} · 5</option>
                  <option value="advanced" selected>${t('Advanced', 'Avançada', 'Avanzada')} · 10</option>
                  <option value="deep">${t('Deep', 'Profunda', 'Profunda')} · 30</option>
                </select></label>
                ${b('avsrRead', ScanFace, t('Read full video', 'Ler vídeo inteiro', 'Leer vídeo entero'), 'primary')}
                ${b('avsrLeave', X, t('Disconnect', 'Desconectar', 'Desconectar'), 'subtle')}
              </div>
              <p class="note" id="avsrHint"></p>
            </div>
            <p class="note" id="avsrStatus" role="status"></p>
            <div class="note">${t('The connector checks the video fingerprint and uses the focus area. The video stays on this PC. Stop Python with Ctrl+C.', 'O conector confere a identificação do arquivo e usa a área de foco. O vídeo fica no PC. Ctrl+C encerra o Python.', 'El conector comprueba la huella del archivo y usa el área de enfoque. El vídeo queda en el PC. Ctrl+C cierra Python.')}</div>
          </details>
          <details id="labDetails"><summary>${t('Review a lab report', 'Revisar relatório do laboratório', 'Revisar informe del laboratorio')} · JSON</summary>
            <p>${t(
              'After the visual scan, open the matching owl-neural-timeline.json. Imported hypotheses replace the current text layer only. Timing is checked, but the source and words are unverified.',
              'Depois da análise visual, abra o owl-neural-timeline.json correspondente. As hipóteses importadas substituem apenas a camada de texto. Os tempos são conferidos, mas a origem e as palavras ficam sem verificação.',
              'Tras el análisis visual, abre owl-neural-timeline.json. Las hipótesis importadas sustituyen solo la capa de texto. Se comprueban los tiempos, pero el origen y las palabras no se verifican.',
            )}</p>
            <div class="row"><input id="reportFile" type="file" accept=".json,application/json" aria-label="owl-neural-timeline.json">
            <a class="labLink" href="/tools/owl-image-analysis/lab.html#neural" target="_blank" rel="noopener">${t('Manual review', 'Revisão manual', 'Revisión manual')} · PT / EN / ES ↗</a></div>
          </details>
          <div id="patterns" hidden><h3>${t('Visual sound groups', 'Grupos de sons possíveis', 'Grupos de sonidos posibles')}</h3>
          <div id="segments"></div></div>
          <p class="note">${t(
            'Lip shapes can suggest several sounds. They do not establish words, identity or intent. For an estimate, mark a clear segment with In and Out and use one of the options below.',
            'Uma forma labial pode corresponder a vários sons. Ela não comprova palavras, identidade ou intenção. Marque um trecho nítido com Início e Fim e escolha um dos métodos abaixo.',
            'Una forma labial puede corresponder a varios sonidos. No prueba palabras, identidad ni intención. Marca un intervalo nítido con Inicio y Fin y elige un método.',
          )}</p>
          <details><summary>${reference}</summary>
            <p>${t(
              'Compare one isolated word or phrase (0.25–5 s) against at least two different labelled examples in the chosen language. Add examples from separate recordings first. Only motion features and labels stay in memory until reset. A match is a possible alternative within this small vocabulary.',
              'Compare uma palavra ou frase isolada (0,25–5 s) com pelo menos dois exemplos de rótulos diferentes no idioma escolhido. Adicione primeiro exemplos de gravações separadas. Só os dados de movimento e rótulos ficam na memória até limpar a sessão. A comparação vale apenas para esse vocabulário.',
              'Compara una palabra o frase aislada (0,25–5 s) con al menos dos ejemplos con etiquetas diferentes en el idioma elegido. Añade primero ejemplos de otras grabaciones. Se conservan en memoria movimientos y etiquetas hasta borrar la sesión. El resultado solo vale para este vocabulario.',
            )}</p>
            <div class="row"><input id="refText" dir="auto" placeholder="${t('Example label', 'Rótulo do exemplo', 'Etiqueta del ejemplo')}" maxlength="80">
            <input id="refEn" placeholder="${t('English equivalent', 'Equivalente em inglês', 'Equivalente en inglés')}" maxlength="100">
            ${b('learn', Plus, t('Add example', 'Adicionar exemplo', 'Añadir ejemplo'))}
            ${b('compare', Focus, t('Compare range', 'Comparar trecho', 'Comparar intervalo'), 'primary')}
            ${b('forget', Trash2, t('Remove examples', 'Excluir exemplos', 'Borrar ejemplos'), 'icon')}</div>
            <p id="examples"></p>
          </details>
          <details><summary>${t('Local neural model', 'Modelo neural local', 'Modelo neuronal local')} · ONNX</summary>
            <p>${t(
              'Load a trusted visual-only CTC model and its tokens for the selected language. No speech weights included. Use a clear 0.25–20 s segment, at least 24 fps and one visible mouth.',
              'Abra um modelo CTC visual de confiança e seus tokens para o idioma escolhido. Os pesos de leitura labial não estão incluídos. Use um trecho nítido de 0,25–20 s com pelo menos 24 fps e uma boca visível.',
              'Abre un modelo CTC visual de confianza y sus tokens para el idioma elegido. No se incluyen pesos de lectura labial. Usa un intervalo claro de 0,25–20 s con al menos 24 fps y una boca visible.',
            )}</p>
            <code>float32 [1,1,T,88,88] · 25 fps → log_probs [T,V] · SentencePiece</code>
            <div class="row"><label>ONNX<input type="file" id="model" accept=".onnx"></label><label>tokens.json<input id="tokens" type="file" accept=".json"></label>
            ${b('recognize', ScanFace, t('Read range', 'Ler trecho', 'Leer intervalo'), 'primary')}
            ${b('batchRead', ScanFace, t('Read all windows', 'Ler todas as janelas', 'Leer todos los intervalos'))}
            ${b('fusionRead', ScanFace, t('Compare windows with context', 'Comparar janelas com contexto', 'Comparar intervalos con contexto'))}</div>
            <p class="note">${t('All windows uses the scanned timeline, skipping cuts and tracking gaps. It replaces earlier estimates after a successful run.', 'A leitura em lote usa o período analisado e pula cortes e falhas de rastreamento. As hipóteses anteriores são substituídas após a conclusão.', 'La lectura por lotes usa el período analizado y omite cortes y pérdidas de seguimiento. Sustituye las hipótesis al terminar.')}</p>
          </details>
          <div class="row"><select id="targetLang" aria-label="${t('Translation', 'Tradução', 'Traducción')}"><option value="en">English</option><option value="pt">Português</option><option value="es">Español</option></select>${b('translate', Captions, t('Translate', 'Traduzir', 'Traducir')) + b('translateReviewed', Captions, t('Translate reviewed windows', 'Traduzir janelas revisadas', 'Traducir intervalos revisados')) + b('removeReadings', Trash2, t('Clear estimates', 'Limpar hipóteses', 'Borrar hipótesis'), 'subtle')}</div>
          <p class="note">${t(
            'Translation uses the device’s Translator API when available. No translation is inferred across gaps.',
            'A tradução usa a API Translator do dispositivo quando disponível. Lacunas impedem a tradução automática.',
            'La traducción usa la API Translator del dispositivo si está disponible. Los huecos impiden la traducción automática.',
          )}</p>
        </div>
        <div id="eventsPanel" hidden><div id="adaptivePanel" hidden>
          <h3>${t('Adaptive timeline', 'Linha do tempo adaptativa', 'Cronología adaptativa')}</h3>
          <p>${t('Select a window for review. Low motion alone does not confirm a pause.', 'Selecione um intervalo para revisar. Pouco movimento, por si só, não confirma uma pausa.', 'Elige un intervalo para revisar. Poco movimiento por sí solo no confirma una pausa.')}</p>
          <div id="windows"></div></div><p id="eventSummary"></p><div id="events"></div></div>
      </section>
    </section>
    <footer><span>${icon(ShieldCheck)}${t('Your media stays on this device.', 'Sua mídia fica neste dispositivo.', 'Tus archivos se quedan en este dispositivo.')}</span>
    <a href="/tools/owl-image-analysis/lab.html" class="labLink" target="_blank" rel="noopener">${t('Adaptive lab', 'Laboratório adaptativo', 'Laboratorio adaptativo')} · v0.4 ↗</a></footer>
  </main>
  <dialog id="cloudSummaryDialog">${close()}<h2>${t('Cloud FREE summary (private beta)', 'Resumo FREE na nuvem (beta privado)', 'Resumen FREE en nube (beta privada)')}</h2>
    <p>${t('Only aggregate scene statistics are sent: frame count, duration, mean luminance, mean change, cuts and still frames. No image, video, audio, filename, transcript or face data is sent.', 'Somente estatísticas agregadas da cena serão enviadas: quadros, duração, luminância média, mudança média, cortes e quadros estáticos. Nenhuma imagem, vídeo, áudio, nome do arquivo, transcrição ou dado facial será enviado.', 'Solo se envían estadísticas agregadas de la escena: fotogramas, duración, luminancia media, cambio medio, cortes y fotogramas estáticos. No se envían imágenes, vídeos, audio, nombres, transcripciones ni datos faciales.')}</p>
    <p id="cloudSummaryState" role="status"></p>
    <label for="cloudSummaryKey">${t('Private beta key', 'Chave beta privada', 'Clave beta privada')}</label>
    <input type="password" id="cloudSummaryKey" autocomplete="off" maxlength="47">
    <label class="cloud-consent"><input type="checkbox" id="cloudSummaryConsent"> ${t('I agree to send only these statistics to a free cloud provider.', 'Concordo em enviar somente essas estatísticas a um provedor de nuvem gratuito.', 'Acepto enviar solo estas estadísticas a un proveedor gratuito.')}</label>
    ${b('cloudSummarySend', Activity, t('Send and summarize', 'Enviar e resumir', 'Enviar y resumir'))}
    <p id="cloudSummaryResult" role="status" aria-live="polite"></p>
  </dialog>
  <dialog id="cropDialog">${close()}<h2>${t('Focus area', 'Área de foco', 'Área de enfoque')}</h2>
    <p>${t('Drag around the video or face. Include the entire head and leave room for movement. Applying rescans and clears estimates.', 'Arraste sobre o vídeo ou rosto. Inclua a cabeça inteira e deixe margem para movimento. Aplicar reanalisa o vídeo e limpa as hipóteses.', 'Arrastra sobre el vídeo o la cara. Incluye toda la cabeza y deja margen para moverse. Aplicar repite el análisis y borra las hipótesis.')}</p>
    <canvas id="cropPreview"></canvas>
    <div class="row" id="roiNumbers">${['X', 'Y', t('Width', 'Largura', 'Ancho'), t('Height', 'Altura', 'Alto')].map((name, i) => `<label>${name} % <input type="number" id="roi${i}" min="0" max="100" step="0.1"></label>`).join('')}</div>
    <div class="row">${b('resetCrop', RotateCcw, t('Full frame', 'Quadro inteiro', 'Imagen completa'))}${b('applyCrop', Check, t('Apply', 'Aplicar', 'Aplicar'), 'primary')}</div>
  </dialog>
  <dialog id="config">${close()}<h2>${mode} &amp; ${focus}</h2>
    <div class="prefs">
      <label>${t('Facial landmarks', 'Pontos faciais', 'Puntos faciales')}<input type="checkbox" id="points" checked></label>
      <label>${mouth}<input type="checkbox" id="lips" checked></label>
      <label>${t('Scan line', 'Linha de varredura', 'Línea de escaneo')}<input id="scan" type="checkbox" checked></label>
      <label>Zoom<input id="zoom" type="range" value="1" min=".65" max="1.4" step=".05"></label>
      <label>${t('Graph', 'Gráfico', 'Gráfico')}<select id="graph"><option value="gap">${open} / ${jaw}</option><option value="change">${t('Scene motion', 'Movimento de cena', 'Movimiento de escena')}</option><option value="light">${light}</option></select></label>
      <label>${focus}<select id="focus">
        <option value="auto">${t('Largest face', 'Maior rosto', 'Rostro mayor')}</option>
        <option value="left">${t('Start left', 'Iniciar à esquerda', 'Empezar a la izquierda')}</option>
        <option value="center">${t('Start center', 'Iniciar no centro', 'Empezar en el centro')}</option>
        <option value="right">${t('Start right', 'Iniciar à direita', 'Empezar a la derecha')}</option>
        <option value="scene">${t('Scene only', 'Só a cena', 'Solo la escena')}</option>
      </select></label>
    </div>
    <div id="limits" hidden><p>${t('Analyze part of a long recording. Enter times in seconds.', 'Analise parte de uma gravação longa. Informe os tempos em segundos.', 'Analiza parte de una grabación larga. Indica los tiempos en segundos.')}</p>
    <div class="row"><label>${t('Start', 'Início', 'Inicio')} <input type="number" id="scanStart" min="0" step="any"></label>
    <label>${t('End', 'Fim', 'Fin')} <input type="number" id="scanEnd" min="0" step="any"></label></div></div>
    <p>${t(
      'Changing the target or range reprocesses the file and clears the estimates. Tracking follows position, so check the result after every cut or crossing.',
      'Trocar o alvo ou o intervalo reanalisa o arquivo e limpa as hipóteses. O rastreamento segue a posição. Confira o alvo após cortes ou cruzamentos.',
      'Cambiar el objetivo o intervalo reprocesa el archivo y borra las hipótesis. El rastreo sigue la posición. Revisa cada corte o cruce.',
    )}</p>
    ${b('apply', Check, t('Apply', 'Aplicar', 'Aplicar'), 'primary')}
  </dialog>
  <dialog id="exports">${close()}<h2>${exportLabel}</h2>
    <p id="exportRange"></p>
    <label>${t('Subtitle language', 'Idioma da legenda', 'Idioma del subtítulo')} <select id="srtLanguage"><option value="en">English</option><option value="pt">Português</option><option value="es">Español</option></select></label>
    <p class="note">${t('Exports existing text only. Missing translations are marked.', 'Exporta o texto disponível. Traduções ausentes ficam marcadas.', 'Exporta el texto disponible. Se indican las traducciones que faltan.')}</p>
    <div class="choices">
      ${b('film', Film, t('Silent video · 1080p', 'Vídeo sem som · 1080p', 'Vídeo sin audio · 1080p'))}
      ${b('png', Camera, t('Analysis · PNG', 'Análise · PNG', 'Análisis · PNG'))}
      ${b('raw', Image, t('Clean frame · PNG', 'Quadro limpo · PNG', 'Fotograma limpio · PNG'))}
      ${b('json', FileJson, t('Landmarks · JSON', 'Pontos faciais · JSON', 'Puntos faciales · JSON'))}
      ${b('csv', Table2, t('Measurements · CSV', 'Medições · CSV', 'Medidas · CSV'))}
      ${b('srt', Captions, t('Subtitles · SRT', 'Legendas · SRT', 'Subtítulos · SRT'))}
    </div>
    <p>${t(
      'Video uses MP4 or WebM depending on your encoder. Shorten the range on low-memory devices. The JSON includes sensitive face coordinates. Share only with permission.',
      'O vídeo usa MP4 ou WebM conforme o codificador. Em aparelhos com pouca memória, selecione trechos curtos. O JSON contém coordenadas faciais sensíveis. Compartilhe só com autorização.',
      'El vídeo usa MP4 o WebM según el codificador. En equipos con poca memoria selecciona intervalos cortos. El JSON contiene coordenadas faciales sensibles. Comparte solo con permiso.',
    )}</p>
    ${b('hash', Fingerprint, t('Calculate file SHA-256', 'Calcular SHA-256 do arquivo', 'Calcular SHA-256 del archivo'), 'subtle')}
    <code id="digest"></code>
  </dialog>
  <dialog id="guide">${close()}<h2>${guide}</h2>
    <p><a class="labLink" href="/tools/owl-image-analysis/lab.html" target="_blank" rel="noopener">${t('Open the adaptive timeline and review lab', 'Abrir linha do tempo adaptativa e laboratório de revisão', 'Abrir cronología adaptativa y laboratorio de revisión')} ↗</a></p>
    <ol>${instructions.map((line) => `<li>${line}</li>`).join('')}</ol>
    <details><summary>${t('Windows lab · optional', 'Laboratório Windows · opcional', 'Laboratorio Windows · opcional')}</summary>
     <p>${t(
       'For a direct connection, use Visual speech → Connect to AVSR on this PC. The manual alternative below keeps JSON reports.',
       'Para conexão direta, use Leitura labial → Conectar ao AVSR deste PC. A opção manual abaixo usa relatórios JSON.',
       'Para la conexión directa, usa Lectura labial → Conectar al AVSR de este PC. La opción manual usa informes JSON.',
     )}</p>
     <p>${t(
       'Requires your existing research installation. Save both scripts in its adaptive_lab folder. From the project root, run the command below for a video in the tests folder. Replace the name, language (pt, en, es) and mode (fast, advanced) as needed.',
       'Requer a instalação local de pesquisa. Salve os dois arquivos na pasta adaptive_lab. Na raiz do laboratório, use o comando abaixo para um vídeo da pasta tests. Ajuste o nome do vídeo, idioma (pt, en, es) e modo (fast, advanced).',
       'Requiere una instalación local previa. Guarda ambos archivos en adaptive_lab. Desde la raíz del laboratorio, usa el comando para un vídeo en tests. Ajusta el nombre, idioma (pt, en, es) y modo (fast, advanced).',
     )}</p>
     <div class="row"><a class="labLink" href="/tools/owl-image-analysis/run_local.py" download>run_local.py ↓</a> <a class="labLink" href="/tools/owl-image-analysis/adaptive.py" download>adaptive.py ↓</a></div>
     <code>python .\\adaptive_lab\\run_local.py --video ".\\tests\\owl_visual_pt.mp4" --language pt --mode advanced --fusion</code>
     <p>${t(
       'Open the same video here. Under Visual speech, import owl-neural-timeline.json to review the estimates. No weights are bundled.',
       'Abra aqui o mesmo vídeo. Em Leitura labial, importe owl-neural-timeline.json para revisar as hipóteses. Os pesos dos modelos de fala não estão incluídos.',
       'Abre el mismo vídeo. En Lectura labial, importa owl-neural-timeline.json para revisar las hipótesis. No se incluyen los pesos.',
     )}</p>
    </details>
    <p><a class="labLink" href="/tools/owl-image-analysis/third-party.txt" target="_blank" rel="noopener">${t('Third-party licences', 'Licenças de terceiros', 'Licencias de terceros')} ↗</a></p>
    ${b('choose', FolderOpen, file, 'primary')}
  </dialog>
  <div id="drop" hidden>${icon(Upload)}${file}</div>`
  select('ui').value = t('en', 'pt', 'es')
}
const instructions = [
  t(
    'Import one or more videos or photos, or drop them here. The Aurea portrait is a static sample. Use authorized material only. Audio, captions, transcripts and historical context are excluded. Text burned into pixels stays visible but is never read as text.',
    'Importe um ou mais vídeos ou fotos, ou arraste para cá. O retrato de Aurea é uma amostra estática. Use apenas material autorizado. Áudio, legendas, transcrições e contexto histórico ficam fora da análise. Texto gravado na imagem continua visível, sem leitura de texto.',
    'Importa uno o varios vídeos o fotos, o arrástralos aquí. El retrato de Aurea es una muestra estática. Usa material autorizado. Se excluyen audio, subtítulos, transcripciones y contexto histórico. El texto incrustado sigue visible, sin lectura de texto.',
  ),
  t(
    'For video, use MP4, MOV, WebM or MKV with a supported codec. An exact scan reads each available presentation frame. Native fallback samples at 25 Hz and disables word estimates. Photos and animated image files use one still frame.',
    'Para vídeo, use MP4, MOV, WebM ou MKV com codec compatível. A análise completa lê cada quadro disponível. O modo alternativo usa amostras a 25 Hz e desativa hipóteses de palavras. Fotos e imagens animadas usam um quadro estático.',
    'Usa MP4, MOV, WebM o MKV con un códec compatible. El modo completo lee cada fotograma disponible. El modo alternativo muestrea a 25 Hz y desactiva las hipótesis de palabras. Las fotos e imágenes animadas usan un solo fotograma.',
  ),
  t(
    'Select a starting face in Settings or inspect only the scene. Turn off layers to see the unmarked image. Events flag possible cuts, gaps and mouth activity. Space plays or pauses. Arrow keys step one frame.',
    'Escolha o rosto inicial em Ajustes ou analise só a cena. Toque em Original para ocultar as camadas. Eventos sinaliza possíveis cortes, lacunas e atividade labial. Espaço reproduz ou pausa. As setas avançam ou recuam um quadro.',
    'Elige el rostro inicial en Ajustes o analiza solo la escena. Pulsa Original para ocultar las capas. Eventos señala posibles cortes, huecos y actividad labial. Espacio inicia o pausa. Las flechas avanzan o retroceden un fotograma.',
  ),
  t(
    'Lip gap is the distance between the lips divided by mouth width. Jaw, rounding and eye closure are visual model scores. A still image, a turned face, blur, a covered mouth or overlapping speakers can prevent interpretation. The tool cannot verify dialogue, detect lies or authenticate a recording.',
    'A abertura é a distância entre os lábios dividida pela largura da boca. Mandíbula, arredondamento e fechamento dos olhos são estimativas visuais. Foto, rosto de perfil, desfoque, boca coberta ou vários falantes podem impedir a leitura. A ferramenta não verifica falas, mentiras nem autenticidade da gravação.',
    'La apertura es la separación de los labios dividida por el ancho de la boca. Mandíbula, redondeo y cierre de ojos son estimaciones visuales. Fotos, perfil, desenfoque, oclusiones o varios hablantes pueden impedir la lectura. La herramienta no verifica diálogos, mentiras ni autenticidad.',
  ),
  t(
    'After analysis, mark In and Out. Visual speech shows possible sound groups. To test words, compare separate labelled visual references or load a matching visual CTC model. The spoken language is selected manually. No general-purpose speech model is bundled. Review all alternatives before sharing.',
    'Após a análise, marque Início e Fim. Leitura labial mostra grupos de sons possíveis. Para testar palavras, compare referências visuais rotuladas separadamente ou carregue um modelo CTC visual compatível. Selecione o idioma falado. Não há modelo universal de fala embutido. Revise as alternativas antes de compartilhar.',
    'Tras el análisis marca Inicio y Fin. Lectura labial muestra sonidos posibles. Para probar palabras compara referencias visuales etiquetadas por separado o carga un modelo CTC visual compatible. Elige el idioma hablado. No hay un modelo universal integrado. Revisa las alternativas antes de compartir.',
  ),
  t(
    'Export the selected interval. Unreadable gaps remain marked. Clear the session to release local media and examples. Changing the interface language restarts the session.',
    'Exporte o intervalo selecionado. As lacunas ilegíveis ficam marcadas. Limpe a sessão para liberar arquivos e exemplos locais. Trocar o idioma da interface reinicia a sessão.',
    'Exporta el intervalo seleccionado. Los huecos ilegibles quedan marcados en el SRT. Borra la sesión para liberar los archivos y ejemplos locales. Cambiar el idioma de interfaz reinicia la sesión.',
  ),
]

// Product milestones, independent from the analysis session. Target versions are plans, not release dates.
export const currentRelease = '0.5.2'
export type Translate = (en: string, pt: string, es: string) => string
export type Phase = 'live' | 'testing' | 'next' | 'planned'
type Task = { code: string; name: string; text: string; phase?: Phase }
export type Milestone = {
  code: string
  phase: Phase
  short: string
  title: string
  overview: string
  target?: string
  tip: string
  action?: 'help' | 'metrics' | 'events' | 'speech'
  tasks?: Task[]
}

export function roadmap(t: Translate): Milestone[] {
  return [
    {
      code: '001',
      phase: 'live',
      short: t('Studio', 'Estúdio', 'Estudio'),
      title: t(
        'Explore a file frame by frame',
        'Explore um arquivo quadro a quadro',
        'Explora un archivo fotograma a fotograma',
      ),
      overview: t(
        'Open a photo or video on your device. Step through a clip, select a time range and export the original frame or an annotated view.',
        'Abra uma foto ou um vídeo no seu dispositivo. Avance quadro a quadro, selecione um intervalo e exporte a imagem original ou a análise com marcações.',
        'Abre una foto o un vídeo en tu dispositivo. Avanza fotograma a fotograma, elige un intervalo y exporta la imagen original o el análisis con anotaciones.',
      ),
      tip: t(
        'Pause a video and use the arrow keys to compare adjacent frames. The initial scan uses only the image.',
        'Pause um vídeo e use as setas para comparar quadros vizinhos. A análise inicial usa apenas a imagem.',
        'Pausa un vídeo y usa las flechas para comparar fotogramas consecutivos. El análisis inicial solo usa la imagen.',
      ),
      action: 'help',
    },
    {
      code: '002',
      phase: 'live',
      short: t('Face', 'Rosto', 'Rostro'),
      title: t('Follow a face', 'Acompanhe um rosto', 'Sigue un rostro'),
      overview: t(
        'Facial landmarks follow the eyes, mouth and jaw. If several people appear, use Settings to select the starting position.',
        'Pontos faciais acompanham olhos, boca e mandíbula. Se houver várias pessoas, use Ajustes para escolher a posição inicial do rosto.',
        'Los puntos faciales siguen los ojos, la boca y la mandíbula. Si hay varias personas, usa Ajustes para elegir la posición inicial del rostro.',
      ),
      tip: t(
        'Check the selected face after a cut or when people cross. Tracking follows position and can switch between people.',
        'Confira o rosto após cortes ou quando duas pessoas se cruzarem. O rastreamento segue a posição e pode trocar de pessoa.',
        'Comprueba el rostro tras un corte o cuando dos personas se cruzan. El seguimiento usa la posición y puede cambiar de persona.',
      ),
      action: 'metrics',
    },
    {
      code: '003',
      phase: 'live',
      short: t('Lips', 'Lábios', 'Labios'),
      title: t('See how the mouth moves', 'Observe o movimento da boca', 'Observa el movimiento de la boca'),
      overview: t(
        'The graph shows the lip opening and jaw movement over time. Event markers help you find active intervals.',
        'O gráfico mostra a abertura dos lábios e o movimento da mandíbula ao longo do tempo. Os eventos ajudam a localizar trechos de maior atividade.',
        'El gráfico muestra la apertura de los labios y el movimiento de la mandíbula a lo largo del tiempo. Los eventos ayudan a localizar intervalos de mayor actividad.',
      ),
      tip: t(
        'Compare the first movement in “pat”, “bat” and “mat”. All three start with closed lips. The shape alone cannot confirm the word.',
        'Compare o início de “pato”, “bato” e “mato”. As três palavras começam com os lábios fechados. Só o formato da boca não confirma a palavra.',
        'Compara el inicio de «pala», «bala» y «mala». Las tres palabras empiezan con los labios cerrados. La forma de la boca por sí sola no confirma la palabra.',
      ),
      action: 'events',
    },
    {
      code: '004',
      phase: 'testing',
      short: t('Focus', 'Foco', 'Enfoque'),
      title: t(
        'Focus, gaze and visual estimates',
        'Foco, olhar e hipóteses de fala',
        'Enfoque, mirada e hipótesis de habla',
      ),
      overview: t(
        'Select a region, inspect the relative gaze trail and compare estimates. The local speech model still needs accuracy testing with reference transcripts.',
        'Selecione uma área, acompanhe a trajetória relativa do olhar e compare hipóteses. Ainda falta medir a precisão do modelo local de fala com transcrições de referência.',
        'Selecciona una zona, examina la trayectoria relativa de la mirada y compara hipótesis. Falta medir la precisión del modelo local de habla con transcripciones de referencia.',
      ),
      tip: t(
        'In one screen recording, selecting the video area raised face detection from 6 to 870 of 870 frames. This measures face visibility only.',
        'Em uma gravação de tela, selecionar a área do vídeo elevou a detecção de 6 para 870 dos 870 quadros. Esse teste mediu apenas a visibilidade do rosto.',
        'En una grabación de pantalla, seleccionar la zona del vídeo elevó la detección de 6 a 870 de 870 fotogramas. Esta prueba solo midió la visibilidad del rostro.',
      ),
      action: 'metrics',
      tasks: [
        {
          code: '004A',
          phase: 'testing',
          name: t('Local lab', 'Laboratório local', 'Laboratorio local'),
          text: t(
            'Run the installed lip-reading model (AVSR) on Windows and import its JSON report for review.',
            'Execute o modelo de leitura labial (AVSR) instalado no Windows e importe o relatório JSON para revisão.',
            'Ejecuta el modelo de lectura labial (AVSR) instalado en Windows e importa el informe JSON para revisarlo.',
          ),
        },
        {
          code: '004B',
          phase: 'live',
          name: t('Compare windows', 'Comparação de janelas', 'Comparación de intervalos'),
          text: t(
            'Compare short and long readings from a compatible model. Disagreements stay visible.',
            'Compare leituras curtas e longas de um modelo compatível. As divergências ficam visíveis.',
            'Compara lecturas cortas y largas de un modelo compatible. Las diferencias quedan visibles.',
          ),
        },
        {
          code: '004C',
          phase: 'live',
          name: t('Focus area', 'Área de foco', 'Área de enfoque'),
          text: t(
            'Frame the entire head with room to move. Check the angle and apparent mouth size.',
            'Enquadre a cabeça inteira com margem para movimento. Confira o ângulo e o tamanho aparente da boca.',
            'Encuadra la cabeza entera con margen de movimiento. Comprueba el ángulo y el tamaño aparente de la boca.',
          ),
        },
        {
          code: '004D',
          phase: 'live',
          name: t('Gaze trail', 'Trajetória do olhar', 'Trayectoria de la mirada'),
          text: t(
            'View eye vectors and dwell over 1–3 seconds. The grid cannot identify a specific object.',
            'Veja vetores e tempo de permanência de 1 a 3 segundos. A grade não identifica o objeto observado.',
            'Consulta vectores y tiempo de permanencia de 1 a 3 segundos. La cuadrícula no identifica el objeto observado.',
          ),
        },
      ],
    },
    {
      code: '005',
      phase: 'next',
      target: '0.6.0',
      short: t('Speech', 'Fala', 'Habla'),
      title: t('Lip reading and translation', 'Leitura labial e tradução', 'Lectura labial y traducción'),
      overview: t(
        'Try the direct Windows connection. Compare alternate readings, mark unclear windows and prepare subtitles. We still need independent tests of each language.',
        'Teste a conexão direta com o Windows. Compare alternativas, marque trechos incertos e prepare legendas. Ainda precisamos medir a precisão de cada idioma com referências independentes.',
        'Prueba la conexión directa con Windows. Compara alternativas, marca intervalos dudosos y prepara subtítulos. Falta medir la precisión de cada idioma con referencias independientes.',
      ),
      tip: t(
        'The AVSR connector requires an installed lab. JSON import and ONNX remain available. Translation depends on browser support.',
        'O conector AVSR requer o laboratório instalado. A importação de JSON e o ONNX continuam disponíveis. A tradução depende do navegador.',
        'El conector AVSR requiere el laboratorio instalado. La importación JSON y ONNX siguen disponibles. La traducción depende del navegador.',
      ),
      action: 'speech',
      tasks: [
        {
          code: '005A',
          phase: 'testing',
          name: t('Direct connection', 'Conexão direta', 'Conexión directa'),
          text: t(
            'Connect the browser to the installed Python engine without manually importing a report.',
            'Ligar o navegador ao motor Python instalado, sem importar um relatório manualmente.',
            'Conectar el navegador al motor Python instalado sin importar un informe manualmente.',
          ),
        },
        {
          code: '005B',
          phase: 'testing',
          name: t('Three languages', 'Três idiomas', 'Tres idiomas'),
          text: t(
            'Choose the correct visual model for speech in English, Portuguese or Spanish.',
            'Selecionar o modelo visual adequado à fala em português, inglês ou espanhol.',
            'Elegir el modelo visual apropiado para el habla en español, portugués o inglés.',
          ),
        },
        {
          code: '005C',
          phase: 'live',
          name: t('Alternatives', 'Alternativas', 'Alternativas'),
          text: t(
            'Rank competing readings for each interval while keeping the original text.',
            'Ordenar hipóteses por trecho e manter o texto original para comparação.',
            'Ordenar las hipótesis por intervalo y conservar el texto original para comparar.',
          ),
        },
        {
          code: '005D',
          name: t('Optional review', 'Revisão opcional', 'Revisión opcional'),
          text: t(
            'Separate contextual suggestions from OWL_AI or Gemini from the visual evidence.',
            'Separar as sugestões de contexto do OWL_AI ou Gemini das evidências visuais.',
            'Separar las sugerencias de contexto de OWL_AI o Gemini de la evidencia visual.',
          ),
        },
        {
          code: '005E',
          phase: 'testing',
          name: t('Angle and distance', 'Ângulo e distância', 'Ángulo y distancia'),
          text: t(
            'Test side views and small faces. Flag intervals without enough lip detail.',
            'Testar perfis e rostos distantes. Sinalizar trechos sem detalhe labial suficiente.',
            'Probar perfiles y rostros lejanos. Señalar intervalos sin suficiente detalle labial.',
          ),
        },
        {
          code: '005F',
          phase: 'testing',
          name: t('Translation', 'Tradução', 'Traducción'),
          text: t(
            'Translate reviewed windows on this device. Check meaning and omitted passages.',
            'Traduza janelas revisadas neste dispositivo e confira o sentido e as lacunas.',
            'Traduce intervalos revisados en el dispositivo y comprueba el sentido y los huecos.',
          ),
        },
        {
          code: '005G',
          phase: 'live',
          name: t('Subtitle timing', 'Sincronização de legendas', 'Sincronización de subtítulos'),
          text: t(
            'Generate timed captions from the reviewed intervals, keeping unreadable gaps.',
            'Gerar legendas temporizadas a partir dos trechos revisados, preservando lacunas.',
            'Generar subtítulos sincronizados a partir de los intervalos revisados y mantener los huecos.',
          ),
        },
        {
          code: '005H',
          phase: 'testing',
          name: t('Accuracy', 'Precisão', 'Precisión'),
          text: t(
            'Use an independent reference for each window to measure word and character errors.',
            'Use uma referência independente para medir erros por palavra e caractere em cada janela.',
            'Usa una referencia independiente para medir errores de palabras y caracteres en cada intervalo.',
          ),
        },
        {
          code: '005I',
          phase: 'testing',
          name: t('Integrated test', 'Teste integrado', 'Prueba integrada'),
          text: t(
            'Test the entire path from opening a video to exporting subtitles on desktop and mobile.',
            'Testar o fluxo completo no computador e no celular, da abertura do vídeo à exportação das legendas.',
            'Probar todo el proceso desde la apertura del vídeo hasta la exportación de subtítulos en ordenador y móvil.',
          ),
        },
      ],
    },
    {
      code: '006',
      phase: 'planned',
      target: '0.7.0',
      short: t('Dubbing', 'Dublagem', 'Doblaje'),
      title: t('Synchronized dubbing', 'Dublagem sincronizada', 'Doblaje sincronizado'),
      overview: t(
        'Generate a voice from reviewed text and adjust timing to the speaker’s pauses. Keep visual-only analysis available alongside an optional audiovisual mode.',
        'Gerar voz a partir do texto revisado e ajustar o ritmo às pausas de quem fala. Manter o modo só imagem e oferecer análise audiovisual opcional.',
        'Generar voz a partir del texto revisado y ajustar el ritmo a las pausas del hablante. Mantener el modo solo imagen y ofrecer análisis audiovisual opcional.',
      ),
      tip: t(
        'If a translated phrase lasts longer than the mouth movement, try a shorter wording before speeding up the voice.',
        'Se a frase traduzida durar mais que o movimento da boca, testar uma frase mais curta antes de acelerar a voz.',
        'Si la frase traducida dura más que el movimiento de la boca, probar una versión más corta antes de acelerar la voz.',
      ),
    },
    {
      code: '007',
      phase: 'planned',
      target: '0.8.0',
      short: t('Scene', 'Cena', 'Escena'),
      title: t('Understand the scene', 'Interpretação da cena', 'Interpretación de la escena'),
      overview: t(
        'Combine scene descriptions, objects and on-screen text with a speaker timeline. Keep each observation linked to its source.',
        'Combinar descrições da cena, objetos e textos na tela com uma linha do tempo dos falantes. Indicar a origem de cada observação.',
        'Combinar descripciones de escena, objetos y textos en pantalla con una línea de tiempo de los hablantes. Indicar la fuente de cada observación.',
      ),
      tip: t(
        'A sign detected by Florence would appear as text in the scene. It would stay separate from the dialogue.',
        'Uma placa lida pelo Florence apareceria como texto da cena, separada das falas atribuídas às pessoas.',
        'Un cartel leído por Florence aparecería como texto de la escena, separado del diálogo.',
      ),
    },
    {
      code: '008',
      phase: 'planned',
      target: '0.9.0',
      short: t('Cloud', 'Nuvem', 'Nube'),
      title: t('Choose where to process', 'Escolha onde processar', 'Elige dónde procesar'),
      overview: t(
        'Offer local processing, a free cloud option within quotas and optional paid models. Show what leaves the device and any cost before sending.',
        'Oferecer processamento local, nuvem gratuita dentro das cotas e modelos pagos opcionais. Mostrar os dados enviados e eventuais custos antes da confirmação.',
        'Ofrecer procesamiento local, nube gratuita dentro de las cuotas y modelos de pago opcionales. Mostrar los datos enviados y el coste antes de confirmar.',
      ),
      tip: t(
        'The current private cloud summary receives only aggregate scene statistics with consent. Video inference in the cloud is still planned.',
        'O resumo privado atual envia apenas estatísticas agregadas da cena, com consentimento. A análise do vídeo na nuvem ainda está planejada.',
        'El resumen privado actual solo envía estadísticas agregadas de escena con consentimiento. El análisis del vídeo en la nube sigue en los planes.',
      ),
    },
    {
      code: '009',
      phase: 'planned',
      target: '0.9.5',
      short: t('Quality', 'Qualidade', 'Calidad'),
      title: t('Measure accuracy and performance', 'Precisão e desempenho', 'Precisión y rendimiento'),
      overview: t(
        'Test different lighting, poses and languages, measure memory use and evaluate 4K export. Report results per condition.',
        'Testar diferentes condições de luz, posições e idiomas, medir o uso de memória e avaliar a exportação em 4K. Publicar resultados por condição.',
        'Probar distintas condiciones de luz, posiciones e idiomas, medir el uso de memoria y evaluar la exportación en 4K. Publicar resultados por condición.',
      ),
      tip: t(
        'These are proposed benchmarks for controlled clips. A high face detection rate cannot establish word accuracy.',
        'São metas propostas para vídeos controlados. Uma taxa alta de detecção facial não comprova que as palavras estão corretas.',
        'Son metas propuestas para vídeos controlados. Una alta tasa de detección facial no demuestra que las palabras sean correctas.',
      ),
    },
    {
      code: '010',
      phase: 'planned',
      target: '1.0.0',
      short: t('Release', 'Versão 1.0', 'Versión 1.0'),
      title: t('Public release', 'Lançamento oficial', 'Lanzamiento oficial'),
      overview: t(
        'Make the complete workflow available on desktop and mobile after validating quality, privacy, model licenses and device compatibility.',
        'Disponibilizar o fluxo completo no computador e no celular após validar qualidade, privacidade, licenças dos modelos e compatibilidade.',
        'Publicar el flujo completo en ordenador y móvil tras validar calidad, privacidad, licencias de los modelos y compatibilidad.',
      ),
      tip: t(
        'Open a video, select a speaker, choose languages, review uncertain words and export subtitles or a dubbed video.',
        'Abrir o vídeo, selecionar quem fala, escolher os idiomas, revisar palavras incertas e exportar legendas ou o vídeo dublado.',
        'Abrir el vídeo, seleccionar al hablante, elegir los idiomas, revisar palabras dudosas y exportar subtítulos o el vídeo doblado.',
      ),
    },
  ]
}

export function stageFromHash(stages: Milestone[], hash: string) {
  if (hash === '#roadmap') return stages.findIndex((s) => s.phase === 'next')
  return stages.findIndex((s) => hash === '#roadmap-' + s.code)
}

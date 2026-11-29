# v3.7.2 - Qualidade automatica e desempenho no celular
1. Novo governador (js/46-auto-quality-v372.js): se o FPS medido na batalha ficar abaixo de 25 por 3 s, reduz HIGH -> MEDIUM -> LOW e depois a resolucao interna 1080p -> 720p -> 480p. So desce (sem oscilar), com intervalo de 5 s entre passos.
2. A reducao vale so na sessao: nao grava no save nem na escolha salva em Configuracoes. Desativar: localStorage owl_auto_quality = "0".
3. Aparelhos de toque sem escolha salva comecam em 720p internos.
4. Antialias do WebGL desligado em aparelhos de toque (continua ligado no desktop).
5. OWL_BUILD_VERSION corrigido de 1.5.10 para 3.7.2.
- Combate, saves, economia e HUDs intocados.

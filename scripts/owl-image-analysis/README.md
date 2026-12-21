# OWL Image Analysis 0.5.2

[Abrir o estúdio](https://aistudioowl.vercel.app/tools/owl-image-analysis/) · [Guia](https://aistudioowl.vercel.app/tools/owl-image-analysis/#guide) · [Laboratório de revisão 0.4](https://aistudioowl.vercel.app/tools/owl-image-analysis/lab.html)

## 0.5.2 • Conexão direta e revisão

O [painel AVSR](https://aistudioowl.vercel.app/tools/owl-image-analysis/#avsr) usa o laboratório Windows instalado no mesmo PC. Requer Python 3.11 ou superior, os dois ambientes e os modelos de pesquisa descritos adiante. O site oferece um [conector em arquivo único](https://aistudioowl.vercel.app/tools/owl-image-analysis/owl_bridge.py). O build inclui nele as fontes públicas de `run_local.py` e `adaptive.py`. A cópia de desenvolvimento no repositório usa esses dois arquivos vizinhos. Os scripts privados e os pesos permanecem na instalação do usuário.

1. Salve o conector em Downloads. Execute o comando abaixo e escolha um vídeo local de confiança. Mantenha o terminal aberto.

   ```powershell
   python -I "$env:USERPROFILE\Downloads\owl_bridge.py"
   ```

2. Para escolher um arquivo no terminal, acrescente `--video "C:\caminho\video.mp4"`. Para outra pasta de instalação, use `--root`. O modo `--check` lista as configurações compatíveis e sai sem abrir a porta. Ele verifica a presença dos arquivos, a modalidade visual, o peso positivo do modelo de linguagem e a ordem dos símbolos. A conferência de integridade dos pesos por SHA-256 deve ser feita separadamente, com referências de confiança.
3. No painel oficial, abra o mesmo vídeo e aguarde a análise visual completa. Para uma gravação de tela, ajuste a área de foco em Medições. Em Leitura labial, selecione o idioma **falado**, cole o código de sessão apenas no painel de conexão e clique em Conectar. Se necessário, autorize a conexão local no navegador. Selecione a largura de busca e use **Ler vídeo inteiro**. Essa opção processa o arquivo inteiro, independentemente das marcas de exportação. Só há uma análise neural por vez. A leitura em CPU pode demorar vários minutos.
4. Confira os resultados no painel e no terminal. No navegador, intervalos com rastreamento insuficiente são excluídos. Em **Revisar esta janela**, o número da hipótese indica sua ordem original. Δ mostra quantas edições de palavras separam o bloco de contexto da sequência de janelas ao substituir somente a janela atual. Cada opção mantém sua posição original em caso de empate. O contexto é outra leitura do mesmo motor. Nenhuma alternativa é aplicada automaticamente.
5. Use **Usar na legenda** para registrar sua escolha ou omita a janela. O original continua em `review.original`. A escolha de outro texto limpa as respectivas traduções. A opção **Traduzir janelas revisadas** reutiliza um tradutor do navegador para o par escolhido e mantém os horários. A disponibilidade e a qualidade variam por navegador e idioma. Em Exportar, confira os trechos e o idioma do SRT. Toda leitura permanece sem verificação, inclusive após revisão.
6. Para avaliar a hipótese original, use uma transcrição independente da mesma janela. WER e CER dividem a distância de edição pelo número de palavras e caracteres de referência, respectivamente. O cálculo preserva acentos, ignora caixa e pontuação externa e exclui espaços do CER. Inserções podem levar a valores acima de 100%. O relatório guarda as contagens por janela, sem o texto de referência. Para uma avaliação completa, inclua os intervalos sem hipótese como perdas, documente a cobertura e use referências independentes. As medidas por janela não avaliam tradução nem dublagem.

### Limites e privacidade

- O conector escuta apenas em `127.0.0.1:18741`. A página faz a conexão somente por ação do usuário. O navegador fornece um identificador da tarefa, SHA-256 do arquivo, idioma, modo e área opcional. O Python aceita apenas a origem oficial e um código aleatório da sessão. A conexão usa HTTP local. Use um PC e uma instalação de confiança. Nunca envie o código, vídeos ou pesos em mensagens de suporte.
- Para interromper a tarefa, clique em Parar. Desconectar limpa a credencial do painel. Encerre o processo com Ctrl+C no terminal. O conector encerra após 30 minutos sem requisições autenticadas e limita cada tarefa a duas horas. Os relatórios privados permanecem em `reports`. O motor original continua gerando seus próprios INIs e relatórios de execução.
- O conector exige a instalação de pesquisa correspondente às configurações PT, EN ou ES. Português usa 43 símbolos, inglês 41 e espanhol 37. Um idioma ausente fica indisponível. A importação manual continua disponível, inclusive em outro aparelho. O código da página e o teste de integração não certificam a qualidade dos pesos nem a precisão de um idioma.
- Testes sem pesos privados podem ser executados com `python tests/test_owl_bridge.py`, `python tests/test_owl_visual_lab.py` e `node --test tests/*.mjs`.

## Analisar um vídeo

1. Abra um arquivo local. Selecione um item na lista caso tenha escolhido vários. O exemplo inicial usa uma foto da coleção OWL Twins. Uma foto só permite medir a geometria.
2. Em Ajustes, escolha o rosto de referência ou o modo cena. Para vídeos longos, selecione um intervalo. Em cenas com várias pessoas, confira os cruzamentos e as trocas de plano. A associação espacial pode trocar de pessoa.
3. Examine os recortes, o gráfico e os eventos. As setas percorrem quadros. A barra de espaço controla a reprodução. As janelas adaptativas sugerem limites de menor movimento labial. Esses pontos podem cair no meio de uma palavra.
4. Em Leitura labial, escolha o idioma e delimite um trecho. Os grupos de sons indicam articulações compatíveis. Eles podem corresponder a diversas palavras. Revise qualquer hipótese e as alternativas antes de exportar.
5. Exporte medidas, coordenadas, imagens, SRT ou um vídeo de análise 1920 × 1080 sem som. O SRT começa em zero no início do trecho. As lacunas ficam marcadas. O quadro limpo é uma captura decodificada. Conserve o arquivo original e calcule o SHA-256 em Exportar para comparações de integridade.

A análise inicial ocorre no navegador. O conector opcional abre o mesmo arquivo no computador, sem transferir a mídia pela rede. O leitor principal usa a trilha de vídeo com seus tempos de apresentação. A disponibilidade de formatos depende do navegador e dos codecs do aparelho. A alternativa nativa usa amostragem a 25 Hz e desativa hipóteses de palavras. Textos gravados nos pixels permanecem visíveis. Não há OCR, transcrição de áudio ou busca histórica. A interface e o vídeo de análise preservam as proporções da imagem. Recodificar ou redimensionar pode alterar pixels.

O modelo facial acompanha o estúdio. Não há modelo universal de palavras embutido. As opções de leitura abaixo são experimentais. Nenhuma verifica o que uma pessoa disse. Cobertura facial, similaridade e pontuações do modelo não medem a taxa de acerto da transcrição. Examine o material original em casos de dúvida. O relatório inclui coordenadas faciais sensíveis. Compartilhe apenas com autorização.

## Hipóteses após a análise visual

- **Referências locais**. Registre pelo menos dois exemplos curtos com rótulos distintos no mesmo idioma. Compare uma nova ocorrência de até cinco segundos. A distância temporal dinâmica compara as curvas articulatórias. Repetições idênticas, baixo movimento ou resultados ambíguos não recebem uma palavra definitiva. Os exemplos ficam em memória até limpar ou recarregar.
- **Modelo visual ONNX**. Use apenas um modelo confiável, autorizado e compatível com o pré-processamento em `src/image-analysis/neural.ts`. O worker WASM recebe uma entrada float32 `[1,1,T,88,88]`, com a boca alinhada, amostrada a 25 Hz, luminância normalizada por `(Y/255 - 0.421)/0.165`. A saída única contém log-probabilidades CTC por passo com o vocabulário na última dimensão. O arquivo JSON é uma lista de tokens, com blank no índice zero, separador inicial de palavra `▁` e símbolo final reservado na última posição. Máximo de 500 passos. Escolha até 20 segundos contínuos e nítidos. Use **Ler todas as janelas** para processar o período analisado com uma única sessão do modelo. O motor separa cortes e lacunas antes da inferência. O decodificador sinaliza palavras com suporte insuficiente.
- **Relatório do laboratório**. Importe o JSON visual gerado para o mesmo vídeo. O estúdio identifica hipóteses externas, verifica os horários e compara o SHA-256 quando disponível. Relatórios antigos sem hash exigem confirmação manual. Uma correspondência de arquivo não certifica o autor nem a qualidade do texto. A página de revisão 0.4 continua disponível para notas manuais e relatórios antigos.

A tradução usa o recurso Translator quando o navegador e o par de idiomas o permitem. Pode ser necessário baixar um pacote de idioma. Legendas em inglês identificam hipóteses sem verificação. A tradução depende do texto reconstruído e herda sua incerteza.

## Laboratório Windows opcional

Este conector reutiliza uma instalação privada existente, com Python 3.11+, `.venv` com imageio-ffmpeg, `.venv-tracking` com OpenCV, NumPy e MediaPipe com Face Mesh, `owl_tracking.py`, `owl_intelligence.py` e `engines/AVSR` com os pesos autorizados. Pesos de fala e código de pesquisa privado ficam fora do repositório.

Salve [run_local.py](https://aistudioowl.vercel.app/tools/owl-image-analysis/run_local.py) e [adaptive.py](https://aistudioowl.vercel.app/tools/owl-image-analysis/adaptive.py) em `adaptive_lab`. Execute a partir da pasta do laboratório. O iniciador Python funciona sem executar scripts PowerShell ou alterar a política do sistema.

```powershell
Set-Location "C:\AI_STUDIO_OWL\OWL_IMAGE_ANALYSIS"
python .\adaptive_lab\run_local.py --video ".\tests\owl_visual_pt.mp4" --language pt --mode advanced
```

Use `--root` para outro local, `--language pt`, `en` ou `es` conforme os pesos instalados. Para medir somente os quadros e os intervalos, use `--plan-only`. O script original `run-local.ps1` continua disponível no repositório.

O iniciador cria uma cópia temporária a 25 fps sem trilhas de som, dados ou legendas e divide a análise em janelas. Mantém `plan.json` e, para uma execução neural, `owl-neural-timeline.json` em uma pasta exclusiva dentro de `reports`. A gravação é incremental. Confira o campo `complete` antes de usar o relatório inteiro. Abra o vídeo original no estúdio e importe o relatório em Leitura labial. O tempo de análise e a qualidade das hipóteses dependem do hardware, dos pesos e da gravação.

## Verificação de desenvolvimento

Use Node.js 22.18+ e execute `npm ci`, `node --test tests/*.mjs` e `npm run build` na raiz do site. O código do estúdio fica em `src/image-analysis`. Os avisos e a procedência do modelo facial estão em `public/tools/owl-image-analysis/third-party.txt`.

## Versão 0.5.1 • Missões 004B, 004C e 004D

### 004B • Comparar janelas com contexto

Use **Leitura labial → Modelo neural local → Comparar janelas com contexto** com um modelo ONNX compatível. O estúdio processa janelas curtas e depois blocos contíguos de até 20 segundos na mesma sessão. A etapa de contexto é opcional. Se ela falhar, o estúdio conserva as leituras curtas. Comparar textos de duas passagens do mesmo modelo evidencia divergências, sem fornecer uma probabilidade de acerto. O alinhamento por palavra usa até 320 palavras por lado. O símbolo `[…]` indica incerteza. As leituras originais permanecem disponíveis. Em Exportar, escolha PT, EN ou ES para o SRT. As legendas usam o texto original ou as traduções já disponíveis e marcam lacunas.

No laboratório instalado, acrescente `--fusion` ao comando Python e atualize os dois scripts juntos. A versão conhecida 0.4.0-dev pode manter uma única sessão AVSR por execução. O processo isolado permanece como alternativa. A opção exige pesos confiáveis compatíveis com o carregamento restrito do PyTorch. Para voltar à execução anterior, omita a opção. O relatório guarda o hash da fonte, os intervalos em segundos, as alternativas, a rota e os blocos de contexto. O site confere o hash para comparar blocos importados e rejeita áreas divergentes quando o relatório inclui um recorte. Revise a seleção do rosto antes da importação, especialmente em gravações com várias pessoas.

### 004C • Área de foco

Em **Medições → Área de foco**, arraste um retângulo ao redor de uma janela de vídeo ou use as quatro medidas em porcentagem. Deixe espaço para o movimento da cabeça. O detector usa a área escolhida, mantendo os pontos em coordenadas do quadro original. A escala dos detalhes de boca e olhos usa o histórico recente. A pose é estimada em graus. A largura da boca indica tamanho aparente em pixels. Perfil, oclusão e baixa definição continuam limitando a leitura. Para a mesma área no laboratório, copie a opção `--roi X,Y,Largura,Altura` exibida pelo site. Use ponto nos decimais e vírgula entre os quatro valores. Adicione `--plan-only` para testar apenas a geometria.

### 004D • Olhar relativo

Em **Medições → Olhar**, escolha vetores, trajetória ou permanência por 1, 2 ou 3 segundos. A grade é relativa aos eixos dos olhos. O mapa mostra segundos de observação por região. Piscadas, giros rápidos, falhas e cortes interrompem a trilha. Os eventos de fixação e sacada são candidatos heurísticos. O método não determina objeto observado, intenção ou diagnóstico. Ocultar a camada controla a apresentação. JSON e CSV continuam contendo telemetria sensível. No JSON, as células vão de 0 a 8 em ordem de leitura e a permanência é medida em milissegundos no intervalo exportado.

Testes adicionais do conector local podem ser executados com `python tests/test_owl_visual_lab.py`.

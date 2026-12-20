# OWL Image Analysis 0.5.0

[Abrir o estúdio](https://aistudioowl.vercel.app/tools/owl-image-analysis/) · [Guia](https://aistudioowl.vercel.app/tools/owl-image-analysis/#guide) · [Laboratório de revisão 0.4](https://aistudioowl.vercel.app/tools/owl-image-analysis/lab.html)

## Analisar um vídeo

1. Abra um arquivo local. Selecione um item na lista caso tenha escolhido vários. O exemplo inicial usa uma foto da coleção OWL Twins. Uma foto só permite medir a geometria.
2. Em Ajustes, escolha o rosto de referência ou o modo cena. Para vídeos longos, selecione um intervalo. Em cenas com várias pessoas, confira os cruzamentos e as trocas de plano. A associação espacial pode trocar de pessoa.
3. Examine os recortes, o gráfico e os eventos. As setas percorrem quadros. A barra de espaço controla a reprodução. As janelas adaptativas sugerem limites de menor movimento labial. Esses pontos podem cair no meio de uma palavra.
4. Em Leitura labial, escolha o idioma e delimite um trecho. Os grupos de sons indicam articulações compatíveis. Eles podem corresponder a diversas palavras. Revise qualquer hipótese e as alternativas antes de exportar.
5. Exporte medidas, coordenadas, imagens, SRT ou um vídeo de análise 1920 × 1080 sem som. O SRT começa em zero no início do trecho. As lacunas ficam marcadas. O quadro limpo é uma captura decodificada. Conserve o arquivo original e calcule o SHA-256 em Exportar para comparações de integridade.

O estúdio processa os pixels no navegador. Não envia o vídeo para um servidor de inferência. O leitor principal usa a trilha de vídeo com seus tempos de apresentação. A disponibilidade de formatos depende do navegador e dos codecs do aparelho. A alternativa nativa usa amostragem a 25 Hz e desativa hipóteses de palavras. Textos gravados nos pixels permanecem visíveis. Não há OCR, transcrição de áudio ou busca histórica. A interface e o vídeo de análise preservam as proporções da imagem. Recodificar ou redimensionar pode alterar pixels.

O modelo facial acompanha o estúdio. Não há modelo universal de palavras embutido. As três opções a seguir são experimentais. Nenhuma verifica o que uma pessoa disse. Cobertura facial, similaridade e pontuações do modelo não medem a taxa de acerto da transcrição. Examine o material original em casos de dúvida. O relatório inclui coordenadas faciais sensíveis. Compartilhe apenas com autorização.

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

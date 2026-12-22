# WORLD OWL SURVIVAL | Distribuição e aviso de atualização

O build do portal gera /data/world-owl-releases.json e os botões em /games/#game-ai-world-owl a partir da mesma configuração. Android e Windows funcionam de forma independente. Sem dados completos, a plataforma fica em espera. A opção de jogar no navegador continua disponível.

## Preparar uma versão

1. No projeto Godot completo, ajuste VERSION e BUILD em scripts/owl_updates99.gd antes da exportação. O patch inicial usa 0.9.9 e 1, supondo que não existe uma versão pública anterior. Se já houver, escolha um código maior que o último distribuído. Para cada atualização, aumente BUILD e a versão mostrada. Mantenha a mesma sequência de builds se exportar as duas plataformas juntas.
2. No Android, habilite a permissão Internet no perfil de exportação. Mantenha o identificador do aplicativo, a chave de assinatura e os arquivos de progresso compatíveis. Use Version Code igual a BUILD e Version Name igual a VERSION. Exporte APK de distribuição assinado. Guarde as chaves e senhas fora do projeto. Teste instalando sobre a versão pública anterior em um aparelho de teste.
3. No Windows, use um instalador EXE com os arquivos necessários ou um executável autônomo testado. Feche o jogo antes de substituir os arquivos. Teste a migração de um save de teste.
4. Publique os arquivos finais em uma release pública do GitHub em AISTUDIOOWL/ai-studio-owl ou AISTUDIOOWL/ai-world-owl. O caminho aceito é /releases/download/TAG/ARQUIVO.apk ou .exe. Também é aceito https://aistudioowl.vercel.app/downloads/ARQUIVO.apk ou .exe. Use nomes iniciados por letra ou número e somente letras ASCII, dígitos, pontos, hífens e sublinhados, sem parâmetros. Confira o download sem login.
5. Calcule o SHA-256 dos arquivos finais. No PowerShell use `Get-FileHash -Algorithm SHA256 -Path .\WorldOwl.apk, .\WorldOwl.exe`. Compare com os arquivos baixados. O portal exibe o hash e o jogo valida o formato do anúncio. O download ocorre no navegador, sem verificação automática dos bytes pelo jogo.

## Configurar o build da Vercel

Use as variáveis públicas abaixo para cada plataforma. Não inclua credenciais. Para as versões anteriores do portal que tinham apenas URL e SHA256, acrescente VERSION e CODE antes de publicar esta mudança.

| Campo | Android | Windows |
| --- | --- | --- |
| Link direto HTTPS | VITE_OWL_APK_URL | VITE_OWL_EXE_URL |
| SHA-256 de 64 dígitos hexadecimais | VITE_OWL_APK_SHA256 | VITE_OWL_EXE_SHA256 |
| Versão com três números, por exemplo 0.9.10 | VITE_OWL_APK_VERSION | VITE_OWL_EXE_VERSION |
| Código crescente inteiro positivo | VITE_OWL_APK_CODE | VITE_OWL_EXE_CODE |
| Novidades opcionais, até 240 caracteres | VITE_OWL_APK_NOTES | VITE_OWL_EXE_NOTES |

Rode `node tests/world-owl-releases.mjs` com Node 24 e depois `npm run build` com as dependências do site instaladas. Em prévia, confira dist/data/world-owl-releases.json e os botões na página Games. Não publique dados fictícios para testar. Quando a produção estiver autorizada, publique a branch e as configurações conferidas. Para suspender um aviso, remova as variáveis daquela plataforma e refaça o build.

## Comportamento do cliente

O menu consulta o endereço HTTPS de produção ao iniciar. Só um código superior ao instalado exibe o aviso. LATER fecha a janela e mantém a versão atual. SETTINGS > CHECK FOR UPDATES consulta de novo. UPDATE NOW abre a URL aprovada no navegador. O jogador confirma a instalação. Sem conexão, o jogo permanece acessível. O cliente não solicita identificação do jogador, não envia os saves e não executa instaladores automaticamente.

Para validar a prévia no Godot antes da produção, substitua temporariamente ENDPOINT em uma cópia de teste pelo endereço HTTPS público da prévia sem autenticação. Restaure o endereço oficial antes de exportar para os jogadores.

## Feed de teste e canal GOLD

A página /games lê `/data/owl-test.json` e valida o conteúdo com `src/world-owl-feed.ts` antes de mostrar qualquer botão. A página /downloads.html usa o mesmo arquivo com `?channel=test`. O canal GOLD (`/data/owl-signed.json`, tags `release-VERSÃO-CÓDIGO`) ainda não foi publicado, e a página avisa isso em vez de mostrar erro de validação. O link para o canal GOLD só deve voltar à página Games quando o arquivo existir.

## Limitação conhecida: assinatura do feed

Os arquivos de feed têm o formato `{ body, sig }`, mas o navegador só confere se `sig` existe. A assinatura não é verificada, porque o algoritmo e a chave pública não estão documentados neste repositório. As verificações de URL fixada neste repositório, versão, código e formato do SHA-256 reduzem o que um feed adulterado pode oferecer, mas não substituem a verificação da assinatura. Para fechar essa lacuna, documente o algoritmo, embuta a chave pública na página e verifique `sig` sobre `body` antes de renderizar.

## Testes

```
node tests/world-owl-releases.mjs
node tests/world-owl-feed.mjs
```


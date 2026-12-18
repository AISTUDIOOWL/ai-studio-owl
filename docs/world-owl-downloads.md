# Downloads de WORLD OWL SURVIVAL

A página /games/ preserva a versão de navegador e mostra os downloads de Survival no cartão ai-world-owl. Cada botão fica em espera até que o par de variáveis correspondente seja definido no build.

| Arquivo | URL pública HTTPS | SHA-256 em hexadecimal |
| --- | --- | --- |
| Android | VITE_OWL_APK_URL | VITE_OWL_APK_SHA256 |
| Windows | VITE_OWL_EXE_URL | VITE_OWL_EXE_SHA256 |

1. Exporte o jogo completo no Godot. Teste o APK de distribuição assinado e o EXE em instalações limpas. Para um EXE único, incorpore o PCK e confirme que o jogo roda sem os arquivos do projeto. Se a versão depender de PCK ou DLL externos, use um instalador EXE que leve todas as dependências.
2. Guarde as chaves de assinatura fora do repositório. Hospede os arquivos finais em URLs públicas estáveis, por exemplo nos anexos de uma release pública. O caminho deve terminar em .apk ou .exe. Use nomes com versão. Configure a entrega como anexo no servidor de arquivos.
3. Calcule o SHA-256 sobre cada arquivo final. No PowerShell, use `Get-FileHash -Algorithm SHA256 -Path .\WorldOwl.apk, .\WorldOwl.exe`. Confira se o download anônimo devolve os mesmos bytes.
4. Configure cada par de variáveis no ambiente de prévia da Vercel. Todos os valores VITE_ são públicos. Recompile o site e abra /games/#game-ai-world-owl. Teste o download pelo telefone e pelo Windows, a exibição do SHA-256 e o botão de jogar no navegador.
5. Depois da validação, configure os mesmos valores em produção e faça novo build quando a publicação estiver autorizada. Para retirar um download, remova a URL e refaça o build.

O site verifica o formato dos dados e exibe o hash informado. A disponibilidade do arquivo e a conferência do conteúdo devem ser validadas antes da publicação.

# v3.9.0 - HUD estilo RPG idle (celular / telas <= 820px)
So layout e apresentacao: os mesmos elementos e a mesma logica; desktop (> 820px) nao muda. Arte e icones proprios.
1. Bloco do jogador no canto superior esquerdo: avatar grande com nivel, nome, titulo e barra de XP (toque abre o perfil).
2. Moedas e recursos como "pilulas" no canto superior direito; nome da zona/onda e ganhos por minuto logo abaixo, alinhados a direita.
3. Coluna de controles a direita com rotulos (Pausar, Veloc., Auto, Auto ULT, Prox.), botoes redondos; a aba de esconder foi removida desse layout.
4. Barra inferior com 5 abas (Characters, Inventory, Battle, World Map, Recruit) e Battle em destaque redondo no centro; "Mais" abre um menu com Forge, Realm, Relatorio e Config.
5. Fora da batalha a mesma barra inferior e usada (mantendo posicao fixa).
- Arquivos novos: css/hud-idle-rpg-v390.css, js/49-hud-idle-rpg-v390.js. Chip do perfil (js/48) ganhou barra de XP.

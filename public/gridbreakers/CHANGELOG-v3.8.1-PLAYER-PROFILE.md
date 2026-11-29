# v3.8.1 - Perfil do jogador no topo
1. Cartao do jogador no topo de todas as telas: foto/avatar, nome, titulo, Nivel de Comandante com barra de progresso, personagem lider (nome, nivel, raridade), poder do esquadrao e Ato/fase atual.
2. Em batalha o cartao vira uma pequena etiqueta dentro da arena (canto superior direito), para nao cobrir o campo; toque para abrir o perfil.
3. Perfil completo (toque no cartao): editar nome (ate 16 caracteres, so letras/numeros/espaco/_/-), escolher avatar entre os herois possuidos ou usar o lider, enviar foto propria (recortada e reduzida a 96x96, guardada so neste aparelho), estatisticas do comandante e esquadrao ativo.
4. Nivel de Comandante e derivado, sem mexer no save: 1 + soma(niveis dos herois - 1)/6 + fases concluidas/10. Titulos por faixa de 10 niveis (Recruit ... Eternal).
5. Nome e foto ficam em localStorage "owl_profile_v1" (nao entram no save do jogo nem sao enviados a servidor).
- Arquivos novos: js/48-player-profile-v381.js, css/player-profile-v381.css. Combate, saves e economia intocados.

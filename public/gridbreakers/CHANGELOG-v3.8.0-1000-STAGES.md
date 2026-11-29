# v3.8.0 - 1000 fases (10 Atos) e dificuldade pos-100
1. Campanha de 100 para 1000 fases: 10 Atos x 10 regioes x 10 fases. Limite central `OWL_MAX_STAGE = 1000` (js/00-config-v147.js); todos os `clamp(...,1,100)` passaram a usa-lo (06, 07, 10, 11, 18, 23-33, 01).
2. Fases 101-1000: 900 nomes unicos gerados de forma deterministica (js/05b-stages-1000-v380.js, 90 regioes novas). Fases 1-100 mantem nomes e balanceamento: a curva de dificuldade de 1-100 foi conferida e e identica (0 diferencas).
3. Dificuldade apos a fase 100 (`OWL_CONFIG.difficulty.post100`): HP x(1+0,04m)(1,003^m), ATK x(1+0,03m)(1,0025^m), DEF x(1+0,02m)(1,0008^m), velocidade ate x1,6, pulso do chefe mais rapido, inimigos comuns com escudo de elite (8% do HP), crit continua com teto. m = fase - 100. Referencia (HP inimigo vs fase 100): fase 150 ~3,5x, 300 ~16x, 500 ~56x, 1000 ~550x.
4. Chefes pos-100 com nome proprio ("The Oracle of Burning Wastes") e habilidade de chefe variando por regiao.
5. Mapa-mundi por Ato: abas ATO 1-10 (liberadas conforme o progresso), 100 marcos por Ato, trilha com matiz diferente a partir do Ato 2.
6. Visual: bioma por regiao nas fases 101+ (ceu, neblina, luzes, chao e particulas com paleta propria) e banner ao entrar em nova regiao ou chefe (Ato, regiao, fase, ameaca). Fases 1-100 mantem o visual original.
7. Save: progresso acima de 100 e preservado (antes o carregamento cortava em 100). Saves antigos continuam validos.
- Arquivos novos: js/05b-stages-1000-v380.js, js/47-campaign-1000-v380.js, css/campaign-1000-v380.css.
- Observacao: a curva pos-100 e um ponto de partida; o equilibrio real depende do poder dos herois e deve ser ajustado em jogo (valores em OWL_CONFIG.difficulty.post100).

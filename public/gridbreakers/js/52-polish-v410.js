/* v4.1.0 — combat FX (letterbox, ULT banner, FOV punch, crit numbers, vibration),
   text size + vibration settings, first-run tutorial. Wraps globals; fails safe. */
(function(){
  'use strict';
  var L=function(a,b){return /^pt/i.test(navigator.language||'')?a:b};
  var LS=function(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  function vib(ms){if(LS('owl_vibrate')==='0'||(navigator.userActivation&&!navigator.userActivation.hasBeenActive))return;try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}}
  function setText(v){document.documentElement.setAttribute('data-owl-text',v);LS('owl_text',v)}
  setText(LS('owl_text')||'md');
  /* letterbox + banner */
  var lbx=document.createElement('div');lbx.id='owl-lbx';lbx.innerHTML='<i></i><i></i>';
  var ban=document.createElement('div');ban.id='owl-ult-banner';
  function mount(){if(!document.body)return;document.body.appendChild(lbx);document.body.appendChild(ban)}
  if(document.body)mount();else document.addEventListener('DOMContentLoaded',mount);
  var lbT;function letter(ms){if(reduce)return;lbx.classList.add('on');clearTimeout(lbT);lbT=setTimeout(function(){lbx.classList.remove('on')},ms)}
  function hex(c){return '#'+('000000'+(c|0).toString(16)).slice(-6)}
  /* FOV punch */
  var baseFov=null,punchT=0;
  function lowQ(){try{return window.GFX&&GFX.cfg().quality==='low'}catch(e){return false}}
  function punch(a){if(reduce||lowQ()||typeof CAM==='undefined'||!CAM)return;if(baseFov===null)baseFov=CAM.fov;CAM.fov=baseFov-a;CAM.updateProjectionMatrix();var t0=performance.now();var my=++punchT;
    (function step(){if(my!==punchT)return;var k=Math.min(1,(performance.now()-t0)/380);CAM.fov=baseFov-a*(1-k);CAM.updateProjectionMatrix();if(k<1)requestAnimationFrame(step);else CAM.fov=baseFov})()}
  function hook(){
    if(typeof ultFx==='function'&&!ultFx.__v410){var o=ultFx;ultFx=function(u){try{
        var name=(typeof H!=='undefined'&&H[u.id]&&H[u.id].name)||u.name||u.id||'';
        var col=(typeof HC!=='undefined'&&HC[u.id])||0xf5c451;
        if(u.team==0){ban.style.setProperty('--c',hex(col));ban.innerHTML='<small>ULTIMATE</small>'+String(name).toUpperCase();ban.classList.remove('on');void ban.offsetWidth;ban.classList.add('on');letter(1100);punch(7);vib([30,40,60])}
      }catch(e){}return o.apply(this,arguments)};ultFx.__v410=1}
    if(typeof floater==='function'&&!floater.__v410){var f=floater;floater=function(v,txt,col,big){var r=f.apply(this,arguments);try{if(big){var l=document.querySelectorAll('#hudu .fl');var el=l[l.length-1];if(el)el.classList.add('owl-crit');punch(2.5);vib(18)}}catch(e){}return r};floater.__v410=1}
    if(typeof spawn==='function'&&!spawn.__v410){var sp=spawn;spawn=function(b){var r=sp.apply(this,arguments);try{if(b&&b.stage&&b.wave==2&&!b.dg&&b.stage%10==0){letter(1400);punch(4)}}catch(e){}return r};spawn.__v410=1}
  }
  hook();
  /* settings extras (panel re-renders on click, so observe) */
  var mo;function injectSettings(){var card=document.querySelector('#gfx-settings-overlay .gfx-settings-card');if(!card||card.querySelector('.owl-v410-set'))return;
    var t=LS('owl_text')||'md',v=LS('owl_vibrate')!=='0';
    var s=document.createElement('section');s.className='gfx-setting-group owl-v410-set';
    s.innerHTML='<div class="gfx-setting-label">'+L('Acessibilidade','Accessibility')+' · v4.1</div><div class="gfx-choice-row">'+
      ['md:'+L('Texto normal','Normal text'),'lg:'+L('Texto grande','Large text'),'xl:'+L('Texto XL','XL text')].map(function(x){var p=x.split(':');return '<button type="button" class="gfx-choice'+(t===p[0]?' is-active':'')+'" data-owltext="'+p[0]+'">'+p[1]+'</button>'}).join('')+
      '</div><label class="gfx-check-row"><input type="checkbox" id="owlvib" '+(v?'checked':'')+'> '+L('Vibração em críticos e ULT (celular)','Vibration on crits and ULTs (phone)')+'</label>'+
      '<button type="button" class="gfx-choice" data-owltut="1">'+L('Rever tutorial','Replay tutorial')+'</button>';
    var anchor=card.querySelector('.gfx-save-group');card.insertBefore(s,anchor||card.lastElementChild)}
  document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-owltext]');if(b){setText(b.dataset.owltext);var sec=b.closest('.owl-v410-set');sec.querySelectorAll('[data-owltext]').forEach(function(x){x.classList.toggle('is-active',x===b)});return}
    if(e.target.id==='owlvib'){LS('owl_vibrate',e.target.checked?'1':'0');if(e.target.checked)vib(40);return}
    if(e.target.closest&&e.target.closest('[data-owltut]')){tutorial(true)}},true);
  var moQ=0;mo=new MutationObserver(function(){if(moQ||!document.getElementById('gfx-settings-overlay'))return;moQ=1;requestAnimationFrame(function(){moQ=0;injectSettings()})});
  function watch(){if(document.body)mo.observe(document.body,{childList:true,subtree:true});else document.addEventListener('DOMContentLoaded',watch)}watch();
  /* tutorial */
  var STEPS=[['🦉',L('Bem-vindo, Comandante','Welcome, Commander'),L('Monte seu esquadrão, vença estágios e suba de nível. Este tour leva 30 segundos.','Build your squad, clear stages and level up. This tour takes 30 seconds.')],
    ['⚔️',L('Batalha','Battle'),L('Toque no botão central para entrar em combate. Os heróis lutam sozinhos; use as ULTs na hora certa.','Tap the center button to fight. Heroes fight on their own; time your ULTs.')],
    ['🗺️',L('Mapa global','World map'),L('Escolha a região e o estágio. A cada 100 estágios o cenário muda. São 1000 no total.','Pick a region and stage. The scenery changes every 100 stages. 1000 in total.')],
    ['⭐',L('Nível da conta','Account level'),L('EXP vem de vitórias (não de moedas) e dá bônus permanentes de ATK, HP, DEF, velocidade e crítico.','EXP comes from wins (not coins) and gives permanent ATK, HP, DEF, speed and crit bonuses.')],
    ['⚙️',L('Configurações','Settings'),L('Qualidade, áudio, tamanho do texto e vibração ficam em Configurações. Boa jogada!','Quality, audio, text size and vibration live in Settings. Have fun!')]];
  function tutorial(force){if(!force&&LS('owl_tut_v410')==='1')return;if(document.getElementById('owl-tut'))return;var i=0,el=document.createElement('div');el.id='owl-tut';
    function draw(){var s=STEPS[i];el.innerHTML='<div class="c"><div style="font-size:42px">'+s[0]+'</div><h3>'+s[1]+'</h3><p>'+s[2]+'</p><div class="d">'+STEPS.map(function(_,k){return '<i class="'+(k===i?'on':'')+'"></i>'}).join('')+'</div><button class="s" data-x="skip">'+L('Pular','Skip')+'</button><button data-x="next">'+(i==STEPS.length-1?L('Começar','Start'):L('Próximo','Next'))+'</button></div>'}
    el.addEventListener('click',function(e){var x=e.target.getAttribute&&e.target.getAttribute('data-x');if(!x)return;if(x==='skip'||i>=STEPS.length-1){LS('owl_tut_v410','1');el.remove()}else{i++;draw()}});
    draw();document.body.appendChild(el)}
  window.OWL_TUTORIAL=tutorial;
  setTimeout(function(){try{tutorial(false)}catch(e){}},2500);
})();

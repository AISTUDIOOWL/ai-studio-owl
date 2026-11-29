/* OWL GRIDBREAKERS v3.4 — Obsidian Rune Trail Worldmap + imported combat audio
   Presentation/audio layer only: existing stage actions, progression and music engine stay authoritative. */
(function(){
  'use strict';
  if(window.__OWL_V168__) return; window.__OWL_V168__=true;
  const $=(s,r=document)=>r.querySelector(s);
  const mapImage='assets/img/maps/obsidian-rune-trail.png';
  const regionNames=['Thread Canopy','Glasswind Expanse','Broken Landing','Cinder Road','Mute Threshold','Outer Obsidia','Sanctum Ascendant','Glitch Frontier','Eternal Threshold','Obsidian Crown'];
  const MAXS=()=>window.OWL_MAX_STAGE||100;
  const SD=()=>window.OWL_STAGE_DATA;
  let viewAct=0; // 0 = follow the player's current Act
  function actForView(current){return viewAct||Math.min(10,Math.ceil(current/100));}
  // ---------- v4.0 global map: all 10 Acts as living regions ----------
  const WPTS=[[150,900],[440,811],[165,722],[445,633],[160,544],[440,456],[170,367],[442,278],[168,189],[400,100]];
  function blobPath(cx,cy,r,seed){
    let a=seed*9301+49297;const rnd=()=>{a=(a*9301+49297)%233280;return a/233280};
    const n=9,pts=[];for(let i=0;i<n;i++){const ang=i/n*Math.PI*2,rr=r*(.78+rnd()*.34);pts.push([cx+Math.cos(ang)*rr*1.12,cy+Math.sin(ang)*rr*.86])}
    let d;
    d=`M${((pts[n-1][0]+pts[0][0])/2).toFixed(1)} ${((pts[n-1][1]+pts[0][1])/2).toFixed(1)}`;
    for(let i=0;i<n;i++){const p=pts[i],q=pts[(i+1)%n];d+=` Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${((p[0]+q[0])/2).toFixed(1)} ${((p[1]+q[1])/2).toFixed(1)}`}
    return d+'Z';
  }
  function routePath(upTo){
    const P=WPTS.slice(0,upTo+1);if(P.length<2)return '';
    let d=`M${P[0][0]} ${P[0][1]}`;
    for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],my=(a[1]+b[1])/2;d+=` C${a[0]} ${my.toFixed(0)} ${b[0]} ${my.toFixed(0)} ${b[0]} ${b[1]}`}
    return d;
  }
  function worldHTML(){
    const cleared=Number(S.cleared||0),current=Math.max(1,Math.min(MAXS(),cleared+1)),curAct=Math.min(10,Math.ceil(current/100));
    const TH=window.OWL_THEMES||[],maxAct=Math.min(10,Math.ceil(MAXS()/100));
    const stars=Array.from({length:46},(_,i)=>{const x=(i*97%600),y=(i*211%1000),r=.8+(i%4)*.35;return `<circle class="ow-star" style="animation-delay:${(i%9)*.45}s" cx="${x}" cy="${y}" r="${r}"/>`}).join('');
    const clouds=[[80,160,70],[470,330,90],[120,560,80],[500,740,70],[260,960,90]].map((c,i)=>`<ellipse class="ow-cloud" style="animation-duration:${38+i*9}s;animation-delay:-${i*7}s" cx="${c[0]}" cy="${c[1]}" rx="${c[2]}" ry="${c[2]*.26}"/>`).join('');
    const defs=Array.from({length:maxAct},(_,i)=>{const t=TH[i+1]||{sky:['#222','#444','#666'],map:'#888'};return `<radialGradient id="owg${i+1}" cx="50%" cy="42%" r="75%"><stop offset="0" stop-color="${t.sky[2]}"/><stop offset=".55" stop-color="${t.map}"/><stop offset="1" stop-color="${t.sky[0]}"/></radialGradient>`}).join('');
    const regions=Array.from({length:maxAct},(_,i)=>{
      const a=i+1,t=TH[a]||{name:'Act '+a,icon:'?',map:'#888'},[cx,cy]=WPTS[i],unlocked=(a-1)*100+1<=current,done=cleared>=a*100,isCur=a===curAct;
      const prog=Math.max(0,Math.min(100,cleared-(a-1)*100)),state=done?'is-done':isCur?'is-current':unlocked?'is-open':'is-locked';
      const attrs=unlocked?`data-a="mapAct" data-v="${a}" tabindex="0" role="button"`:`aria-disabled="true"`;
      const label=`Ato ${a}: ${t.name}, ${prog} de 100 estágios${unlocked?'':', bloqueado'}`;
      return `<g class="ow-region ${state}" ${attrs} aria-label="${label}"><path class="ow-land" d="${blobPath(cx,cy,92,a*13)}" fill="url(#owg${a})"/><path class="ow-land-edge" d="${blobPath(cx,cy,92,a*13)}"/>
        <text class="ow-ico" x="${cx}" y="${cy+6}" text-anchor="middle">${unlocked?t.icon:'🔒'}</text>
        <text class="ow-act" x="${cx}" y="${cy+40}" text-anchor="middle">ATO ${a} · ${t.name.toUpperCase()}</text>
        <rect class="ow-bar-bg" x="${cx-42}" y="${cy+50}" width="84" height="6" rx="3"/><rect class="ow-bar" x="${cx-42}" y="${cy+50}" width="${(84*prog/100).toFixed(1)}" height="6" rx="3"/>
        <text class="ow-prog" x="${cx}" y="${cy+70}" text-anchor="middle">${prog}/100${done?' ★':''}</text>
        ${isCur?`<circle class="ow-pulse" cx="${cx}" cy="${cy-4}" r="46"/><g class="ow-flag"><rect x="${cx-62}" y="${cy-92}" width="124" height="20" rx="10"/><text x="${cx}" y="${cy-78}" text-anchor="middle">VOCÊ ESTÁ AQUI</text></g>`:''}</g>`}).join('');
    const nowIdx=Math.min(maxAct-1,curAct-1);
    return `<section class="owl-worldmap owl-world" aria-label="Mapa global — os dez reinos">
      <header class="owl-map-heading"><div><small>MAPA GLOBAL · ${maxAct} REINOS</small><h1>Os Dez Reinos de GRIDBREAKERS</h1><p>Cada Ato (100 estágios) tem seu próprio campo de batalha. Toque em um reino liberado para ver as 100 fases.</p></div><div class="owl-map-progress"><b>${cleared} <i>/ ${MAXS()}</i></b><span>STAGES CONCLUÍDOS</span><div><em style="width:${Math.min(100,cleared/MAXS()*100).toFixed(2)}%"></em></div></div></header>
      <div class="owl-world-wrap"><svg class="owl-world-svg" viewBox="0 0 600 1000" preserveAspectRatio="xMidYMid slice" role="group" aria-label="Mapa global">
        <defs>${defs}<linearGradient id="owsea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050a1c"/><stop offset=".5" stop-color="#0a1c3a"/><stop offset="1" stop-color="#071428"/></linearGradient><filter id="owblur"><feGaussianBlur stdDeviation="9"/></filter></defs>
        <rect width="600" height="1000" fill="url(#owsea)"/>${stars}${clouds}
        <path class="ow-route" d="${routePath(maxAct-1)}"/><path class="ow-route-done" d="${routePath(nowIdx)}"/>${regions}
        <g class="ow-compass" transform="translate(540,940)"><circle r="28"/><path d="M0 -24 L6 0 L0 24 L-6 0Z"/><text y="-30" text-anchor="middle">N</text></g></svg></div>
      <div class="owl-world-cta"><button class="pri" data-a="mapAct" data-v="${curAct}">ABRIR ATO ${curAct} · ${(TH[curAct]||{}).name||''}</button><button data-a="stage" data-v="${current}">CONTINUAR · FASE ${current} →</button></div>
      <div class="owl-map-legend"><span><i class="done"></i> Reino concluído</span><span><i class="current"></i> Você está aqui</span><span><i class="locked"></i> Bloqueado</span><span>★ 100/100</span></div>
    </section>`;
  }
  function stageMapHTML(){
    if(!viewAct) return worldHTML();
    const current=Math.max(1,Math.min(MAXS(),Number(S.cleared||0)+1));
    const act=actForView(current),base=(act-1)*100,cleared0=Number(S.cleared||0);
    const hue=act>1?1:null,TH=window.OWL_THEMES||[],th=TH[act]||null;
    const actName=SD()?SD().actName(act):'';
    const nodes=STAGES.slice(base,base+100).map((name,i)=>{
      const n=base+i+1, unlocked=n<=current, cleared=n<=cleared0, boss=n%10===0;
      // Keep nodes aligned to the illustrated rune road while gently following its bends.
      const x=50 + Math.sin(((i+1)/100)*Math.PI*5.2)*10 + Math.sin(((i+1)/100)*Math.PI*11)*2.4;
      const y=1.25+(i/99)*97.5;
      return `<button class="owl-map-stage ${cleared?'is-cleared':''} ${unlocked?'is-open':'is-locked'} ${boss?'is-boss':''} ${n===current?'is-current':''}" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%" data-a="stage" data-v="${n}" ${unlocked?'':'disabled'} aria-label="Stage ${n}: ${name}${boss?', chefe de região':''}, ${cleared?'concluído':unlocked?'disponível':'bloqueado'}" title="${n}. ${name}${boss?' · BOSS':''}"><span>${n}</span></button>`;
    }).join('');
    const regionTags=Array.from({length:10},(_,i)=>{const r=(act-1)*10+i+1,name=SD()?SD().regionName(r):regionNames[i];return `<div class="owl-map-region ${i%2?'region-right':''}" style="top:${5+i*10}%"><span>REGIÃO ${String(r).padStart(2,'0')}</span><b>${name}</b></div>`}).join('');
    const maxAct=Math.min(10,Math.ceil(MAXS()/100));
    const tabs=maxAct>1?`<nav class="owl-map-acts" aria-label="Atos da campanha"><button type="button" data-a="mapAct" data-v="0" title="Mapa global">🌍</button>${Array.from({length:maxAct},(_,k)=>{const a=k+1,open=(a-1)*100+1<=current;return `<button type="button" class="${a===act?'is-on':''}" data-a="mapAct" data-v="${a}" ${open?'':'disabled'} title="${SD()?SD().actName(a):'Ato '+a}">ATO ${a}</button>`}).join('')}</nav>`:'';
    const bgStyle=hue==null?'':`filter:hue-rotate(${hue}deg) saturate(1.15)`;
    const pct=Math.max(0,Math.min(100,cleared0/MAXS()*100));
    return `<section class="owl-worldmap" aria-label="Worldmap — Trilha Obsidiana das Runas Luminescentes">
      <header class="owl-map-heading"><div><small>WORLD MAP · ATO ${act} DE ${maxAct}</small><h1>${th?th.icon+' ':''}${actName||'Trilha Obsidiana das Runas Luminescentes'}</h1><p>Uma jornada por ${MAXS()} estágios em ${maxAct} Atos. Selecione um marco liberado para continuar sua expedição.</p></div><div class="owl-map-progress"><b>${cleared0} <i>/ ${MAXS()}</i></b><span>STAGES CONCLUÍDOS</span><div><em style="width:${pct.toFixed(2)}%"></em></div></div></header>
      ${tabs}
      <div class="owl-map-legend"><span><i class="done"></i> Concluído</span><span><i class="current"></i> Próximo estágio</span><span><i class="locked"></i> Bloqueado</span><span>◆ Chefe a cada 10 stages</span></div>
      <div class="owl-map-frame" id="owl-map-frame"><div class="owl-map-art" id="owl-map-art" style="background-image:url('${mapImage}')">${hue==null||!th?'':`<div class="owl-map-tint" style="background:${th.map};"></div>`}${regionTags}<div class="owl-map-route-glow" aria-hidden="true"></div>${nodes}</div></div>
      <footer class="owl-map-foot"><span>ATO ${act} · ESTÁGIOS ${base+1}–${base+100} · 10 REGIÕES</span><span>Arraste o mapa para explorar · Toque em um marco liberado</span></footer>
    </section>`;
  }
  if(typeof act==='object'&&act){act.mapAct=function(v){viewAct=Math.max(0,Math.min(10,Math.floor(Number(v)||0)));if(typeof draw==='function')draw();};}
  // leaving the map and coming back follows the current Act again
  document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-a="stage"],[data-a="campaignMap"]');if(t)viewAct=0;},true);
  let wasMap=false;
  function renderWorldmap(){
    if(view!=='map'){wasMap=false;return}
    if(!wasMap){viewAct=0;wasMap=true}
    const host=$('#view'); if(!host) return;
    host.innerHTML=stageMapHTML()+(typeof dgHTML==='function'?dgHTML():'');
    const frame=$('#owl-map-frame'), target=$('.owl-map-stage.is-current');
    if(frame&&target){const top=target.offsetTop-frame.clientHeight*.46;frame.scrollTop=Math.max(0,top);}
  }
  const previousDraw=draw;
  draw=function(){const out=previousDraw.apply(this,arguments);if(view==='map')renderWorldmap();else wasMap=false;return out};

  // Imported samples replace synthesized placeholders only when a matching sample exists.
  // Music continues to use the existing soundtrack engine and is never ducked by these clips.
  const base='assets/audio/combat/';
  const soundMap={
    lyra:'skill_lyra.mp3',jax:'skill_jax.mp3',kira:'skill_kira.mp3',kai:'skill_kai.mp3',aeon:'skill_aeon.mp3',orion:'skill_orion.mp3',titan:'skill_titan.mp3',vex:'skill_vex.mp3',
    u_lyra:'ultimate_lyra.mp3',u_jax:'ultimate_jax.mp3',u_kira:'ultimate_kira.mp3',u_kai:'ultimate_kai.mp3',u_aeon:'ultimate_aeon.mp3',u_orion:'ultimate_orion.mp3',u_titan:'ultimate_titan.mp3',u_vex:'ultimate_vex.mp3',
    a_lyra:'attack_lyra.mp3',a_jax:'attack_jax.mp3',a_kira:'attack_kira.mp3',a_kai:'attack_kai.mp3',a_aeon:'attack_aeon.mp3',a_orion:'attack_orion.mp3',a_titan:'attack_titan.mp3',a_vex:'attack_vex.mp3',
    heal:'heal.mp3',heal2:'heal_strong.mp3',crit:'critical.mp3',die:'death.mp3',shield:'shield.mp3',sbreak:'shield_break.mp3',stun:'stun.mp3',
    a_drone:'enemy_drone.mp3',a_knight:'enemy_knight.mp3',a_ouro:'enemy_ouro.mp3',a_raider:'enemy_raider.mp3',a_stalker:'enemy_stalker.mp3',a_wraith:'enemy_wraith.mp3',
    awake:'boss_awake.mp3','b:DATA PULSE':'boss_data_pulse.mp3','b:VOID BREATH':'boss_void.mp3','b:SERPENT STRIKE':'boss_serpent.mp3','b:TAIL ANNIHILATION':'boss_tail.mp3','b:CORRUPTION STORM':'boss_corruption.mp3','b:DEVOURER RAGE':'boss_rage.mp3'
  };
  const live=new Set(); let last={};
  function playImported(key){
    const file=soundMap[key]; if(!file||S.snd===false) return false;
    const now=performance.now(); if(last[key]&&now-last[key]<65) return true; last[key]=now;
    // Keep transient SFX clearly below the music/ambience bed.
    const pref=Number(S.sv===undefined?0.82:S.sv); const volume=Math.max(0,Math.min(.42,pref*.42));
    if(volume<=.001) return true;
    if(live.size>=18){const first=live.values().next().value;try{first.pause();first.currentTime=0}catch(e){}live.delete(first)}
    const audio=new Audio(base+file); audio.preload='auto'; audio.volume=volume; live.add(audio);
    const done=()=>live.delete(audio); audio.addEventListener('ended',done,{once:true}); audio.addEventListener('error',done,{once:true});
    const p=audio.play(); if(p&&p.catch)p.catch(()=>{live.delete(audio)}); return true;
  }
  const previousSfx=sfx;
  sfx=function(key){if(playImported(String(key)))return;return previousSfx.apply(this,arguments)};
  window.OWL_IMPORTED_AUDIO={map:soundMap,active:()=>live.size,volume:()=>Math.max(0,Math.min(.42,Number(S.sv===undefined?.82:S.sv)*.42))};
  console.info('[OWL v3.8] 1000-stage Act map and imported combat audio ready.');
})();

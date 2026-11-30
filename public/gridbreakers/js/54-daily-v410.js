/* v4.1.0 — Daily missions. Progress stored in S.daily (saved with the game). Wraps win/ultFx/floater. */
(function(){
  'use strict';
  var L=function(a,b){return /^pt/i.test(navigator.language||'')?a:b};
  var MS=[
    {id:'wins',t:L('Vença 3 batalhas','Win 3 battles'),n:3,r:{soul:3},rt:'+3 Soul'},
    {id:'ults',t:'Use 5 ULTs',n:5,r:{gold:1000},rt:L('+1000 Ouro','+1000 Gold')},
    {id:'crits',t:L('Acerte 25 críticos','Land 25 crits'),n:25,r:{shards:5},rt:L('+5 Diamantes','+5 Diamonds')}
  ];
  function day(){var d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()}
  function D(){if(typeof S==='undefined'||!S)return null;if(!S.daily||S.daily.day!==day())S.daily={day:day(),wins:0,ults:0,crits:0,claimed:{}};return S.daily}
  var AC=[
    {id:'w10',t:L('Veterano','Veteran'),d:L('Vença 10 batalhas','Win 10 battles'),k:'wins',n:10,g:500},
    {id:'w100',t:L('Conquistador','Conqueror'),d:L('Vença 100 batalhas','Win 100 battles'),k:'wins',n:100,g:3000},
    {id:'w500',t:L('Lenda das Grades','Grid Legend'),d:L('Vença 500 batalhas','Win 500 battles'),k:'wins',n:500,g:15000},
    {id:'u25',t:L('Mestre das ULTs','ULT Master'),d:'Use 25 ULTs',k:'ults',n:25,g:800},
    {id:'u250',t:L('Tempestade Final','Final Storm'),d:'Use 250 ULTs',k:'ults',n:250,g:6000},
    {id:'c100',t:L('Olho de Águia','Eagle Eye'),d:L('Acerte 100 críticos','Land 100 crits'),k:'crits',n:100,g:1000},
    {id:'c1000',t:L('Golpe Perfeito','Perfect Strike'),d:L('Acerte 1000 críticos','Land 1000 crits'),k:'crits',n:1000,g:8000}
  ];
  function A(){if(typeof S==='undefined'||!S)return null;if(!S.ach)S.ach={wins:0,ults:0,crits:0,done:{}};return S.ach}
  function toast(a){try{var t=document.createElement('div');t.style.cssText='position:fixed;left:50%;top:14%;transform:translateX(-50%);z-index:9998;padding:10px 16px;border-radius:12px;border:1px solid #f5c451;background:#14102aee;color:#fff;font:700 14px system-ui;box-shadow:0 0 20px #f5c45155;text-align:center';t.innerHTML='🏆 '+L('Conquista','Achievement')+': <span style="color:#f5c451">'+a.t+'</span><br><small>+'+a.g+' '+L('ouro','gold')+'</small>';document.body.appendChild(t);setTimeout(function(){t.remove()},3200)}catch(e){}}
  function bump(k){var d=D();if(!d)return;d[k]=(d[k]||0)+1;var a=A();if(!a)return;a[k]=(a[k]||0)+1;
    AC.forEach(function(x){if(x.k===k&&a[k]>=x.n&&!a.done[x.id]){a.done[x.id]=1;S.gold=(S.gold||0)+x.g;toast(x)}})}
  function hook(){
    if(typeof win==='function'&&!win.__v410d){var w=win;win=function(b){var r=w.apply(this,arguments);try{if(!b||!b.dg||b.dg==='arena')bump('wins');var d=D();if(d)save()}catch(e){}return r};win.__v410d=1}
    if(typeof ultFx==='function'&&!ultFx.__v410d){var u=ultFx;ultFx=function(x){try{if(x&&x.team==0)bump('ults')}catch(e){}return u.apply(this,arguments)};ultFx.__v410d=1}
    if(typeof floater==='function'&&!floater.__v410d){var f=floater;floater=function(v,t,c,big){try{if(big)bump('crits')}catch(e){}return f.apply(this,arguments)};floater.__v410d=1}
  }
  hook();
  function achHTML(){var a=A();if(!a)return '';return '<h3 style="margin:14px 0 6px;color:#f5c451">'+L('Conquistas','Achievements')+'</h3>'+AC.map(function(x){var v=Math.min(a[x.k]||0,x.n),ok=a.done[x.id];return '<div style="display:flex;justify-content:space-between;gap:8px;margin:5px 0;opacity:'+(ok?1:.75)+'"><span>'+(ok?'🏆 ':'🔒 ')+'<b>'+x.t+'</b> <small>'+x.d+'</small></span><small>'+(ok?'+'+x.g:v+'/'+x.n)+'</small></div>'}).join('')}
  function ready(){var d=D();return d?MS.filter(function(m){return d[m.id]>=m.n&&!d.claimed[m.id]}).length:0}
  function open(){var d=D();if(!d||typeof M!=='function')return;
    var h='<h3 style="margin:0 0 8px;color:#f5c451">'+L('Missões diárias','Daily missions')+'</h3>'+MS.map(function(m){var v=Math.min(d[m.id]||0,m.n),ok=v>=m.n,cl=d.claimed[m.id];
      return '<div style="margin:8px 0;padding:8px;border:1px solid #ffffff22;border-radius:10px"><div style="display:flex;justify-content:space-between"><b>'+m.t+'</b><span>'+v+'/'+m.n+'</span></div><div style="height:6px;background:#ffffff18;border-radius:4px;margin:6px 0"><i style="display:block;height:100%;width:'+(v/m.n*100)+'%;background:#f5c451;border-radius:4px"></i></div><div style="display:flex;justify-content:space-between;align-items:center"><small>'+m.rt+'</small>'+(cl?'<small>✔ '+L('Resgatada','Claimed')+'</small>':'<button data-owl-claim="'+m.id+'"'+(ok?'':' disabled')+'>'+L('Resgatar','Claim')+'</button>')+'</div></div>'}).join('')+achHTML()+'<small style="opacity:.7">'+L('Missões reiniciam todo dia à meia-noite (horário local).','Missions reset daily at local midnight.')+'</small>';
    M(h)}
  document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-owl-claim]');if(b){var d=D(),m=MS.filter(function(x){return x.id===b.getAttribute('data-owl-claim')})[0];
      if(d&&m&&d[m.id]>=m.n&&!d.claimed[m.id]){d.claimed[m.id]=1;for(var k in m.r){S[k]=(S[k]||0)+m.r[k]}save();open();btn()}return}
    if(e.target.closest&&e.target.closest('#owl-daily-btn')){e.preventDefault();e.stopPropagation();open()}},true);
  function btn(){var a=document.getElementById('arena'),b=document.getElementById('owl-daily-btn');
    if(typeof view!=='undefined'&&view!=='battle'||!a){if(b)b.remove();return}
    if(!b||b.parentNode!==a){if(b)b.remove();b=document.createElement('button');b.type='button';b.id='owl-daily-btn';b.setAttribute('aria-label','Missões diárias');b.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16M9 15l2 2 4-4"/></svg><em></em>';a.appendChild(b)}
    var n=ready(),em=b.querySelector('em');em.textContent=n||'';em.style.display=n?'flex':'none'}
  setInterval(function(){try{hook();btn()}catch(e){}},1000);
})();

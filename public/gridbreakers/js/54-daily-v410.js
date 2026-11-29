/* v4.1.0 — Daily missions. Progress stored in S.daily (saved with the game). Wraps win/ultFx/floater. */
(function(){
  'use strict';
  var MS=[
    {id:'wins',t:'Vença 3 batalhas',n:3,r:{soul:3},rt:'+3 Soul'},
    {id:'ults',t:'Use 5 ULTs',n:5,r:{gold:1000},rt:'+1000 Ouro'},
    {id:'crits',t:'Acerte 25 críticos',n:25,r:{shards:5},rt:'+5 Diamantes'}
  ];
  function day(){var d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()}
  function D(){if(typeof S==='undefined'||!S)return null;if(!S.daily||S.daily.day!==day())S.daily={day:day(),wins:0,ults:0,crits:0,claimed:{}};return S.daily}
  function bump(k){var d=D();if(!d)return;d[k]=(d[k]||0)+1}
  function hook(){
    if(typeof win==='function'&&!win.__v410d){var w=win;win=function(b){var r=w.apply(this,arguments);try{if(!b||!b.dg||b.dg==='arena')bump('wins');var d=D();if(d)save()}catch(e){}return r};win.__v410d=1}
    if(typeof ultFx==='function'&&!ultFx.__v410d){var u=ultFx;ultFx=function(x){try{if(x&&x.team==0)bump('ults')}catch(e){}return u.apply(this,arguments)};ultFx.__v410d=1}
    if(typeof floater==='function'&&!floater.__v410d){var f=floater;floater=function(v,t,c,big){try{if(big)bump('crits')}catch(e){}return f.apply(this,arguments)};floater.__v410d=1}
  }
  hook();
  function ready(){var d=D();return d?MS.filter(function(m){return d[m.id]>=m.n&&!d.claimed[m.id]}).length:0}
  function open(){var d=D();if(!d||typeof M!=='function')return;
    var h='<h3 style="margin:0 0 8px;color:#f5c451">Missões diárias</h3>'+MS.map(function(m){var v=Math.min(d[m.id]||0,m.n),ok=v>=m.n,cl=d.claimed[m.id];
      return '<div style="margin:8px 0;padding:8px;border:1px solid #ffffff22;border-radius:10px"><div style="display:flex;justify-content:space-between"><b>'+m.t+'</b><span>'+v+'/'+m.n+'</span></div><div style="height:6px;background:#ffffff18;border-radius:4px;margin:6px 0"><i style="display:block;height:100%;width:'+(v/m.n*100)+'%;background:#f5c451;border-radius:4px"></i></div><div style="display:flex;justify-content:space-between;align-items:center"><small>'+m.rt+'</small>'+(cl?'<small>✔ Resgatada</small>':'<button data-owl-claim="'+m.id+'"'+(ok?'':' disabled')+'>Resgatar</button>')+'</div></div>'}).join('')+'<small style="opacity:.7">Reinicia todo dia à meia-noite (horário local).</small>';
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

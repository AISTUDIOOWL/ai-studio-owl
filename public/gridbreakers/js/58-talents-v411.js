/* v4.1.1 — Hero talents. 1 point per 5 hero levels, 3 branches x 5 ranks, free-ish respec (gold). Stored in S.tal[heroId]. */
(function(){
  'use strict';
  var L=function(a,b){return /^pt/i.test(navigator.language||'')?a:b};
  var MAXR=5;
  var BR=[
    {k:'o',n:L('Ofensiva','Offense'),d:L('+2% ATK · +0,3 crít. por nível','+2% ATK · +0.3 crit per rank'),ic:'⚔'},
    {k:'v',n:L('Resistência','Vitality'),d:L('+2% HP · +1,5% DEF por nível','+2% HP · +1.5% DEF per rank'),ic:'🛡'},
    {k:'t',n:L('Ritmo','Tempo'),d:L('+0,8% velocidade por nível','+0.8% speed per rank'),ic:'⚡'}
  ];
  function T(id){if(typeof S==='undefined'||!S)return null;if(!S.tal)S.tal={};if(!S.tal[id])S.tal[id]={o:0,v:0,t:0};return S.tal[id]}
  function total(id){return Math.floor(((S.lv&&S.lv[id])||1)/5)}
  function spent(id){var t=T(id);return t?t.o+t.v+t.t:0}
  function free(id){return Math.max(0,total(id)-spent(id))}
  if(typeof stats==='function'&&!stats.__v411){var _s=stats;stats=function(id){var s=_s.apply(this,arguments);try{var t=S.tal&&S.tal[id];if(t){s.atk*=1+.02*t.o;s.crit+=.003*t.o;s.hp*=1+.02*t.v;s.def*=1+.015*t.v;s.spd*=1+.008*t.t}}catch(e){}return s};stats.__v411=1}
  function html(id){var t=T(id),f=free(id),cost=300*(S.lv[id]||1);
    return '<b>'+H[id].n+' — '+L('Talentos','Talents')+'</b><div class="mu">'+L('Pontos livres','Free points')+': <b style="color:#f5c451">'+f+'</b> / '+total(id)+' · '+L('1 ponto a cada 5 níveis','1 point per 5 levels')+'</div>'+
    BR.map(function(b){var r=t[b.k];return '<div class="card" style="margin:8px 0;display:flex;align-items:center;gap:10px"><span style="font-size:24px">'+b.ic+'</span><div style="flex:1"><b>'+b.n+'</b> <span class="mu">'+r+'/'+MAXR+'</span><div class="mu">'+b.d+'</div><div style="height:6px;background:#ffffff18;border-radius:4px;margin-top:4px"><i style="display:block;height:100%;width:'+r/MAXR*100+'%;background:#f5c451;border-radius:4px"></i></div></div><button data-owl-tal="'+id+':'+b.k+'" '+(f>0&&r<MAXR?'':'disabled')+'>+</button></div>'}).join('')+
    '<button data-owl-talreset="'+id+'" '+(spent(id)&&S.gold>=cost?'':'disabled')+'>'+L('Redistribuir','Respec')+' ('+cost+' 💰)</button>'}
  function open(id){if(typeof M==='function'&&H[id])M(html(id))}
  if(typeof heroM==='function'&&!heroM.__v411){var hm=heroM;heroM=function(id){var r=hm.apply(this,arguments);try{var box=document.querySelector('#modal>div');if(box&&H[id]){var b=document.createElement('button');b.type='button';b.setAttribute('data-owl-talopen',id);b.style.cssText='width:100%;margin-top:8px;border:1px solid #f5c451;color:#f5c451';b.textContent='🌟 '+L('Talentos','Talents')+(free(id)?' ('+free(id)+')':'');var close=box.querySelector('[data-a=close]');box.insertBefore(b,close||null)}}catch(e){}return r};heroM.__v411=1}
  document.addEventListener('click',function(e){var el=e.target.closest&&e.target.closest('[data-owl-talopen],[data-owl-tal],[data-owl-talreset]');if(!el)return;e.preventDefault();e.stopPropagation();
    if(el.dataset.owlTalopen){open(el.dataset.owlTalopen);return}
    if(el.dataset.owlTal){var p=el.dataset.owlTal.split(':'),id=p[0],k=p[1],t=T(id);if(free(id)>0&&t[k]<MAXR){t[k]++;save();open(id)}return}
    if(el.dataset.owlTalreset){var id2=el.dataset.owlTalreset,c=300*(S.lv[id2]||1);if(S.gold>=c&&spent(id2)){S.gold-=c;S.tal[id2]={o:0,v:0,t:0};save();open(id2);if(typeof head==='function')head()}}},true);
  window.OWL_TALENTS={free:free,total:total,open:open};
})();

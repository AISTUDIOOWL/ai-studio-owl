/* v4.1.1 — Campaign boss mechanics for stages > 100 (stages 1-100 unchanged).
   - Telegraphed Heavy Strike: red warning ring on the victim for 1.4 s, then an undodgeable 3.2x hit.
   - Act 2+ of the post-100 range: one-time Barrier phase at 70% HP.
   - Act 6+: Frenzy at 25% HP (+20% ATK) on top of the base enrage.
   Uses the game's own hit()/fx pipeline; all state lives on the battle object. */
(function(){
  'use strict';
  var L=function(a,b){return /^pt/i.test(navigator.language||'')?a:b};
  function actOf(s){return Math.ceil(s/100)}
  function foesAlive(b){return typeof alive==='function'?alive(b.allies):b.allies.filter(function(a){return !a.dead})}
  function ring(b,uid,dur){try{var v=V[uid];if(!v||typeof addFx!=='function'||typeof flat==='undefined'&&false)return;
      var m=new THREE.Mesh(PG,amat(TX.wave,0xff2a2a,{opacity:0}));m.rotation.x=-Math.PI/2;m.position.set(v.x,.12,v.z);
      addFx(m,dur,function(p){var s=2.6-p*1.2;m.scale.set(s,s,s);m.material.opacity=.35+.55*Math.abs(Math.sin(p*14))});
      var r2=new THREE.Mesh(PG,amat(TX.rune,0xff5050,{opacity:0}));r2.rotation.x=-Math.PI/2;r2.position.set(v.x,.13,v.z);
      addFx(r2,dur,function(p){var s=1.6;r2.scale.set(s,s,s);r2.rotation.z=p*6;r2.material.opacity=.7})}catch(e){}}
  function tick(b,dt){
    if(!b||b.dg||!(b.stage>100)||b.over)return;
    var boss=b.enemies.find(function(e){return e.boss&&!e.dead});if(!boss)return;
    var m=b.v411||(b.v411={hs:9,pend:null,bar:0,fr:0}),act=actOf(b.stage);
    /* heavy strike scheduling */
    if(m.pend){m.pend.t-=dt;
      if(m.pend.tgt.dead){var al=foesAlive(b);if(al.length){m.pend.tgt=al[0];ring(b,m.pend.tgt.uid,Math.max(.3,m.pend.t))}}
      if(m.pend.t<=0){var t=m.pend.tgt;m.pend=null;if(!t.dead&&typeof hit==='function'){b.fx.push({k:'c',u:boss.uid,v:L('Golpe Pesado!','Heavy Strike!')});hit(b,boss,t,3.2,1)}m.hs=Math.max(7,11-Math.floor(act/3))}}
    else{m.hs-=dt;if(m.hs<=0){var al2=foesAlive(b);if(al2.length){var tg=al2.reduce(function(x,y){return y.hp/y.max<x.hp/x.max?y:x});m.pend={tgt:tg,t:1.4};b.fx.push({k:'c',u:boss.uid,v:'⚠ '+L('Aviso!','Warning!')});ring(b,tg.uid,1.4)}else m.hs=3}}
    /* barrier phase */
    if(act>=2&&!m.bar&&boss.hp<boss.max*.7){m.bar=1;boss.sh=(boss.sh||0)+boss.max*.12;b.fx.push({k:'c',u:boss.uid,v:L('Barreira!','Barrier!')})}
    /* frenzy */
    if(act>=6&&!m.fr&&boss.hp<boss.max*.25){m.fr=1;boss.atk*=1.2;boss.spd*=1.1;b.fx.push({k:'c',u:boss.uid,v:L('Frenesi!','Frenzy!')})}
  }
  function hook(){if(typeof step==='function'&&!step.__v411){var s0=step;step=function(b,dt){var r=s0.apply(this,arguments);try{tick(b,dt)}catch(e){}return r};step.__v411=1}}
  hook();setInterval(hook,1000);
})();

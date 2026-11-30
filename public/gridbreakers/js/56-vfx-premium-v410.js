/* v4.1.0 — Premium heal / shield / skill VFX layer. Additive, pooled-friendly, scaled by GFX quality.
   Wraps xFx (heal), ultFx and castFx; shield gain/absorb detected from unit state. Fails safe. */
(function(){
  'use strict';
  var T={},reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  function ok(){return typeof THREE!=='undefined'&&typeof SC!=='undefined'&&SC&&typeof addFx==='function'&&typeof PG!=='undefined'&&typeof ctex==='function'}
  function tex(){
    if(T.plus)return T;
    T.plus=ctex(128,128,function(g){g.translate(64,64);var gr=g.createRadialGradient(0,0,0,0,0,60);gr.addColorStop(0,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(-64,-64,128,128);
      g.fillStyle='#fff';g.shadowColor='#fff';g.shadowBlur=14;var a=11,l=40;g.beginPath();g.moveTo(-a,-l);g.lineTo(a,-l);g.lineTo(a,-a);g.lineTo(l,-a);g.lineTo(l,a);g.lineTo(a,a);g.lineTo(a,l);g.lineTo(-a,l);g.lineTo(-a,a);g.lineTo(-l,a);g.lineTo(-l,-a);g.lineTo(-a,-a);g.closePath();g.fill()});
    T.hex=ctex(256,256,function(g){g.translate(128,128);var R2=24;g.strokeStyle='#fff';g.lineWidth=2;
      for(var q=-6;q<=6;q++)for(var r=-6;r<=6;r++){var x=R2*1.5*q,y=R2*Math.sqrt(3)*(r+q/2);if(Math.hypot(x,y)>124)continue;var al=1-Math.hypot(x,y)/130;g.globalAlpha=.25+al*.6;g.beginPath();for(var i=0;i<6;i++){var a=Math.PI/3*i;g.lineTo(x+Math.cos(a)*R2*.92,y+Math.sin(a)*R2*.92)}g.closePath();g.stroke()}
      g.globalAlpha=1;var gr=g.createRadialGradient(0,0,70,0,0,126);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.85,'rgba(255,255,255,.35)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.beginPath();g.arc(0,0,126,0,7);g.fill()});
    T.burst=ctex(256,256,function(g){g.translate(128,128);for(var i=0;i<16;i++){g.save();g.rotate(i*Math.PI/8);var gr=g.createLinearGradient(0,0,126,0);gr.addColorStop(0,'rgba(255,255,255,.9)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;var w=i%2?2:5;g.beginPath();g.moveTo(8,-w);g.lineTo(126,0);g.lineTo(8,w);g.closePath();g.fill();g.restore()}
      var c=g.createRadialGradient(0,0,0,0,0,40);c.addColorStop(0,'rgba(255,255,255,.9)');c.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=c;g.beginPath();g.arc(0,0,40,0,7);g.fill()});
    T.feather=ctex(64,192,function(g,w,h){var gr=g.createLinearGradient(0,h,0,0);gr.addColorStop(0,'rgba(255,255,255,.15)');gr.addColorStop(.45,'rgba(255,255,255,.85)');gr.addColorStop(1,'rgba(255,255,255,1)');g.fillStyle=gr;g.beginPath();g.moveTo(w/2,2);g.bezierCurveTo(w-2,h*.2,w-4,h*.7,w/2,h-2);g.bezierCurveTo(4,h*.7,2,h*.2,w/2,2);g.closePath();g.fill();g.strokeStyle='rgba(255,255,255,1)';g.lineWidth=2;g.beginPath();g.moveTo(w/2,6);g.lineTo(w/2,h-6);g.stroke()});
    T.cres=ctex(256,256,function(g){g.translate(128,128);for(var k=0;k<3;k++){g.beginPath();g.arc(0,0,100-k*6,-2.3,-.2);g.arc(-22+k*8,12,92-k*4,-.2,-2.3,true);g.closePath();var gr=g.createLinearGradient(-100,-60,100,-40);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.6,'rgba(255,255,255,'+(.5+k*.2)+')');gr.addColorStop(1,'rgba(255,255,255,1)');g.fillStyle=gr;g.fill()}});
    T.pillar=ctex(64,256,function(g,w,h){var gx=g.createLinearGradient(0,0,w,0);gx.addColorStop(0,'rgba(255,255,255,0)');gx.addColorStop(.35,'rgba(255,255,255,.55)');gx.addColorStop(.5,'rgba(255,255,255,1)');gx.addColorStop(.65,'rgba(255,255,255,.55)');gx.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gx;g.fillRect(0,0,w,h);
      g.globalCompositeOperation='destination-in';var gy=g.createLinearGradient(0,0,0,h);gy.addColorStop(0,'rgba(0,0,0,0)');gy.addColorStop(.25,'rgba(0,0,0,.9)');gy.addColorStop(.8,'rgba(0,0,0,1)');gy.addColorStop(1,'rgba(0,0,0,.2)');g.fillStyle=gy;g.fillRect(0,0,w,h)});
    return T}
  function Q(){try{return window.GFX?GFX.cfg().quality:'high'}catch(e){return 'high'}}
  function busy(){var n=typeof FX!=='undefined'?FX.length:0,q=Q();return n>(q==='low'?22:q==='medium'?40:70)}
  var ADD=function(){return THREE.AdditiveBlending};
  function sprite(map,c,s,x,y,z){var m=new THREE.Sprite(new THREE.SpriteMaterial({map:map,color:c,transparent:true,blending:ADD(),depthWrite:false,opacity:0}));m.position.set(x,y,z);m.scale.set(s,s,1);return m}
  function flat(map,c,x,z,y){var m=new THREE.Mesh(PG,amat(map,c,{blending:ADD(),opacity:0}));m.rotation.x=-Math.PI/2;m.position.set(x,y||.08,z);return m}
  var K=function(){return Math.max(.4,Math.min(1,typeof gfxK==='function'?gfxK():1))};
  var ease=function(p){return 1-Math.pow(1-p,3)};
  /* HEAL: ground rings + light column + rising plus signs */
  function healFx(v,big){
    if(!ok()||!v||busy())return;tex();var c=big?0xffe58a:0x6dff9c,c2=big?0xfff4c4:0xc9ffe0,n=Math.round((big?9:5)*K());
    var r1=flat(TX.wave,c,v.x,v.z);addFx(r1,.8,function(p){var s=.6+ease(p)*(big?3.4:2.2);r1.scale.set(s,s,s);r1.material.opacity=Math.sin(Math.PI*Math.min(1,p*1.1))*.9});
    var r2=flat(TX.rune,c2,v.x,v.z,.09);addFx(r2,1.1,function(p){var s=.9+p*(big?1.5:1);r2.scale.set(s,s,s);r2.rotation.z=p*2;r2.material.opacity=Math.sin(Math.PI*p)*.75});
    var col=new THREE.Mesh(PG,amat(T.pillar,c,{blending:ADD(),opacity:0}));
    addFx(col,.9,function(p){var h=(big?5.5:3.6)*ease(Math.min(1,p*2.2)),w=(big?.9:.55)*(1-p*.4);col.scale.set(w,h,1);col.position.set(v.x,h*.5,v.z);col.material.opacity=Math.sin(Math.PI*Math.min(1,p*1.05))*.7});
    for(var i=0;i<n;i++)(function(i){var a=Math.random()*6.28,rr=.2+Math.random()*.6,sz=(.22+Math.random()*.18)*(big?1.3:1),d=.9+Math.random()*.6,dl=Math.random()*.25;
      var s=sprite(T.plus,i%2?c:c2,sz,v.x+Math.cos(a)*rr,.1,v.z+Math.sin(a)*rr);
      addFx(s,d+dl,function(p){var q=Math.max(0,(p*(d+dl)-dl)/d);s.position.set(v.x+Math.cos(a+q*2)*rr,.1+q*(big?2.8:2),v.z+Math.sin(a+q*2)*rr);s.material.opacity=q<=0?0:Math.sin(Math.PI*q)*.95;s.material.rotation=q*.6})})(i);
    flareFx(v.x,1,v.z,c2,big?3:1.8,.5)}
  /* SHIELD: hex dome that pulses in, hex floor glyph, ring */
  function shieldGain(v,ally){
    if(!ok()||!v||Q()==='low'||busy())return;tex();var c=ally?0x69dfff:0xff718b,hi=ally?0xe6fbff:0xffd0d8;
    var dome=sprite(T.hex,c,2.2,v.x,.95,v.z);addFx(dome,1.1,function(p){var s=(1.4+ease(Math.min(1,p*2))*1.1)*(1+Math.sin(p*18)*.02*(1-p));dome.scale.set(s,s*1.15,1);dome.material.opacity=(p<.25?p/.25:Math.max(0,1-(p-.25)/.75))*.38;dome.material.rotation=p*.8});
    
    var rg=flat(TX.wave,c,v.x,v.z,.09);addFx(rg,.7,function(p){var s=.8+ease(p)*2.4;rg.scale.set(s,s,s);rg.material.opacity=(1-p)*.9});
    spark(v.x,1.2,v.z,hi,8)}
  /* SHIELD ABSORB: quick hex ripple on the hit side */
  function shieldHit(v,ally){
    if(!ok()||!v||Q()==='low'||busy())return;tex();var c=ally?0x9feaff:0xffa0b2,s0=sprite(T.hex,c,1.8,v.x,1,v.z);
    addFx(s0,.35,function(p){var s=1.9+p*.5;s0.scale.set(s,s*1.15,1);s0.material.opacity=(1-p)*.9});flareFx(v.x,1.1,v.z,0xffffff,1.3,.22)}
  /* SKILL BURST: starburst + embers behind targets */
  function burst(v,c,s,d){if(!ok()||!v||busy())return;tex();var b=sprite(T.burst,c,s||3,v.x,1.1,v.z);addFx(b,d||.5,function(p){var k=(s||3)*(.5+ease(p)*.9);b.scale.set(k,k,1);b.material.opacity=(1-p)*.95;b.material.rotation=p*.6})}
  var hl=0;
  /* crescent slash swipe */
  function crescent(v,c,sz,rot,d){if(!ok()||!v||busy())return;tex();var m=sprite(T.cres,c,sz,v.x,1.1,v.z);d=d||.32;addFx(m,d,function(p){var k=sz*(.7+ease(p)*.5);m.scale.set(k,k,1);m.material.rotation=rot+p*.9;m.material.opacity=Math.sin(Math.PI*Math.min(1,p*1.15))*.95})}
  /* ground shockwave (heavy) */
  function quake(v,c,r){if(!ok()||!v)return;var w=flat(TX.wave,c,v.x,v.z,.1);addFx(w,.75,function(p){var s=.6+ease(p)*r;w.scale.set(s,s,s);w.material.opacity=(1-p)*.95});var w2=flat(TX.wave,0xffffff,v.x,v.z,.11);addFx(w2,.5,function(p){var s=.4+ease(p)*r*.65;w2.scale.set(s,s,s);w2.material.opacity=(1-p)*.6})}
  /* embers rising */
  function embers(v,c,n,h){if(!ok()||!v)return;n=Math.round(n*K());for(var i=0;i<n;i++)(function(){var a=Math.random()*6.28,r=Math.random()*1.1,d=.7+Math.random()*.6,sz=.12+Math.random()*.14,s=sprite(TX.flare,c,sz,v.x,.1,v.z);addFx(s,d,function(p){s.position.set(v.x+Math.cos(a)*r*(1+p),.1+p*(h||2.4),v.z+Math.sin(a)*r*(1+p));s.material.opacity=Math.sin(Math.PI*p)*.9})})()}
  /* void vortex: particles spiral inward + dark rune */
  function vortex(v,c){if(!ok()||!v)return;tex();var f=flat(TX.rune,c,v.x,v.z,.1);addFx(f,.9,function(p){var s=2.6-p*1.6;f.scale.set(s,s,s);f.rotation.z=-p*5;f.material.opacity=Math.sin(Math.PI*p)*.85});
    var n=Math.round(12*K());for(var i=0;i<n;i++)(function(i){var a0=i/n*6.28,d=.8;var s=sprite(TX.flare,c,.2,v.x,.5,v.z);addFx(s,d,function(p){var a=a0+p*5,r=1.8*(1-p);s.position.set(v.x+Math.cos(a)*r,.4+p*1.3,v.z+Math.sin(a)*r);s.material.opacity=Math.sin(Math.PI*p)*.95})})(i)}
  /* per-hero premium layer (called after the original skill effect) */
  function heroLayer(u,v,big,foes){if(Q()==='low'||busy())return;var c=HC[u.id]||0xffffff,t0=foes[0]&&V[foes[0].uid],tg=(big?foes:foes.slice(0,1)).map(function(e){return V[e.uid]}).filter(Boolean);
    switch(u.id){
      case 'titan':tg.forEach(function(w){quake(w,0xff8a2a,big?7:5);embers(w,0xffb347,big?14:9,2.8);burst(w,0xff8a2a,3,.45)});break;
      case 'vex':tg.forEach(function(w){vortex(w,0xb25cff);burst(w,0xd9a6ff,2.6,.5)});break;
      case 'aeon':tg.forEach(function(w){burst(w,0x7ff6ff,big?4:3,.35);crescent(w,0xffffff,2.2,-.4,.25)});break;
      case 'jax':tg.forEach(function(w){crescent(w,0xff4fd8,big?3.6:2.8,.2,.34);crescent(w,0xffffff,big?2.8:2.1,2.6,.28)});break;
      case 'kira':tg.forEach(function(w){crescent(w,0xa46bff,3,-.6,.3);crescent(w,0x38e8ff,2.3,2.2,.26)});embers(v,0xa46bff,6,1.6);break}}
  /* Feathered glow wings (replaces the old flat white panels from the first VFX pass). */
  function wingsFx(v,c,big){if(!ok()||!v||Q()==='low'||busy())return;tex();var g=new THREE.Group(),n=Q()==='medium'?5:7,S0=big?1.25:1;
    [-1,1].forEach(function(sd){for(var i=0;i<n;i++){var a=sd*(.25+i*.2),len=(.9+Math.sin(i/(n-1)*Math.PI)*.7+i*.05)*S0,f=new THREE.Sprite(new THREE.SpriteMaterial({map:T.feather,color:i%2?0xffffff:c,transparent:true,blending:ADD(),depthWrite:false,opacity:0}));
      f.userData={a:a,len:len,sd:sd,i:i};g.add(f)}});
    g.position.set(v.x,1.35,v.z);SC.add(g);FX.push({o:g,t:0,d:big?1.6:1.1,u:function(p){var open=ease(Math.min(1,p*3)),flap=Math.sin(p*9)*.07;
      g.children.forEach(function(f){var u=f.userData,a=(u.a+flap*u.sd)*open,L=u.len*open;f.position.set(Math.sin(a)*(L*.5+.15)+u.sd*.12,Math.cos(a)*(L*.5)-.05,0);f.scale.set(.42*S0,Math.max(.01,L),1);f.material.rotation=-a;f.material.opacity=fade(p)*.85})}})}
  function hideOldWings(){for(var i=0;i<FX.length;i++){var o=FX[i].o;if(o&&o.isGroup&&!o.userData.v410&&o.children.length>=5&&o.children[0].isMesh&&o.children[0].geometry&&o.children[0].geometry.type==='PlaneGeometry'&&o.children.every(function(m){return m.geometry===o.children[0].geometry})){o.userData.v410=1;o.visible=false}}}
  /* Upright additive light pillar replaces the old camera-tilted flat sheet used by every beam effect. */
  function installBeam(){if(typeof beamFx!=='function'||beamFx.__v410v)return;var ob=beamFx;
    beamFx=function(x,z,c,h,w,d){try{if(!ok()||reduce)return ob.apply(this,arguments);tex();var m=new THREE.Mesh(PG,amat(T.pillar,c,{blending:ADD(),opacity:0}));
      addFx(m,d,function(p){var k=.6+.5*Math.min(1,p*3),ww=w*.7*(1-p*.35),hh=h*k;m.scale.set(ww,hh,1);m.position.set(x,hh*.5+.05,z);m.material.opacity=fade(p)*.75})}catch(e){return ob.apply(this,arguments)}};beamFx.__v410v=1}
  function hook(){
    installBeam();
    if(typeof xFx==='function'&&!xFx.__v410v){var xf=xFx;xFx=function(f){xf.apply(this,arguments);try{if(reduce)return;var v=V[f.u];if(!v)return;
      if(f.k==='h')healFx(v,f.v>=v.u.max*.3);
      else if(f.k==='d'&&f.c)burst(v,0xffd34a,2.4,.4)}catch(e){}};xFx.__v410v=1}
    if(typeof ultFx==='function'&&!ultFx.__v410v){var uf=ultFx;ultFx=function(u){uf.apply(this,arguments);try{if(reduce)return;var v=V[u.uid];if(!v)return;var c=HC[u.id]||0xffffff;burst(v,c,5,.8);hideOldWings();if(u.id==='lyra'||u.id==='orion')wingsFx(v,u.id==='orion'?0xffe08a:c,true)
      var foes=alive(u.team==0?B.enemies:B.allies),fr=alive(u.team==0?B.allies:B.enemies);
      if(['jax','kira','aeon','titan','vex','orion'].indexOf(u.id)>=0){foes.forEach(function(e){var w=V[e.uid];if(w)burst(w,c,3.6,.6)});heroLayer(u,v,true,foes)}
      if(['lyra','kai','orion'].indexOf(u.id)>=0)fr.forEach(function(a){var w=V[a.uid];if(w){healFx(w,true);if(u.id==='lyra')shieldGain(w,true)}})}catch(e){}};ultFx.__v410v=1}
    if(typeof castFx==='function'&&!castFx.__v410v){var cf=castFx;castFx=function(u){cf.apply(this,arguments);try{if(reduce||!u.sk)return;var v=V[u.uid];if(!v)return;var c=HC[u.id]||0xffffff;
      var foes=alive(u.team==0?B.enemies:B.allies),fr=alive(u.team==0?B.allies:B.enemies);
      hideOldWings();if(u.id==='lyra'||u.id==='orion')wingsFx(v,u.id==='orion'?0xffe08a:c,false);if(u.id==='orion'||u.id==='kai')fr.forEach(function(a){var w=V[a.uid];if(w)healFx(w,u.id==='orion')});if(u.id==='titan')shieldGain(v,u.team==0);
      if(u.id==='lyra')fr.forEach(function(a){var w=V[a.uid];if(w)shieldGain(w,u.team==0)});
      heroLayer(u,v,false,foes)}catch(e){}};castFx.__v410v=1}
  }
  /* shield absorb watcher */
  var prev={};
  function watch(){if(!ok()||typeof B==='undefined'||!B||typeof view==='undefined'||view!=='battle'||reduce)return;
    for(var k in V){var v=V[k],u=v.u,s=u.sh||0,p=prev[k];if(p&&p.u===u&&p.s>1&&s<p.s-1&&s>=0&&!u.dead&&Date.now()-hl>90){hl=Date.now();try{shieldHit(v,u.ally)}catch(e){}}prev[k]={u:u,s:s}}}
  hook();setInterval(function(){try{hook();watch()}catch(e){}},120);
})();

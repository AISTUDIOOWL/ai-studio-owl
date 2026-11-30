/* v4.1.1 — scenery density by graphics quality: fewer draw calls on LOW/MEDIUM. Visual-only; no gameplay change. */
(function(){
  'use strict';
  var last='';
  function q(){try{return window.GFX?GFX.cfg().quality:'high'}catch(e){return 'high'}}
  function apply(){
    if(typeof PR==='undefined'||!PR||!PR.length)return;
    var Q=q(),sig=Q+':'+PR.length;if(sig===last)return;last=sig;
    PR.forEach(function(p,i){if(!p||!p.g)return;p.g.visible=Q==='low'?(i%2===0):Q==='medium'?(i%3!==2):true});
  }
  setInterval(function(){try{apply()}catch(e){}},1000);
  window.OWL_PERF_APPLY=function(){last='';apply()};
})();

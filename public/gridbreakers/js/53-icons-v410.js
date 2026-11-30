/* v4.1.0 — original SVG icons for nav tabs (replaces emojis). Wraps nav(); fails safe. */
(function(){
  'use strict';
  var P={
    battle:'<path d="M5 19L17 7M14 4h6v6M19 19L7 7M10 4H4v6"/>',
    heroes:'<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6"/><circle cx="17" cy="9" r="2.3"/><path d="M16 14.2c3 .2 5 2.4 5 5.8"/>',
    bag:'<path d="M6 8h12l1.5 12h-15z"/><path d="M9 8V6a3 3 0 016 0v2"/>',
    map:'<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
    forge:'<path d="M4 10h13l3-3H8L4 10zM9 10v4h6v-4M8 14h8v4H8z"/>',
    summon:'<path d="M12 3l7 6-7 12L5 9z"/><path d="M5 9h14M9.5 9L12 21l2.5-12L12 3z"/>',
    realm:'<path d="M3 20h18M5 20V10M9 20V10M15 20V10M19 20V10M3 10l9-6 9 6z"/>'
  };
  function svg(v){return P[v]?'<svg class="owl-ic" viewBox="0 0 24 24" aria-hidden="true">'+P[v]+'</svg>':null}
  function swap(){var n=document.getElementById('nav');if(!n)return;
    n.querySelectorAll('button[data-v]').forEach(function(b){var s=b.querySelector('span');if(!s||s.querySelector('svg'))return;var h=svg(b.getAttribute('data-v'));if(h)s.innerHTML=h})}
  if(typeof nav==='function'&&!nav.__v410){var o=nav;nav=function(){var r=o.apply(this,arguments);try{swap()}catch(e){}return r};nav.__v410=1}
  try{swap()}catch(e){}
  /* other modules rewrite nav labels after nav() (e.g. localized names), so re-apply on any change */
  function watch(){var n=document.getElementById('nav');if(!n){return setTimeout(watch,500)}new MutationObserver(function(){try{swap()}catch(e){}}).observe(n,{childList:true,subtree:true})}
  watch();
})();

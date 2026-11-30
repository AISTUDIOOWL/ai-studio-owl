/* v4.1.0 — Forge screen visual upgrade: header banner + slot icons. Keeps all data-a/data-v hooks. */
(function(){
  'use strict';
  var L=function(a,b){return /^pt/i.test(navigator.language||'')?a:b};
  var IC={
    weapon:'<path d="M5 19L17 7M14 4h6v6M7 17l-3 3"/>',
    helmet:'<path d="M5 14a7 7 0 0114 0v4H5zM9 18v-3h6v3"/>',
    armor:'<path d="M6 5l6-2 6 2v6c0 4-3 7-6 9-3-2-6-5-6-9z"/>',
    gloves:'<path d="M8 20v-6L6 9l2-1 1 3V5h2v6V4h2v7V5h2v7l1-3 2 1-2 6v4z"/>',
    boots:'<path d="M8 4h6v8l5 3v5H5v-4l3-2z"/>',
    relic:'<path d="M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z"/>'
  };
  function icon(s){var d=IC[s];return d?'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>':''}
  function up(html){
    var out=html.replace(/<button data-a="craft" data-v="([a-z]+)"([^>]*)>([a-z]+)<\/button>/gi,function(m,v,rest,t){return '<button data-a="craft" data-v="'+v+'"'+rest+' class="owl-slot">'+icon(v)+'<span>'+t+'</span></button>'});
    return '<div class="owl-forge-banner"><b>'+L('FORJA','FORGE')+'</b><small>'+L('Crie equipamentos Rare+ · funda 3 itens em 1 melhor · evolua relíquias','Craft Rare+ gear · fuse 3 items into 1 better · upgrade relics')+'</small></div><div class="owl-forge">'+out+'</div>'}
  if(typeof forgeHTML==='function'&&!forgeHTML.__v410){var o=forgeHTML;forgeHTML=function(){var h=o.apply(this,arguments);try{return up(h)}catch(e){return h}};forgeHTML.__v410=1}
})();

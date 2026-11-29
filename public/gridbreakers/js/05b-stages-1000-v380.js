/* OWL GRIDBREAKERS v3.8.0 - Stage catalogue for 1000 maps (10 Acts x 10 Regions x 10 stages).
   Stages 1-100 keep their hand-written names (js/06). Stages 101-1000 are generated deterministically,
   so every name is stable between sessions and unique. */
(function () {
  'use strict';
  var ADJ = ['Ashen','Hollow','Gilded','Frozen','Burning','Silent','Fractured','Radiant','Drowned','Verdant','Crimson','Obsidian','Spectral','Rusted','Lunar','Solar','Ember','Veiled','Shattered','Ancient','Violet','Cobalt','Iron','Crystal','Phantom','Storm','Amber','Midnight','Neon','Forsaken'];
  var NOUN = ['Reach','Expanse','Dominion','Frontier','Wastes','Citadel','Labyrinth','Basin','Ascent'];
  var NODE = ['Outskirts','Causeway','Ruins','Bastion','Depths','Crossing','Vault','Spire','Gate'];
  var TITLE = ['Warden','Sovereign','Devourer','Archon','Tyrant','Oracle','Colossus','Harbinger','Revenant','Overlord'];
  var ACTS = ['The Awakening Realm','The Hollow Tide','The Gilded Fracture','The Ember Crown','The Silent Archive','The Neon Abyss','The Storm Dominion','The Phantom Marches','The Crystal Eternity','The Final Grid'];
  var BASE_REGIONS = ['Thread Canopy','Glasswind Expanse','Broken Landing','Cinder Road','Mute Threshold','Outer Obsidia','Sanctum Ascendant','Glitch Frontier','Eternal Threshold','Obsidian Crown'];
  // region r is 1..100
  function regionName(r) {
    if (r <= 10) return BASE_REGIONS[r - 1];
    var i = r - 11; return ADJ[i % ADJ.length] + ' ' + NOUN[i % NOUN.length];
  }
  function actOf(stage) { return Math.min(10, Math.max(1, Math.ceil(stage / 100))); }
  function regionOf(stage) { return Math.min(100, Math.max(1, Math.ceil(stage / 10))); }
  function bossName(r) { return r <= 10 ? null : 'The ' + TITLE[r % TITLE.length] + ' of ' + regionName(r); }
  // hue (deg) used for the biome of a region/act; Act I keeps the original palette (hue null)
  function hueOf(stage) {
    var r = regionOf(stage); if (r <= 10) return null;
    return (r * 37 + actOf(stage) * 11) % 360;
  }
  function fill(STAGES) {
    var max = window.OWL_MAX_STAGE || 1000;
    for (var s = STAGES.length + 1; s <= max; s++) {
      var r = regionOf(s), k = (s - 1) % 10;
      STAGES.push(k === 9 ? regionName(r) + ' Throne' : regionName(r) + ' ' + NODE[k]);
    }
    return STAGES;
  }
  window.OWL_STAGE_DATA = { regionName: regionName, actName: function (a) { return ACTS[a - 1] || ('Act ' + a); }, actOf: actOf, regionOf: regionOf, bossName: bossName, hueOf: hueOf, fill: fill, ACTS: ACTS };
})();

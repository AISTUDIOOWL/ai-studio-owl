/* OWL GRIDBREAKERS v3.8.0 - 1000-stage campaign layer.
   - Post-100 bosses get unique names and elite enemies spawn with a shield.
   - Visual biomes: every region after Act I tints sky, fog, lights, ground and particles.
   - Region banner when a new region (or a boss stage) starts.
   Stages 1-100 keep their original look and balance. Loaded last on purpose. */
(function () {
  'use strict';
  var SD = window.OWL_STAGE_DATA; if (!SD) return;
  var KINDS = ['VOID BREATH', 'SERPENT STRIKE', 'TAIL ANNIHILATION', 'CORRUPTION STORM', 'DEVOURER RAGE'];

  /* ---------- enemies & bosses after stage 100 ---------- */
  if (typeof spawn === 'function') {
    var _spawn = spawn;
    spawn = function (b) {
      _spawn.apply(this, arguments);
      try {
        if (!b || b.dg || !(Number(b.stage) > 100)) return;
        var s = Number(b.stage), r = SD.regionOf(s), P = (OWL_CONFIG.difficulty || {}).post100 || {};
        (b.enemies || []).forEach(function (e) {
          if (e.boss) { e.n = SD.bossName(r) || e.n; return; }
          var sh = Math.round(e.max * (P.eliteShield || 0)); if (sh > 0) e.sh = Math.max(e.sh || 0, sh);
        });
        if (b.kind) b.kind = KINDS[r % KINDS.length];
      } catch (err) { console.warn('[OWL v3.8] spawn layer', err); }
    };
  }

  /* ---------- biome theme (3D battle scene) ---------- */
  var orig = null, bgCache = {};
  function lights() {
    var o = { hemi: null, dir: null, points: [] };
    SC.children.forEach(function (c) { if (c.isHemisphereLight) o.hemi = c; else if (c.isDirectionalLight) o.dir = c; else if (c.isPointLight) o.points.push(c); });
    return o;
  }
  function hsl(h, s, l) { return new THREE.Color().setHSL(((h % 360) + 360) % 360 / 360, s, l); }
  function themedBG(h) {
    var key = Math.round(h / 5) * 5; if (bgCache[key]) return bgCache[key];
    var t = new THREE.CanvasTexture(cv(4, 256, function (g, w, hh) {
      var q = g.createLinearGradient(0, 0, 0, hh);
      q.addColorStop(0, hsl(key, .65, .07).getStyle()); q.addColorStop(.55, hsl(key, .5, .24).getStyle());
      q.addColorStop(.85, hsl(key + 25, .6, .42).getStyle()); q.addColorStop(1, hsl(key, .4, .26).getStyle());
      g.fillStyle = q; g.fillRect(0, 0, w, hh);
    }));
    return (bgCache[key] = t);
  }
  function applyTheme() {
    if (typeof R3 === 'undefined' || !R3 || typeof SC === 'undefined' || !SC || typeof B === 'undefined' || !B) return;
    var L = lights();
    if (!orig) orig = {
      hemiSky: L.hemi && L.hemi.color.clone(), hemiGround: L.hemi && L.hemi.groundColor.clone(), dir: L.dir && L.dir.color.clone(),
      pts: L.points.map(function (p) { return p.color.clone(); }), fog: new THREE.Color(0x2a3566)
    };
    var hue = (!B.dg && Number(B.stage) > 100) ? SD.hueOf(Number(B.stage)) : null;
    if (hue == null) {
      if (L.hemi && orig.hemiSky) { L.hemi.color.copy(orig.hemiSky); L.hemi.groundColor.copy(orig.hemiGround); }
      if (L.dir && orig.dir) L.dir.color.copy(orig.dir);
      L.points.forEach(function (p, i) { if (orig.pts[i]) p.color.copy(orig.pts[i]); });
      if (SC.userData.__owlThemed) { SC.fog.color.copy(orig.fog); if (typeof BGV !== 'undefined' && BIOME === 'v') SC.background = BGV; if (PT && PT.material) PT.material.color.setHex(0xffffff); tintGround(null); SC.userData.__owlThemed = 0; }
      return;
    }
    SC.userData.__owlThemed = 1;
    if (L.hemi) { L.hemi.color.copy(hsl(hue, .7, .66)); L.hemi.groundColor.copy(hsl(hue + 40, .5, .42)); }
    if (L.dir) L.dir.color.copy(hsl(hue + 30, .85, .78));
    L.points.forEach(function (p) { p.color.copy(hsl(hue + 180, .9, .6)); });
    SC.fog.color.copy(hsl(hue, .38, .26));
    SC.background = themedBG(hue);
    if (PT && PT.material) PT.material.color.copy(hsl(hue, .55, .85));
    tintGround(hsl(hue, .35, .8));
  }
  function tintGround(tint) {
    if (typeof GV === 'undefined' || !GV) return;
    GV.traverse(function (o) {
      var m = o.material; if (!m || !m.map || !m.color || m.isSpriteMaterial || m.isPointsMaterial) return;
      if (!m.userData.__c0) m.userData.__c0 = m.color.clone();
      m.color.copy(m.userData.__c0); if (tint) m.color.lerp(tint, .5);
    });
  }
  if (typeof build === 'function') {
    var _build = build;
    build = function () { var r = _build.apply(this, arguments); try { applyTheme(); } catch (e) { console.warn('[OWL v3.8] theme', e); } return r; };
  }

  /* ---------- region banner ---------- */
  var lastRegion = 0, timer = 0;
  function threat(s) { var d = window.OWL_DIFFICULTY ? OWL_DIFFICULTY(s) : null; if (!d) return ''; var v = d.hp; return 'x' + (v >= 1000 ? (v / 1000).toFixed(1) + 'k' : Math.round(v)); }
  function banner(s) {
    var r = SD.regionOf(s), act = SD.actOf(s), boss = s % 10 === 0;
    if (r === lastRegion && !boss) return; lastRegion = r;
    var el = document.getElementById('owl-region-banner');
    if (!el) { el = document.createElement('div'); el.id = 'owl-region-banner'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    var hue = SD.hueOf(s);
    el.style.setProperty('--banner-hue', hue == null ? '190' : String(hue));
    el.innerHTML = '<small>ATO ' + act + ' · ' + SD.actName(act) + '</small><b>' + SD.regionName(r) + '</b><span>' + (boss ? '☠ CHEFE · ' : '') + 'FASE ' + s + ' · AMEAÇA ' + threat(s) + '</span>';
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    clearTimeout(timer); timer = setTimeout(function () { el.classList.remove('show'); }, 3600);
  }
  if (typeof startBattle === 'function') {
    var _sb = startBattle;
    startBattle = function (s, dg) {
      var out = _sb.apply(this, arguments);
      try { if (!dg) banner(Math.max(1, Math.floor(Number(s) || 1))); } catch (e) {}
      return out;
    };
  }
  console.info('[OWL v3.8] 1000-stage campaign layer ready (post-100 difficulty, biomes, region banner).');
})();

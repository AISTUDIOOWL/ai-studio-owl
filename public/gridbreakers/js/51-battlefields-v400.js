/* OWL GRIDBREAKERS v4.0.0 - 10 battlefields, one per Act (every 100 stages the scenery changes).
   Act I keeps the original Verdance field. Acts II-X are procedural 3D scenes (ground texture, sky, fog,
   lights, scrolling props, sky body, particles). Exposes window.OWL_THEMES so the world map can show them. */
(function () {
  'use strict';
  function rng(seed) { var a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hex(n) { return '#' + ('000000' + n.toString(16)).slice(-6); }

  /* ---------- ground textures (canvas 256x457, mirrored so tiles never show a seam) ---------- */
  function tex(draw, seed) {
    var c = document.createElement('canvas'); c.width = 256; c.height = 457; var g = c.getContext('2d'), R = rng(seed);
    draw(g, 256, 457, R); return c;
  }
  var GROUND = {
    water: function (g, w, h, R) { g.fillStyle = '#0a2a38'; g.fillRect(0, 0, w, h); for (var i = 0; i < 90; i++) { g.strokeStyle = 'rgba(120,230,230,' + (.08 + R() * .18) + ')'; g.lineWidth = 1 + R() * 1.5; g.beginPath(); g.ellipse(R() * w, R() * h, 8 + R() * 30, 3 + R() * 9, 0, 0, 6.3); g.stroke(); } },
    gold: function (g, w, h, R) { g.fillStyle = '#3a2a10'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9a24a'; g.lineWidth = 2; for (var x = 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (var y = 0; y <= h; y += 57) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } for (var i = 0; i < 40; i++) { g.strokeStyle = 'rgba(255,224,140,' + (.15 + R() * .3) + ')'; g.beginPath(); var x0 = R() * w, y0 = R() * h; g.moveTo(x0, y0); g.lineTo(x0 + (R() - .5) * 60, y0 + (R() - .5) * 60); g.stroke(); } },
    lava: function (g, w, h, R) { g.fillStyle = '#150909'; g.fillRect(0, 0, w, h); g.shadowColor = '#ff6a1f'; g.shadowBlur = 8; for (var i = 0; i < 26; i++) { g.strokeStyle = 'rgba(255,' + (90 + R() * 80 | 0) + ',30,' + (.55 + R() * .4) + ')'; g.lineWidth = 1.5 + R() * 3; g.beginPath(); var x = R() * w, y = R() * h; g.moveTo(x, y); for (var k = 0; k < 5; k++) { x += (R() - .5) * 70; y += (R() - .5) * 70; g.lineTo(x, y); } g.stroke(); } },
    archive: function (g, w, h, R) { g.fillStyle = '#141238'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2b2a68'; g.lineWidth = 2; for (var x = 0; x <= w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (var y = 0; y <= h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.fillStyle = 'rgba(240,226,180,.7)'; for (var i = 0; i < 60; i++) g.fillRect((R() * 8 | 0) * 32 + 14, (R() * 14 | 0) * 32 + 14, 4, 4); },
    neon: function (g, w, h, R) { g.fillStyle = '#07040f'; g.fillRect(0, 0, w, h); g.shadowBlur = 8; for (var x = 0; x <= w; x += 32) { g.shadowColor = g.strokeStyle = (x / 32 % 2 ? '#ff2fd2' : '#2fe8ff'); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (var y = 0; y <= h; y += 32) { g.shadowColor = g.strokeStyle = (y / 32 % 2 ? '#2fe8ff' : '#ff2fd2'); g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } },
    storm: function (g, w, h, R) { g.fillStyle = '#1b2230'; g.fillRect(0, 0, w, h); for (var i = 0; i < 70; i++) { g.fillStyle = 'rgba(' + (60 + R() * 40 | 0) + ',' + (72 + R() * 40 | 0) + ',' + (95 + R() * 40 | 0) + ',.35)'; g.beginPath(); g.ellipse(R() * w, R() * h, 10 + R() * 40, 6 + R() * 22, R() * 3, 0, 6.3); g.fill(); } for (var j = 0; j < 14; j++) { g.fillStyle = 'rgba(120,150,200,.35)'; g.beginPath(); g.ellipse(R() * w, R() * h, 14 + R() * 24, 5 + R() * 8, 0, 0, 6.3); g.fill(); } },
    ghost: function (g, w, h, R) { g.fillStyle = '#16262a'; g.fillRect(0, 0, w, h); for (var i = 0; i < 40; i++) { var x = R() * w, y = R() * h, r = 20 + R() * 60, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(190,255,230,' + (.12 + R() * .18) + ')'); q.addColorStop(1, 'rgba(190,255,230,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); } },
    crystal: function (g, w, h, R) { g.fillStyle = '#241a48'; g.fillRect(0, 0, w, h); for (var i = 0; i < 70; i++) { var x = R() * w, y = R() * h; g.fillStyle = 'hsla(' + (250 + R() * 90 | 0) + ',70%,' + (40 + R() * 30 | 0) + '%,' + (.2 + R() * .3) + ')'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 90, y + (R() - .5) * 90); g.lineTo(x + (R() - .5) * 90, y + (R() - .5) * 90); g.closePath(); g.fill(); g.strokeStyle = 'rgba(200,240,255,.25)'; g.stroke(); } },
    grid: function (g, w, h, R) { g.fillStyle = '#04080f'; g.fillRect(0, 0, w, h); g.shadowColor = '#38e8ff'; g.shadowBlur = 6; g.strokeStyle = '#38e8ff'; g.lineWidth = 1.5; for (var i = 0; i < 34; i++) { var x = (R() * 16 | 0) * 16, y = (R() * 28 | 0) * 16; g.beginPath(); g.moveTo(x, y); for (var k = 0; k < 4; k++) { if (k % 2) y += ((R() * 4 | 0) - 2) * 16; else x += ((R() * 4 | 0) - 2) * 16; g.lineTo(x, y); } g.stroke(); g.fillStyle = '#e8ffff'; g.fillRect(x - 2, y - 2, 4, 4); } }
  };

  /* ---------- themes ---------- */
  var T = [null,
    { act: 1, name: 'Verdance Forest', icon: '\u{1F332}', sky: ['#040922', '#17235a', '#4b57a0'], map: '#2f8f5b' },
    { act: 2, name: 'Hollow Tide', icon: '\u{1F30A}', ground: 'water', sky: ['#031a24', '#0c4a5c', '#3fb4b0'], fog: 0x0e4452, near: 12, far: 40, hemi: [0x7fe8f0, 0x0a3a46, .95], dir: 0xbff6ff, point: 0x38e8d0, part: [0x7ff6ee, 0xbff6ff], body: { c: 0xd6fbff, r: 4, x: -10, y: 12 }, prop: 'reeds', map: '#1f9ab0' },
    { act: 3, name: 'Gilded Fracture', icon: '\u{1F3DB}', ground: 'gold', sky: ['#2a1204', '#7a4a12', '#e6b45a'], fog: 0x6a4a1c, near: 14, far: 44, hemi: [0xffe3a0, 0x6a4a1c, 1], dir: 0xffd27a, point: 0xffc95a, part: [0xffe08a, 0xfff2c0], body: { c: 0xffd27a, r: 7, x: 6, y: 11 }, prop: 'pillars', map: '#d9a640' },
    { act: 4, name: 'Ember Crown', icon: '\u{1F30B}', ground: 'lava', sky: ['#120403', '#5a140a', '#d6501c'], fog: 0x3a0f08, near: 10, far: 36, hemi: [0xff9a5a, 0x3a0a05, .9], dir: 0xff7a3a, point: 0xff6a1f, part: [0xff8a3a, 0xffd27a], body: { c: 0xff4a1a, r: 8, x: -4, y: 9 }, prop: 'spikes', map: '#d6501c' },
    { act: 5, name: 'Silent Archive', icon: '\u{1F4DA}', ground: 'archive', sky: ['#060525', '#1a1a60', '#5a5aa8'], fog: 0x1a1a52, near: 14, far: 44, hemi: [0xb0b0ff, 0x1a1a52, .95], dir: 0xe8e0c0, point: 0xf0e2b4, part: [0xf0e2b4, 0xb0b0ff], body: { c: 0xf4eed8, r: 5, x: 9, y: 13 }, prop: 'monoliths', map: '#5a5aa8' },
    { act: 6, name: 'Neon Abyss', icon: '\u{1F4A0}', ground: 'neon', sky: ['#0a0220', '#38105a', '#c8309a'], fog: 0x2a0a44, near: 12, far: 42, hemi: [0xff7ae0, 0x1a0a40, .9], dir: 0x7af0ff, point: 0xff2fd2, part: [0xff2fd2, 0x2fe8ff], body: { c: 0xff4ad8, r: 6, x: -8, y: 12 }, prop: 'pylons', map: '#c8309a' },
    { act: 7, name: 'Storm Dominion', icon: '⚡', ground: 'storm', sky: ['#05070d', '#1c2433', '#4a5a78'], fog: 0x1a2230, near: 9, far: 34, hemi: [0x8aa0d0, 0x141a26, .8], dir: 0xa8c0ff, point: 0x6a9aff, part: [0x9ab8ff, 0xe0ecff], body: null, prop: 'rods', map: '#4a6aa8' },
    { act: 8, name: 'Phantom Marches', icon: '\u{1F47B}', ground: 'ghost', sky: ['#05100f', '#1a3a38', '#6a9a90'], fog: 0x1a3a38, near: 7, far: 30, hemi: [0xb0ffe0, 0x14302c, .85], dir: 0xc8ffee, point: 0x8affd0, part: [0xb8ffe6, 0xe8fff6], body: { c: 0xd8fff0, r: 5, x: 0, y: 14 }, prop: 'slabs', map: '#58b8a0' },
    { act: 9, name: 'Crystal Eternity', icon: '\u{1F48E}', ground: 'crystal', sky: ['#0c0630', '#3a2a8a', '#a08af0'], fog: 0x30267a, near: 14, far: 46, hemi: [0xd0c0ff, 0x30267a, 1], dir: 0xc0f0ff, point: 0x9a8aff, part: [0xc0b0ff, 0x9ef0ff], body: { c: 0xe0d8ff, r: 6, x: -7, y: 12 }, prop: 'crystals', map: '#8a78e8' },
    { act: 10, name: 'The Final Grid', icon: '\u{1F300}', ground: 'grid', sky: ['#010306', '#06182a', '#1a6a8a'], fog: 0x061826, near: 14, far: 46, hemi: [0x7ae8ff, 0x061826, .9], dir: 0xe8ffff, point: 0x38e8ff, part: [0x38e8ff, 0xffffff], body: { c: 0x38e8ff, r: 7, x: 0, y: 13, ring: 1 }, prop: 'cubes', map: '#38c8e8' }
  ];
  window.OWL_THEMES = T;
  function themeOfStage(s) { return Math.min(10, Math.max(1, Math.ceil(s / 100))); }
  window.OWL_THEME_OF_STAGE = themeOfStage;

  /* ---------- builders (need THREE + the game scene, so everything below is lazy) ---------- */
  var cache = {}, orig = null, lastAct = 0, flash = 0, t0 = 0;
  function basic(c, o) { return new THREE.MeshBasicMaterial(Object.assign({ color: c }, o || {})); }
  function std(c, e, o) { return new THREE.MeshStandardMaterial(Object.assign({ color: c, emissive: e || 0x000000, roughness: .5, metalness: .25 }, o || {})); }
  function glow(c, s, op) { var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: op == null ? .8 : op })); sp.scale.set(s, s, 1); return sp; }

  var PROPS = {
    reeds: function (R, th) { var g = new THREE.Group(), n = 4 + (R() * 3 | 0); for (var i = 0; i < n; i++) { var h = 1 + R() * 1.4, m = new THREE.Mesh(new THREE.CylinderGeometry(.025, .05, h, 5), std(0x2a9a80, 0x0a4a40)); m.position.set((R() - .5) * .8, h / 2, (R() - .5) * .8); m.rotation.z = (R() - .5) * .3; g.add(m); } var o = glow(0x7ff6ee, .8); o.position.set(0, .9 + R() * .6, 0); o.userData.bob = R() * 6; g.add(o); return g; },
    pillars: function (R) { var g = new THREE.Group(), h = 1.6 + R() * 2.2, m = new THREE.Mesh(new THREE.CylinderGeometry(.32, .42, h, 8), std(0xc9a24a, 0x3a2a08, { metalness: .6, roughness: .35 })); m.position.y = h / 2; if (R() < .4) m.rotation.z = (R() - .5) * .5; g.add(m); var cap = new THREE.Mesh(new THREE.BoxGeometry(.9, .2, .9), std(0xe6c070, 0x4a3408)); cap.position.y = h + .1; g.add(cap); var o = glow(0xffe08a, .9, .5); o.position.y = h + .4; g.add(o); return g; },
    spikes: function (R) { var g = new THREE.Group(), n = 2 + (R() * 3 | 0); for (var i = 0; i < n; i++) { var h = 1 + R() * 2.2, m = new THREE.Mesh(new THREE.ConeGeometry(.28 + R() * .25, h, 5), std(0x1a0d0c, 0x5a1a08, { roughness: .7 })); m.position.set((R() - .5) * 1.1, h / 2, (R() - .5) * 1.1); g.add(m); } var e = glow(0xff6a1f, 1.4, .7); e.position.y = .4; e.userData.bob = R() * 6; g.add(e); return g; },
    monoliths: function (R) { var g = new THREE.Group(), h = 2.2 + R() * 2.4, m = new THREE.Mesh(new THREE.BoxGeometry(.8, h, .35), std(0x1a1a52, 0x0a0a30)); m.position.y = h / 2; g.add(m); var r = new THREE.Mesh(new THREE.BoxGeometry(.06, h * .7, .37), basic(0xf0e2b4)); r.position.y = h / 2; g.add(r); var s = glow(0xf0e2b4, 1, .35); s.position.y = h * .55; g.add(s); return g; },
    pylons: function (R) { var g = new THREE.Group(), h = 2.2 + R() * 2.2, c = R() < .5 ? 0xff2fd2 : 0x2fe8ff, m = new THREE.Mesh(new THREE.BoxGeometry(.16, h, .16), basic(c)); m.position.y = h / 2; g.add(m); var r = new THREE.Mesh(new THREE.TorusGeometry(.5, .04, 6, 24), basic(c)); r.rotation.x = Math.PI / 2; r.position.y = h * .6; r.userData.spin = .8; g.add(r); var s = glow(c, 1.6, .6); s.position.y = h * .6; g.add(s); return g; },
    rods: function (R) { var g = new THREE.Group(), h = 3 + R() * 2.5, m = new THREE.Mesh(new THREE.ConeGeometry(.12, h, 5), std(0x2a3448, 0x0a1020)); m.position.y = h / 2; g.add(m); var s = glow(0x9ab8ff, 1, .8); s.position.y = h; s.userData.bob = R() * 6; g.add(s); var k = new THREE.Mesh(new THREE.DodecahedronGeometry(.5 + R() * .4), std(0x1a2230, 0x05080f)); k.position.set(.7, .3, .3); k.scale.y = .7; g.add(k); return g; },
    slabs: function (R) { var g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(.7, 1.1 + R() * .8, .2), std(0x6a8a84, 0x10201e)); m.position.y = .6; m.rotation.set((R() - .5) * .3, R() * 3, (R() - .5) * .35); g.add(m); var o = glow(0xb8ffe6, 1.1, .55); o.position.set((R() - .5) * .8, 1.4 + R() * .8, 0); o.userData.bob = R() * 6; g.add(o); return g; },
    crystals: function (R) { var g = new THREE.Group(), n = 2 + (R() * 2 | 0); for (var i = 0; i < n; i++) { var c = [0x9ef0ff, 0xb08aff, 0xff8ae0][R() * 3 | 0], h = 1 + R() * 2, m = new THREE.Mesh(new THREE.OctahedronGeometry(.5 + R() * .35), std(c, c, { transparent: true, opacity: .88, roughness: .15 })); m.scale.y = h; m.position.set((R() - .5) * 1.1, h * .5, (R() - .5) * 1.1); m.userData.spin = .3 + R() * .4; g.add(m); } var s = glow(0xb0a0ff, 1.8, .45); s.position.y = .8; g.add(s); return g; },
    cubes: function (R) { var g = new THREE.Group(), s = .6 + R() * .7, geo = new THREE.BoxGeometry(s, s, s), e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0x38e8ff })), m = new THREE.Mesh(geo, std(0x05121c, 0x06324a, { transparent: true, opacity: .8 })); var box = new THREE.Group(); box.add(m); box.add(e); box.position.y = .8 + R() * 1.6; box.userData.spin = .5 + R() * .6; g.add(box); var b = new THREE.Mesh(new THREE.BoxGeometry(.18, box.position.y, .18), basic(0x1a6a8a)); b.position.y = box.position.y / 2; g.add(b); var o = glow(0x38e8ff, 1.2, .4); o.position.y = box.position.y; g.add(o); return g; }
  };

  function buildTheme(act) {
    if (cache[act]) return cache[act];
    var th = T[act], R = rng(act * 7919), out = { act: act, props: [], statics: new THREE.Group() };
    var cv2 = tex(GROUND[th.ground], act * 131), gt = new THREE.CanvasTexture(cv2);
    gt.wrapS = gt.wrapT = THREE.MirroredRepeatWrapping; var rx = 60 / 9, ry = 60 / 16.1; gt.repeat.set(rx, ry); gt.offset.set(.5 - .5 * rx, .5 - .5 * ry);
    try { gt.anisotropy = Math.min(8, R3.capabilities.getMaxAnisotropy()); } catch (e) {}
    out.ground = gt;
    var sc = document.createElement('canvas'); sc.width = 4; sc.height = 256; var g = sc.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 256);
    q.addColorStop(0, th.sky[0]); q.addColorStop(.55, th.sky[1]); q.addColorStop(.9, th.sky[2]); q.addColorStop(1, hex(th.fog)); g.fillStyle = q; g.fillRect(0, 0, 4, 256); out.sky = new THREE.CanvasTexture(sc);
    if (th.body) {
      var b = th.body, m = new THREE.Mesh(new THREE.SphereGeometry(b.r, 28, 14), basic(b.c, { fog: false })); m.position.set(b.x, b.y, -55); out.statics.add(m);
      var h = glow(b.c, b.r * 5, .55); h.material.fog = false; h.position.copy(m.position); out.statics.add(h);
      if (b.ring) { var rg = new THREE.Mesh(new THREE.TorusGeometry(b.r * 1.6, .18, 8, 64), basic(b.c, { fog: false })); rg.position.copy(m.position); rg.rotation.set(1.2, .3, .4); out.statics.add(rg); }
    } else { for (var i = 0; i < 6; i++) { var cl = new THREE.Mesh(new THREE.SphereGeometry(6 + R() * 5, 12, 8), basic(0x0c1220, { fog: false, transparent: true, opacity: .8 })); cl.scale.y = .35; cl.position.set((R() - .5) * 60, 12 + R() * 8, -50 - R() * 8); out.statics.add(cl); } }
    var n = Math.max(8, Math.round(22 * (window.GFX && GFX.k ? GFX.k() : 1)));
    for (var j = 0; j < n; j++) { var p = PROPS[th.prop](R, th); p.position.set((j % 2 ? 1 : -1) * (3.4 + R() * 3.6), 0, -16 + j * (22 / n)); p.rotation.y = R() * 6; out.props.push({ g: p, __owlTheme: 1, ph: R() * 6 }); }
    return out;
  }

  function lights() { var o = { hemi: null, dir: null, pts: [] }; SC.children.forEach(function (c) { if (c.isHemisphereLight) o.hemi = c; else if (c.isDirectionalLight) o.dir = c; else if (c.isPointLight) o.pts.push(c); }); return o; }
  function clearTheme() {
    for (var i = PR.length - 1; i >= 0; i--) if (PR[i].__owlTheme) { SC.remove(PR[i].g); PR.splice(i, 1); }
    Object.keys(cache).forEach(function (k) { SC.remove(cache[k].statics); });
  }
  function restore() {
    if (!orig || !lastAct || lastAct === 1) { lastAct = 1; return; }
    clearTheme();
    VD.children.forEach(function (c) { c.visible = true; });
    GV.material.map = orig.map; GV.material.needsUpdate = true;
    var L = lights(); if (L.hemi) { L.hemi.color.copy(orig.hs); L.hemi.groundColor.copy(orig.hg); L.hemi.intensity = orig.hi; } if (L.dir) L.dir.color.copy(orig.d);
    L.pts.forEach(function (p, i) { if (orig.p[i]) p.color.copy(orig.p[i]); });
    SC.fog.color.setHex(0x2a3566); SC.fog.near = 15; SC.fog.far = 46; if (BIOME === 'v') SC.background = BGV;
    PVG.visible = BIOME === 'v'; PKG.visible = BIOME !== 'v'; KG.visible = BIOME !== 'v';
    try { var ca = PT.geometry.attributes.color; ca.array.set(PCV); ca.needsUpdate = true; PT.material.color.setHex(0xffffff); } catch (e) {}
    lastAct = 1;
  }
  function apply() {
    if (typeof R3 === 'undefined' || !R3 || typeof SC === 'undefined' || !SC || typeof B === 'undefined' || !B || typeof GV === 'undefined' || !GV) return;
    var L = lights();
    if (!orig) orig = { map: GV.material.map, hs: L.hemi.color.clone(), hg: L.hemi.groundColor.clone(), hi: L.hemi.intensity, d: L.dir.color.clone(), p: L.pts.map(function (p) { return p.color.clone(); }) };
    var act = (!B.dg && Number(B.stage) > 0) ? themeOfStage(Number(B.stage)) : 1;
    if (act === 1) { restore(); return; }
    if (act === lastAct) return;
    var th = T[act], d = buildTheme(act); clearTheme();
    VD.children.forEach(function (c) { c.visible = (c === GV); });
    GV.material.map = d.ground; GV.material.needsUpdate = true;
    PVG.visible = false; PKG.visible = false; KG.visible = false; VD.visible = true;
    SC.add(d.statics); d.props.forEach(function (p) { SC.add(p.g); PR.push(p); });
    SC.background = d.sky; SC.fog.color.setHex(th.fog); SC.fog.near = th.near; SC.fog.far = th.far;
    if (L.hemi) { L.hemi.color.setHex(th.hemi[0]); L.hemi.groundColor.setHex(th.hemi[1]); L.hemi.intensity = th.hemi[2]; } if (L.dir) L.dir.color.setHex(th.dir);
    L.pts.forEach(function (p) { p.color.setHex(th.point); });
    try { var ca = PT.geometry.attributes.color, a = new THREE.Color(th.part[0]), b = new THREE.Color(th.part[1]); for (var i = 0; i < ca.count; i++) { var c = i % 2 ? a : b; ca.setXYZ(i, c.r, c.g, c.b); } ca.needsUpdate = true; } catch (e) {}
    lastAct = act; flash = 0;
  }

  /* per-frame life: bobbing orbs/wisps, spinning rings/crystals/cubes, storm lightning */
  function tick(dt) {
    if (lastAct < 2) return; var t = performance.now() / 1000, d = cache[lastAct]; if (!d) return;
    d.props.forEach(function (p) { p.g.children.forEach(function (c) { if (c.userData.bob !== undefined) c.position.y += Math.sin(t * 1.6 + c.userData.bob) * .004; if (c.userData.spin) c.rotation.y += c.userData.spin * dt; c.children && c.children.forEach(function (k) { if (k.userData.spin) k.rotation.y += k.userData.spin * dt; }); }); });
    if (lastAct === 7) { var L = lights(); if (flash > 0) { flash -= dt; if (L.hemi) L.hemi.intensity = 2.2; if (flash <= 0 && L.hemi) L.hemi.intensity = T[7].hemi[2]; } else if (Math.random() < dt * .22) flash = .12 + Math.random() * .1; }
  }
  if (typeof postFx === 'function') { var _pf = postFx; postFx = function (dt) { _pf.apply(this, arguments); try { tick(dt || .016); } catch (e) {} }; }
  if (typeof build === 'function') {
    var _gb = build;
    build = function () { var r = _gb.apply(this, arguments); try { apply(); } catch (e) { console.warn('[OWL v4.0] battlefield', e); } return r; };
  }
  window.__owlBattlefieldApply = apply;
  console.info('[OWL v4.0] 10 battlefields ready');
})();

/* OWL GRIDBREAKERS v3.8.1 - Player profile (top card).
   Shows the player's photo/avatar, name, Commander level and the lead character at the top of every screen;
   inside battles it becomes a small chip so the arena is never covered. Tap it to open the full profile.
   Display layer only: reads the save (S), never changes progression. Name/photo live in localStorage
   ("owl_profile_v1") on this device only; photos are resized to 96x96 and never uploaded anywhere. */
(function () {
  'use strict';
  var KEY = 'owl_profile_v1', TITLES = ['Recruit', 'Operator', 'Gridbreaker', 'Veteran', 'Elite', 'Champion', 'Legend', 'Mythic', 'Ancestral', 'Eternal'];
  var prof = { name: 'Operator', avatar: 'hero' }; // avatar: 'hero' (lead character) | 'hero:<id>' | 'photo' (data in prof.photo)
  try { var o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && typeof o === 'object') { if (typeof o.name === 'string') prof.name = cleanName(o.name) || 'Operator'; if (typeof o.avatar === 'string') prof.avatar = o.avatar; if (typeof o.photo === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(o.photo) && o.photo.length < 60000) prof.photo = o.photo; } } catch (e) {}
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(prof)); } catch (e) {} }
  function cleanName(v) { return String(v || '').replace(/[^\p{L}\p{N} _\-]/gu, '').trim().slice(0, 16); }
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(n) { return Number(n || 0).toLocaleString('en-US'); }
  function ok() { return typeof S !== 'undefined' && S && S.lv && typeof H !== 'undefined'; }

  /* Commander level is derived (no new save data): hero levels + campaign progress. */
  function stats() {
    var owned = (S.owned || []).filter(function (id) { return H[id]; });
    var sumLv = owned.reduce(function (a, id) { return a + Math.max(0, (S.lv[id] || 1) - 1); }, 0);
    var P = sumLv / 6 + (Number(S.cleared) || 0) / 10, lv = 1 + Math.floor(P), pctV = Math.round((P - Math.floor(P)) * 100);
    if (window.OWL_ACCOUNT) { lv = OWL_ACCOUNT.level(); pctV = OWL_ACCOUNT.pct(); }
    var lead = (S.order && S.order[0] && H[S.order[0]]) ? S.order[0] : owned[0];
    var pw = 0; try { if (typeof power === 'function') (S.order || []).slice(0, 5).forEach(function (id) { if (H[id]) pw += power(id); }); } catch (e) {}
    var act = Math.min(10, Math.ceil(Math.max(1, (Number(S.cleared) || 0) + 1) / 100));
    return { owned: owned, lv: lv, pct: pctV, lead: lead, power: pw, act: act, stage: Math.min(window.OWL_MAX_STAGE || 100, (Number(S.cleared) || 0) + 1), title: TITLES[Math.min(TITLES.length - 1, Math.floor((lv - 1) / 10))] };
  }
  function avatarSrc(st) {
    if (prof.avatar === 'photo' && prof.photo) return prof.photo;
    var id = prof.avatar.indexOf('hero:') === 0 ? prof.avatar.slice(5) : st.lead;
    return (typeof SP !== 'undefined' && SP[id]) ? SP[id] : '';
  }
  function ring(lv) { return lv >= 100 ? '#16c9d5' : lv >= 50 ? '#d9a52b' : lv >= 25 ? '#b25cff' : lv >= 10 ? '#2f8fe0' : '#25c56e'; }

  function cardHTML(st, chip) {
    var leadH = st.lead ? H[st.lead] : null, leadLine = leadH ? esc(leadH.n) + ' · Lv ' + (S.lv[st.lead] || 1) + (leadH.rarityName ? ' · ' + esc(leadH.rarityName) : '') : '';
    var img = avatarSrc(st), c = ring(st.lv);
    var av = '<span class="pf-av" style="--pf-ring:' + c + '">' + (img ? '<img src="' + esc(img) + '" alt="" draggable="false">' : '') + '<i class="pf-lv">' + st.lv + '</i></span>';
    if (chip) return av + '<span class="pf-chip-t"><b>' + esc(prof.name) + '</b><small>Lv ' + st.lv + '<i class="pf-chip-ti"> \u00b7 ' + st.title + '</i></small><span class="pf-xp"><em style="width:' + st.pct + '%"></em></span></span>';
    return av + '<span class="pf-info"><b class="pf-name">' + esc(prof.name) + '</b><span class="pf-title">' + st.title + ' · Commander Lv ' + st.lv + '</span>' +
      '<span class="pf-xp" title="' + st.pct + '% to Lv ' + (st.lv + 1) + '"><em style="width:' + st.pct + '%"></em></span>' +
      (leadLine ? '<span class="pf-lead">' + leadLine + '</span>' : '') + '</span>' +
      '<span class="pf-side"><small>⚔ POWER</small><b>' + fmt(st.power) + '</b><small>ACT ' + st.act + ' · STAGE ' + st.stage + '</small></span>';
  }

  function ensureCard() {
    var app = document.getElementById('app'); if (!app) return null;
    var el = document.getElementById('owl-player-card');
    if (!el) { el = document.createElement('button'); el.type = 'button'; el.id = 'owl-player-card'; el.setAttribute('aria-label', 'Open player profile'); el.setAttribute('data-pf', 'open'); app.insertBefore(el, app.firstChild); }
    return el;
  }
  function update() {
    if (!ok()) return;
    var st = stats(), inBattle = (typeof view !== 'undefined' && view === 'battle');
    document.documentElement.classList.toggle('pf-in-battle', inBattle);
    var el = ensureCard(); if (el) el.innerHTML = cardHTML(st, false);
    var arena = document.getElementById('arena'), chip = document.getElementById('owl-player-chip');
    if (inBattle && arena) {
      if (!chip) { chip = document.createElement('button'); chip.type = 'button'; chip.id = 'owl-player-chip'; chip.setAttribute('data-pf', 'open'); chip.setAttribute('aria-label', 'Open player profile'); arena.appendChild(chip); }
      chip.innerHTML = cardHTML(st, true);
    } else if (chip) chip.remove();
  }

  function openProfile() {
    if (!ok() || typeof M !== 'function') return;
    var st = stats(), heroes = Object.keys(H);
    var picks = heroes.map(function (id) {
      var have = st.owned.indexOf(id) >= 0, on = prof.avatar === 'hero:' + id;
      return '<button type="button" class="pf-pick' + (on ? ' on' : '') + '" data-pf="hero" data-id="' + id + '" ' + (have ? '' : 'disabled') + ' title="' + esc(H[id].n) + '"><img src="' + esc((typeof SP !== 'undefined' && SP[id]) || '') + '" alt="' + esc(H[id].n) + '"></button>';
    }).join('');
    var team = (S.order || []).slice(0, 5).filter(function (id) { return H[id]; }).map(function (id) {
      return '<div class="st"><span>' + esc(H[id].n) + (H[id].rarityName ? ' <small>(' + esc(H[id].rarityName) + ')</small>' : '') + '</span><b>Lv ' + (S.lv[id] || 1) + '</b></div>';
    }).join('');
    M('<div class="pf-modal"><div class="pf-head">' + cardHTML(st, true).replace('pf-chip-t', 'pf-chip-t pf-hide') + '<div class="pf-h-t"><b>' + esc(prof.name) + '</b><small>' + st.title + ' · Commander Lv ' + st.lv + ' (' + st.pct + '% to Lv ' + (st.lv + 1) + ')</small></div></div>' +
      '<label class="pf-lab">Player name</label><div class="pf-row"><input id="pf-name" maxlength="16" value="' + esc(prof.name) + '" autocomplete="off"><button type="button" data-pf="save">Save</button></div>' +
      '<label class="pf-lab">Avatar</label><div class="pf-picks"><button type="button" class="pf-pick' + (prof.avatar === 'hero' ? ' on' : '') + '" data-pf="hero" data-id="" title="Lead character">★</button>' + picks + '</div>' +
      '<div class="pf-row"><label class="pf-file">Upload photo<input id="pf-file" type="file" accept="image/png,image/jpeg,image/webp" hidden></label>' + (prof.photo ? '<button type="button" data-pf="nophoto">Remove photo</button>' : '') + '</div>' +
      '<small class="pf-note">Your photo is resized and stored only on this device.</small>' +
      accountCard() +
      '<div class="card"><b>Commander stats</b><div class="st"><span>Commander level</span><b>' + st.lv + '</b></div><div class="st"><span>Heroes owned</span><b>' + st.owned.length + ' / ' + heroes.length + '</b></div><div class="st"><span>Highest stage cleared</span><b>' + fmt(S.cleared) + ' / ' + fmt(window.OWL_MAX_STAGE || 100) + '</b></div><div class="st"><span>Squad power</span><b>' + fmt(st.power) + '</b></div></div>' +
      '<div class="card"><b>Active squad</b>' + team + '</div></div>');
    var f = document.getElementById('pf-file'); if (f) f.addEventListener('change', onFile);
  }
  function accountCard() {
    if (!window.OWL_ACCOUNT) return '';
    var A = OWL_ACCOUNT, lv = A.level(), b = A.bonus(lv), n = A.bonus(lv + 1), f = function (v, d) { return '+' + (v * 100).toFixed(d == null ? 1 : d) + '%'; };
    var rows = [['ATK', b.atk, n.atk - b.atk, 1], ['HP', b.hp, n.hp - b.hp, 1], ['DEF', b.def, n.def - b.def, 1], ['SPD', b.spd, n.spd - b.spd, 2], ['CRIT', b.crit, n.crit - b.crit, 2]].map(function (r) {
      return '<i>' + r[0] + '</i><b>' + f(r[1], r[3]) + '</b><em>' + (r[2] > 0 ? '(next ' + f(r[2], r[3]) + ')' : '(max)') + '</em>';
    }).join('');
    return '<div class="card"><b>Account bonuses (all heroes)</b><div class="mu">Earned with EXP from victories, never with gold. EXP ' + fmt(A.cur()) + ' / ' + fmt(A.need()) + '</div><div class="pf-bonus">' + rows + '</div></div>';
  }
  function onFile(e) {
    var file = e.target.files && e.target.files[0]; if (!file || !/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 8e6) return;
    var rd = new FileReader();
    rd.onload = function () {
      var im = new Image();
      im.onload = function () {
        var c = document.createElement('canvas'); c.width = c.height = 96; var g = c.getContext('2d'), m = Math.min(im.width, im.height);
        g.drawImage(im, (im.width - m) / 2, (im.height - m) / 2, m, m, 0, 0, 96, 96);
        prof.photo = c.toDataURL('image/jpeg', .82); prof.avatar = 'photo'; persist(); update(); openProfile();
      };
      im.src = rd.result;
    };
    rd.readAsDataURL(file);
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-pf]'); if (!t) return;
    e.preventDefault(); e.stopPropagation();
    var a = t.getAttribute('data-pf');
    if (a === 'open') openProfile();
    else if (a === 'save') { var v = cleanName((document.getElementById('pf-name') || {}).value); prof.name = v || 'Operator'; persist(); update(); openProfile(); }
    else if (a === 'hero') { prof.avatar = t.getAttribute('data-id') ? 'hero:' + t.getAttribute('data-id') : 'hero'; persist(); update(); openProfile(); }
    else if (a === 'nophoto') { delete prof.photo; if (prof.avatar === 'photo') prof.avatar = 'hero'; persist(); update(); openProfile(); }
  }, true);

  if (typeof draw === 'function') { var _draw = draw; draw = function () { var r = _draw.apply(this, arguments); try { update(); } catch (e) { console.warn('[OWL v3.8.1] profile', e); } return r; }; }
  setInterval(function () { try { update(); } catch (e) {} }, 3000);
  try { update(); } catch (e) {}
})();

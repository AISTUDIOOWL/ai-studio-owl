/* OWL GRIDBREAKERS v4.0.0 - Account (Commander) level earned with EXP, never with in-game money.
   Every level adds permanent account-wide stat bonuses to ALL heroes (ATK, HP, DEF, SPD, CRIT).
   EXP comes from winning battles (campaign and dungeons). Existing saves are seeded once from the
   stages already cleared, so nobody starts over at level 1. Data lives in S.acct = {lv, cur, total}. */
(function () {
  'use strict';
  var MAXLV = 300;
  var PER = { atk: 0.007, hp: 0.007, def: 0.005, spd: 0.0006, crit: 0.00025 };
  var CAP = { spd: 0.15, crit: 0.06 };
  function need(L) { return Math.round(30 * Math.pow(L, 1.5)); }
  function stageXp(s, boss) { return Math.round((25 + 8 * s) * (boss ? 2.5 : 1)); }
  function ok() { return typeof S !== 'undefined' && S; }
  function A() {
    if (!ok()) return { lv: 1, cur: 0, total: 0 };
    if (!S.acct || typeof S.acct.lv !== 'number') {
      var total = 0, cl = Math.max(0, Math.floor(Number(S.cleared) || 0));
      for (var s = 1; s <= cl; s++) total += stageXp(s, s % 10 === 0);
      var lv = 1, rem = total;
      while (lv < MAXLV && rem >= need(lv)) { rem -= need(lv); lv++; }
      S.acct = { lv: lv, cur: lv >= MAXLV ? 0 : rem, total: total };
      try { save(); } catch (e) {}
    }
    return S.acct;
  }
  function bonus(lv) {
    var n = Math.max(0, (lv || A().lv) - 1);
    return { atk: n * PER.atk, hp: n * PER.hp, def: n * PER.def, spd: Math.min(CAP.spd, n * PER.spd), crit: Math.min(CAP.crit, n * PER.crit) };
  }
  function pct(a) { a = a || A(); return a.lv >= MAXLV ? 100 : Math.round(a.cur / need(a.lv) * 100); }

  function toast(html) {
    var el = document.getElementById('owl-acct-toast');
    if (!el) { el = document.createElement('div'); el.id = 'owl-acct-toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.innerHTML = html; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(function () { el.classList.remove('show'); }, 4200);
  }
  function fp(v, d) { return (v * 100).toFixed(d == null ? 1 : d) + '%'; }
  function grant(amount) {
    var a = A(), start = a.lv; amount = Math.max(0, Math.round(amount));
    if (a.lv >= MAXLV) return { gained: 0, ups: 0 };
    a.total += amount; a.cur += amount;
    while (a.lv < MAXLV && a.cur >= need(a.lv)) { a.cur -= need(a.lv); a.lv++; }
    if (a.lv >= MAXLV) a.cur = 0;
    var ups = a.lv - start;
    if (ups > 0) {
      var b0 = bonus(start), b1 = bonus(a.lv);
      toast('<small>NIVEL DE CONTA</small><b>Lv ' + a.lv + (ups > 1 ? ' (+' + ups + ')' : '') + '</b><span>ATK +' + fp(b1.atk - b0.atk) + ' · HP +' + fp(b1.hp - b0.hp) + ' · DEF +' + fp(b1.def - b0.def) + ' · SPD +' + fp(b1.spd - b0.spd, 2) + ' · CRIT +' + fp(b1.crit - b0.crit, 2) + '</span>');
    }
    try { save(); } catch (e) {}
    return { gained: amount, ups: ups };
  }

  /* permanent bonuses on every hero */
  if (typeof stats === 'function') {
    var _stats = stats;
    stats = function (id) {
      var s = _stats.apply(this, arguments);
      try { var b = bonus(); s.atk *= 1 + b.atk; s.hp *= 1 + b.hp; s.def *= 1 + b.def; s.spd *= 1 + b.spd; s.crit += b.crit; } catch (e) {}
      return s;
    };
  }
  /* EXP from victories */
  if (typeof win === 'function') {
    var _win = win;
    win = function (b) {
      var r = _win.apply(this, arguments);
      try {
        if (r && b) {
          var s = Math.max(1, Math.floor(Number(b.stage) || 1));
          var xp = b.dg ? (b.dg === 'arena' ? 20 : 40 + 5 * Math.max(1, Number(S.cleared) || 1)) : stageXp(s, s % 10 === 0);
          var g = grant(xp);
          if (g.gained && typeof r === 'object') r.extra = (r.extra || '') + ' · EXP conta +' + g.gained;
        }
      } catch (e) { console.warn('[OWL v4.0] account exp', e); }
      return r;
    };
  }
  window.OWL_ACCOUNT = { level: function () { return A().lv; }, cur: function () { return A().cur; }, need: function () { var a = A(); return a.lv >= MAXLV ? 0 : need(a.lv); }, pct: function () { return pct(); }, bonus: bonus, grant: grant, max: MAXLV, per: PER, cap: CAP };
  try { A(); } catch (e) {}
})();

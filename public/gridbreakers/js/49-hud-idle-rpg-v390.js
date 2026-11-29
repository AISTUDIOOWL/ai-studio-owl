/* OWL GRIDBREAKERS v3.9.0 - idle-RPG HUD helpers: labels for the control column and the bottom bar's "More" popup.
   Presentation only; all buttons keep their own handlers (data-a / data-v). */
(function () {
  'use strict';
  var PRIMARY = { battle: 1, heroes: 1, bag: 1, map: 1, summon: 1 };
    var T = { pt: { more: 'Mais', pause: 'Pausar', speed: 'Veloc.', auto: 'Auto', ult: 'Auto ULT', next: 'Próx.', hide: 'Ocultar HUD lateral', show: 'Mostrar HUD lateral' }, en: { more: 'More', pause: 'Pause', speed: 'Speed', auto: 'Auto', ult: 'Auto ULT', next: 'Next', hide: 'Hide side HUD', show: 'Show side HUD' } };
  function tr() { return /^pt/i.test(document.documentElement.lang || navigator.language || '') ? T.pt : T.en; }

  function decorateNav() {
    var nav = document.getElementById('nav'); if (!nav) return;
    var btns = [].slice.call(nav.querySelectorAll('button')).filter(function (b) { return !b.classList.contains('pf-more'); });
    btns.forEach(function (b) { b.classList.toggle('pf-sec', !PRIMARY[b.getAttribute('data-v')]); });
    var more = nav.querySelector('.pf-more');
    var hasSec = btns.some(function (b) { return b.classList.contains('pf-sec'); });
    if (!hasSec) { if (more) more.remove(); return; }
    if (!more) {
      more = document.createElement('button'); more.type = 'button'; more.className = 'pf-more';
      more.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); nav.classList.toggle('pf-more-open'); });
      nav.appendChild(more);
    }
    more.innerHTML = '<span>☰</span>' + tr().more; more.setAttribute('aria-label', tr().more);
    // stack the popup items above the More button
    var i = 0; btns.filter(function (b) { return b.classList.contains('pf-sec'); }).forEach(function (b) { b.style.bottom = 'calc(100% + ' + (58 + i * 40) + 'px)'; i++; });
  }
  function labelControls() {
    var t = tr(), map = { pause: t.pause, speed: t.speed, auto: t.auto, autou: t.ult, autoContinue: t.next };
    [].forEach.call(document.querySelectorAll('#bf-controls-slot .side button'), function (el) { var l = map[el.getAttribute('data-a')]; if (l) el.setAttribute('data-lbl', l); });
  }
  /* ---- hide / show the side HUD (party rail, foes panel, control column) ---- */
  var HKEY = 'owl_hud_side_hidden';
  function sideHidden() { try { return localStorage.getItem(HKEY) === '1'; } catch (e) { return false; } }
  function applySide() { document.documentElement.setAttribute('data-hud-side', sideHidden() ? 'hidden' : 'shown'); }
  function eyeButton() {
    var arena = document.getElementById('arena'), eye = document.getElementById('owl-hud-eye');
    if (typeof view !== 'undefined' && view !== 'battle') { if (eye) eye.remove(); return; }
    if (!arena) return;
    if (!eye || eye.parentNode !== arena) {
      if (eye) eye.remove();
      eye = document.createElement('button'); eye.type = 'button'; eye.id = 'owl-hud-eye';
      eye.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); try { localStorage.setItem(HKEY, sideHidden() ? '0' : '1'); } catch (x) {} applySide(); eyeButton(); });
      arena.appendChild(eye);
    }
    var hid = sideHidden(), t = tr();
    eye.textContent = hid ? '\u{1F441}' : '\u{1F648}'; eye.setAttribute('aria-pressed', hid ? 'true' : 'false');
    eye.setAttribute('aria-label', hid ? t.show : t.hide); eye.title = hid ? t.show : t.hide;
  }
  function run() { try { decorateNav(); labelControls(); applySide(); eyeButton(); } catch (e) { console.warn('[OWL v3.9] hud', e); } }
  document.addEventListener('click', function (e) { var nav = document.getElementById('nav'); if (nav && nav.classList.contains('pf-more-open') && !(e.target.closest && e.target.closest('.pf-more'))) setTimeout(function () { nav.classList.remove('pf-more-open'); }, 0); }, true);
  if (typeof nav === 'function') { var _nav = nav; nav = function () { var r = _nav.apply(this, arguments); run(); return r; }; }
  if (typeof draw === 'function') { var _draw = draw; draw = function () { var r = _draw.apply(this, arguments); run(); return r; }; }
  setInterval(run, 2500); run();
})();

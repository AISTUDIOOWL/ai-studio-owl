/* OWL GRIDBREAKERS v3.9.0 - idle-RPG HUD helpers: labels for the control column and the bottom bar's "More" popup.
   Presentation only; all buttons keep their own handlers (data-a / data-v). */
(function () {
  'use strict';
  var PRIMARY = { battle: 1, heroes: 1, bag: 1, map: 1, summon: 1 };
    var T = { pt: { more: 'Mais', pause: 'Pausar', speed: 'Veloc.', auto: 'Auto', ult: 'Auto ULT', next: 'Próx.' }, en: { more: 'More', pause: 'Pause', speed: 'Speed', auto: 'Auto', ult: 'Auto ULT', next: 'Next' } };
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
    var i = 0; btns.filter(function (b) { return b.classList.contains('pf-sec'); }).forEach(function (b) { b.style.bottom = 'calc(100% + ' + (6 + i * 40) + 'px)'; i++; });
  }
  function labelControls() {
    var t = tr(), map = { pause: t.pause, speed: t.speed, auto: t.auto, autou: t.ult, autoContinue: t.next };
    [].forEach.call(document.querySelectorAll('#bf-controls-slot .side button'), function (el) { var l = map[el.getAttribute('data-a')]; if (l) el.setAttribute('data-lbl', l); });
  }
  function run() { try { decorateNav(); labelControls(); } catch (e) { console.warn('[OWL v3.9] hud', e); } }
  document.addEventListener('click', function (e) { var nav = document.getElementById('nav'); if (nav && nav.classList.contains('pf-more-open') && !(e.target.closest && e.target.closest('.pf-more'))) setTimeout(function () { nav.classList.remove('pf-more-open'); }, 0); }, true);
  if (typeof nav === 'function') { var _nav = nav; nav = function () { var r = _nav.apply(this, arguments); run(); return r; }; }
  if (typeof draw === 'function') { var _draw = draw; draw = function () { var r = _draw.apply(this, arguments); run(); return r; }; }
  setInterval(run, 2500); run();
})();

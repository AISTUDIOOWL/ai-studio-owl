/* OWL GRIDBREAKERS v3.7.2 - Auto quality governor.
   Runtime-only: lowers graphics quality (and then render resolution) when the measured
   FPS stays low during battle. Never raises it again (avoids flicker) and never writes
   to the save or to the user's saved graphics choice. Opt out: localStorage owl_auto_quality = "0". */
(function () {
  'use strict';
  var LOW_FPS = 25, NEED_BAD_SECONDS = 3, COOLDOWN_MS = 5000, TICK_MS = 1000;
  var ORDER = ['high', 'medium', 'low'], RES = [1080, 720, 480];
  function enabled() { try { return localStorage.getItem('owl_auto_quality') !== '0'; } catch (e) { return true; } }
  if (!enabled()) return;
  function coarse() { try { return window.matchMedia('(pointer:coarse)').matches; } catch (e) { return false; } }
  function inBattle() { try { return typeof view !== 'undefined' && view === 'battle'; } catch (e) { return false; } }
  function ready() { return window.GFX && typeof GFX.cfg === 'function' && typeof GFX.apply === 'function'; }

  var bad = 0, lastChange = 0, started = false;

  function startupDefault() {
    if (started || !ready()) return;
    started = true;
    /* touch devices without a saved graphics choice start at 720p internal resolution */
    var hasSaved = false;
    try { hasSaved = !!localStorage.getItem('owl_gfx_v1'); } catch (e) {}
    var cfg = GFX.cfg();
    if (coarse() && !hasSaved && cfg.resolution > 720) { cfg.resolution = 720; GFX.apply(); }
  }

  function stepDown() {
    var cfg = GFX.cfg(), qi = ORDER.indexOf(cfg.quality), changed = false;
    if (qi >= 0 && qi < ORDER.length - 1) { cfg.quality = ORDER[qi + 1]; changed = true; }
    else {
      var ri = RES.indexOf(Number(cfg.resolution));
      if (ri >= 0 && ri < RES.length - 1) { cfg.resolution = RES[ri + 1]; changed = true; }
    }
    if (changed) { GFX.apply(); lastChange = Date.now(); }
    return changed;
  }

  setInterval(function () {
    if (!ready() || document.hidden) return;
    startupDefault();
    if (!inBattle() || Date.now() - lastChange < COOLDOWN_MS) { bad = 0; return; }
    var fps = Number(GFX.measured && GFX.measured()) || 0;
    if (fps > 0 && fps < LOW_FPS) bad++; else bad = 0;
    if (bad >= NEED_BAD_SECONDS) { bad = 0; stepDown(); }
  }, TICK_MS);
})();

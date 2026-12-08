/* Brinca · arranque */

(function (G) {
  'use strict';

  function boot() {
    var canvas = document.getElementById('game');
    if (!canvas) return;
    try {
      G.game = new G.Game(canvas);
    } catch (err) {
      var el = document.getElementById('fatal');
      if (el) {
        el.hidden = false;
        el.textContent = '⚠ Error al arrancar: ' + (err && err.message ? err.message : err);
      }
      throw err;
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window.G = window.G || {});

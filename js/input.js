/* Brinca · controles
   Teclado + botones táctiles. Expone una interfaz mínima al juego:
   axis(), jumpHeld(), consumeJump(). */

(function (G) {
  'use strict';

  var JUMP_CODES = {
    Space: 1, ArrowUp: 1, KeyW: 1, KeyZ: 1, KeyK: 1
  };

  function Input(game) {
    this.game = game;
    this.left = false;
    this.right = false;
    this.jumpKeys = {};
    this.touchJump = false;
    this.jumpDown = false;
    this._jumpQueued = false;
    this.isTouch = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
      ('ontouchstart' in window);

    this.bindKeyboard();
    this.bindTouch();
  }

  Input.prototype.axis = function () {
    return (this.right ? 1 : 0) - (this.left ? 1 : 0);
  };

  Input.prototype.jumpHeld = function () {
    return this.jumpDown;
  };

  Input.prototype.consumeJump = function () {
    var q = this._jumpQueued;
    this._jumpQueued = false;
    return q;
  };

  Input.prototype.syncJump = function () {
    var held = this.touchJump;
    for (var k in this.jumpKeys) {
      if (this.jumpKeys[k]) { held = true; break; }
    }
    if (held && !this.jumpDown) this._jumpQueued = true;
    this.jumpDown = held;
  };

  Input.prototype.bindKeyboard = function () {
    var self = this;
    var game = this.game;

    window.addEventListener('keydown', function (e) {
      var code = e.code || '';
      if (code === 'ArrowLeft' || code === 'ArrowRight' || code === 'ArrowUp' ||
          code === 'ArrowDown' || code === 'Space') {
        e.preventDefault();
      }
      if (e.repeat) return;

      if (code === 'ArrowLeft' || code === 'KeyA') { self.left = true; return; }
      if (code === 'ArrowRight' || code === 'KeyD') { self.right = true; return; }
      if (JUMP_CODES[code]) { self.jumpKeys[code] = true; self.syncJump(); return; }

      if (code === 'KeyP' || code === 'Escape') { game.togglePause(); return; }
      if (code === 'KeyM') { game.toggleSound(); return; }
      if (code === 'KeyR') { game.restartLevel(); return; }
      if (code === 'Enter' || code === 'NumpadEnter') { game.confirm(); return; }
    }, { passive: false });

    window.addEventListener('keyup', function (e) {
      var code = e.code || '';
      if (code === 'ArrowLeft' || code === 'KeyA') { self.left = false; return; }
      if (code === 'ArrowRight' || code === 'KeyD') { self.right = false; return; }
      if (JUMP_CODES[code]) { self.jumpKeys[code] = false; self.syncJump(); return; }
    });

    window.addEventListener('blur', function () {
      self.left = false;
      self.right = false;
      self.touchJump = false;
      self.jumpKeys = {};
      self.syncJump();
    });
  };

  Input.prototype.bindTouch = function () {
    var self = this;

    // Cada botón rastrea sus propios punteros: así se puede mantener "derecha"
    // y pulsar "saltar" con otro dedo sin que se suelten entre sí.
    function hold(el, onDown, onUp) {
      if (!el) return;
      var active = {};

      el.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        active[e.pointerId] = true;
        if (el.setPointerCapture) {
          try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignorar */ }
        }
        onDown();
      });

      function release(e) {
        if (e && e.pointerId !== undefined) delete active[e.pointerId];
        if (!Object.keys(active).length) onUp();
      }

      el.addEventListener('pointerup', release);
      el.addEventListener('pointercancel', release);
      el.addEventListener('lostpointercapture', release);
      el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    }

    hold(document.getElementById('btnLeft'),
      function () { self.left = true; },
      function () { self.left = false; });

    hold(document.getElementById('btnRight'),
      function () { self.right = true; },
      function () { self.right = false; });

    hold(document.getElementById('btnJump'),
      function () { self.touchJump = true; self.syncJump(); },
      function () { self.touchJump = false; self.syncJump(); });
  };

  G.Input = Input;
})(window.G = window.G || {});

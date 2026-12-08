/* Brinca · configuración y utilidades
   Todos los valores de "sensación" del juego están aquí, en un solo sitio. */

(function (G) {
  'use strict';

  var CFG = {
    TILE: 32,
    VIEW_H: 440,

    MAX_DT: 1 / 30,        // evita saltos de física al volver de otra pestaña

    // Física del jugador
    GRAVITY: 2150,
    MAX_FALL: 1150,
    RUN: 300,
    ACCEL: 2600,
    AIR_ACCEL: 1900,
    FRICTION: 3000,
    JUMP: 720,
    JUMP_CUT: 0.42,        // al soltar el salto, se recorta la velocidad
    COYOTE: 0.10,          // margen para saltar tras salir de una plataforma
    JUMP_BUFFER: 0.13,     // margen si pulsas justo antes de aterrizar
    MAX_JUMPS: 2,          // salto + doble salto
    STOMP: 470,            // rebote al pisar un enemigo
    INVULN: 1.3,

    START_LIVES: 3,
    BEST_KEY: 'brinca-best-v1',
  };

  var PAL = {
    player: '#ffd166',
    playerDark: '#e8892b',
    coin: '#ffd23f',
    coinDark: '#c98a12',
    enemy: '#ff5d73',
    enemyDark: '#b4243d',
    flyer: '#b78bff',
    flyerDark: '#6b3fd4',
    text: '#f3f7ff',
    shadow: 'rgba(0, 0, 0, 0.28)',
  };

  var util = {
    clamp: function (v, a, b) { return v < a ? a : (v > b ? b : v); },
    lerp: function (a, b, t) { return a + (b - a) * t; },
    approach: function (v, target, step) {
      if (v < target) return Math.min(v + step, target);
      return Math.max(v - step, target);
    },
    rand: function (a, b) { return a + Math.random() * (b - a); },
    rectsOverlap: function (a, b) {
      return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    },
    roundRect: function (ctx, x, y, w, h, r) {
      var rr = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.lineTo(x + w - rr, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
      ctx.lineTo(x + w, y + h - rr);
      ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
      ctx.lineTo(x + rr, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
      ctx.lineTo(x, y + rr);
      ctx.quadraticCurveTo(x, y, x + rr, y);
      ctx.closePath();
    },
  };

  G.CFG = CFG;
  G.PAL = PAL;
  G.util = util;
})(window.G = window.G || {});

/* Brinca · mundo
   Convierte el nivel de texto en una rejilla con colisiones y en listas de
   "spawns" inmutables (el Game crea los objetos vivos a partir de ellas). */

(function (G) {
  'use strict';

  var T = G.CFG.TILE;

  function World(def) {
    this.def = def;
    this.rows = def.rows.map(function (r) { return r; });
    this.cols = this.rows.reduce(function (m, r) { return Math.max(m, r.length); }, 0);
    this.rowCount = this.rows.length;
    this.rows = this.rows.map(function (r) { return r.padEnd ? r.padEnd(this.cols, '.') : r; }, this);
    this.w = this.cols * T;
    this.h = this.rowCount * T;

    this.grid = this.rows.map(function (r) { return r.split(''); });

    this.coinSpawns = [];
    this.enemySpawns = [];
    this.checkpointSpawns = [];
    this.spikeRects = [];
    this.goalSpawn = null;
    this.spawn = { x: T * 2, y: T * 2 };
    this.moverDefs = def.movers || [];

    this.parse();
  }

  World.prototype.parse = function () {
    for (var y = 0; y < this.rowCount; y++) {
      for (var x = 0; x < this.cols; x++) {
        var ch = this.grid[y][x];
        var px = x * T;
        var py = y * T;

        if (ch === 'P') {
          this.spawn = { x: px + 5, y: py + T - 30 };
          this.grid[y][x] = '.';
        } else if (ch === 'o') {
          this.coinSpawns.push({ x: px + T / 2, y: py + T / 2 });
          this.grid[y][x] = '.';
        } else if (ch === 'E') {
          this.enemySpawns.push({ type: 'walker', x: px + 3, y: py + T - 24 });
          this.grid[y][x] = '.';
        } else if (ch === 'F') {
          this.enemySpawns.push({ type: 'flyer', x: px + 3, y: py + 5 });
          this.grid[y][x] = '.';
        } else if (ch === 'C') {
          this.checkpointSpawns.push({ x: px + T / 2, y: py + T });
          this.grid[y][x] = '.';
        } else if (ch === 'G') {
          this.goalSpawn = { x: px, y: py };
          this.grid[y][x] = '.';
        } else if (ch === '^') {
          this.spikeRects.push({ x: px + 2, y: py + T - 14, w: T - 4, h: 14 });
        }
      }
    }
  };

  /* --- Consultas de colisión --- */

  World.prototype.solidAt = function (cx, cy) {
    if (cx < 0 || cx >= this.cols) return true;   // paredes en los bordes laterales
    if (cy < 0 || cy >= this.rowCount) return false;
    var ch = this.grid[cy][cx];
    return ch === '#' || ch === '=';
  };

  World.prototype.solidAtPx = function (px, py) {
    return this.solidAt(Math.floor(px / T), Math.floor(py / T));
  };

  /* --- Movimiento con resolución por ejes y pasos pequeños --- */

  World.prototype.moveX = function (body, dx) {
    body.hitWall = 0;
    if (!dx) return false;
    var steps = Math.max(1, Math.ceil(Math.abs(dx) / (T * 0.5)));
    var step = dx / steps;
    for (var i = 0; i < steps; i++) {
      body.x += step;
      if (this.resolveX(body, step)) return true;
    }
    return false;
  };

  World.prototype.resolveX = function (body, step) {
    var y0 = Math.floor(body.y / T);
    var y1 = Math.floor((body.y + body.h - 1) / T);
    if (step > 0) {
      var col = Math.floor((body.x + body.w - 1) / T);
      for (var ry = y0; ry <= y1; ry++) {
        if (this.solidAt(col, ry)) {
          body.x = col * T - body.w - 0.01;
          body.vx = 0;
          body.hitWall = 1;
          return true;
        }
      }
    } else {
      var colL = Math.floor(body.x / T);
      for (var ry2 = y0; ry2 <= y1; ry2++) {
        if (this.solidAt(colL, ry2)) {
          body.x = (colL + 1) * T + 0.01;
          body.vx = 0;
          body.hitWall = -1;
          return true;
        }
      }
    }
    return false;
  };

  World.prototype.moveY = function (body, dy) {
    if (!dy) return false;
    var steps = Math.max(1, Math.ceil(Math.abs(dy) / (T * 0.5)));
    var step = dy / steps;
    for (var i = 0; i < steps; i++) {
      body.y += step;
      if (this.resolveY(body, step)) return true;
    }
    return false;
  };

  World.prototype.resolveY = function (body, step) {
    var x0 = Math.floor(body.x / T);
    var x1 = Math.floor((body.x + body.w - 1) / T);
    if (step > 0) {
      var row = Math.floor((body.y + body.h - 1) / T);
      for (var cx = x0; cx <= x1; cx++) {
        if (this.solidAt(cx, row)) {
          body.y = row * T - body.h - 0.01;
          body.vy = 0;
          body.onGround = true;
          return true;
        }
      }
    } else {
      var rowT = Math.floor(body.y / T);
      for (var cx2 = x0; cx2 <= x1; cx2++) {
        if (this.solidAt(cx2, rowT)) {
          body.y = (rowT + 1) * T + 0.01;
          body.vy = 0;
          body.hitCeiling = true;
          return true;
        }
      }
    }
    return false;
  };

  G.World = World;
})(window.G = window.G || {});

/* Brinca · núcleo del juego
   Bucle principal, estados, cámara, partículas, dibujo y HUD. */

(function (G) {
  'use strict';

  var CFG = G.CFG;
  var PAL = G.PAL;
  var util = G.util;
  var T = CFG.TILE;

  function $(id) { return document.getElementById(id); }

  function fmtTime(t) {
    var m = Math.floor(t / 60);
    var s = Math.floor(t % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function loadBest() {
    try {
      var raw = localStorage.getItem(CFG.BEST_KEY);
      var obj = raw ? JSON.parse(raw) : null;
      return obj && typeof obj === 'object' ? obj : {};
    } catch (e) {
      return {};
    }
  }

  function saveBest(obj) {
    try { localStorage.setItem(CFG.BEST_KEY, JSON.stringify(obj)); } catch (e) { /* modo privado */ }
  }

  function setText(el, value) {
    if (el && el.textContent !== value) el.textContent = value;
  }

  /* ================================================================== */

  function Game(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');

    this.input = new G.Input(this);

    this.state = 'title';
    this.levelIndex = 0;
    this.lives = CFG.START_LIVES;
    this.score = 0;
    this.totalTime = 0;
    this.best = loadBest();
    this.time = 0;
    this.coinsGot = 0;
    this.coinsTotal = 0;
    this.lastLevelStats = null;

    this.cam = { x: 0, y: 0, shake: 0 };
    this.particles = [];

    this.dpr = 1;
    this.cssW = 960;
    this.cssH = 540;
    this.viewH = CFG.VIEW_H;
    this.viewW = CFG.VIEW_H * 16 / 9;
    this.last = 0;
    this.now = 0;

    this.loadLevel(0);
    this.bind();
    this.resize();
    this.setState('title');
    this.updateHUD();

    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  /* ------------------------------------------------------------------ */
  /* Arranque y UI                                                       */
  /* ------------------------------------------------------------------ */

  Game.prototype.bind = function () {
    var self = this;

    this.dom = {
      stage: $('stage'),
      overlay: $('overlay'),
      toast: $('toast'),
      levelName: $('levelName'),
      coinBox: $('coinBox'),
      lives: $('lives'),
      timeEl: $('time'),
      btnSound: $('btnSound'),
      btnPause: $('btnPause'),
      screens: {
        title: $('screenTitle'),
        pause: $('screenPause'),
        level: $('screenLevel'),
        over: $('screenOver'),
        win: $('screenWin')
      }
    };

    this.dom.btnPause.addEventListener('click', function () { self.togglePause(); });
    this.dom.btnSound.addEventListener('click', function () { self.toggleSound(); });

    this.dom.overlay.addEventListener('click', function (ev) {
      var btn = ev.target.closest ? ev.target.closest('[data-action]') : null;
      if (btn) self.action(btn.getAttribute('data-action'));
    });

    window.addEventListener('resize', function () { self.resize(); });
    window.addEventListener('orientationchange', function () {
      setTimeout(function () { self.resize(); }, 250);
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && self.state === 'playing') self.togglePause(true);
    });

    document.body.classList.toggle('touch', this.input.isTouch);
  };

  Game.prototype.action = function (name) {
    if (name === 'start' || name === 'newgame') this.startGame();
    else if (name === 'resume') this.togglePause(false);
    else if (name === 'retry') this.restartLevel();
    else if (name === 'next') this.nextLevel();
  };

  Game.prototype.confirm = function () {
    if (this.state === 'title' || this.state === 'gameOver' || this.state === 'victory') this.startGame();
    else if (this.state === 'levelComplete') this.nextLevel();
    else if (this.state === 'paused') this.togglePause(false);
  };

  Game.prototype.setState = function (state) {
    this.state = state;
    var map = {
      title: 'title',
      paused: 'pause',
      levelComplete: 'level',
      gameOver: 'over',
      victory: 'win'
    };
    var key = map[state] || null;
    for (var k in this.dom.screens) {
      this.dom.screens[k].hidden = (k !== key);
    }
    this.dom.overlay.hidden = !key;
    document.body.classList.toggle('playing', state === 'playing');

    if (state === 'levelComplete') this.fillLevelScreen();
    if (state === 'gameOver') setText($('overScore'), 'Puntos: ' + this.score);
    if (state === 'victory') {
      setText($('winScore'), 'Puntos totales: ' + this.score);
      setText($('winTime'), 'Tiempo total: ' + fmtTime(this.totalTime));
    }
  };

  Game.prototype.togglePause = function (force) {
    var want = typeof force === 'boolean' ? force : (this.state !== 'paused');
    if (want) {
      if (this.state === 'playing') this.setState('paused');
    } else if (this.state === 'paused') {
      this.input.consumeJump();
      this.setState('playing');
    }
  };

  Game.prototype.toggleSound = function () {
    G.SFX.setMuted(!G.SFX.isMuted());
    this.dom.btnSound.classList.toggle('off', G.SFX.isMuted());
    this.updateHUD();
  };

  /* ------------------------------------------------------------------ */
  /* Flujo de partida                                                    */
  /* ------------------------------------------------------------------ */

  Game.prototype.startGame = function () {
    G.SFX.unlock();
    this.input.consumeJump();
    this.lives = CFG.START_LIVES;
    this.score = 0;
    this.totalTime = 0;
    this.loadLevel(0);
    this.setState('playing');
    this.toast(this.def.tag + ' · ' + this.def.name);
  };

  Game.prototype.restartLevel = function () {
    if (this.state === 'title') { this.startGame(); return; }
    this.lives = Math.max(1, this.lives);
    this.loadLevel(this.levelIndex);
    this.setState('playing');
    this.toast('Nivel reiniciado');
  };

  Game.prototype.nextLevel = function () {
    if (this.levelIndex + 1 >= G.LEVELS.length) {
      this.setState('victory');
      return;
    }
    this.loadLevel(this.levelIndex + 1);
    this.setState('playing');
    this.toast(this.def.tag + ' · ' + this.def.name);
  };

  Game.prototype.loadLevel = function (index) {
    this.levelIndex = index;
    this.def = G.LEVELS[index];
    this.world = new G.World(this.def);

    this.enemies = this.world.enemySpawns.map(function (s) {
      return s.type === 'flyer' ? new G.Flyer(s.x, s.y) : new G.Walker(s.x, s.y);
    });
    this.coins = this.world.coinSpawns.map(function (s) { return new G.Coin(s.x, s.y); });
    this.movers = this.world.moverDefs.map(function (d) { return new G.Mover(d); });
    this.checkpoints = this.world.checkpointSpawns.map(function (c) {
      return { x: c.x, y: c.y, on: false };
    });
    this.goal = this.world.goalSpawn
      ? { x: this.world.goalSpawn.x + 4, y: this.world.goalSpawn.y + T - 64, w: 26, h: 64 }
      : null;

    this.coinsTotal = this.coins.length;
    this.coinsGot = 0;
    this.time = 0;
    this.particles.length = 0;
    this.cam.shake = 0;

    this.checkpoint = { x: this.world.spawn.x, y: this.world.spawn.y };
    this.player = new G.Player(this.checkpoint.x, this.checkpoint.y);

    this.cam.x = util.clamp(this.player.x + this.player.w / 2 - this.viewW / 2, 0,
      Math.max(0, this.world.w - this.viewW));
    this.cam.y = util.clamp(this.player.y + this.player.h / 2 - this.viewH / 2, 0,
      Math.max(0, this.world.h - this.viewH));
  };

  Game.prototype.completeLevel = function () {
    var t = this.time;
    var prev = this.best[this.levelIndex];
    var record = (typeof prev !== 'number') || t < prev;
    if (record) {
      this.best[this.levelIndex] = t;
      saveBest(this.best);
    }
    this.score += 400 + this.coinsGot * 10;
    this.totalTime += t;
    this.lastLevelStats = {
      time: t,
      coins: this.coinsGot,
      record: record,
      best: this.best[this.levelIndex]
    };
    G.SFX.win();
    this.setState('levelComplete');
  };

  Game.prototype.fillLevelScreen = function () {
    var s = this.lastLevelStats || { time: 0, coins: 0, record: false, best: 0 };
    setText($('lvName'), this.def.name);
    setText($('lvTime'), fmtTime(s.time));
    setText($('lvCoins'), s.coins + '/' + this.coinsTotal);
    setText($('lvScore'), String(this.score));
    setText($('lvBest'), fmtTime(s.best) + (s.record ? ' · ¡nuevo!' : ''));
    setText($('btnNext'),
      this.levelIndex + 1 >= G.LEVELS.length ? 'Ver el final' : 'Siguiente nivel');
  };

  /* ------------------------------------------------------------------ */
  /* Bucle                                                               */
  /* ------------------------------------------------------------------ */

  Game.prototype.loop = function (ts) {
    requestAnimationFrame(this.loop);

    if (!this.last) this.last = ts;
    var dt = (ts - this.last) / 1000;
    this.last = ts;
    if (!(dt > 0)) dt = 0;
    if (dt > CFG.MAX_DT) dt = CFG.MAX_DT;
    this.now = ts / 1000;

    this.update(dt);
    this.render();
  };

  Game.prototype.update = function (dt) {
    if (this.state === 'paused') return;

    if (this.state === 'playing') {
      this.time += dt;
      this.updateMovers(dt);
      this.updateCoins(dt);
      this.updateEnemies(dt);

      var p = this.player;
      if (p.dead) {
        p.deadT += dt;
        if (p.deadT > 0.85) this.afterDeath();
      } else {
        p.update(this, dt);
        this.checkHazards();
        this.checkEnemies();
        this.checkPickups();
        this.updateCamera(dt);
      }

      this.updateParticles(dt);
      if (this.cam.shake > 0) this.cam.shake = Math.max(0, this.cam.shake - dt * 36);
      this.updateHUD();
      return;
    }

    // Título y pantallas de resultado: el mundo sigue "vivo" de fondo.
    this.updateCoins(dt);
    this.updateParticles(dt);
  };

  Game.prototype.updateMovers = function (dt) {
    var p = this.player;
    for (var i = 0; i < this.movers.length; i++) {
      var m = this.movers[i];
      var px = m.x;
      var py = m.y;
      m.update(dt);
      if (p.dead) continue;

      var dx = m.x - px;
      var dy = m.y - py;
      if (!dx && !dy) continue;

      var feet = p.y + p.h;
      var overlapX = p.x + p.w > m.x + 3 && p.x < m.x + m.w - 3;
      if (overlapX && Math.abs(feet - m.y) < 12) {
        p.x += dx;
        p.y += dy;
      }
    }
  };

  Game.prototype.updateCoins = function (dt) {
    for (var i = 0; i < this.coins.length; i++) {
      if (!this.coins[i].taken) this.coins[i].update(dt);
    }
  };

  Game.prototype.updateEnemies = function (dt) {
    for (var i = 0; i < this.enemies.length; i++) {
      if (this.enemies[i].alive) this.enemies[i].update(this, dt);
    }
  };

  Game.prototype.updateCamera = function (dt) {
    var p = this.player;
    var tx = p.x + p.w / 2 - this.viewW / 2;
    var ty = p.y + p.h / 2 - this.viewH * 0.58;
    var kx = 1 - Math.exp(-9 * dt);
    var ky = 1 - Math.exp(-6 * dt);
    this.cam.x += (tx - this.cam.x) * kx;
    this.cam.y += (ty - this.cam.y) * ky;
    this.cam.x = util.clamp(this.cam.x, 0, Math.max(0, this.world.w - this.viewW));
    this.cam.y = util.clamp(this.cam.y, 0, Math.max(0, this.world.h - this.viewH));
  };

  /* ------------------------------------------------------------------ */
  /* Colisiones y reglas                                                 */
  /* ------------------------------------------------------------------ */

  Game.prototype.checkHazards = function () {
    var p = this.player;
    if (p.invuln > 0 || p.dead) return;

    var spikes = this.world.spikeRects;
    for (var i = 0; i < spikes.length; i++) {
      if (util.rectsOverlap(p, spikes[i])) { this.hitPlayer(false); return; }
    }

    if (p.y > this.world.h + 40) this.hitPlayer(true);
  };

  Game.prototype.checkEnemies = function () {
    var p = this.player;
    if (p.dead) return;

    for (var i = 0; i < this.enemies.length; i++) {
      var e = this.enemies[i];
      if (!e.alive || !util.rectsOverlap(p, e)) continue;

      var stomp = p.vy > 60 && (p.y + p.h) - e.y < 22;
      if (stomp) {
        e.alive = false;
        this.score += 120;
        p.vy = -CFG.STOMP;
        p.jumping = false;
        p.sx = 0.9;
        p.sy = 1.14;
        p.jumpsLeft = Math.max(p.jumpsLeft, 1);
        G.SFX.stomp();
        this.burst(e.x + e.w / 2, e.y + e.h / 2,
          e.type === 'flyer' ? PAL.flyer : PAL.enemy, 16);
      } else {
        this.hitPlayer(false);
        return;
      }
    }
  };

  Game.prototype.checkPickups = function () {
    var p = this.player;
    if (p.dead) return;

    var i, c;
    for (i = 0; i < this.coins.length; i++) {
      c = this.coins[i];
      if (c.taken) continue;
      if (util.rectsOverlap(p, { x: c.x - 11, y: c.y - 11, w: 22, h: 22 })) {
        c.taken = true;
        this.coinsGot++;
        this.score += 50;
        G.SFX.coin();
        this.puff(c.x, c.y, PAL.coin, 8);
      }
    }

    for (i = 0; i < this.checkpoints.length; i++) {
      c = this.checkpoints[i];
      if (c.on) continue;
      if (util.rectsOverlap(p, { x: c.x - 16, y: c.y - 54, w: 32, h: 54 })) {
        c.on = true;
        this.checkpoint = { x: c.x - 11, y: c.y - 30 };
        G.SFX.checkpoint();
        this.burst(c.x, c.y - 30, '#6cf3c9', 12);
        this.toast('Punto de control activado');
      }
    }

    if (this.goal && util.rectsOverlap(p, this.goal)) this.completeLevel();
  };

  Game.prototype.hitPlayer = function (fromPit) {
    if (this.state !== 'playing') return;
    var p = this.player;
    if (p.dead) return;
    if (!fromPit && p.invuln > 0) return;

    p.dead = true;
    p.deadT = 0;
    p.vx = 0;
    p.vy = 0;
    this.lives = Math.max(0, this.lives - 1);
    this.cam.shake = 18;
    G.SFX.hurt();
    this.burst(p.x + p.w / 2, Math.min(p.y + p.h / 2, this.world.h - 24), PAL.enemy, 22);
    this.updateHUD();
  };

  Game.prototype.afterDeath = function () {
    if (this.lives <= 0) {
      this.setState('gameOver');
      return;
    }
    this.respawn();
  };

  Game.prototype.respawn = function () {
    this.player.reset(this.checkpoint.x, this.checkpoint.y);
    this.player.invuln = 1.6;
    this.cam.shake = 0;

    var spawns = this.world.enemySpawns;
    this.enemies = spawns.map(function (s) {
      return s.type === 'flyer' ? new G.Flyer(s.x, s.y) : new G.Walker(s.x, s.y);
    });
  };

  /* ------------------------------------------------------------------ */
  /* Partículas                                                          */
  /* ------------------------------------------------------------------ */

  Game.prototype.puff = function (x, y, color, n) {
    for (var i = 0; i < n; i++) {
      this.particles.push({
        x: x + util.rand(-6, 6),
        y: y + util.rand(-4, 4),
        vx: util.rand(-70, 70),
        vy: util.rand(-90, 10),
        r: util.rand(2, 4.5),
        life: util.rand(0.25, 0.5),
        max: 0.5,
        g: 260,
        color: color
      });
    }
  };

  Game.prototype.burst = function (x, y, color, n) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * 6.283;
      var sp = util.rand(60, 260);
      this.particles.push({
        x: x,
        y: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        r: util.rand(2, 5),
        life: util.rand(0.3, 0.7),
        max: 0.7,
        g: 420,
        color: color
      });
    }
  };

  Game.prototype.updateParticles = function (dt) {
    var list = this.particles;
    for (var i = list.length - 1; i >= 0; i--) {
      var p = list[i];
      p.life -= dt;
      if (p.life <= 0) { list.splice(i, 1); continue; }
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.98;
    }
  };

  /* ------------------------------------------------------------------ */
  /* HUD                                                                 */
  /* ------------------------------------------------------------------ */

  Game.prototype.updateHUD = function () {
    var d = this.dom;
    var hearts = '♥'.repeat(this.lives) + '♡'.repeat(Math.max(0, CFG.START_LIVES - this.lives));
    setText(d.lives, hearts);
    setText(d.coinBox, '◍ ' + this.coinsGot + '/' + this.coinsTotal);
    setText(d.timeEl, fmtTime(this.time));
    setText(d.levelName, (this.def.tag || '') + ' · ' + this.def.name);
    d.btnSound.classList.toggle('off', G.SFX.isMuted());
  };

  Game.prototype.toast = function (msg) {
    var el = this.dom.toast;
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(function () {
      el.classList.remove('show');
      el.hidden = true;
    }, 2200);
  };

  /* ------------------------------------------------------------------ */
  /* Tamaño y cámara                                                     */
  /* ------------------------------------------------------------------ */

  Game.prototype.resize = function () {
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var portrait = vh >= vw;
    var touchH = (this.input.isTouch && portrait) ? 172 : 0;

    var availW = Math.max(260, vw - 24);
    var availH = Math.max(160, vh - 24 - touchH);

    var w = Math.min(availW, availH * 16 / 9, 1440);
    var h = w * 9 / 16;

    var dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.dpr = dpr;
    this.cssW = w;
    this.cssH = h;
    this.viewH = CFG.VIEW_H;
    this.viewW = this.viewH * (w / h);

    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = h + 'px';

    if (this.dom && this.dom.stage) {
      this.dom.stage.style.width = w + 'px';
      this.dom.stage.style.height = h + 'px';
    }

    document.body.classList.toggle('portrait', portrait);
    document.body.classList.toggle('landscape', !portrait);

    if (this.player) {
      this.cam.x = util.clamp(this.cam.x, 0, Math.max(0, this.world.w - this.viewW));
      this.cam.y = util.clamp(this.cam.y, 0, Math.max(0, this.world.h - this.viewH));
    }
  };

  /* ------------------------------------------------------------------ */
  /* Dibujo                                                              */
  /* ------------------------------------------------------------------ */

  Game.prototype.render = function () {
    var ctx = this.ctx;
    var cam = this.cam;
    var dpr = this.dpr;

    var shake = cam.shake;
    var sx = shake > 0 ? util.rand(-shake, shake) : 0;
    var sy = shake > 0 ? util.rand(-shake, shake) : 0;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, this.cssW, this.cssH);

    this.drawSky(ctx);

    var scale = this.cssH / this.viewH;
    ctx.setTransform(
      dpr * scale, 0, 0, dpr * scale,
      -(cam.x + sx) * dpr * scale,
      -(cam.y + sy) * dpr * scale
    );

    this.drawTiles(ctx);
    this.drawMovers(ctx);
    this.drawCheckpoints(ctx);
    this.drawGoal(ctx);
    this.drawCoins(ctx);
    this.drawEnemies(ctx);
    if (!this.player.dead) this.drawPlayer(ctx);
    this.drawParticles(ctx);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.drawVignette(ctx);
  };

  Game.prototype.drawSky = function (ctx) {
    var th = this.world.def.theme;
    var W = this.cssW;
    var H = this.cssH;

    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, th.skyTop);
    g.addColorStop(0.55, th.skyMid || th.skyBottom);
    g.addColorStop(1, th.skyBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    var sunX = W * 0.72 - this.cam.x * 0.02;
    var sunY = H * 0.42 - this.cam.y * 0.06;
    var halo = H * 0.6;
    var rg = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, halo);
    rg.addColorStop(0, th.glow);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(sunX - halo, sunY - halo, halo * 2, halo * 2);

    ctx.globalAlpha = 0.9;
    ctx.fillStyle = th.sun;
    ctx.beginPath();
    ctx.arc(sunX, sunY, H * 0.055, 0, 6.283);
    ctx.fill();
    ctx.globalAlpha = 1;

    if (th.lava) {
      var lg = ctx.createLinearGradient(0, H * 0.7, 0, H);
      lg.addColorStop(0, 'rgba(255,90,50,0)');
      lg.addColorStop(1, 'rgba(255,90,50,0.26)');
      ctx.fillStyle = lg;
      ctx.fillRect(0, H * 0.7, W, H * 0.3);
    }

    this.drawHills(ctx, th.hill3, H * 0.70, 16, 0.0035, 0.10);
    this.drawHills(ctx, th.hill2, H * 0.80, 20, 0.0055, 0.20);
    this.drawHills(ctx, th.hill1, H * 0.90, 24, 0.0075, 0.34);
  };

  Game.prototype.drawHills = function (ctx, color, baseY, amp, freq, parallax) {
    var W = this.cssW;
    var H = this.cssH;
    var offX = this.cam.x * parallax;
    var base = baseY - this.cam.y * parallax * 0.6;

    ctx.beginPath();
    ctx.moveTo(-20, H + 40);
    for (var x = -20; x <= W + 20; x += 16) {
      var y = base +
        Math.sin((x + offX) * freq) * amp +
        Math.sin((x + offX) * freq * 2.3 + 1.7) * amp * 0.42;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W + 20, H + 40);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };

  Game.prototype.drawTiles = function (ctx) {
    var W = this.world;
    var th = this.world.def.theme;
    var x0 = Math.max(0, Math.floor(this.cam.x / T) - 1);
    var x1 = Math.min(W.cols - 1, Math.floor((this.cam.x + this.viewW) / T) + 1);
    var y0 = Math.max(0, Math.floor(this.cam.y / T) - 1);
    var y1 = Math.min(W.rowCount - 1, Math.floor((this.cam.y + this.viewH) / T) + 1);

    for (var ry = y0; ry <= y1; ry++) {
      for (var rx = x0; rx <= x1; rx++) {
        var ch = W.grid[ry][rx];
        if (ch === '.') continue;
        var px = rx * T;
        var py = ry * T;

        if (ch === '#') {
          ctx.fillStyle = th.tile;
          ctx.fillRect(px, py, T, T);
          if (!W.solidAt(rx, ry - 1)) {
            ctx.fillStyle = th.tileTop;
            ctx.fillRect(px, py, T, 9);
            ctx.fillStyle = 'rgba(255,255,255,0.18)';
            ctx.fillRect(px, py, T, 2);
          }
          ctx.fillStyle = 'rgba(0,0,0,0.13)';
          ctx.fillRect(px, py + T - 3, T, 3);
          if ((rx * 7 + ry * 13) % 11 === 0) {
            ctx.fillStyle = 'rgba(255,255,255,0.05)';
            ctx.fillRect(px + 8, py + 14, 9, 5);
          }
        } else if (ch === '=') {
          util.roundRect(ctx, px + 1, py + 2, T - 2, T - 4, 7);
          ctx.fillStyle = th.plank;
          ctx.fill();
          ctx.fillStyle = th.plankTop;
          util.roundRect(ctx, px + 1, py + 2, T - 2, 8, 6);
          ctx.fill();
          ctx.fillStyle = 'rgba(0,0,0,0.22)';
          ctx.beginPath();
          ctx.arc(px + 7, py + 17, 1.6, 0, 6.283);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(px + T - 7, py + 17, 1.6, 0, 6.283);
          ctx.fill();
        } else if (ch === '^') {
          ctx.fillStyle = th.spike;
          for (var i = 0; i < 3; i++) {
            var bx = px + 3 + i * 9;
            ctx.beginPath();
            ctx.moveTo(bx, py + T - 1);
            ctx.lineTo(bx + 4.5, py + 5);
            ctx.lineTo(bx + 9, py + T - 1);
            ctx.closePath();
            ctx.fill();
          }
          ctx.fillStyle = 'rgba(0,0,0,0.2)';
          ctx.fillRect(px, py + T - 3, T, 3);
        }
      }
    }
  };

  Game.prototype.drawMovers = function (ctx) {
    var th = this.world.def.theme;
    for (var i = 0; i < this.movers.length; i++) {
      var m = this.movers[i];
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.35)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 4;
      util.roundRect(ctx, m.x, m.y, m.w, m.h, 7);
      ctx.fillStyle = th.plank;
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = th.plankTop;
      util.roundRect(ctx, m.x, m.y, m.w, 5, 3);
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath();
      ctx.arc(m.x + 7, m.y + 9, 2, 0, 6.283);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(m.x + m.w - 7, m.y + 9, 2, 0, 6.283);
      ctx.fill();
    }
  };

  Game.prototype.drawCoins = function (ctx) {
    for (var i = 0; i < this.coins.length; i++) {
      var c = this.coins[i];
      if (c.taken) continue;

      var bob = Math.sin(c.phase) * 3;
      var wob = Math.abs(Math.cos(c.phase * 1.3));

      ctx.save();
      ctx.translate(c.x, c.y + bob);
      ctx.scale(0.55 + 0.45 * wob, 1);

      ctx.shadowColor = 'rgba(255,210,63,0.55)';
      ctx.shadowBlur = 12;
      ctx.fillStyle = PAL.coin;
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, 6.283);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath();
      ctx.arc(-2, -2.6, 3.2, 0, 6.283);
      ctx.fill();

      ctx.strokeStyle = PAL.coinDark;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, 6.283);
      ctx.stroke();
      ctx.restore();
    }
  };

  Game.prototype.drawCheckpoints = function (ctx) {
    for (var i = 0; i < this.checkpoints.length; i++) {
      var c = this.checkpoints[i];
      var col = c.on ? '#6cf3c9' : 'rgba(255,255,255,0.4)';

      ctx.fillStyle = col;
      ctx.fillRect(c.x - 1.5, c.y - 46, 3, 46);

      var wave = Math.sin(this.now * 5 + i) * 3;
      ctx.beginPath();
      ctx.moveTo(c.x + 1.5, c.y - 46);
      ctx.lineTo(c.x + 20 + wave, c.y - 40);
      ctx.lineTo(c.x + 1.5, c.y - 32);
      ctx.closePath();
      ctx.fill();
    }
  };

  Game.prototype.drawGoal = function (ctx) {
    var g = this.goal;
    if (!g) return;
    var th = this.world.def.theme;
    var bottom = g.y + g.h;
    var wave = Math.sin(this.now * 4) * 4;

    ctx.save();
    ctx.shadowColor = 'rgba(255,209,102,0.5)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#eef3ff';
    ctx.fillRect(g.x + 2, g.y, 3, g.h);
    ctx.restore();

    ctx.fillStyle = PAL.coin;
    ctx.beginPath();
    ctx.moveTo(g.x + 5, g.y + 2);
    ctx.lineTo(g.x + 34 + wave, g.y + 10);
    ctx.lineTo(g.x + 5, g.y + 20);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(g.x, bottom - 3, 30, 3);

    ctx.globalAlpha = 0.12;
    ctx.fillStyle = th.sun;
    ctx.beginPath();
    ctx.arc(g.x + 4, g.y + 12, 26 + Math.sin(this.now * 3) * 3, 0, 6.283);
    ctx.fill();
    ctx.globalAlpha = 1;
  };

  Game.prototype.drawEnemies = function (ctx) {
    for (var i = 0; i < this.enemies.length; i++) {
      var e = this.enemies[i];
      if (!e.alive) continue;

      if (e.type === 'flyer') {
        var flap = Math.sin(this.now * 14 + e.baseX) * 0.5 + 0.5;
        ctx.save();
        ctx.translate(e.x + e.w / 2, e.y + e.h / 2);

        ctx.fillStyle = 'rgba(183,139,255,0.45)';
        ctx.beginPath();
        ctx.ellipse(-e.w / 2 - 2, 0, 8, 4 + flap * 5, -0.45, 0, 6.283);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(e.w / 2 + 2, 0, 8, 4 + flap * 5, 0.45, 0, 6.283);
        ctx.fill();

        var g2 = ctx.createLinearGradient(0, -e.h / 2, 0, e.h / 2);
        g2.addColorStop(0, PAL.flyer);
        g2.addColorStop(1, PAL.flyerDark);
        util.roundRect(ctx, -e.w / 2, -e.h / 2, e.w, e.h, 10);
        ctx.fillStyle = g2;
        ctx.fill();

        ctx.fillStyle = '#1a0b2e';
        ctx.beginPath();
        ctx.arc(-5, -2, 2.8, 0, 6.283);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(5, -2, 2.8, 0, 6.283);
        ctx.fill();
        ctx.restore();
      } else {
        var wob = 1 + Math.sin(e.anim) * 0.07;
        ctx.save();
        ctx.translate(e.x + e.w / 2, e.y + e.h);

        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.beginPath();
        ctx.ellipse(0, 1, 12, 3.5, 0, 0, 6.283);
        ctx.fill();

        ctx.scale(1 / wob, wob);

        var g3 = ctx.createLinearGradient(0, -e.h, 0, 0);
        g3.addColorStop(0, PAL.enemy);
        g3.addColorStop(1, PAL.enemyDark);
        util.roundRect(ctx, -e.w / 2, -e.h, e.w, e.h, 9);
        ctx.fillStyle = g3;
        ctx.fill();

        var pupil = e.dir * 1.6;
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(-6, -13, 4.2, 0, 6.283);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(6, -13, 4.2, 0, 6.283);
        ctx.fill();

        ctx.fillStyle = '#2a0710';
        ctx.beginPath();
        ctx.arc(-6 + pupil, -13, 2.1, 0, 6.283);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(6 + pupil, -13, 2.1, 0, 6.283);
        ctx.fill();

        ctx.fillStyle = PAL.enemyDark;
        var swing = Math.sin(e.anim) * 2;
        ctx.fillRect(-8 + swing, -3, 6, 3);
        ctx.fillRect(2 - swing, -3, 6, 3);

        ctx.restore();
      }
    }
  };

  Game.prototype.drawPlayer = function (ctx) {
    var p = this.player;
    if (p.invuln > 0 && Math.floor(p.invuln * 16) % 2 === 0) return;

    var cx = p.x + p.w / 2;
    var by = p.y + p.h;

    ctx.save();
    ctx.translate(cx, by);
    ctx.scale(p.sx, p.sy);

    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 12, 4, 0, 0, 6.283);
    ctx.fill();

    var swing = Math.sin(p.anim * 9) * (p.onGround ? 4 : 2);
    ctx.fillStyle = PAL.playerDark;
    util.roundRect(ctx, -8 + swing, -9, 6, 9, 2);
    ctx.fill();
    util.roundRect(ctx, 2 - swing, -9, 6, 9, 2);
    ctx.fill();

    var g = ctx.createLinearGradient(0, -30, 0, -4);
    g.addColorStop(0, '#fff0b8');
    g.addColorStop(0.45, PAL.player);
    g.addColorStop(1, PAL.playerDark);
    util.roundRect(ctx, -11, -30, 22, 26, 9);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(90,40,0,0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.strokeStyle = PAL.playerDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(2, -29);
    ctx.quadraticCurveTo(6, -36, 9, -34);
    ctx.stroke();
    ctx.fillStyle = '#ff9f43';
    ctx.beginPath();
    ctx.arc(9, -34, 2.6, 0, 6.283);
    ctx.fill();

    var ex = p.face * 1.5;
    ctx.fillStyle = '#20140a';
    ctx.beginPath();
    ctx.ellipse(-5 + ex, -20, 3, 3.6, 0, 0, 6.283);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(4 + ex, -20, 3, 3.6, 0, 0, 6.283);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(-6 + ex, -21.4, 1.1, 0, 6.283);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(3 + ex, -21.4, 1.1, 0, 6.283);
    ctx.fill();

    ctx.restore();
  };

  Game.prototype.drawParticles = function (ctx) {
    for (var i = 0; i < this.particles.length; i++) {
      var p = this.particles[i];
      var a = Math.max(0, p.life / p.max);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (0.5 + a * 0.6), 0, 6.283);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  Game.prototype.drawVignette = function (ctx) {
    var W = this.cssW;
    var H = this.cssH;
    var g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.34)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  };

  G.Game = Game;
})(window.G = window.G || {});

/* Brinca · entidades
   Jugador, enemigos, monedas y plataformas móviles. */

(function (G) {
  'use strict';

  var CFG = G.CFG;
  var util = G.util;
  var T = CFG.TILE;

  /* ------------------------------------------------------------------ */
  /* Jugador                                                             */
  /* ------------------------------------------------------------------ */

  function Player(x, y) {
    this.w = 22;
    this.h = 30;
    this.reset(x, y);
  }

  Player.prototype.reset = function (x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;
    this.coyote = 0;
    this.jumpBuf = 0;
    this.jumpsLeft = CFG.MAX_JUMPS;
    this.jumping = false;
    this.face = 1;
    this.anim = 0;
    this.sx = 1;
    this.sy = 1;
    this.invuln = 0;
    this.dead = false;
    this.deadT = 0;
  };

  Player.prototype.jump = function (game, power, fromGround) {
    this.vy = -power;
    this.onGround = false;
    this.coyote = 0;
    this.jumpBuf = 0;
    this.jumping = true;
    this.jumpsLeft = fromGround ? CFG.MAX_JUMPS - 1 : Math.max(0, this.jumpsLeft - 1);
    this.sy = 1.16;
    this.sx = 0.88;
    game.puff(this.x + this.w / 2, this.y + this.h, fromGround ? '#fff0b8' : '#a5ecff', fromGround ? 6 : 9);
    if (fromGround) G.SFX.jump(); else G.SFX.doubleJump();
  };

  Player.prototype.update = function (game, dt) {
    var W = game.world;
    var inp = game.input;

    if (this.invuln > 0) this.invuln = Math.max(0, this.invuln - dt);

    this.anim += dt * (this.onGround ? Math.max(2, Math.abs(this.vx) / 34) : 5);
    this.sx += (1 - this.sx) * Math.min(1, dt * 14);
    this.sy += (1 - this.sy) * Math.min(1, dt * 14);

    // Movimiento horizontal con aceleración
    var ax = inp.axis();
    if (ax !== 0) {
      var accel = this.onGround ? CFG.ACCEL : CFG.AIR_ACCEL;
      this.vx = util.approach(this.vx, ax * CFG.RUN, accel * dt);
      this.face = ax > 0 ? 1 : -1;
    } else {
      var dec = this.onGround ? CFG.FRICTION : CFG.AIR_ACCEL * 0.4;
      this.vx = util.approach(this.vx, 0, dec * dt);
    }

    // Coyote time y saltos disponibles
    if (this.onGround) {
      this.coyote = CFG.COYOTE;
      this.jumpsLeft = CFG.MAX_JUMPS;
    } else if (this.coyote > 0) {
      this.coyote = Math.max(0, this.coyote - dt);
    }

    if (inp.consumeJump()) this.jumpBuf = CFG.JUMP_BUFFER;
    else if (this.jumpBuf > 0) this.jumpBuf = Math.max(0, this.jumpBuf - dt);

    if (this.jumpBuf > 0) {
      if (this.coyote > 0) this.jump(game, CFG.JUMP, true);
      else if (this.jumpsLeft > 0) this.jump(game, CFG.JUMP * 0.94, false);
    }

    // Salto de altura variable
    if (this.jumping && this.vy < 0 && !inp.jumpHeld()) {
      this.vy *= CFG.JUMP_CUT;
      this.jumping = false;
    }
    if (this.vy >= 0) this.jumping = false;

    this.vy = Math.min(this.vy + CFG.GRAVITY * dt, CFG.MAX_FALL);

    var wasGround = this.onGround;
    var fallV = this.vy;
    this.onGround = false;

    W.moveX(this, this.vx * dt);

    var prevBottom = this.y + this.h;
    W.moveY(this, this.vy * dt);

    // Aterrizaje sobre plataformas móviles
    if (fallV >= 0 && game.movers.length) {
      for (var i = 0; i < game.movers.length; i++) {
        var m = game.movers[i];
        if (this.x + this.w <= m.x + 2 || this.x >= m.x + m.w - 2) continue;
        var bottom = this.y + this.h;
        if (prevBottom <= m.y + 8 && bottom >= m.y) {
          this.y = m.y - this.h;
          this.vy = 0;
          this.onGround = true;
          break;
        }
      }
    }

    if (this.onGround) {
      this.coyote = CFG.COYOTE;
      this.jumpsLeft = CFG.MAX_JUMPS;
      if (!wasGround && fallV > 280) {
        this.sy = 0.8;
        this.sx = 1.16;
        game.puff(this.x + this.w / 2, this.y + this.h, '#ffffff', 4);
        G.SFX.land();
      }
    }
  };

  /* ------------------------------------------------------------------ */
  /* Enemigo caminante                                                   */
  /* ------------------------------------------------------------------ */

  function Walker(x, y) {
    this.x = x;
    this.y = y;
    this.w = 26;
    this.h = 24;
    this.vx = 0;
    this.vy = 0;
    this.dir = -1;
    this.speed = 54;
    this.onGround = false;
    this.alive = true;
    this.anim = Math.random() * 6;
    this.type = 'walker';
  }

  Walker.prototype.update = function (game, dt) {
    var W = game.world;
    this.anim += dt * 9;

    this.vy = Math.min(this.vy + 1900 * dt, 900);
    this.vx = this.dir * this.speed;

    W.moveX(this, this.vx * dt);
    if (this.hitWall) this.dir *= -1;

    this.onGround = false;
    W.moveY(this, this.vy * dt);

    // Si no hay suelo delante, da la vuelta (no se cae por los bordes)
    if (this.onGround) {
      var aheadX = this.dir > 0 ? this.x + this.w + 3 : this.x - 3;
      if (!W.solidAtPx(aheadX, this.y + this.h + 4)) this.dir *= -1;
    }

    if (this.y > W.h + 200) this.alive = false;
  };

  /* ------------------------------------------------------------------ */
  /* Enemigo volador                                                     */
  /* ------------------------------------------------------------------ */

  function Flyer(x, y) {
    this.baseX = x;
    this.baseY = y;
    this.x = x;
    this.y = y;
    this.w = 26;
    this.h = 22;
    this.t = Math.random() * 6.283;
    this.range = 46;
    this.speed = 1.7;
    this.alive = true;
    this.vx = 0;
    this.vy = 0;
    this.type = 'flyer';
  }

  Flyer.prototype.update = function (game, dt) {
    this.t += dt * this.speed;
    var nx = this.baseX + Math.sin(this.t) * this.range;
    var ny = this.baseY + Math.sin(this.t * 1.7 + 1) * 20;
    this.vx = (nx - this.x) / Math.max(dt, 0.0001);
    this.vy = (ny - this.y) / Math.max(dt, 0.0001);
    this.x = nx;
    this.y = ny;
  };

  /* ------------------------------------------------------------------ */
  /* Moneda                                                              */
  /* ------------------------------------------------------------------ */

  function Coin(x, y) {
    this.x = x;
    this.y = y;
    this.taken = false;
    this.phase = Math.random() * 6.283;
  }

  Coin.prototype.update = function (dt) {
    this.phase += dt * 3.2;
  };

  /* ------------------------------------------------------------------ */
  /* Plataforma móvil                                                    */
  /* ------------------------------------------------------------------ */

  function Mover(def) {
    this.ox = def.x * T;
    this.oy = def.y * T;
    this.x = this.ox;
    this.y = this.oy;
    this.w = (def.w || 3) * T;
    this.h = 14;
    this.axis = def.axis || 'x';
    this.dist = (def.dist || 2) * T;
    this.speed = def.speed || 1;
    this.phase = def.phase || 0;
    this.t = 0;
  }

  Mover.prototype.update = function (dt) {
    this.t += dt;
    var off = Math.sin(this.t * this.speed + this.phase) * this.dist;
    this.x = this.ox + (this.axis === 'x' ? off : 0);
    this.y = this.oy + (this.axis === 'y' ? off : 0);
  };

  G.Player = Player;
  G.Walker = Walker;
  G.Flyer = Flyer;
  G.Coin = Coin;
  G.Mover = Mover;
})(window.G = window.G || {});

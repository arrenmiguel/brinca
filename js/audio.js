/* Brinca · audio
   Sonidos sintetizados con Web Audio: no hay ni un archivo de sonido. */

(function (G) {
  'use strict';

  var actx = null;
  var master = null;
  var muted = false;

  function ensure() {
    if (!actx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      actx = new AC();
      master = actx.createGain();
      master.gain.value = 0.16;
      master.connect(actx.destination);
    }
    if (actx.state === 'suspended' && actx.resume) actx.resume();
    return actx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    var c = ensure();
    if (!c || muted) return;
    var now = c.currentTime;
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(vol || 0.4, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  var arpeggio = [523, 659, 784, 1046];

  G.SFX = {
    unlock: function () { ensure(); },
    isMuted: function () { return muted; },
    setMuted: function (v) { muted = !!v; },

    jump: function () { tone(400, 0.13, 'square', 0.35, 720); },
    doubleJump: function () { tone(600, 0.15, 'triangle', 0.32, 1020); },
    land: function () { tone(150, 0.06, 'sine', 0.16); },
    coin: function () {
      tone(960, 0.06, 'triangle', 0.3, 1420);
      tone(1440, 0.09, 'triangle', 0.14);
    },
    stomp: function () { tone(320, 0.11, 'sawtooth', 0.28, 110); },
    hurt: function () {
      tone(230, 0.34, 'sawtooth', 0.32, 70);
      tone(140, 0.34, 'square', 0.16, 60);
    },
    checkpoint: function () { tone(700, 0.09, 'triangle', 0.26, 1080); },
    win: function () {
      arpeggio.forEach(function (f, i) {
        setTimeout(function () { tone(f, 0.18, 'triangle', 0.3); }, i * 110);
      });
    }
  };
})(window.G = window.G || {});

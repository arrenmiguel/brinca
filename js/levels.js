/* Brinca · niveles
   Cada nivel es una rejilla de texto. Leyenda:
     .  vacío            #  tierra sólida      =  plataforma sólida
     ^  pinchos          o  moneda             P  inicio del jugador
     E  enemigo caminante F  enemigo volador    C  punto de control
     G  meta (bandera)
   Las filas se construyen con d()/h() para no depender de contar a mano. */

(function (G) {
  'use strict';

  var d = function (n) { return '.'.repeat(n); };
  var h = function (n) { return '#'.repeat(n); };

  var LEVELS = [
    {
      name: 'Colinas de Cobre',
      tag: 'Nivel 1',
      theme: {
        skyTop: '#241243',
        skyMid: '#7a3566',
        skyBottom: '#f08a5d',
        sun: '#ffd9a0',
        glow: 'rgba(255, 180, 120, 0.32)',
        hill1: '#3a2049',
        hill2: '#291635',
        hill3: '#1a0f24',
        tile: '#8a5334',
        tileTop: '#d08a4e',
        plank: '#b06a3a',
        plankTop: '#e8ab72',
        spike: '#f6e7d6',
        lava: false
      },
      movers: [
        { x: 50.5, y: 12, w: 3, axis: 'y', dist: 2, speed: 0.9, phase: 0 }
      ],
      rows: [
        d(60), d(60), d(60), d(60), d(60), d(60), d(60), d(60), d(60),
        d(60),
        d(11) + 'oo' + d(12) + 'oo' + d(33),
        d(42) + 'ooo' + d(15),
        d(10) + '====' + d(10) + '====' + d(13) + '=====' + d(14),
        d(16) + 'F' + d(1) + 'ooo' + d(13) + 'ooo' + d(11) + 'F' + d(1) + 'ooo' + d(7),
        d(7) + 'ooo' + d(50),
        d(3) + 'P' + d(4) + 'E' + d(18) + '^^' + d(1) + 'E' + d(1) + 'C' + d(23) + 'G' + d(3),
        h(18) + d(3) + h(13) + d(3) + h(13) + d(3) + h(7),
        h(18) + d(3) + h(13) + d(3) + h(13) + d(3) + h(7)
      ]
    },

    {
      name: 'Bosque de Cristal',
      tag: 'Nivel 2',
      theme: {
        skyTop: '#04121f',
        skyMid: '#0b3a4a',
        skyBottom: '#1f7a7a',
        sun: '#bdf7f2',
        glow: 'rgba(120, 255, 240, 0.24)',
        hill1: '#0c3a44',
        hill2: '#082a33',
        hill3: '#041c24',
        tile: '#2a6d78',
        tileTop: '#63d8c8',
        plank: '#3d8fa0',
        plankTop: '#8ff0e2',
        spike: '#e6ffff',
        lava: false
      },
      movers: [
        { x: 28, y: 11, w: 3, axis: 'y', dist: 2.4, speed: 1, phase: 0.6 }
      ],
      rows: [
        d(60), d(60), d(60), d(60), d(60), d(60), d(60), d(60),
        d(60),
        d(51) + 'oo' + d(7),
        d(24) + '===' + d(23) + '====' + d(6),
        d(11) + '===' + d(24) + '===' + d(19),
        d(7) + 'oo' + d(11) + '====' + d(11) + 'oo' + d(23),
        d(6) + '====' + d(24) + '====' + d(4) + 'F' + d(7) + 'F' + d(9),
        d(15) + 'oo' + d(12) + 'oo' + d(14) + 'oo' + d(13),
        d(3) + 'P' + d(4) + 'E' + d(1) + '^^' + d(7) + 'E' + d(11) + 'C' + d(10) + '^' + d(4) + 'E' + d(9) + 'G' + d(2),
        h(14) + d(3) + h(11) + d(3) + h(13) + d(3) + h(13),
        h(14) + d(3) + h(11) + d(3) + h(13) + d(3) + h(13)
      ]
    },

    {
      name: 'Fortaleza Ígnea',
      tag: 'Nivel 3',
      theme: {
        skyTop: '#160408',
        skyMid: '#4a0f14',
        skyBottom: '#a02a1f',
        sun: '#ffb38a',
        glow: 'rgba(255, 120, 80, 0.3)',
        hill1: '#2b0b10',
        hill2: '#1e070b',
        hill3: '#120407',
        tile: '#4a3038',
        tileTop: '#a2505f',
        plank: '#6b3a44',
        plankTop: '#c97785',
        spike: '#ffb08a',
        lava: true
      },
      movers: [
        { x: 22, y: 13, w: 3, axis: 'x', dist: 2.5, speed: 1.3, phase: 0 },
        { x: 36, y: 12, w: 3, axis: 'y', dist: 2.2, speed: 1, phase: 1.2 },
        { x: 50.5, y: 13, w: 3, axis: 'x', dist: 2, speed: 1.2, phase: 2.4 }
      ],
      rows: [
        d(60), d(60), d(60), d(60), d(60), d(60), d(60), d(60), d(60),
        d(19) + 'oo' + d(26) + 'oo' + d(11),
        d(18) + '====' + d(24) + '====' + d(10),
        d(7) + 'o' + d(22) + '====' + d(7) + 'o' + d(18),
        d(6) + '===' + d(31) + '===' + d(17),
        d(20) + 'F' + d(25) + 'F' + d(13),
        d(23) + 'oo' + d(26) + 'oo' + d(7),
        d(2) + 'P' + d(3) + 'E' + d(9) + '^^' + d(9) + 'C' + d(3) + 'E' + d(14) + 'E' + d(10) + 'G' + d(2),
        h(10) + d(3) + h(9) + d(4) + h(10) + d(3) + h(11) + d(4) + h(6),
        h(10) + d(3) + h(9) + d(4) + h(10) + d(3) + h(11) + d(4) + h(6)
      ]
    }
  ];

  G.LEVELS = LEVELS;
})(window.G = window.G || {});

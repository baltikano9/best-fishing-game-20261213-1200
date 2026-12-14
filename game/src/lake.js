/* lake.js - the shape of the lake: coordinates, lake-bed profile, the three fishing spots,
   time-of-day palettes and where the sun and moon sit. No drawing here. */
(function (MC) {
  'use strict';
  var U = MC.U;
  var L = MC.Lake = {};

  L.W = 1280;
  L.H = 720;
  L.WATER_Y = 440;                        /* surface line (cut-away side view) */
  L.DECK_Y = 420;                         /* dock planks top */
  L.DOCK_END = 262;
  L.ROD_BASE = { x: 214, y: 386 };        /* hands on the rod grip */
  L.REST_TIP = { x: 344, y: 293 };        /* rod tip when idle, used as cast origin */
  L.LAND = { x: 372, y: 468 };            /* where a beaten fish surfaces, just below the rod tip */

  L.ZONES = [
    { id: 'open', name: 'Open Water', x0: 300, x1: 640, hint: 'Perch, bass, trout' },
    { id: 'deep', name: 'Deep Hole', x0: 640, x1: 900, hint: 'Catfish, eel, trout' },
    { id: 'reeds', name: 'Reeds', x0: 900, x1: 1270, hint: 'Perch, bass, koi' }
  ];
  L.ZONE_BY_ID = {};
  L.ZONES.forEach(function (z) { L.ZONE_BY_ID[z.id] = z; });

  L.zoneAt = function (x) {
    if (x < L.ZONES[1].x0) return L.ZONES[0];
    if (x < L.ZONES[2].x0) return L.ZONES[1];
    return L.ZONES[2];
  };

  /* lake bed, cosine-interpolated between control points */
  var FP = [[0, 520], [300, 545], [460, 592], [640, 652], [770, 692], [890, 640], [990, 588], [1110, 566], [1280, 560]];
  L.floorY = function (x) {
    var i, a, b, t;
    x = U.clamp(x, 0, 1280);
    for (i = 0; i < FP.length - 1; i++) {
      if (x <= FP[i + 1][0]) {
        a = FP[i]; b = FP[i + 1];
        t = (x - a[0]) / (b[0] - a[0]);
        t = (1 - Math.cos(t * Math.PI)) / 2;
        return a[1] + (b[1] - a[1]) * t;
      }
    }
    return FP[FP.length - 1][1];
  };

  /* cast power (0..1) to landing x for a rod that reaches maxX */
  L.castX = function (power, maxX) { return 330 + (maxX - 330) * power; };
  L.powerForX = function (x, maxX) { return (x - 330) / (maxX - 330); };

  /* ---- time of day ---- */
  L.PHASES = ['Dawn', 'Midday', 'Dusk', 'Night'];
  L.phaseOf = function (castIdx, castsMax) {
    return U.clamp(Math.floor(castIdx * 4 / castsMax), 0, 3);
  };
  L.todFor = function (castsUsed, castsMax) { return castsUsed / castsMax * 3; };
  L.clock = function (tod) {
    var hours = 5.5 + U.clamp(tod, 0, 3) / 3 * 17;
    var h = Math.floor(hours), m = Math.floor((hours - h) * 60 / 5) * 5;
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  };
  var KEYS = [
    { skyTop: '#6c8fd6', skyMid: '#f0a9c4', skyLow: '#ffd9a2', glow: '#fff0bf', cloud: '#ffe3dc', hillFar: '#b5a2cf', hillMid: '#86a7ab', hillNear: '#4d8a6c', mist: '#ffe9d2', waterTop: '#9bd3dc', waterDeep: '#1f5e7e', floor: '#9a8762', floorDark: '#5c4f3a', star: 0, dark: 0 },
    { skyTop: '#2f86dc', skyMid: '#80c4f2', skyLow: '#d3eefb', glow: '#fffbe6', cloud: '#ffffff', hillFar: '#8fb2d2', hillMid: '#6aa87e', hillNear: '#3b7d4c', mist: '#e6f6ff', waterTop: '#62c6dc', waterDeep: '#0d5d86', floor: '#b09a6b', floorDark: '#6a5a3d', star: 0, dark: 0 },
    { skyTop: '#46448a', skyMid: '#d95f86', skyLow: '#ffa45e', glow: '#ffc77d', cloud: '#ffb4a0', hillFar: '#775a92', hillMid: '#4f5b7e', hillNear: '#2e4a55', mist: '#ffbf9a', waterTop: '#c27a9e', waterDeep: '#1e2c5e', floor: '#7a6858', floorDark: '#3d3340', star: 0.12, dark: 0.08 },
    { skyTop: '#060c27', skyMid: '#13204f', skyLow: '#2c3d7c', glow: '#dfe6ff', cloud: '#3a4a85', hillFar: '#222f63', hillMid: '#18234f', hillNear: '#0e1a3a', mist: '#3a4c88', waterTop: '#2a5a96', waterDeep: '#060b26', floor: '#38405a', floorDark: '#15172b', star: 1, dark: 0.1 }
  ];
  var COLOR_FIELDS = ['skyTop', 'skyMid', 'skyLow', 'glow', 'cloud', 'hillFar', 'hillMid', 'hillNear', 'mist', 'waterTop', 'waterDeep', 'floor', 'floorDark'];
  KEYS.forEach(function (k) {
    COLOR_FIELDS.forEach(function (f) { k[f] = U.hexToRgb(k[f]); });
  });

  /* Blend the four keyframes into a palette for tod in [0,3]. */
  L.palette = function (tod) {
    tod = U.clamp(tod, 0, 3);
    var i = Math.min(2, Math.floor(tod));
    var f = U.smooth(tod - i);
    var a = KEYS[i], b = KEYS[i + 1], p = { tod: tod }, j;
    for (j = 0; j < COLOR_FIELDS.length; j++) p[COLOR_FIELDS[j]] = U.mix(a[COLOR_FIELDS[j]], b[COLOR_FIELDS[j]], f);
    p.star = U.lerp(a.star, b.star, f);
    p.dark = U.lerp(a.dark, b.dark, f);
    /* daylight 0..1 for light shafts and glitter */
    p.day = U.clamp(1 - p.star * 0.85 - p.dark * 2.2, 0, 1);
    return p;
  };

  /* Sun climbs left to right and sets into the hills; the moon takes over after dusk. */
  L.sunPos = function (tod) {
    var u = (tod + 0.12) / 2.45;
    var x = U.lerp(380, 1090, u);
    var y = 372 - Math.sin(Math.PI * U.clamp(u, 0, 1)) * 270;
    var a = 1 - U.smooth((tod - 1.9) / 0.5);
    return { x: x, y: y, a: a };
  };
  L.moonPos = function (tod) {
    var u = U.clamp((tod - 1.9) / 1.1, 0, 1);
    return { x: U.lerp(1130, 880, u), y: U.lerp(330, 130, U.smooth(u)), a: U.smooth((tod - 1.95) / 0.5) };
  };
})(window.MC = window.MC || {});

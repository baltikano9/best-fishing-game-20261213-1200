/* fish-species.js - the six species: data tables (where / when they bite, how hard they pull)
   and the vector art that draws each one as a distinct silhouette or full-colour fish. */
(function (MC) {
  'use strict';
  var U = MC.U;
  var Sp = MC.Species = {};

  /* zones: relative appetite per spot. phase: dawn, midday, dusk, night. rare: how much a better lure helps. */
  var LIST = [
    {
      id: 'perch', name: 'Striped Perch', len: 82, minW: 0.2, maxW: 1.2, price: 32, power: 0.55, rare: 0, leap: false,
      zones: { open: 0.9, deep: 0.15, reeds: 1.0 }, phase: [1.0, 0.85, 0.9, 0.3], depth: [0.15, 0.5],
      note: 'Barred and bold. Loves the reed edges.',
      H: 0.19, a: 0.8, b: 0.65, top: 1, bot: 0.9, ped: 0.12, tail: 'fork', tl: 0.17, th: 0.12, eye: 0.034, mark: 'stripes',
      fins: [
        { side: 'top', s0: 0.24, s1: 0.55, h: 0.15, spiny: true },
        { side: 'top', s0: 0.58, s1: 0.76, h: 0.10 },
        { side: 'bottom', s0: 0.56, s1: 0.76, h: 0.09 },
        { side: 'bottom', s0: 0.28, s1: 0.4, h: 0.11 }
      ],
      c: { top: '#4a6a2a', mid: '#9dbb4c', belly: '#f4eaa6', fin: '#e4672f', mark: 'rgba(28,46,14,0.62)', eye: '#ffc93c' }
    },
    {
      id: 'bass', name: 'Largemouth Bass', len: 118, minW: 1.0, maxW: 4.2, price: 36, power: 0.9, rare: 0.1, leap: true,
      zones: { open: 0.9, deep: 0.35, reeds: 0.8 }, phase: [1.2, 0.5, 1.2, 0.4], depth: [0.2, 0.6],
      note: 'Ambush hunter. Jumps when hooked.',
      H: 0.17, a: 0.75, b: 0.6, top: 1, bot: 0.9, ped: 0.10, tail: 'fork', tl: 0.17, th: 0.13, eye: 0.03, mark: 'band', mouth: 'wide',
      fins: [
        { side: 'top', s0: 0.25, s1: 0.5, h: 0.12, spiny: true },
        { side: 'top', s0: 0.52, s1: 0.70, h: 0.10 },
        { side: 'bottom', s0: 0.6, s1: 0.76, h: 0.08 }
      ],
      c: { top: '#3b5a28', mid: '#7ea34a', belly: '#ebe8bd', fin: '#6f8c3f', mark: 'rgba(22,38,14,0.72)', eye: '#e9c25a' }
    },
    {
      id: 'trout', name: 'Spotted Trout', len: 108, minW: 0.6, maxW: 2.8, price: 44, power: 0.8, rare: 0, leap: true,
      zones: { open: 0.8, deep: 0.7, reeds: 0.1 }, phase: [1.3, 1.0, 0.7, 0.2], depth: [0.3, 0.75],
      note: 'Cold, clear water and first light.',
      H: 0.14, a: 0.85, b: 0.6, top: 1, bot: 0.9, ped: 0.09, tail: 'fork', tl: 0.15, th: 0.12, eye: 0.03, mark: 'spots',
      fins: [
        { side: 'top', s0: 0.36, s1: 0.52, h: 0.10 },
        { side: 'top', s0: 0.74, s1: 0.8, h: 0.045 },
        { side: 'bottom', s0: 0.62, s1: 0.74, h: 0.08 }
      ],
      c: { top: '#4a6a55', mid: '#a1bba5', belly: '#f4ecda', fin: '#c4d2c6', mark: 'rgba(18,26,24,0.78)', eye: '#d8d8c0' }
    },
    {
      id: 'catfish', name: 'Whisker Catfish', len: 140, minW: 2.0, maxW: 9, price: 26, power: 1.1, rare: 0.5, leap: false,
      zones: { open: 0.35, deep: 1.2, reeds: 0.2 }, phase: [0.3, 0.35, 1.0, 1.4], depth: [0.6, 0.95],
      note: 'Bottom-feeder. Wakes at dusk, rules the night.',
      H: 0.16, a: 0.62, b: 0.6, top: 0.95, bot: 0.82, ped: 0.08, tail: 'round', tl: 0.13, th: 0.10, eye: 0.022, mark: 'mottle', barbels: 3,
      fins: [
        { side: 'top', s0: 0.27, s1: 0.4, h: 0.10 },
        { side: 'top', s0: 0.7, s1: 0.8, h: 0.05 },
        { side: 'bottom', s0: 0.5, s1: 0.92, h: 0.07 }
      ],
      c: { top: '#2f2e2d', mid: '#6b645a', belly: '#cfc5aa', fin: '#4a4540', mark: 'rgba(20,18,16,0.5)', eye: '#e8e0b0' }
    },
    {
      id: 'eel', name: 'River Eel', len: 150, minW: 0.8, maxW: 3.2, price: 52, power: 1.0, rare: 0.8, leap: false, wave: 2.6,
      zones: { open: 0.2, deep: 0.8, reeds: 0.35 }, phase: [0.1, 0.1, 0.6, 1.5], depth: [0.7, 1.0],
      note: 'Slippery night swimmer. Thrashes hard.',
      H: 0.055, a: 1.0, b: 0.35, top: 1, bot: 1, ped: 0.5, tail: 'eel', tl: 0.07, th: 0.025, eye: 0.016, mark: 'eel',
      fins: [
        { side: 'top', s0: 0.2, s1: 0.96, h: 0.045 },
        { side: 'bottom', s0: 0.36, s1: 0.96, h: 0.035 }
      ],
      c: { top: '#26341a', mid: '#586f2f', belly: '#d8d38c', fin: '#3c4a24', mark: 'rgba(15,24,8,0.4)', eye: '#f0e8a0' }
    },
    {
      id: 'koi', name: 'Golden Koi', len: 150, minW: 2.5, maxW: 6.5, price: 110, power: 1.2, rare: 2.0, leap: true,
      zones: { open: 0.22, deep: 0.08, reeds: 0.28 }, phase: [1.4, 0.5, 0.6, 0.5], depth: [0.1, 0.5],
      note: 'A lake legend. Shows itself at first light.',
      H: 0.17, a: 0.78, b: 0.6, top: 1, bot: 0.95, ped: 0.09, tail: 'fan', tl: 0.24, th: 0.19, eye: 0.026, mark: 'koi', barbels: 1,
      fins: [
        { side: 'top', s0: 0.26, s1: 0.6, h: 0.13, soft: true },
        { side: 'bottom', s0: 0.62, s1: 0.74, h: 0.08, soft: true }
      ],
      c: { top: '#e39a14', mid: '#ffc83d', belly: '#fff1b0', fin: 'rgba(255,215,120,0.88)', mark: 'rgba(255,255,255,0.8)', eye: '#3a2200' }
    }
  ];
  Sp.LIST = LIST;
  Sp.BY_ID = {};
  LIST.forEach(function (s) { Sp.BY_ID[s.id] = s; });

  /* ---------- tables ---------- */
  Sp.roll = function (zoneId, phase, lureRare, rng) {
    var tot = 0, ws = [], i, w, r;
    for (i = 0; i < LIST.length; i++) {
      w = LIST[i].zones[zoneId] * LIST[i].phase[phase] * (1 + lureRare * LIST[i].rare * 0.55);
      ws.push(w); tot += w;
    }
    r = rng() * tot;
    for (i = 0; i < LIST.length; i++) { r -= ws[i]; if (r <= 0) return LIST[i].id; }
    return LIST[0].id;
  };
  Sp.rollWeight = function (id, rng) {
    var sp = Sp.BY_ID[id];
    return +(sp.minW + (sp.maxW - sp.minW) * Math.pow(rng(), 1.7)).toFixed(2);
  };
  Sp.ratio = function (id, w) {
    var sp = Sp.BY_ID[id];
    return U.clamp((w - sp.minW) / (sp.maxW - sp.minW), 0, 1);
  };
  Sp.lenFor = function (id, w) { return Sp.BY_ID[id].len * (0.7 + 0.6 * Sp.ratio(id, w)); };

  /* ---------- drawing ---------- */
  /* Draws species `id` centred on (x,y), nose toward local +x.
     o: len, heading (radians, world), dir (+1/-1 when no heading), tilt, phase, sway,
        shadow (opaque silhouette colour string), alpha */
  Sp.draw = function (ctx, id, x, y, o) {
    var sp = Sp.BY_ID[id];
    o = o || {};
    var len = o.len || sp.len;
    var ph = o.phase || 0;
    var amp = (o.sway === undefined ? 0.6 : o.sway) * (sp.wave || 1);
    var shadow = o.shadow || null;
    var N = 28, H = sp.H * len;
    var top = [], bot = [], cy = [];
    var i, s, g, c, k, idx, px, py;

    for (i = 0; i <= N; i++) {
      s = i / N;
      g = Math.pow(Math.sin(Math.PI * Math.pow(s, sp.a)), sp.b);
      if (s > 0.5 && g < sp.ped) g = sp.ped;
      c = Math.sin(ph - s * 4.2) * amp * len * 0.05 * (0.12 + s * s * 1.7);
      cy.push(c);
      top.push([len * (0.5 - s), c - H * g * sp.top]);
      bot.push([len * (0.5 - s), c + H * g * sp.bot]);
    }
    var tx = -len / 2, ty = cy[N];
    var ts = Math.sin(ph - 5.0) * amp * len * 0.06;
    var pedH = H * sp.ped;
    var tl = sp.tl * len, th = sp.th * len;

    ctx.save();
    ctx.translate(x, y);
    if (o.heading !== undefined) {
      ctx.rotate(o.heading);
      if (Math.cos(o.heading) < 0) ctx.scale(1, -1);
    } else {
      ctx.scale(o.dir === -1 ? -1 : 1, 1);
      if (o.tilt) ctx.rotate(o.tilt);
    }
    if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;

    var finFill = shadow || sp.c.fin;

    /* --- tail --- */
    ctx.fillStyle = finFill;
    ctx.beginPath();
    ctx.moveTo(tx + 2, ty - pedH);
    if (sp.tail === 'fork') {
      ctx.lineTo(tx - tl, ty - th + ts);
      ctx.quadraticCurveTo(tx - tl * 0.6, ty + ts * 0.4, tx - tl, ty + th + ts);
      ctx.lineTo(tx + 2, ty + pedH);
    } else if (sp.tail === 'round') {
      ctx.quadraticCurveTo(tx - tl * 0.95, ty - th + ts, tx - tl, ty + ts);
      ctx.quadraticCurveTo(tx - tl * 0.95, ty + th + ts, tx + 2, ty + pedH);
    } else if (sp.tail === 'fan') {
      ctx.bezierCurveTo(tx - tl * 0.4, ty - th * 0.9, tx - tl * 0.9, ty - th * 1.1 + ts, tx - tl, ty - th * 0.5 + ts * 1.5);
      ctx.quadraticCurveTo(tx - tl * 0.62, ty + ts * 0.5, tx - tl * 1.02, ty + th * 0.8 + ts * 1.5);
      ctx.bezierCurveTo(tx - tl * 0.9, ty + th * 1.1 + ts, tx - tl * 0.4, ty + th * 0.9, tx + 2, ty + pedH);
    } else { /* eel */
      ctx.quadraticCurveTo(tx - tl * 0.6, ty - th, tx - tl, ty + ts * 0.8);
      ctx.quadraticCurveTo(tx - tl * 0.6, ty + th, tx + 2, ty + pedH);
    }
    ctx.closePath();
    ctx.fill();
    if (!shadow && sp.tail === 'fan') {
      ctx.strokeStyle = 'rgba(255,248,210,0.55)';
      ctx.lineWidth = 1;
      for (k = -2; k <= 2; k++) {
        ctx.beginPath();
        ctx.moveTo(tx, ty + k * pedH * 0.4);
        ctx.quadraticCurveTo(tx - tl * 0.6, ty + k * th * 0.4, tx - tl * 0.94, ty + k * th * 0.55 + ts * 1.4);
        ctx.stroke();
      }
    }

    /* --- dorsal / anal fins --- */
    var fi, fin, arr, sign, i0, i1, u, hh;
    for (fi = 0; fi < sp.fins.length; fi++) {
      fin = sp.fins[fi];
      arr = fin.side === 'top' ? top : bot;
      sign = fin.side === 'top' ? -1 : 1;
      i0 = Math.round(fin.s0 * N); i1 = Math.round(fin.s1 * N);
      ctx.fillStyle = finFill;
      ctx.beginPath();
      ctx.moveTo(arr[i0][0], arr[i0][1]);
      for (i = i0; i <= i1; i++) {
        u = (i - i0) / Math.max(1, i1 - i0);
        hh = fin.h * len * Math.sin(Math.PI * Math.pow(u, 0.8));
        if (fin.spiny) hh *= (i % 2 === 0 ? 1 : 0.5);
        ctx.lineTo(arr[i][0] - hh * 0.45, arr[i][1] + sign * hh);
      }
      ctx.lineTo(arr[i1][0], arr[i1][1]);
      ctx.closePath();
      ctx.fill();
    }

    /* --- barbels (whiskers) --- */
    var nose = top[0], nb;
    if (sp.barbels) {
      ctx.strokeStyle = shadow || (id === 'koi' ? '#ffd45a' : '#3a352f');
      ctx.lineWidth = id === 'koi' ? 1.6 : Math.max(1.6, len * 0.016);
      ctx.lineCap = 'round';
      for (nb = 0; nb < sp.barbels * 2; nb++) {
        var side = nb % 2 === 0 ? -1 : 1;
        var lvl = Math.floor(nb / 2);
        var bl = (id === 'koi' ? 0.09 : 0.2 - lvl * 0.04) * len;
        var by0 = nose[1] + H * (0.22 + lvl * 0.18) + (side > 0 ? H * 0.12 : -H * 0.05);
        var wob = Math.sin(ph * 1.3 + nb) * len * 0.02;
        ctx.beginPath();
        ctx.moveTo(nose[0] - 3, by0);
        ctx.quadraticCurveTo(nose[0] + bl * 0.6, by0 + side * len * 0.05 + wob, nose[0] + bl, by0 + side * len * (0.09 - lvl * 0.02) + wob * 1.6);
        ctx.stroke();
      }
    }

    /* --- body --- */
    ctx.beginPath();
    ctx.moveTo(top[0][0], top[0][1]);
    for (i = 1; i <= N; i++) ctx.lineTo(top[i][0], top[i][1]);
    for (i = N; i >= 0; i--) ctx.lineTo(bot[i][0], bot[i][1]);
    ctx.closePath();

    if (shadow) {
      ctx.fillStyle = shadow;
      ctx.fill();
      ctx.restore();
      return;
    }

    var grad = ctx.createLinearGradient(0, -H * 1.1, 0, H * 1.1);
    grad.addColorStop(0, sp.c.top);
    grad.addColorStop(0.45, sp.c.mid);
    grad.addColorStop(1, sp.c.belly);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.save();
    ctx.clip();
    drawMarks(ctx, sp, len, H, N, top, bot, cy);
    /* soft gloss along the back */
    ctx.strokeStyle = 'rgba(255,255,255,0.17)';
    ctx.lineWidth = Math.max(2, H * 0.28);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (i = 3; i <= N - 4; i++) {
      py = top[i][1] + (bot[i][1] - top[i][1]) * 0.22;
      if (i === 3) ctx.moveTo(top[i][0], py); else ctx.lineTo(top[i][0], py);
    }
    ctx.stroke();
    ctx.restore();

    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.moveTo(top[0][0], top[0][1]);
    for (i = 1; i <= N; i++) ctx.lineTo(top[i][0], top[i][1]);
    for (i = N; i >= 0; i--) ctx.lineTo(bot[i][0], bot[i][1]);
    ctx.closePath();
    ctx.stroke();

    /* gill arc */
    idx = Math.round(0.22 * N);
    ctx.strokeStyle = 'rgba(0,0,0,0.26)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(top[idx][0] + 2, top[idx][1] + (bot[idx][1] - top[idx][1]) * 0.1);
    ctx.quadraticCurveTo(top[idx][0] - len * 0.045, (top[idx][1] + bot[idx][1]) / 2, bot[idx][0] + 2, bot[idx][1] - (bot[idx][1] - top[idx][1]) * 0.12);
    ctx.stroke();

    /* pectoral fin */
    idx = Math.round(0.3 * N);
    px = top[idx][0]; py = top[idx][1] + (bot[idx][1] - top[idx][1]) * 0.72;
    ctx.fillStyle = id === 'perch' ? '#e9743a' : (id === 'koi' ? 'rgba(255,225,140,0.9)' : 'rgba(0,0,0,0.2)');
    ctx.beginPath();
    ctx.ellipse(px - len * 0.03, py + Math.sin(ph * 0.8) * 2, len * 0.055, len * 0.02, 0.5 + Math.sin(ph * 0.8) * 0.15, 0, Math.PI * 2);
    ctx.fill();

    /* mouth */
    ctx.strokeStyle = 'rgba(30,10,5,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    py = top[0][1] + (bot[0][1] - top[0][1]) * 0.5 + H * 0.3;
    if (sp.mouth === 'wide') {
      ctx.moveTo(top[0][0] - 1, py);
      ctx.quadraticCurveTo(top[0][0] - len * 0.07, py + H * 0.18, top[0][0] - len * 0.15, py - H * 0.02);
    } else {
      ctx.moveTo(top[0][0] - 1, py);
      ctx.lineTo(top[0][0] - len * 0.045, py + H * 0.05);
    }
    ctx.stroke();

    /* eye */
    idx = Math.round(0.1 * N);
    px = top[idx][0]; py = top[idx][1] + (bot[idx][1] - top[idx][1]) * 0.36;
    var er = Math.max(2.4, len * sp.eye);
    ctx.fillStyle = sp.c.eye;
    ctx.beginPath(); ctx.arc(px, py, er * 1.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0a0a0c';
    ctx.beginPath(); ctx.arc(px + er * 0.15, py, er * 0.78, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(px - er * 0.1, py - er * 0.3, er * 0.25, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
  };

  /* species markings, drawn inside the body clip */
  function drawMarks(ctx, sp, len, H, N, top, bot, cy) {
    var i, k, idx, px, py, w2, s, v;
    var span = function (i0, f) { return top[i0][1] + (bot[i0][1] - top[i0][1]) * f; };
    if (sp.mark === 'stripes') {
      ctx.fillStyle = sp.c.mark;
      w2 = len * 0.022;
      for (k = 0; k < 6; k++) {
        idx = Math.round((0.28 + k * 0.085) * N);
        ctx.beginPath();
        ctx.moveTo(top[idx][0] + w2, top[idx][1] - 3);
        ctx.lineTo(top[idx][0] - w2, top[idx][1] - 3);
        ctx.lineTo(bot[idx][0] - w2 * 0.2, bot[idx][1] + 3);
        ctx.lineTo(bot[idx][0] + w2 * 1.5, bot[idx][1] + 3);
        ctx.closePath();
        ctx.fill();
      }
    } else if (sp.mark === 'band') {
      ctx.strokeStyle = sp.c.mark;
      ctx.lineWidth = H * 0.5;
      ctx.lineCap = 'butt';
      ctx.setLineDash([len * 0.07, len * 0.03]);
      ctx.beginPath();
      for (i = Math.round(0.2 * N); i <= Math.round(0.95 * N); i++) {
        py = span(i, 0.42);
        if (i === Math.round(0.2 * N)) ctx.moveTo(top[i][0], py); else ctx.lineTo(top[i][0], py);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (sp.mark === 'spots') {
      ctx.strokeStyle = 'rgba(232,128,150,0.62)';
      ctx.lineWidth = H * 0.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (i = Math.round(0.16 * N); i <= Math.round(0.9 * N); i++) {
        py = span(i, 0.52);
        if (i === Math.round(0.16 * N)) ctx.moveTo(top[i][0], py); else ctx.lineTo(top[i][0], py);
      }
      ctx.stroke();
      ctx.fillStyle = sp.c.mark;
      for (k = 0; k < 26; k++) {
        s = 0.12 + U.hash(k * 3.1) * 0.8;
        idx = Math.round(s * N);
        v = 0.12 + U.hash(k * 7.7 + 5) * 0.62;
        ctx.beginPath();
        ctx.arc(top[idx][0], span(idx, v), len * (0.0065 + U.hash(k * 2.3) * 0.006), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (sp.mark === 'mottle') {
      ctx.fillStyle = sp.c.mark;
      for (k = 0; k < 16; k++) {
        s = 0.1 + U.hash(k * 5.3) * 0.85;
        idx = Math.round(s * N);
        v = 0.1 + U.hash(k * 1.9 + 2) * 0.55;
        ctx.beginPath();
        ctx.ellipse(top[idx][0], span(idx, v), len * (0.02 + U.hash(k) * 0.025), H * 0.22, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      /* pale chin */
      ctx.fillStyle = 'rgba(235,225,200,0.28)';
      ctx.beginPath();
      ctx.ellipse(top[2][0] - len * 0.03, span(2, 0.85), len * 0.09, H * 0.25, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (sp.mark === 'eel') {
      ctx.fillStyle = sp.c.mark;
      for (k = 0; k < 20; k++) {
        idx = Math.round((0.12 + k * 0.042) * N);
        ctx.beginPath();
        ctx.arc(top[idx][0], span(idx, 0.35 + U.hash(k) * 0.2), len * 0.007, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = H * 0.3;
      ctx.beginPath();
      for (i = 2; i <= N - 1; i++) {
        py = span(i, 0.62);
        if (i === 2) ctx.moveTo(top[i][0], py); else ctx.lineTo(top[i][0], py);
      }
      ctx.stroke();
    } else if (sp.mark === 'koi') {
      var patches = [[0.3, 0.34, 0.095, '#ff6a2a'], [0.52, 0.5, 0.115, '#fff8ec'], [0.74, 0.38, 0.085, '#ff6a2a'], [0.42, 0.7, 0.06, '#ffffff'], [0.16, 0.3, 0.055, '#e8431e']];
      for (k = 0; k < patches.length; k++) {
        idx = Math.round(patches[k][0] * N);
        ctx.fillStyle = patches[k][3];
        ctx.globalAlpha = 0.86;
        ctx.beginPath();
        ctx.ellipse(top[idx][0], span(idx, patches[k][1]), len * patches[k][2], len * patches[k][2] * 0.62, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(150,80,0,0.2)';
      ctx.lineWidth = 1;
      var row;
      for (row = 0; row < 5; row++) {
        for (s = 0.17 + (row % 2) * 0.025; s < 0.9; s += 0.05) {
          idx = Math.round(s * N);
          ctx.beginPath();
          ctx.arc(top[idx][0], span(idx, (row + 0.5) / 5), len * 0.024, -1.2, 1.2);
          ctx.stroke();
        }
      }
    }
  }
})(window.MC = window.MC || {});

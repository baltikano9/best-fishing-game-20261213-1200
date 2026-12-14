/* util.js - tiny shared helpers: math, seeded rng, colour mixing, canvas text/panel helpers. */
(function (MC) {
  'use strict';
  var U = MC.U = {};

  U.W = 1280;
  U.H = 720;

  U.clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  U.lerp = function (a, b, t) { return a + (b - a) * t; };
  U.smooth = function (t) { t = U.clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  U.outCubic = function (t) { t = U.clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); };
  U.hash = function (n) {
    var s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  };

  /* mulberry32 seeded generator with a few convenience methods attached */
  U.makeRng = function (seed) {
    var s = (seed >>> 0) || 1;
    var f = function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.range = function (a, b) { return a + (b - a) * f(); };
    f.pick = function (arr) { return arr[Math.floor(f() * arr.length) % arr.length]; };
    f.chance = function (p) { return f() < p; };
    return f;
  };

  /* ---- colour helpers: colours are [r,g,b] arrays ---- */
  U.hexToRgb = function (h) {
    h = h.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  U.mix = function (a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  };
  U.css = function (c, a) {
    var r = Math.round(c[0]), g = Math.round(c[1]), b = Math.round(c[2]);
    if (a === undefined || a >= 1) return 'rgb(' + r + ',' + g + ',' + b + ')';
    return 'rgba(' + r + ',' + g + ',' + b + ',' + Math.max(0, a).toFixed(3) + ')';
  };
  U.mixHex = function (a, b, t, alpha) {
    return U.css(U.mix(U.hexToRgb(a), U.hexToRgb(b), t), alpha);
  };

  /* ---- formatting ---- */
  U.fmt = function (n) {
    if (!isFinite(n)) return '0';
    var s = Math.abs(Math.round(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return n < 0 ? '-' + s : s;
  };
  U.kg = function (w) { return w.toFixed(2) + ' kg'; };

  /* ---- canvas helpers ---- */
  U.rr = function (ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };

  /* Soft navy panel used by every UI surface. o: {r, fill, stroke, alpha, shadow} */
  U.panel = function (ctx, x, y, w, h, o) {
    o = o || {};
    ctx.save();
    if (o.shadow !== false) {
      ctx.shadowColor = 'rgba(0,10,25,0.45)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 6;
    }
    U.rr(ctx, x, y, w, h, o.r === undefined ? 14 : o.r);
    var g = ctx.createLinearGradient(0, y, 0, y + h);
    var a = o.alpha === undefined ? 0.84 : o.alpha;
    g.addColorStop(0, o.fill1 || 'rgba(22,48,78,' + a + ')');
    g.addColorStop(1, o.fill2 || 'rgba(10,26,48,' + a + ')');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = o.stroke || 'rgba(190,225,255,0.28)';
    ctx.stroke();
    ctx.restore();
  };

  /* o: {font, color, align, base, shadow, alpha, stroke} */
  U.text = function (ctx, s, x, y, o) {
    o = o || {};
    ctx.save();
    ctx.font = o.font || '600 18px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.base || 'alphabetic';
    if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
    if (o.shadow !== false) {
      ctx.shadowColor = o.shadowColor || 'rgba(0,10,30,0.55)';
      ctx.shadowBlur = o.shadowBlur === undefined ? 4 : o.shadowBlur;
      ctx.shadowOffsetY = 1;
    }
    if (o.stroke) {
      ctx.lineWidth = o.strokeWidth || 4;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = o.stroke;
      ctx.strokeText(s, x, y);
    }
    ctx.fillStyle = o.color || '#fff6e0';
    ctx.fillText(s, x, y);
    ctx.restore();
  };

  /* Greedy word wrap, returns an array of lines. */
  U.wrap = function (ctx, s, maxW) {
    var words = s.split(' '), lines = [], cur = '', i, test;
    for (i = 0; i < words.length; i++) {
      test = cur ? cur + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = words[i]; }
      else cur = test;
    }
    if (cur) lines.push(cur);
    return lines;
  };
})(window.MC = window.MC || {});

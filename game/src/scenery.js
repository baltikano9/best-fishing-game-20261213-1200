/* scenery.js - draws the lake world: sky, sun/moon, layered hills, the water cut-away with
   glitter and light shafts, the lake bed, reeds, lily pads, the dock and the spot labels. */
(function (MC) {
  'use strict';
  var U = MC.U, L = MC.Lake;
  var Sc = MC.Scenery = {};
  var W = L.W, H = L.H, WY = L.WATER_Y;

  Sc.waterAt = function (pal, y) {
    return U.mix(pal.waterTop, pal.waterDeep, U.clamp((y - WY) / 300, 0, 1));
  };

  /* ---------------- sky ---------------- */
  var CLOUDS = [];
  (function () {
    var i;
    for (i = 0; i < 7; i++) CLOUDS.push({ x: U.hash(i * 3.7) * (W + 400), y: 60 + U.hash(i * 1.3 + 4) * 150, s: 0.7 + U.hash(i * 9.1) * 0.9, v: 3 + U.hash(i * 2.2) * 6 });
  })();

  Sc.sky = function (ctx, pal, t) {
    var tod = pal.tod, i, g, s, x, y, k;
    g = ctx.createLinearGradient(0, 0, 0, WY);
    g.addColorStop(0, U.css(pal.skyTop));
    g.addColorStop(0.58, U.css(pal.skyMid));
    g.addColorStop(1, U.css(pal.skyLow));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, WY + 2);

    if (pal.star > 0.02) {
      for (i = 0; i < 90; i++) {
        x = U.hash(i * 5.1) * W; y = U.hash(i * 2.9 + 1) * 300;
        k = 0.55 + 0.45 * Math.sin(t * (1.2 + U.hash(i) * 2) + i);
        ctx.fillStyle = 'rgba(255,255,240,' + (pal.star * k * (0.35 + U.hash(i + 9) * 0.65) * (1 - y / 420)).toFixed(3) + ')';
        s = 0.7 + U.hash(i * 7.7) * 1.3;
        ctx.fillRect(x, y, s, s);
      }
    }

    var sun = L.sunPos(tod);
    if (sun.a > 0.01) {
      g = ctx.createRadialGradient(sun.x, sun.y, 10, sun.x, sun.y, 330);
      g.addColorStop(0, U.css(pal.glow, 0.85 * sun.a));
      g.addColorStop(0.25, U.css(pal.glow, 0.32 * sun.a));
      g.addColorStop(1, U.css(pal.glow, 0));
      ctx.fillStyle = g;
      ctx.fillRect(sun.x - 340, sun.y - 340, 680, 680);
      ctx.fillStyle = U.css(U.mix(pal.glow, [255, 255, 255], 0.5), sun.a);
      ctx.beginPath(); ctx.arc(sun.x, sun.y, 44, 0, Math.PI * 2); ctx.fill();
    }
    var moon = L.moonPos(tod);
    if (moon.a > 0.01) {
      g = ctx.createRadialGradient(moon.x, moon.y, 8, moon.x, moon.y, 190);
      g.addColorStop(0, 'rgba(210,225,255,' + (0.45 * moon.a).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(210,225,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(moon.x - 200, moon.y - 200, 400, 400);
      ctx.fillStyle = 'rgba(247,244,224,' + moon.a.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(moon.x, moon.y, 32, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(190,190,170,' + (0.28 * moon.a).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(moon.x - 10, moon.y - 6, 7, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(moon.x + 11, moon.y + 8, 5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(moon.x + 6, moon.y - 14, 3.5, 0, Math.PI * 2); ctx.fill();
    }

    for (i = 0; i < CLOUDS.length; i++) {
      var c = CLOUDS[i];
      x = ((c.x + t * c.v) % (W + 460)) - 230;
      ctx.fillStyle = U.css(pal.cloud, 0.72 * (1 - pal.star * 0.35));
      ctx.beginPath();
      ctx.ellipse(x, c.y, 70 * c.s, 15 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(x - 34 * c.s, c.y + 4 * c.s, 40 * c.s, 11 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 30 * c.s, c.y - 6 * c.s, 44 * c.s, 13 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 4 * c.s, c.y - 10 * c.s, 30 * c.s, 12 * c.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  /* ---------------- hills ---------------- */
  function ridge(layer, x) {
    if (layer === 0) return 312 + 34 * Math.sin(x * 0.006 + 1.3) + 18 * Math.sin(x * 0.013 + 0.4) + 8 * Math.sin(x * 0.031);
    if (layer === 1) return 360 + 26 * Math.sin(x * 0.008 + 3) + 14 * Math.sin(x * 0.019 + 2) + 5 * Math.sin(x * 0.05);
    return 402 + 15 * Math.sin(x * 0.011 + 0.5) + 8 * Math.sin(x * 0.027 + 1.5);
  }

  Sc.hills = function (ctx, pal, t, reflect) {
    var layers = [pal.hillFar, pal.hillMid, pal.hillNear], layer, x, g, i, hx, hy, ph;
    for (layer = 0; layer < 3; layer++) {
      ctx.fillStyle = U.css(layers[layer]);
      ctx.beginPath();
      ctx.moveTo(0, WY);
      for (x = 0; x <= W; x += 10) ctx.lineTo(x, ridge(layer, x));
      ctx.lineTo(W, WY);
      ctx.closePath();
      ctx.fill();
      if (layer < 2) {
        g = ctx.createLinearGradient(0, ridge(layer, 600) + 10, 0, WY);
        g.addColorStop(0, U.css(pal.mist, 0));
        g.addColorStop(1, U.css(pal.mist, layer === 0 ? 0.5 : 0.42));
        ctx.fillStyle = g;
        ctx.fillRect(0, 280, W, WY - 280);
      }
    }
    if (reflect) return;
    /* pines on the near ridge, left clear around the dock */
    ctx.fillStyle = U.css(U.mix(pal.hillNear, [0, 15, 10], 0.28));
    for (i = 0; i < 40; i++) {
      hx = 330 + i * 24 + U.hash(i * 2.1) * 16;
      if (hx > W + 10) break;
      hy = ridge(2, hx) + 3;
      ph = 22 + U.hash(i * 4.4) * 26;
      ctx.beginPath();
      ctx.moveTo(hx, hy - ph);
      ctx.lineTo(hx + ph * 0.28, hy - ph * 0.45);
      ctx.lineTo(hx + ph * 0.16, hy - ph * 0.45);
      ctx.lineTo(hx + ph * 0.36, hy - ph * 0.1);
      ctx.lineTo(hx + 3, hy - ph * 0.1);
      ctx.lineTo(hx + 3, hy + 2);
      ctx.lineTo(hx - 3, hy + 2);
      ctx.lineTo(hx - 3, hy - ph * 0.1);
      ctx.lineTo(hx - ph * 0.36, hy - ph * 0.1);
      ctx.lineTo(hx - ph * 0.16, hy - ph * 0.45);
      ctx.lineTo(hx - ph * 0.28, hy - ph * 0.45);
      ctx.closePath();
      ctx.fill();
    }
  };

  /* ---------------- water ---------------- */
  Sc.water = function (ctx, pal, t) {
    var g, i, x, y, w, sun, px, a, f;
    g = ctx.createLinearGradient(0, WY, 0, H);
    g.addColorStop(0, U.css(pal.waterTop));
    g.addColorStop(1, U.css(pal.waterDeep));
    ctx.fillStyle = g;
    ctx.fillRect(0, WY, W, H - WY);

    /* mirrored hills in the top strip of the water */
    ctx.save();
    ctx.beginPath(); ctx.rect(0, WY, W, 70); ctx.clip();
    ctx.globalAlpha = 0.3;
    ctx.translate(0, 2 * WY);
    ctx.scale(1, -1);
    Sc.hills(ctx, pal, t, true);
    ctx.restore();
    g = ctx.createLinearGradient(0, WY, 0, WY + 70);
    g.addColorStop(0, U.css(pal.waterTop, 0));
    g.addColorStop(1, U.css(pal.waterTop, 0.9));
    ctx.fillStyle = g;
    ctx.fillRect(0, WY, W, 70);

    /* slow light shafts */
    if (pal.day > 0.05) {
      for (i = 0; i < 6; i++) {
        x = 260 + i * 200 + Math.sin(t * 0.3 + i) * 24;
        ctx.fillStyle = 'rgba(255,255,230,' + (0.05 * pal.day).toFixed(3) + ')';
        ctx.beginPath();
        ctx.moveTo(x, WY); ctx.lineTo(x + 70, WY); ctx.lineTo(x + 20 + 150, H); ctx.lineTo(x - 90 + 150, H);
        ctx.closePath(); ctx.fill();
      }
    }

    /* glitter column under the sun or moon */
    sun = L.sunPos(pal.tod);
    var moon = L.moonPos(pal.tod);
    px = sun.a > moon.a ? sun.x : moon.x;
    a = Math.max(sun.a, moon.a);
    if (a > 0.05) {
      for (i = 0; i < 46; i++) {
        y = WY + 3 + U.hash(i * 3.3) * 95;
        f = (y - WY) / 98;
        w = 5 + (1 - f) * 36 * U.hash(i * 1.7 + 2);
        x = px + (U.hash(i * 8.1 + 1) - 0.5) * (50 + f * 120) + Math.sin(t * 1.4 + i) * 5;
        ctx.fillStyle = U.css(pal.glow, a * (0.55 - f * 0.35) * (0.5 + 0.5 * Math.sin(t * 2.3 + i * 1.9)));
        ctx.fillRect(x - w / 2, y, w, 1.8);
      }
    }
  };

  /* surface line drawn after the fish layer so it sits on top */
  Sc.surface = function (ctx, pal, t) {
    var x, y;
    ctx.save();
    var g = ctx.createLinearGradient(0, WY - 2, 0, WY + 14);
    g.addColorStop(0, 'rgba(255,255,255,0.5)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, WY - 1, W, 14);
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (x = 0; x <= W; x += 8) {
      y = WY + Math.sin(x * 0.03 + t * 1.6) * 1.3 + Math.sin(x * 0.071 - t * 2.1) * 0.8;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  };

  /* ---------------- lake bed ---------------- */
  var KELP = [350, 415, 500, 575, 700, 985, 1062, 1170];
  Sc.floor = function (ctx, pal, t) {
    var x, i, g, y, rx;
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (x = 0; x <= W; x += 16) ctx.lineTo(x, L.floorY(x));
    ctx.lineTo(W, H);
    ctx.closePath();
    g = ctx.createLinearGradient(0, 500, 0, H);
    g.addColorStop(0, U.css(pal.floor));
    g.addColorStop(1, U.css(pal.floorDark));
    ctx.fillStyle = g;
    ctx.fill();
    ctx.fillStyle = U.css(pal.waterDeep, 0.4);
    ctx.fill();
    /* the deep hole is darker */
    g = ctx.createRadialGradient(770, 700, 10, 770, 700, 170);
    g.addColorStop(0, 'rgba(0,8,20,0.5)');
    g.addColorStop(1, 'rgba(0,8,20,0)');
    ctx.fillStyle = g;
    ctx.fillRect(560, 560, 420, 160);
    /* pebbles */
    for (i = 0; i < 34; i++) {
      x = U.hash(i * 3.9) * W;
      y = L.floorY(x) + 7 + U.hash(i * 1.1 + 3) * 16;
      rx = 5 + U.hash(i * 6.2) * 11;
      ctx.fillStyle = U.css(U.mix(pal.floorDark, pal.floor, 0.35 + U.hash(i) * 0.4), 0.9);
      ctx.beginPath(); ctx.ellipse(x, y, rx, rx * 0.45, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.beginPath(); ctx.ellipse(x - rx * 0.2, y - rx * 0.15, rx * 0.5, rx * 0.16, 0, 0, Math.PI * 2); ctx.fill();
    }
    /* kelp */
    ctx.lineCap = 'round';
    for (i = 0; i < KELP.length; i++) {
      x = KELP[i];
      var h = 55 + U.hash(i * 2.2) * 60, by = L.floorY(x) + 4, sw = Math.sin(t * 0.9 + i * 1.7) * 12;
      ctx.strokeStyle = U.css(U.mix(pal.waterDeep, [60, 150, 100], 0.6), 0.85);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, by);
      ctx.bezierCurveTo(x - 8 + sw * 0.4, by - h * 0.4, x + 10 + sw, by - h * 0.7, x + sw * 1.4, by - h);
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 6, by);
      ctx.bezierCurveTo(x + 14 + sw * 0.3, by - h * 0.3, x + 2 + sw * 0.8, by - h * 0.55, x + 12 + sw, by - h * 0.78);
      ctx.stroke();
    }
  };

  /* ---------------- reeds & lilies ---------------- */
  function makeReeds(n, x0, x1, hMin, hMax, seed) {
    var out = [], i;
    for (i = 0; i < n; i++) {
      out.push({
        x: x0 + (x1 - x0) * U.hash(seed + i * 1.7),
        h: hMin + (hMax - hMin) * U.hash(seed + i * 3.3 + 1),
        lean: (U.hash(seed + i * 5.1 + 2) - 0.5) * 46,
        ph: U.hash(seed + i * 7.9) * 6.28,
        cat: U.hash(seed + i * 4.4 + 7) > 0.6,
        leaf: U.hash(seed + i * 6.1) > 0.5 ? 1 : -1
      });
    }
    return out;
  }
  var REEDS_BACK = makeReeds(30, 925, 1275, 70, 160, 11);
  var REEDS_FRONT = makeReeds(13, 1160, 1280, 110, 205, 47);

  function stalkPath(ctx, r, t) {
    var sway = Math.sin(t * 1.1 + r.ph) * 5 * (r.h / 150);
    var bx = r.x, by = L.floorY(r.x) + 4, tx = r.x + r.lean + sway, ty = WY - r.h;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(bx + r.lean * 0.15 + sway * 0.3, (by + ty) / 2, tx, ty);
    return { tx: tx, ty: ty, sway: sway };
  }

  function reedPass(ctx, pal, t, set, aboveCol, belowCol, belowAlpha) {
    var i, r, p;
    ctx.lineCap = 'round';
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, WY + 1); ctx.clip();
    for (i = 0; i < set.length; i++) {
      r = set[i];
      ctx.strokeStyle = aboveCol;
      ctx.lineWidth = 3;
      p = stalkPath(ctx, r, t);
      ctx.stroke();
      /* leaf blade */
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(r.x + r.lean * 0.3, WY - r.h * 0.18);
      ctx.quadraticCurveTo(r.x + r.leaf * 20 + p.sway * 0.6, WY - r.h * 0.55, r.x + r.leaf * 38 + p.sway, WY - r.h * 0.5);
      ctx.stroke();
      if (r.cat) {
        ctx.fillStyle = '#6a4326';
        ctx.beginPath();
        ctx.ellipse(p.tx, p.ty + 12, 4.2, 14, 0.05 * r.lean / 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#8a6a3c'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(p.tx, p.ty - 3); ctx.lineTo(p.tx, p.ty - 12); ctx.stroke();
      }
    }
    ctx.restore();
    ctx.save();
    ctx.beginPath(); ctx.rect(0, WY, W, H - WY); ctx.clip();
    ctx.globalAlpha = belowAlpha;
    ctx.strokeStyle = belowCol;
    ctx.lineWidth = 3;
    for (i = 0; i < set.length; i++) { stalkPath(ctx, set[i], t); ctx.stroke(); }
    ctx.restore();
  }

  Sc.reeds = function (ctx, pal, t, front) {
    var green = U.css(U.mix(pal.hillNear, [120, 190, 80], front ? 0.55 : 0.42));
    var under = U.css(U.mix(pal.waterDeep, [70, 140, 90], 0.45));
    reedPass(ctx, pal, t, front ? REEDS_FRONT : REEDS_BACK, green, under, front ? 0.55 : 0.8);
  };

  var PADS = [];
  (function () {
    var i;
    for (i = 0; i < 12; i++) PADS.push({ x: 940 + i * 27 + U.hash(i * 3) * 14, rx: 17 + U.hash(i * 1.9) * 14, ph: U.hash(i * 8) * 6.28, flower: i % 4 === 1 });
  })();

  Sc.lilies = function (ctx, pal, t) {
    var i, p, bob, k;
    for (i = 0; i < PADS.length; i++) {
      p = PADS[i];
      bob = Math.sin(t * 1.2 + p.ph) * 0.8;
      ctx.fillStyle = U.css(U.mix(pal.hillNear, [90, 190, 110], 0.5));
      ctx.beginPath(); ctx.ellipse(p.x, WY + 2 + bob, p.rx, 4.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.beginPath(); ctx.ellipse(p.x - p.rx * 0.2, WY + 0.6 + bob, p.rx * 0.55, 1.5, 0, 0, Math.PI * 2); ctx.fill();
      if (p.flower) {
        ctx.fillStyle = U.css(U.mix([255, 190, 215], pal.hillNear, 0.25 + pal.star * 0.3));
        for (k = -2; k <= 2; k++) {
          ctx.beginPath();
          ctx.ellipse(p.x + k * 3.4, WY - 3 + bob + Math.abs(k) * 0.8, 3, 6.5, k * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#ffd34d';
        ctx.beginPath(); ctx.arc(p.x, WY - 1 + bob, 2.2, 0, Math.PI * 2); ctx.fill();
      }
    }
  };

  /* ---------------- dock ---------------- */
  Sc.dock = function (ctx, pal, t, shake) {
    var i, x, night = U.clamp((pal.tod - 1.7) / 0.9, 0, 1), g;
    ctx.save();
    if (shake) ctx.translate(0, Math.sin(t * 60) * shake);
    var posts = [40, 135, 238];
    for (i = 0; i < posts.length; i++) {
      x = posts[i];
      var fy = L.floorY(x);
      g = ctx.createLinearGradient(x - 7, 0, x + 7, 0);
      g.addColorStop(0, '#6b4a2e'); g.addColorStop(0.5, '#8a6340'); g.addColorStop(1, '#4e3520');
      ctx.fillStyle = g;
      ctx.fillRect(x - 7, L.DECK_Y + 12, 14, fy - L.DECK_Y - 8);
      ctx.fillStyle = U.css(pal.waterDeep, 0.55);
      ctx.fillRect(x - 7, WY, 14, fy - WY);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.ellipse(x, WY + 1.5, 13, 2.4, 0, 0, Math.PI * 2); ctx.fill();
    }
    /* deck */
    g = ctx.createLinearGradient(0, L.DECK_Y, 0, L.DECK_Y + 15);
    g.addColorStop(0, '#d0a26b'); g.addColorStop(0.2, '#b4834f'); g.addColorStop(1, '#6e4a2c');
    ctx.fillStyle = g;
    ctx.fillRect(-10, L.DECK_Y, L.DOCK_END + 10, 15);
    ctx.strokeStyle = 'rgba(60,35,15,0.55)';
    ctx.lineWidth = 2;
    for (x = 10; x < L.DOCK_END; x += 27) {
      ctx.beginPath(); ctx.moveTo(x, L.DECK_Y + 1); ctx.lineTo(x - 4, L.DECK_Y + 15); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,235,190,0.45)';
    ctx.fillRect(-10, L.DECK_Y, L.DOCK_END + 10, 2);
    ctx.fillStyle = '#5a3b22';
    ctx.fillRect(L.DOCK_END - 4, L.DECK_Y - 2, 8, 17);
    /* rope coil on the end post */
    ctx.strokeStyle = '#d9c28a'; ctx.lineWidth = 2.5;
    for (i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(L.DOCK_END, L.DECK_Y + 2 + i * 4, 8, 2.5, 0, 0, Math.PI * 2); ctx.stroke(); }
    /* bucket */
    ctx.fillStyle = '#7e8fa6';
    ctx.beginPath(); ctx.moveTo(56, L.DECK_Y - 20); ctx.lineTo(86, L.DECK_Y - 20); ctx.lineTo(82, L.DECK_Y); ctx.lineTo(60, L.DECK_Y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a9b8cc';
    ctx.beginPath(); ctx.ellipse(71, L.DECK_Y - 20, 15, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#4b596c'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(71, L.DECK_Y - 20, 14, Math.PI, 0); ctx.stroke();
    /* lantern */
    ctx.fillStyle = '#4a3524';
    ctx.fillRect(10, L.DECK_Y - 70, 5, 72);
    if (night > 0.02) {
      g = ctx.createRadialGradient(13, L.DECK_Y - 78, 4, 13, L.DECK_Y - 78, 120);
      g.addColorStop(0, 'rgba(255,214,120,' + (0.55 * night).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(255,214,120,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-110, L.DECK_Y - 200, 250, 250);
    }
    ctx.fillStyle = '#2a2118';
    U.rr(ctx, 4, L.DECK_Y - 92, 18, 24, 4); ctx.fill();
    ctx.fillStyle = 'rgba(255,214,120,' + (0.35 + 0.65 * night).toFixed(3) + ')';
    U.rr(ctx, 7, L.DECK_Y - 89, 12, 18, 3); ctx.fill();
    ctx.restore();
  };

  /* ---------------- spot labels, drawn subtly under the surface ---------------- */
  Sc.zoneHints = function (ctx, pal, rodMaxX, activeId, t) {
    var i, z, cx, a, reach;
    ctx.save();
    ctx.textAlign = 'center';
    for (i = 0; i < L.ZONES.length; i++) {
      z = L.ZONES[i];
      reach = z.x0 < rodMaxX;
      cx = (z.x0 + Math.min(z.x1, rodMaxX + 30)) / 2;
      a = (activeId === z.id ? 0.9 : 0.36) * (reach ? 1 : 0.5);
      ctx.strokeStyle = 'rgba(255,255,255,' + (a * 0.55).toFixed(3) + ')';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(z.x0 + 8, WY + 11); ctx.lineTo(Math.min(z.x1, rodMaxX + 30) - 8, WY + 11);
      ctx.stroke();
      ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(3) + ')';
      ctx.fillText(z.name.toUpperCase() + (reach ? '' : ' · OUT OF REACH'), cx, WY + 28);
      if (i > 0) {
        ctx.strokeStyle = 'rgba(255,255,255,0.1)';
        ctx.setLineDash([4, 8]);
        ctx.beginPath(); ctx.moveTo(z.x0, WY + 4); ctx.lineTo(z.x0, L.floorY(z.x0)); ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    ctx.restore();
  };
})(window.MC = window.MC || {});

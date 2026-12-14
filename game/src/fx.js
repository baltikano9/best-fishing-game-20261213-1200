/* fx.js - short-lived visual effects: surface ripple rings, water droplets, bubbles,
   floating text pops and sparkles. Pure data + draw, no game rules. */
(function (MC) {
  'use strict';
  var U = MC.U, L = MC.Lake;
  var Fx = MC.Fx = {};
  var rings = [], drops = [], bubbles = [], pops = [], sparks = [];

  Fx.reset = function () { rings.length = 0; drops.length = 0; bubbles.length = 0; pops.length = 0; sparks.length = 0; };

  /* ripple ring on the surface line; drawn as a flat ellipse */
  Fx.ring = function (x, maxR, life, alpha) {
    rings.push({ x: x, r: 2, max: maxR || 40, t: 0, life: life || 1.2, a: alpha === undefined ? 0.8 : alpha });
  };

  /* burst of droplets from the surface */
  Fx.splash = function (x, n, power) {
    var i, a, sp;
    power = power || 1;
    for (i = 0; i < n; i++) {
      a = -Math.PI / 2 + (Math.random() - 0.5) * 1.5;
      sp = (120 + Math.random() * 280) * power;
      drops.push({ x: x + (Math.random() - 0.5) * 10, y: L.WATER_Y - 2, vx: Math.cos(a) * sp * 0.5, vy: Math.sin(a) * sp, r: 1.6 + Math.random() * 2.2, life: 1.4 });
    }
    Fx.ring(x, 34 * power + 10, 1.0, 0.85);
    Fx.ring(x, 58 * power + 14, 1.5, 0.5);
  };

  /* droplets thrown from a fish flying through the air */
  Fx.sprinkle = function (x, y, n) {
    var i;
    for (i = 0; i < n; i++) {
      drops.push({ x: x + (Math.random() - 0.5) * 30, y: y + (Math.random() - 0.5) * 10, vx: (Math.random() - 0.5) * 120, vy: 20 + Math.random() * 90, r: 1.4 + Math.random() * 1.8, life: 1.2 });
    }
  };

  Fx.bubble = function (x, y) {
    bubbles.push({ x: x, y: y, vy: -(26 + Math.random() * 30), r: 1.5 + Math.random() * 2.5, t: 0, ph: Math.random() * 6 });
  };

  Fx.pop = function (text, x, y, color, size) {
    pops.push({ text: text, x: x, y: y, color: color || '#fff6e0', size: size || 22, t: 0, life: 1.6 });
  };

  Fx.sparkle = function (x, y, n) {
    var i;
    for (i = 0; i < n; i++) {
      sparks.push({ x: x + (Math.random() - 0.5) * 160, y: y + (Math.random() - 0.5) * 90, t: Math.random() * 0.4, life: 0.9 + Math.random() * 0.8, s: 4 + Math.random() * 7 });
    }
  };

  Fx.update = function (dt) {
    var i, d, r;
    /* keep the pools bounded so a long session never slows down */
    if (rings.length > 60) rings.splice(0, rings.length - 60);
    if (drops.length > 160) drops.splice(0, drops.length - 160);
    if (bubbles.length > 40) bubbles.splice(0, bubbles.length - 40);
    for (i = rings.length - 1; i >= 0; i--) {
      r = rings[i]; r.t += dt; r.r = r.max * U.outCubic(r.t / r.life);
      if (r.t >= r.life) rings.splice(i, 1);
    }
    for (i = drops.length - 1; i >= 0; i--) {
      d = drops[i];
      d.vy += 900 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.life -= dt;
      if (d.life <= 0 || (d.vy > 0 && d.y > L.WATER_Y && d.y - d.vy * dt <= L.WATER_Y)) {
        if (d.life > 0 && Math.random() < 0.35) Fx.ring(d.x, 9 + Math.random() * 6, 0.7, 0.55);
        drops.splice(i, 1);
      }
    }
    for (i = bubbles.length - 1; i >= 0; i--) {
      d = bubbles[i]; d.t += dt; d.y += d.vy * dt; d.x += Math.sin(d.t * 5 + d.ph) * 8 * dt;
      if (d.y < L.WATER_Y + 2) bubbles.splice(i, 1);
    }
    for (i = pops.length - 1; i >= 0; i--) {
      d = pops[i]; d.t += dt; d.y -= 34 * dt;
      if (d.t >= d.life) pops.splice(i, 1);
    }
    for (i = sparks.length - 1; i >= 0; i--) {
      d = sparks[i]; d.t += dt;
      if (d.t >= d.life) sparks.splice(i, 1);
    }
  };

  /* below-surface and surface layer: rings and bubbles */
  Fx.drawWater = function (ctx) {
    var i, r, d, a;
    ctx.save();
    ctx.lineWidth = 1.8;
    for (i = 0; i < rings.length; i++) {
      r = rings[i];
      a = r.a * (1 - r.t / r.life);
      ctx.strokeStyle = 'rgba(255,255,255,' + a.toFixed(3) + ')';
      ctx.beginPath();
      ctx.ellipse(r.x, L.WATER_Y + 2, r.r, Math.max(1.5, r.r * 0.2), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(220,245,255,0.55)';
    ctx.lineWidth = 1;
    for (i = 0; i < bubbles.length; i++) {
      d = bubbles[i];
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  };

  /* above-water layer: droplets, sparkles, text pops */
  Fx.drawTop = function (ctx) {
    var i, d, a, k;
    ctx.save();
    ctx.fillStyle = 'rgba(235,250,255,0.9)';
    for (i = 0; i < drops.length; i++) {
      d = drops[i];
      ctx.globalAlpha = U.clamp(d.life * 1.5, 0, 1);
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (i = 0; i < sparks.length; i++) {
      d = sparks[i];
      if (d.t < 0) continue;
      k = d.t / d.life;
      a = Math.sin(Math.PI * k);
      ctx.fillStyle = 'rgba(255,240,170,' + a.toFixed(3) + ')';
      ctx.beginPath();
      ctx.moveTo(d.x, d.y - d.s * a); ctx.lineTo(d.x + d.s * 0.25, d.y - d.s * 0.25);
      ctx.lineTo(d.x + d.s * a, d.y); ctx.lineTo(d.x + d.s * 0.25, d.y + d.s * 0.25);
      ctx.lineTo(d.x, d.y + d.s * a); ctx.lineTo(d.x - d.s * 0.25, d.y + d.s * 0.25);
      ctx.lineTo(d.x - d.s * a, d.y); ctx.lineTo(d.x - d.s * 0.25, d.y - d.s * 0.25);
      ctx.closePath(); ctx.fill();
    }
    for (i = 0; i < pops.length; i++) {
      d = pops[i];
      U.text(ctx, d.text, d.x, d.y, {
        font: '800 ' + d.size + 'px "Segoe UI", system-ui, sans-serif', color: d.color, align: 'center',
        alpha: U.clamp(1.6 - d.t / d.life * 1.6, 0, 1), stroke: 'rgba(5,20,40,0.7)', strokeWidth: 4
      });
    }
    ctx.restore();
  };
})(window.MC = window.MC || {});

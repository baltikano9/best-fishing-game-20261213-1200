/* render.js - draws one frame of the world in the right order: sky, hills, water, shadows under
   the surface, dock, the line / bobber / fish on the hook, angler, foreground reeds, effects,
   then HUD and whichever screen is open. */
(function (MC) {
  'use strict';
  var U = MC.U, L = MC.Lake, Sp = MC.Species, Sc = MC.Scenery, Fx = MC.Fx, An = MC.Angler, Eco = MC.Eco;
  var Render = MC.Render = {};
  var WY = L.WATER_Y;

  function lineColor(T) {
    var white = [236, 250, 242], yellow = [255, 226, 110], red = [255, 90, 70];
    return T < 0.55 ? U.mix(white, yellow, T / 0.55 * 0.55) : U.mix(yellow, red, U.clamp((T - 0.55) / 0.3, 0, 1));
  }

  function strokeLine(ctx, x0, y0, x1, y1, sag, col, width) {
    ctx.strokeStyle = col; ctx.lineWidth = width; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag, x1, y1);
    ctx.stroke();
  }

  function arrow(ctx, x, y, ang, size, col, a) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(ang);
    ctx.globalAlpha = a;
    ctx.fillStyle = col; ctx.strokeStyle = 'rgba(60,20,0,0.8)'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(size, 0); ctx.lineTo(-size * 0.1, -size * 0.85); ctx.lineTo(-size * 0.1, -size * 0.38);
    ctx.lineTo(-size, -size * 0.38); ctx.lineTo(-size, size * 0.38); ctx.lineTo(-size * 0.1, size * 0.38);
    ctx.lineTo(-size * 0.1, size * 0.85); ctx.closePath();
    ctx.stroke(); ctx.fill();
    ctx.restore();
  }

  function drawLure(ctx, x, y, lvl, t) {
    var cols = ['#f0a0b4', '#d7e0ea', '#7ef0c4'];
    ctx.save();
    if (lvl === 2) {
      var g = ctx.createRadialGradient(x, y, 2, x, y, 22);
      g.addColorStop(0, 'rgba(126,240,196,0.55)'); g.addColorStop(1, 'rgba(126,240,196,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 24, y - 24, 48, 48);
    }
    ctx.fillStyle = cols[lvl] || cols[0];
    ctx.beginPath(); ctx.ellipse(x, y, 7, 3.2, 0.3 + Math.sin(t * 3) * 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#cfd6de'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x + 1, y + 6, 4, 0.3, 3.4); ctx.stroke();
    ctx.restore();
  }

  function drawBobber(ctx, S, t) {
    var b = S.bob, x = b.x, y = b.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#f4f4f4';
    ctx.beginPath(); ctx.arc(0, 0, 7.5, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#e8453c';
    ctx.beginPath(); ctx.arc(0, 0, 7.5, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#e8453c';
    ctx.fillRect(-1.2, -16, 2.4, 9);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.ellipse(-2.5, -3.5, 2, 1.4, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (S.phase === 'bite') {
      var pulse = 1 + Math.sin(t * 22) * 0.1;
      ctx.save();
      ctx.translate(x, y - 56); ctx.scale(pulse, pulse);
      ctx.fillStyle = '#ffd24a'; ctx.strokeStyle = '#7a3b00'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-6, 16); ctx.lineTo(0, 27); ctx.lineTo(6, 16); ctx.closePath(); ctx.fill();
      U.text(ctx, '!', 0, 11, { font: '900 32px "Segoe UI", system-ui, sans-serif', color: '#7a1a00', align: 'center', shadow: false });
      ctx.restore();
    }
  }

  function drawCastPreview(ctx, S, t) {
    var tx = MC.Cast.aimX(S), x0 = L.REST_TIP.x, y0 = L.REST_TIP.y - 6, y1 = WY - 3, peak = 110 + 150 * S.power, i, u, zone = L.zoneAt(tx);
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (i = 1; i < 22; i++) {
      u = i / 22;
      ctx.beginPath();
      ctx.arc(U.lerp(x0, tx, u), U.lerp(y0, y1, u) - peak * 4 * u * (1 - u), 2.4 - u * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    var cols = { open: '#4fc3f7', deep: '#8c9eff', reeds: '#8be28f' };
    var r = 22 + Math.sin(t * 8) * 3;
    ctx.strokeStyle = cols[zone.id]; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(tx, WY + 3, r, r * 0.22, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(tx, WY + 3, r * 0.5, r * 0.11, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  Render.draw = function (ctx, S, t) {
    var pal = L.palette(S.tod), i, f, w = S.w, tip, wc, col, h, mx, my, dist, sag, lc, g;
    var rod = Eco.rod(S);
    ctx.save();
    if (S.shake > 0.03) ctx.translate(Math.sin(t * 91) * S.shake * 2.4, Math.cos(t * 73) * S.shake * 1.8);

    Sc.sky(ctx, pal, t);
    Sc.hills(ctx, pal, t, false);
    Sc.water(ctx, pal, t);
    Sc.floor(ctx, pal, t);
    Sc.reeds(ctx, pal, t, false);

    var active = S.phase === 'charge' ? L.zoneAt(MC.Cast.aimX(S)).id : (S.bob.vis && S.phase !== 'cast' ? L.zoneAt(S.bob.x).id : null);
    Sc.zoneHints(ctx, pal, rod.maxX, active, t);

    /* fish swimming under the surface: dark silhouettes, the one near the lure is revealed */
    for (i = 0; i < S.ambient.length; i++) {
      f = S.ambient[i];
      if (f.state === 'hooked' || f.fade < 0.02) continue;
      wc = Sc.waterAt(pal, f.y);
      col = U.css(U.mix(wc, [3, 10, 24], 0.5));
      var reveal = f === S.target && w && (w.state === 'inspect' || w.state === 'bite');
      Sp.draw(ctx, f.id, f.x, f.y, {
        len: f.len, dir: f.dir, phase: f.ph, sway: reveal ? 0.9 : 0.5, tilt: Math.sin(f.ph * 0.3) * 0.05,
        shadow: reveal ? null : col, alpha: (reveal ? 0.92 : 0.8) * f.fade
      });
    }

    Sc.dock(ctx, pal, t, S.shake > 0.03 ? S.shake * 1.3 : 0);
    Fx.drawWater(ctx);
    Sc.surface(ctx, pal, t);
    Sc.lilies(ctx, pal, t);

    /* line, bobber, fish on the hook */
    tip = An.tip(S);
    var ph = S.phase;
    if (ph === 'cast' || ph === 'wait' || ph === 'bite' || ph === 'reel') {
      dist = Math.abs(S.bob.x - tip.x);
      sag = ph === 'cast' ? 8 : 14 + dist * 0.05;
      strokeLine(ctx, tip.x, tip.y, S.bob.x, S.bob.y - 14, sag, 'rgba(255,255,255,0.88)', 1.5);
      if (ph === 'wait' || ph === 'bite') {
        var ly = Math.min(WY + 76, L.floorY(S.bob.x) - 34);
        ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(S.bob.x, S.bob.y + 6); ctx.lineTo(S.bob.x, ly); ctx.stroke();
        drawLure(ctx, S.bob.x, ly, S.gear.lure, t);
      }
      if (S.bob.vis) drawBobber(ctx, S, t);
    } else if (ph === 'fight' && S.f) {
      f = S.f;
      h = Math.atan2(tip.y - f.y, tip.x - f.x);
      var mouthX = f.x + Math.cos(h) * f.len * 0.5, mouthY = f.y + Math.sin(h) * f.len * 0.5;
      dist = Math.sqrt((mouthX - tip.x) * (mouthX - tip.x) + (mouthY - tip.y) * (mouthY - tip.y));
      sag = Math.pow(1 - U.clamp(f.T, 0, 1), 1.5) * 70 * Math.min(1, dist / 500) + 3;
      lc = lineColor(f.T);
      if (f.T > 0.6) strokeLine(ctx, tip.x, tip.y, mouthX, mouthY, sag, U.css(lc, 0.28), 6 + f.T * 4);
      Sp.draw(ctx, f.id, f.x, f.y, { len: f.len, heading: h, phase: f.ph, sway: 1.3 + (f.mode === 'surge' ? 0.6 : 0) });
      strokeLine(ctx, tip.x, tip.y, mouthX, mouthY, sag, U.css(lc), 1.6 + f.T * 1.6);
      /* surge telegraph */
      if (f.mode === 'warn' || f.mode === 'surge') {
        var ty = f.surge.type, dx = ty === 'left' ? -1 : (ty === 'right' ? 1 : 0), dy = ty === 'dive' ? 1 : (ty === 'leap' ? -1 : 0);
        var a = f.mode === 'warn' ? 0.7 + 0.3 * Math.sin(t * 24) : 0.55;
        var off = f.len * 0.55 + 34 + (f.mode === 'warn' ? Math.sin(t * 18) * 5 : 0);
        arrow(ctx, U.clamp(f.x + dx * off, 40, 1240), U.clamp(f.y + dy * off, 100, 700), Math.atan2(dy, dx), f.mode === 'warn' ? 24 : 19, '#ffb23c', a);
        if (f.mode === 'warn') {
          U.text(ctx, '!', f.x, f.y - f.len * 0.3 - 24 + (dy < 0 ? -30 : 0), { font: '900 38px "Segoe UI", system-ui, sans-serif', color: '#ffd24a', align: 'center', stroke: '#7a3b00', strokeWidth: 6 });
        }
      }
    } else if (ph === 'land' && S.land) {
      var l = S.land, lh = l.heading;
      /* the fish leads with its hooked mouth; the line runs back to the rod tip */
      strokeLine(ctx, tip.x, tip.y, l.x + Math.cos(lh) * l.len * 0.5, l.y + Math.sin(lh) * l.len * 0.5, 8, 'rgba(255,255,255,0.85)', 1.6);
      Sp.draw(ctx, l.id, l.x, l.y, { len: l.len, heading: lh, phase: l.sway, sway: 1.8 });
    } else if (ph === 'fail' && S.fail) {
      var fl = S.fail, k = U.clamp(fl.t / 1.6, 0, 1);
      ctx.globalAlpha = 1 - k * k;
      strokeLine(ctx, fl.tipX, fl.tipY, fl.tipX + 18 + k * 8, fl.tipY + 40 + k * 150, 20 * (1 - k), 'rgba(255,255,255,0.85)', 1.4);
      ctx.globalAlpha = 1;
    }
    if (ph === 'charge') drawCastPreview(ctx, S, t);

    An.draw(ctx, pal, S, t);

    /* the catch lying on the dock, in front of the angler */
    if (S.deckFish && ph === 'card') {
      var df = S.deckFish, len = Math.min(df.len * 0.9, 150), dt = S.card ? S.card.t : 3;
      var flop = Math.max(0, 1 - dt / 1.6);
      Sp.draw(ctx, df.id, 112, L.DECK_Y - len * Sp.BY_ID[df.id].H - 3 - Math.abs(Math.sin(dt * 10)) * 14 * flop, {
        len: len, dir: -1, tilt: Math.sin(dt * 14) * 0.2 * flop, phase: dt * 18, sway: 0.5 * flop + 0.05
      });
    }

    Sc.reeds(ctx, pal, t, true);

    Fx.drawTop(ctx);

    /* mood: tint and vignette */
    if (pal.dark > 0.01) {
      ctx.fillStyle = 'rgba(8,10,46,' + (pal.dark * 0.9).toFixed(3) + ')';
      ctx.fillRect(0, 0, U.W, U.H);
    }
    g = ctx.createRadialGradient(640, 360, 380, 640, 360, 820);
    g.addColorStop(0, 'rgba(0,12,32,0)');
    g.addColorStop(1, 'rgba(0,12,32,0.3)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, U.W, U.H);
    ctx.restore();
  };
})(window.MC = window.MC || {});

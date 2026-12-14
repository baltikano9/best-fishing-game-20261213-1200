/* angler.js - the person on the dock and their rod. The rod is a curved polyline whose bend
   follows line tension, so the player can read a strain in the rod as well as in the meter. */
(function (MC) {
  'use strict';
  var U = MC.U, L = MC.Lake;
  var An = MC.Angler = {};
  var ROD_LEN = 195, GRIP = 34, SEGS = 16;

  /* Polyline of the rod from the grip end to the tip. a = heading, bend = total curl (radians). */
  An.rodPoints = function (a, bend) {
    var B = L.ROD_BASE, ux = Math.cos(a), uy = Math.sin(a);
    var x = B.x - ux * GRIP, y = B.y - uy * GRIP, pts = [[x, y]], i, h, seg = ROD_LEN / SEGS;
    for (i = 1; i <= SEGS; i++) {
      h = a + bend * Math.pow(i / SEGS, 1.7);
      x += Math.cos(h) * seg; y += Math.sin(h) * seg;
      pts.push([x, y]);
    }
    return pts;
  };
  /* body lean while charging and the idle breathing bob move the whole rod a few pixels */
  function offsets(S) {
    return { lean: S.phase === 'charge' ? -S.power * 7 : 0, bob: Math.sin(S.time * 2) * 0.8 };
  }
  An.tip = function (S) {
    var pts = An.rodPoints(S.rod.a, S.rod.bend), p = pts[pts.length - 1], o = offsets(S);
    return { x: p[0] + o.lean, y: p[1] + o.bob };
  };

  /* Ease the rod toward the pose the current phase asks for. */
  An.update = function (S, dt) {
    var ta = -0.62, tb = 0.16, f = S.f, ph = S.phase;
    if (ph === 'charge') {
      ta = -0.62 - 0.95 * S.power; tb = 0.1 + 0.55 * S.power;
    } else if (ph === 'cast') {
      if (S.castT < 0.14) { ta = -0.12; tb = 0.9; }
      else { ta = -0.5; tb = 0.2; }
    } else if (ph === 'wait') {
      tb = 0.18 + S.bob.twitch * 0.25;
    } else if (ph === 'bite') {
      ta = -0.66; tb = 0.32 + Math.sin(S.time * 40) * 0.05;
    } else if (ph === 'fight' && f) {
      ta = -0.68 + (f.mode === 'surge' ? 0.12 : 0) - f.T * 0.1;
      tb = 0.3 + 0.95 * U.clamp(f.T, 0, 1.1);
    } else if (ph === 'land') {
      tb = 0.5;
    }
    var k = ph === 'cast' && S.castT < 0.14 ? 40 : 11;
    S.rod.a += (ta - S.rod.a) * Math.min(1, dt * k);
    S.rod.bend += (tb - S.rod.bend) * Math.min(1, dt * (k * 0.9));
    S.bob.twitch = Math.max(0, S.bob.twitch - dt * 3.5);
  };

  An.draw = function (ctx, pal, S, t) {
    var B = L.ROD_BASE, a = S.rod.a, bend = S.rod.bend;
    var off = offsets(S), lean = off.lean, bob = off.bob;
    var dark = U.clamp(pal.star * 0.5 + pal.dark, 0, 0.5);
    var jacket = U.mixHex('#e0663d', '#5a3a58', dark);
    var jacketDk = U.mixHex('#b84a2a', '#3c2848', dark);
    var jeans = U.mixHex('#3d5a80', '#1c2a48', dark);
    var skin = U.mixHex('#f0c39a', '#b08a78', dark);
    var hat = U.mixHex('#e8c35a', '#9a8560', dark);
    var hatBand = U.mixHex('#b8452f', '#6a3040', dark);
    var i;

    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    /* boots + legs */
    ctx.fillStyle = '#2e211b';
    U.rr(ctx, 146 + lean * 0.2, 408, 22, 12, 4); ctx.fill();
    U.rr(ctx, 170 + lean * 0.2, 408, 24, 12, 4); ctx.fill();
    ctx.strokeStyle = jeans; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(158 + lean * 0.3, 380 + bob); ctx.lineTo(156 + lean * 0.2, 410); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(178 + lean * 0.3, 380 + bob); ctx.lineTo(182 + lean * 0.2, 410); ctx.stroke();

    ctx.translate(lean, bob);
    /* torso */
    var g = ctx.createLinearGradient(150, 0, 192, 0);
    g.addColorStop(0, jacketDk); g.addColorStop(0.5, jacket); g.addColorStop(1, jacketDk);
    ctx.fillStyle = g;
    U.rr(ctx, 148, 328, 44, 58, 13); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,200,0.5)';
    ctx.fillRect(168, 332, 3, 52);
    ctx.fillStyle = jacketDk;
    U.rr(ctx, 152, 360, 14, 11, 3); ctx.fill();

    /* head */
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(172, 312, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2a1a12';
    ctx.beginPath(); ctx.arc(179, 312, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(120,50,30,0.7)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(181, 318, 4, 0.2, 1.7); ctx.stroke();
    /* bucket hat */
    ctx.fillStyle = hat;
    ctx.beginPath(); ctx.ellipse(173, 303, 25, 5.5, -0.04, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(156, 303); ctx.quadraticCurveTo(156, 281, 173, 281); ctx.quadraticCurveTo(190, 281, 190, 303);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = hatBand;
    ctx.fillRect(156, 296, 34, 5);

    /* arms and hands reach the grip */
    var ux = Math.cos(a), uy = Math.sin(a);
    var h1 = { x: B.x, y: B.y }, h2 = { x: B.x - ux * 24, y: B.y - uy * 24 };
    ctx.strokeStyle = jacket; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(182, 344); ctx.lineTo(200, 366); ctx.lineTo(h1.x - 2, h1.y - 1); ctx.stroke();
    ctx.strokeStyle = jacketDk; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(160, 344); ctx.lineTo(172, 372); ctx.lineTo(h2.x, h2.y); ctx.stroke();
    ctx.restore();

    /* rod, drawn over the hands */
    ctx.save();
    ctx.translate(0, 0);
    ctx.lineCap = 'round';
    var pts = An.rodPoints(a, bend);
    for (i = 0; i < pts.length - 1; i++) {
      ctx.strokeStyle = i < 3 ? '#2f2a2a' : (i < 12 ? '#6a4326' : '#8b5e34');
      ctx.lineWidth = i < 3 ? 7 : 4.2 - 2.6 * (i / pts.length);
      ctx.beginPath(); ctx.moveTo(pts[i][0] + lean, pts[i][1] + bob); ctx.lineTo(pts[i + 1][0] + lean, pts[i + 1][1] + bob); ctx.stroke();
    }
    /* reel */
    ctx.fillStyle = '#c9ced6';
    ctx.beginPath(); ctx.arc(pts[1][0] + lean + 2, pts[1][1] + bob + 8, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#59616e'; ctx.lineWidth = 1.5; ctx.stroke();
    /* rod guides */
    ctx.fillStyle = '#d8d8d8';
    for (i = 4; i < pts.length - 1; i += 3) { ctx.beginPath(); ctx.arc(pts[i][0] + lean, pts[i][1] + bob - 2.5, 1.5, 0, Math.PI * 2); ctx.fill(); }
    /* hands */
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(h1.x + lean, h1.y + bob, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(h2.x + lean, h2.y + bob, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };
})(window.MC = window.MC || {});

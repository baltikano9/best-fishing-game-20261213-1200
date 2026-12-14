/* screens.js - full-screen and overlay UI: title, the catch card, the end-of-day log and the
   tackle shop. Buttons register themselves each frame so main.js can hit-test clicks. */
(function (MC) {
  'use strict';
  var U = MC.U, L = MC.Lake, Sp = MC.Species, Eco = MC.Eco, Hud = MC.Hud;
  var Scr = MC.Screens = {};
  var SANS = '"Segoe UI", system-ui, sans-serif', SERIF = 'Georgia, "Times New Roman", serif';
  var GOLD = '#ffd479', CREAM = '#fff6e0', DIM = 'rgba(255,246,224,0.64)';
  var buttons = [];

  Scr.resetButtons = function () { buttons.length = 0; };
  Scr.hit = function (x, y) {
    var i, b;
    for (i = buttons.length - 1; i >= 0; i--) {
      b = buttons[i];
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.id;
    }
    return null;
  };
  Scr.isEnabled = function (id) {
    var i;
    for (i = 0; i < buttons.length; i++) if (buttons[i].id === id) return !buttons[i].disabled;
    return false;
  };

  /* o: {primary, disabled, sub, key} */
  function button(ctx, S, id, x, y, w, h, text, o) {
    o = o || {};
    var hover = !o.disabled && S.mouse.x >= x && S.mouse.x <= x + w && S.mouse.y >= y && S.mouse.y <= y + h;
    buttons.push({ id: id, x: x, y: y, w: w, h: h, disabled: !!o.disabled });
    ctx.save();
    ctx.shadowColor = 'rgba(0,10,25,0.45)'; ctx.shadowBlur = hover ? 20 : 12; ctx.shadowOffsetY = 4;
    U.rr(ctx, x, y, w, h, h / 2.6);
    var g = ctx.createLinearGradient(0, y, 0, y + h);
    if (o.disabled) { g.addColorStop(0, 'rgba(70,86,108,0.8)'); g.addColorStop(1, 'rgba(46,60,80,0.8)'); }
    else if (o.primary) { g.addColorStop(0, hover ? '#ffe39a' : '#ffd479'); g.addColorStop(1, hover ? '#f5a93a' : '#e8932a'); }
    else { g.addColorStop(0, hover ? '#52b7c9' : '#3a98ab'); g.addColorStop(1, hover ? '#2a7d92' : '#1f6579'); }
    ctx.fillStyle = g; ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(255,255,255,' + (hover ? 0.7 : 0.35) + ')'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
    U.text(ctx, text, x + w / 2, y + h / 2 + 7, {
      font: '800 ' + (o.size || 20) + 'px ' + SANS, align: 'center', color: o.disabled ? 'rgba(210,222,235,0.6)' : (o.primary ? '#3a2200' : '#ffffff'), shadow: false
    });
    if (o.sub) U.text(ctx, o.sub, x + w / 2, y + h - 8, { font: '600 11px ' + SANS, align: 'center', color: o.primary ? 'rgba(58,34,0,0.7)' : DIM, shadow: false });
  }

  function dim(ctx, a) { ctx.fillStyle = 'rgba(3,10,26,' + a + ')'; ctx.fillRect(0, 0, U.W, U.H); }

  /* ---------------- title ---------------- */
  Scr.title = function (ctx, S, t) {
    var g, i, cx, cards = [
      ['HOLD  SPACE / MOUSE', 'Charge a cast, release to throw. Land it in Open Water, the Deep Hole or the Reeds.'],
      ['CLICK / SPACE on  "!"', 'Hook only when the bobber plunges. Small twitches are nibbles: wait.'],
      ['HOLD to REEL', 'Release the moment a fish surges. Keep tension out of the red.'],
      ['12 CASTS A DAY', 'Dawn to night. Sell your catch and upgrade rod, lure and line.']
    ];
    g = ctx.createRadialGradient(640, 130, 40, 640, 130, 520);
    g.addColorStop(0, 'rgba(8,24,52,0.5)'); g.addColorStop(1, 'rgba(8,24,52,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, U.W, 440);

    var tg = ctx.createLinearGradient(0, 40, 0, 120);
    tg.addColorStop(0, '#fff6d0'); tg.addColorStop(1, '#ffc65a');
    U.text(ctx, 'MOONLIT CATCH', 640, 108, { font: '800 80px ' + SERIF, color: tg, align: 'center', stroke: 'rgba(24,36,80,0.85)', strokeWidth: 10, shadowBlur: 14 });
    U.text(ctx, 'A day on the lake, from first light to the moon', 640, 146, { font: 'italic 600 21px ' + SERIF, color: '#fff', align: 'center', stroke: 'rgba(24,36,80,0.6)', strokeWidth: 5 });

    for (i = 0; i < cards.length; i++) {
      cx = 100 + i * 272;
      U.panel(ctx, cx, 168, 256, 92, { r: 12, alpha: 0.74 });
      U.text(ctx, cards[i][0], cx + 14, 192, { font: '800 14px ' + SANS, color: GOLD, shadow: false });
      ctx.font = '500 13px ' + SANS;
      var lines = U.wrap(ctx, cards[i][1], 228), j;
      for (j = 0; j < lines.length && j < 3; j++) U.text(ctx, lines[j], cx + 14, 214 + j * 17, { font: '500 13px ' + SANS, color: CREAM, shadow: false });
    }
    var pulse = 1 + Math.sin(t * 3) * 0.025;
    ctx.save();
    ctx.translate(640, 304); ctx.scale(pulse, pulse); ctx.translate(-640, -304);
    button(ctx, S, 'begin', 490, 276, 300, 58, 'CAST OFF', { primary: true, size: 22, sub: 'click or press SPACE' });
    ctx.restore();
    U.text(ctx, 'R retrieve  ·  M sound on/off', 1262, 706, { font: '600 13px ' + SANS, color: DIM, align: 'right' });
  };

  /* ---------------- catch card (over the sky, water stays clear) ---------------- */
  Scr.card = function (ctx, S, t) {
    var cd = S.card;
    if (!cd) return;
    var c = cd.c, sp = Sp.BY_ID[c.id], k = U.clamp(cd.t / 0.35, 0, 1), sc = 0.82 + 0.18 * U.outCubic(k) + Math.sin(U.clamp(cd.t / 0.5, 0, 1) * Math.PI) * 0.03;
    var x = 400, y = 78, w = 480, h = 292, shown = c.w * U.smooth(cd.t / 0.8);
    var fl = cd.flags, rare = fl.newSpecies || fl.trophy || c.id === 'koi';
    ctx.save();
    ctx.globalAlpha = k;
    ctx.translate(640, y + h / 2); ctx.scale(sc, sc); ctx.translate(-640, -(y + h / 2));
    U.panel(ctx, x, y, w, h, { r: 18, alpha: 0.9, stroke: rare ? 'rgba(255,214,120,0.85)' : 'rgba(190,225,255,0.35)' });

    var g = ctx.createRadialGradient(640, y + 112, 10, 640, y + 112, 190);
    g.addColorStop(0, rare ? 'rgba(255,214,120,0.5)' : 'rgba(150,210,255,0.3)'); g.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = g; ctx.fillRect(x, y, w, 230);

    var len = U.clamp(Sp.lenFor(c.id, c.w) * 1.7, 150, 320);
    Sp.draw(ctx, c.id, 640, y + 118 + Math.sin(t * 2) * 3, { len: len, dir: 1, sway: 0.5, phase: t * 3, tilt: -0.05 });

    var bx = x + 18;
    if (fl.newSpecies) { badge(ctx, 'NEW SPECIES', bx, y + 18, '#6fe3c1'); bx += 128; }
    if (fl.trophy) { badge(ctx, 'TROPHY', bx, y + 18, GOLD); bx += 90; }
    if (fl.newBest) badge(ctx, 'PERSONAL BEST', bx, y + 18, '#ff9ec2');
    U.text(ctx, '#' + c.n + ' today', x + w - 18, y + 36, { font: '700 14px ' + SANS, color: DIM, align: 'right', shadow: false });

    U.text(ctx, sp.name, 640, y + 220, { font: '800 30px ' + SERIF, align: 'center', color: CREAM });
    U.text(ctx, U.kg(shown), x + 28, y + 266, { font: '800 30px ' + SANS, color: '#fff' });
    Hud.coinIcon(ctx, x + w - 150, y + 257, 12);
    U.text(ctx, '+' + U.fmt(c.value * U.smooth(cd.t / 0.8)), x + w - 28, y + 267, { font: '800 30px ' + SANS, color: GOLD, align: 'right' });
    U.text(ctx, sp.note, 640, y + 250, { font: 'italic 500 13px ' + SERIF, color: DIM, align: 'center', shadow: false });
    ctx.restore();
  };

  function badge(ctx, text, x, y, col) {
    ctx.font = '800 12px ' + SANS;
    var w = ctx.measureText(text).width + 18;
    U.rr(ctx, x, y, w, 24, 12);
    ctx.fillStyle = col; ctx.fill();
    U.text(ctx, text, x + w / 2, y + 17, { font: '800 12px ' + SANS, color: '#2a1a00', align: 'center', shadow: false });
  }

  /* ---------------- end-of-day log ---------------- */
  Scr.summary = function (ctx, S, t) {
    var sum = Eco.summarize(S.today.catches), tot = sum.total, i, r, ry, sp;
    dim(ctx, 0.62);
    U.panel(ctx, 80, 52, 1120, 616, { r: 20, alpha: 0.93 });
    U.text(ctx, 'DAY ' + S.day + ' COMPLETE', 124, 114, { font: '800 40px ' + SERIF, color: GOLD });
    U.text(ctx, S.today.casts + ' casts  ·  ' + tot.count + ' fish landed  ·  ' + S.today.snaps + ' lines snapped  ·  ' + S.today.escapes + ' got away',
      124, 144, { font: '600 16px ' + SANS, color: DIM, shadow: false });

    /* log table */
    var tx = 124, hy = 196;
    U.text(ctx, 'CATCH LOG', tx, hy - 18, { font: '800 12px ' + SANS, color: '#7ee7ff', shadow: false });
    U.text(ctx, 'SPECIES', tx + 126, hy, { font: '700 11px ' + SANS, color: DIM, shadow: false });
    U.text(ctx, 'CAUGHT', 470, hy, { font: '700 11px ' + SANS, color: DIM, align: 'right', shadow: false });
    U.text(ctx, 'BEST', 590, hy, { font: '700 11px ' + SANS, color: DIM, align: 'right', shadow: false });
    U.text(ctx, 'VALUE', 714, hy, { font: '700 11px ' + SANS, color: DIM, align: 'right', shadow: false });
    for (i = 0; i < sum.rows.length; i++) {
      r = sum.rows[i]; sp = Sp.BY_ID[r.id];
      ry = hy + 10 + i * 54;
      U.rr(ctx, tx - 10, ry, 610, 48, 10);
      ctx.fillStyle = r.count ? 'rgba(120,190,230,0.13)' : 'rgba(255,255,255,0.04)'; ctx.fill();
      ctx.save();
      ctx.globalAlpha = r.count ? 1 : 0.28;
      Sp.draw(ctx, r.id, tx + 56, ry + 25, { len: 82, dir: 1, sway: 0.2, phase: t * 2 + i, shadow: r.count ? null : '#8aa0b8' });
      ctx.restore();
      U.text(ctx, sp.name, tx + 126, ry + 30, { font: '700 18px ' + SANS, color: r.count ? CREAM : 'rgba(255,246,224,0.4)', shadow: false });
      if (r.count) {
        U.text(ctx, '×' + r.count, 470, ry + 31, { font: '800 22px ' + SANS, color: '#fff', align: 'right', shadow: false });
        U.text(ctx, U.kg(r.best), 590, ry + 30, { font: '700 16px ' + SANS, color: CREAM, align: 'right', shadow: false });
        U.text(ctx, U.fmt(r.value), 714, ry + 31, { font: '800 20px ' + SANS, color: GOLD, align: 'right', shadow: false });
      } else {
        U.text(ctx, '—', 470, ry + 30, { font: '700 18px ' + SANS, color: 'rgba(255,246,224,0.3)', align: 'right', shadow: false });
      }
    }
    var fy = hy + 10 + sum.rows.length * 54 + 10;
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(tx - 10, fy); ctx.lineTo(tx + 600, fy); ctx.stroke();
    U.text(ctx, 'TOTAL  ' + tot.count + ' fish · ' + tot.kg.toFixed(2) + ' kg', tx, fy + 32, { font: '800 17px ' + SANS });
    Hud.coinIcon(ctx, 640, fy + 25, 11);
    U.text(ctx, U.fmt(tot.value), 714, fy + 33, { font: '800 26px ' + SANS, color: GOLD, align: 'right', shadow: false });

    /* best catch */
    var rx = 780, rw = 380;
    U.panel(ctx, rx, 176, rw, 262, { r: 16, alpha: 0.7, stroke: 'rgba(255,214,120,0.35)' });
    U.text(ctx, 'BEST CATCH OF THE DAY', rx + 20, 202, { font: '800 12px ' + SANS, color: '#7ee7ff', shadow: false });
    if (tot.best) {
      var b = tot.best, g = ctx.createRadialGradient(rx + rw / 2, 300, 10, rx + rw / 2, 300, 170);
      g.addColorStop(0, 'rgba(255,214,120,0.38)'); g.addColorStop(1, 'rgba(255,214,120,0)');
      ctx.fillStyle = g; ctx.fillRect(rx, 200, rw, 200);
      Sp.draw(ctx, b.id, rx + rw / 2, 300, { len: U.clamp(Sp.lenFor(b.id, b.w) * 1.5, 130, 270), dir: 1, sway: 0.5, phase: t * 3 });
      U.text(ctx, Sp.BY_ID[b.id].name, rx + rw / 2, 384, { font: '800 24px ' + SERIF, align: 'center' });
      U.text(ctx, U.kg(b.w) + '  ·  ' + U.fmt(b.value) + ' coins', rx + rw / 2, 414, { font: '700 17px ' + SANS, color: GOLD, align: 'center', shadow: false });
    } else {
      U.text(ctx, 'No fish today. Tomorrow, then.', rx + rw / 2, 320, { font: 'italic 600 18px ' + SERIF, color: DIM, align: 'center', shadow: false });
    }

    /* bank */
    U.panel(ctx, rx, 456, rw, 92, { r: 14, alpha: 0.6 });
    U.text(ctx, 'IN YOUR POCKET', rx + 20, 484, { font: '700 11px ' + SANS, color: DIM, shadow: false });
    U.text(ctx, U.fmt(S.coins), rx + 20, 518, { font: '800 24px ' + SANS, color: CREAM, shadow: false });
    U.text(ctx, '+ ' + U.fmt(tot.value), rx + 140, 518, { font: '800 24px ' + SANS, color: GOLD, shadow: false });
    U.text(ctx, '= ' + U.fmt(S.coins + tot.value), rx + rw - 20, 518, { font: '800 24px ' + SANS, color: '#8be9c4', align: 'right', shadow: false });
    U.text(ctx, 'after selling', rx + rw - 20, 484, { font: '600 11px ' + SANS, color: DIM, align: 'right', shadow: false });

    button(ctx, S, 'sell', rx, 568, rw, 62, 'SELL CATCH & TACKLE SHOP', { primary: true, size: 20, sub: 'ENTER / SPACE' });
  };

  /* ---------------- tackle shop ---------------- */
  function gearIcon(ctx, key, x, y, lvl, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.lineCap = 'round';
    if (key === 'rod') {
      ctx.strokeStyle = lvl > 1 ? '#2d3a4a' : (lvl > 0 ? '#3e5c4a' : '#8b5e34'); ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-34, 30); ctx.quadraticCurveTo(0, -4, 36, -28 + Math.sin(t * 2) * 2); ctx.stroke();
      ctx.fillStyle = '#c9ced6'; ctx.beginPath(); ctx.arc(-18, 24, 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#59616e'; ctx.lineWidth = 1.5; ctx.stroke();
    } else if (key === 'lure') {
      var cols = ['#e9a0b0', '#cfd8e3', '#7ef0c4'];
      ctx.fillStyle = cols[lvl] || cols[0];
      ctx.beginPath(); ctx.ellipse(0, 0, 30, 11, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-26, 4); ctx.lineTo(-40, -6); ctx.lineTo(-38, 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#1a1a1a'; ctx.beginPath(); ctx.arc(16, -4, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#d8d8d8'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(6, 18, 8, 0.2, 3.3); ctx.stroke();
      if (lvl === 2) { ctx.fillStyle = 'rgba(126,240,196,' + (0.25 + 0.15 * Math.sin(t * 4)).toFixed(2) + ')'; ctx.beginPath(); ctx.arc(0, 0, 40, 0, Math.PI * 2); ctx.fill(); }
    } else {
      ctx.fillStyle = '#3c4a5c'; ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = ['#d8e4ee', '#ffd479', '#7ee7ff'][lvl] || '#d8e4ee'; ctx.lineWidth = 3.5;
      var i;
      for (i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(0, 0, 8 + i * 4, 0, Math.PI * 2); ctx.stroke(); }
      ctx.fillStyle = '#c9ced6'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function effectLine(key, cur, next) {
    if (key === 'rod') return 'Cast ' + Math.round((cur.maxX - 330) / 20) + ' → ' + Math.round((next.maxX - 330) / 20) + ' m  ·  strain +' + Math.round((next.tol / cur.tol - 1) * 100) + '%  ·  reel +' + Math.round((next.reel / cur.reel - 1) * 100) + '%';
    if (key === 'lure') return 'Rare fish pull ×' + (1 + cur.rare * 0.55).toFixed(1) + ' → ×' + (1 + next.rare * 0.55).toFixed(1) + '  ·  bites ' + Math.round((1 - next.speed / cur.speed) * 100) + '% sooner';
    return 'Snap resistance +' + Math.round((next.snap / cur.snap - 1) * 100) + '%  ·  tension reads lower';
  }

  Scr.shop = function (ctx, S, t) {
    var sum = Eco.summarize(S.today.catches), i, r, it, y, cur, nxt, lvl, can, cost, ry, rows;
    dim(ctx, 0.62);
    U.panel(ctx, 60, 44, 1160, 632, { r: 20, alpha: 0.93 });
    U.text(ctx, 'TACKLE SHOP', 104, 104, { font: '800 40px ' + SERIF, color: GOLD });
    U.text(ctx, 'Day ' + S.day + ' catch sold for ' + U.fmt(S.lastSold) + ' coins', 104, 134, { font: '600 16px ' + SANS, color: DIM, shadow: false });
    Hud.coinIcon(ctx, 1000, 94, 15);
    U.text(ctx, U.fmt(S.coins), 1180, 106, { font: '800 38px ' + SANS, color: GOLD, align: 'right', shadow: false });
    U.text(ctx, 'COINS', 1180, 68, { font: '700 11px ' + SANS, color: DIM, align: 'right', shadow: false });

    /* left: the day's haul */
    U.panel(ctx, 100, 168, 300, 420, { r: 14, alpha: 0.6 });
    U.text(ctx, "TODAY'S HAUL", 120, 196, { font: '800 12px ' + SANS, color: '#7ee7ff', shadow: false });
    rows = sum.rows.filter(function (q) { return q.count > 0; });
    if (!rows.length) U.text(ctx, 'No fish today.', 120, 240, { font: 'italic 600 16px ' + SERIF, color: DIM, shadow: false });
    for (i = 0; i < rows.length; i++) {
      r = rows[i]; ry = 212 + i * 50;
      Sp.draw(ctx, r.id, 156, ry + 22, { len: 64, dir: 1, sway: 0.2, phase: t * 2 + i });
      U.text(ctx, Sp.BY_ID[r.id].name, 202, ry + 20, { font: '700 14px ' + SANS, shadow: false });
      U.text(ctx, '×' + r.count + '  ·  best ' + r.best.toFixed(2) + ' kg', 202, ry + 38, { font: '500 12px ' + SANS, color: DIM, shadow: false });
      U.text(ctx, U.fmt(r.value), 380, ry + 28, { font: '800 16px ' + SANS, color: GOLD, align: 'right', shadow: false });
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.beginPath(); ctx.moveTo(120, 548); ctx.lineTo(380, 548); ctx.stroke();
    U.text(ctx, sum.total.count + ' fish · ' + sum.total.kg.toFixed(1) + ' kg', 120, 574, { font: '700 14px ' + SANS, shadow: false });
    U.text(ctx, '+' + U.fmt(sum.total.value), 380, 576, { font: '800 20px ' + SANS, color: GOLD, align: 'right', shadow: false });

    /* right: three gear cards */
    for (i = 0; i < Eco.ITEMS.length; i++) {
      it = Eco.ITEMS[i]; lvl = S.gear[it.key]; cur = it.list[lvl]; nxt = it.list[lvl + 1];
      y = 168 + i * 140;
      U.panel(ctx, 430, y, 760, 126, { r: 14, alpha: 0.66 });
      gearIcon(ctx, it.key, 494, y + 63, lvl, t);
      U.text(ctx, it.label + '  ·  ' + cur.name, 560, y + 34, { font: '800 21px ' + SANS });
      Hud.pips(ctx, 566, y + 52, lvl + 1, it.list.length, GOLD, 'rgba(255,255,255,0.18)', 5.5, 17);
      U.text(ctx, it.perk, 636, y + 57, { font: '600 12px ' + SANS, color: DIM, shadow: false });
      if (nxt) {
        U.text(ctx, 'Next: ' + nxt.name, 560, y + 80, { font: '700 14px ' + SANS, shadow: false });
        U.text(ctx, nxt.desc, 560, y + 97, { font: '500 12px ' + SANS, color: DIM, shadow: false });
        U.text(ctx, effectLine(it.key, cur, nxt), 560, y + 115, { font: '600 13px ' + SANS, color: '#8be9c4', shadow: false });
        cost = nxt.cost; can = S.coins >= cost;
        button(ctx, S, 'buy_' + it.key, 1020, y + 30, 150, 62, 'BUY  ' + U.fmt(cost), { disabled: !can, size: 20, sub: can ? 'key ' + (i + 1) : 'need ' + U.fmt(cost - S.coins) + ' more' });
      } else {
        U.text(ctx, cur.desc, 560, y + 84, { font: '600 14px ' + SANS, shadow: false });
        U.text(ctx, 'Fully upgraded', 560, y + 106, { font: '700 13px ' + SANS, color: GOLD, shadow: false });
        U.text(ctx, 'MAXED', 1095, y + 70, { font: '800 22px ' + SANS, color: GOLD, align: 'center', shadow: false });
      }
    }
    button(ctx, S, 'start', 430, 592, 760, 60, 'START DAY ' + (S.day + 1) + '  ·  FIRST LIGHT', { primary: true, size: 22, sub: 'ENTER / SPACE' });
  };
})(window.MC = window.MC || {});

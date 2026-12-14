/* hud.js - heads-up display, all placed in the sky/hill band so the water stays clear for the fish:
   status bar, today's creel (the day's log), the action panel (cast power / bite window /
   tension + stamina meters), the hint strip and the centre banner. */
(function (MC) {
  'use strict';
  var U = MC.U, L = MC.Lake, Sp = MC.Species, Eco = MC.Eco;
  var Hud = MC.Hud = {};
  var GOLD = '#ffd479', TEAL = '#6fe3c1', CREAM = '#fff6e0', DIM = 'rgba(255,246,224,0.62)';
  var SANS = '"Segoe UI", system-ui, sans-serif';

  function label(ctx, s, x, y, align) {
    U.text(ctx, s, x, y, { font: '700 11px ' + SANS, color: DIM, align: align || 'left', shadow: false });
  }

  Hud.phaseName = function (tod) {
    return tod < 0.55 ? 'Dawn' : (tod < 1.45 ? 'Midday' : (tod < 2.3 ? 'Dusk' : 'Night'));
  };

  function timeIcon(ctx, x, y, tod, t) {
    var i, a;
    ctx.save();
    if (tod < 2.15) {
      ctx.fillStyle = tod < 0.5 ? '#ffb86b' : (tod < 1.6 ? '#ffe36b' : '#ff8f5a');
      ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
      for (i = 0; i < 8; i++) {
        a = i * Math.PI / 4 + t * 0.3;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12);
        ctx.lineTo(x + Math.cos(a) * 16, y + Math.sin(a) * 16);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = '#f3efd2';
      ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(18,40,66,1)';
      ctx.beginPath(); ctx.arc(x + 6, y - 4, 9.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function coinIcon(ctx, x, y, r) {
    ctx.save();
    ctx.fillStyle = '#ffc93c';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#b8801a'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#b8801a';
    U.text(ctx, '$', x, y + r * 0.42, { font: '800 ' + Math.round(r * 1.25) + 'px ' + SANS, align: 'center', color: '#8a5a0a', shadow: false });
    ctx.restore();
  }
  Hud.coinIcon = coinIcon;

  function pips(ctx, x, y, n, max, on, off, r, gap) {
    var i;
    for (i = 0; i < max; i++) {
      ctx.fillStyle = i < n ? on : off;
      ctx.beginPath(); ctx.arc(x + i * gap, y, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  Hud.pips = pips;

  /* ---------------- status bar ---------------- */
  function topBar(ctx, S, t) {
    var tod = S.tod, n = S.today.catches.length, x;
    U.panel(ctx, 10, 8, 1260, 54, { r: 14, alpha: 0.8 });

    label(ctx, 'DAY', 32, 28);
    U.text(ctx, String(S.day), 32, 52, { font: '800 26px ' + SANS, color: GOLD });

    timeIcon(ctx, 128, 36, tod, t);
    label(ctx, Hud.phaseName(tod).toUpperCase(), 156, 28);
    U.text(ctx, L.clock(tod), 156, 52, { font: '800 24px ' + SANS });

    label(ctx, 'CASTS LEFT', 300, 28);
    pips(ctx, 306, 46, S.castsLeft, S.castsMax, '#7ee7ff', 'rgba(255,255,255,0.16)', 5.5, 16.5);

    x = 540;
    label(ctx, 'CAUGHT', x + 44, 28);
    var bump = 1 + Math.max(0, S.bump) * 0.35;
    Sp.draw(ctx, 'perch', x + 18, 42, { len: 34, dir: 1, sway: 0.2, phase: t * 3 });
    ctx.save();
    ctx.translate(x + 44, 52); ctx.scale(bump, bump);
    U.text(ctx, String(n), 0, 0, { font: '800 26px ' + SANS, color: bump > 1.02 ? '#fff' : CREAM });
    ctx.restore();

    x = 690;
    coinIcon(ctx, x + 10, 40, 10);
    label(ctx, 'COINS', x + 28, 28);
    U.text(ctx, U.fmt(S.coins), x + 28, 52, { font: '800 26px ' + SANS, color: GOLD });

    x = 850;
    var items = Eco.ITEMS, i, it, lvl;
    for (i = 0; i < items.length; i++) {
      it = items[i];
      lvl = S.gear[it.key];
      label(ctx, it.label, x + i * 140, 28);
      pips(ctx, x + i * 140 + 5, 46, lvl + 1, it.list.length, GOLD, 'rgba(255,255,255,0.16)', 5, 14);
      U.text(ctx, it.list[lvl].name, x + i * 140 + 50, 50, { font: '600 11px ' + SANS, color: DIM, shadow: false });
    }
  }

  /* ---------------- today's creel (the day's log) ---------------- */
  function creel(ctx, S, t) {
    var sum = Eco.summarize(S.today.catches), rows = sum.rows.filter(function (r) { return r.count > 0; });
    var x = 1020, y = 74, w = 250, h = rows.length ? 62 + rows.length * 27 : 66, i, r, ry;
    U.panel(ctx, x, y, w, h, { r: 14, alpha: 0.78 });
    label(ctx, "TODAY'S CREEL", x + 16, y + 24);
    if (!rows.length) {
      U.text(ctx, 'Nothing yet. Cast out!', x + 16, y + 50, { font: '600 15px ' + SANS, color: DIM, shadow: false });
      return;
    }
    for (i = 0; i < rows.length; i++) {
      r = rows[i];
      ry = y + 52 + i * 27;
      Sp.draw(ctx, r.id, x + 36, ry - 5, { len: 44, dir: 1, sway: 0.15, phase: t * 2 + i });
      U.text(ctx, Sp.BY_ID[r.id].name.split(' ')[1] || Sp.BY_ID[r.id].name, x + 66, ry, { font: '600 14px ' + SANS, shadow: false });
      U.text(ctx, '×' + r.count, x + 148, ry, { font: '800 15px ' + SANS, color: GOLD, shadow: false });
      U.text(ctx, r.best.toFixed(1) + ' kg', x + w - 14, ry, { font: '600 13px ' + SANS, color: DIM, align: 'right', shadow: false });
    }
    var fy = y + 54 + rows.length * 27;
    ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x + 14, fy - 12); ctx.lineTo(x + w - 14, fy - 12); ctx.stroke();
    U.text(ctx, sum.total.count + ' fish · ' + sum.total.kg.toFixed(1) + ' kg', x + 16, fy + 6, { font: '700 13px ' + SANS, shadow: false });
    coinIcon(ctx, x + w - 62, fy + 1, 7);
    U.text(ctx, U.fmt(sum.total.value), x + w - 14, fy + 6, { font: '800 15px ' + SANS, color: GOLD, align: 'right', shadow: false });
  }

  /* ---------------- meters ---------------- */
  function tensionBar(ctx, x, y, w, h, T, t) {
    var c = U.clamp(T, 0, 1.0);
    ctx.save();
    U.rr(ctx, x, y, w, h, h / 2);
    ctx.fillStyle = 'rgba(0,10,25,0.6)'; ctx.fill();
    ctx.clip();
    var zones = [[0, 0.55, '#3fd68a'], [0.55, 0.8, '#f5c542'], [0.8, 1.0, '#f0553e']];
    var i, z;
    for (i = 0; i < zones.length; i++) {
      z = zones[i];
      ctx.globalAlpha = 0.28; ctx.fillStyle = z[2];
      ctx.fillRect(x + z[0] * w, y, (z[1] - z[0]) * w, h);
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.beginPath(); ctx.rect(x, y, c * w, h); ctx.clip();
      ctx.fillStyle = z[2];
      ctx.fillRect(x + z[0] * w, y, (z[1] - z[0]) * w, h);
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(x, y + 2, c * w, 3);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + c * w, y - 4); ctx.lineTo(x + c * w, y + h + 4); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1;
    U.rr(ctx, x, y, w, h, h / 2); ctx.stroke();
    if (T > 0.8) {
      ctx.strokeStyle = 'rgba(255,90,70,' + (0.45 + 0.4 * Math.sin(t * 22)).toFixed(3) + ')';
      ctx.lineWidth = 3;
      U.rr(ctx, x - 2, y - 2, w + 4, h + 4, h / 2 + 2); ctx.stroke();
    }
  }

  function smallBar(ctx, x, y, w, h, v, col) {
    U.rr(ctx, x, y, w, h, h / 2); ctx.fillStyle = 'rgba(0,10,25,0.6)'; ctx.fill();
    ctx.save();
    U.rr(ctx, x, y, w, h, h / 2); ctx.clip();
    ctx.fillStyle = col; ctx.fillRect(x, y, w * U.clamp(v, 0, 1), h);
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(x, y + 1, w * U.clamp(v, 0, 1), 3);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 1;
    U.rr(ctx, x, y, w, h, h / 2); ctx.stroke();
  }

  /* ---------------- action panel ---------------- */
  function actionPanel(ctx, S, t) {
    var ph = S.phase, x = 350, y = 74, w = 600, f = S.f, rod = Eco.rod(S), i, z, a, b, px;
    if (ph === 'charge') {
      var h = 96, bx = x + 20, bw = w - 40, by = y + 52, zone = L.zoneAt(MC.Cast.aimX(S));
      U.panel(ctx, x, y, w, h, { r: 14 });
      label(ctx, 'CAST POWER', x + 20, y + 26);
      U.text(ctx, 'Aiming at  ' + zone.name, x + w - 20, y + 28, { font: '800 16px ' + SANS, color: GOLD, align: 'right', shadow: false });
      U.rr(ctx, bx, by, bw, 20, 10); ctx.fillStyle = 'rgba(0,10,25,0.6)'; ctx.fill();
      ctx.save(); U.rr(ctx, bx, by, bw, 20, 10); ctx.clip();
      var cols = { open: '#4fc3f7', deep: '#5c6bc0', reeds: '#66bb6a' };
      for (i = 0; i < L.ZONES.length; i++) {
        z = L.ZONES[i];
        a = U.clamp(L.powerForX(z.x0, rod.maxX), 0, 1);
        b = U.clamp(L.powerForX(z.x1, rod.maxX), 0, 1);
        if (i === 0) a = 0;
        if (b <= a) continue;
        ctx.globalAlpha = zone.id === z.id ? 0.95 : 0.45;
        ctx.fillStyle = cols[z.id];
        ctx.fillRect(bx + a * bw, by, (b - a) * bw, 20);
        ctx.globalAlpha = 1;
        U.text(ctx, z.name.toUpperCase(), bx + (a + b) / 2 * bw, by + 14, { font: '700 11px ' + SANS, align: 'center', color: '#06192e', shadow: false });
      }
      ctx.restore();
      px = bx + S.power * bw;
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(px, by - 3); ctx.lineTo(px - 8, by - 13); ctx.lineTo(px + 8, by - 13); ctx.closePath(); ctx.fill();
      ctx.fillRect(px - 1.5, by - 3, 3, 26);
    } else if (ph === 'bite') {
      U.panel(ctx, x + 100, y, w - 200, 70, { r: 14, fill1: 'rgba(160,60,30,0.92)', fill2: 'rgba(110,30,15,0.92)', stroke: 'rgba(255,200,120,0.7)' });
      U.text(ctx, 'BITE!  HOOK IT NOW', x + w / 2, y + 32, { font: '800 24px ' + SANS, color: '#fff2b8', align: 'center' });
      smallBar(ctx, x + 140, y + 46, w - 280, 10, S.w ? S.w.biteT / S.w.biteMax : 0, '#ffd479');
    } else if (ph === 'fight' && f) {
      var bw2 = w - 40;
      U.panel(ctx, x, y, w, 128, { r: 14 });
      U.text(ctx, f.sp.name + '  ·  ' + U.kg(f.w), x + 20, y + 26, { font: '800 17px ' + SANS });
      U.text(ctx, f.msg, x + w - 20, y + 26, { font: '800 16px ' + SANS, color: f.msgCol, align: 'right' });
      label(ctx, 'LINE TENSION', x + 20, y + 46);
      tensionBar(ctx, x + 20, y + 52, bw2, 20, f.T, t);
      label(ctx, 'FISH STAMINA', x + 20, y + 92);
      smallBar(ctx, x + 20, y + 98, 262, 12, f.stamina, '#4fd6c4');
      label(ctx, 'DISTANCE TO DOCK', x + 318, y + 92);
      /* distance track: fish glides toward the dock icon */
      smallBar(ctx, x + 318, y + 98, 262, 12, 1 - f.p, '#7fb6ff');
      Sp.draw(ctx, f.id, x + 318 + 262 * (1 - f.p), y + 104, { len: 26, dir: -1, sway: 0.5, phase: t * 8 });
    } else if (ph === 'wait') {
      U.panel(ctx, x + 60, y, w - 120, 40, { r: 20, alpha: 0.7 });
      U.text(ctx, 'Watch the bobber: twitches are nibbles, wait for the big dip', x + w / 2, y + 26, { font: '600 15px ' + SANS, align: 'center', shadow: false });
    } else if (ph === 'idle') {
      U.panel(ctx, x + 60, y, w - 120, 40, { r: 20, alpha: 0.7 });
      U.text(ctx, 'Read the shadows below, then pick a spot', x + w / 2, y + 26, { font: '600 15px ' + SANS, align: 'center', shadow: false });
    }
  }

  var HINTS = {
    idle: 'HOLD  SPACE / MOUSE  to charge a cast, release to throw',
    charge: 'RELEASE to cast',
    wait: 'Hook only when the bobber plunges and "!" appears. Too early spooks the fish. R retrieves',
    bite: 'NOW!  click or SPACE',
    fight: 'HOLD to reel  ·  RELEASE the moment the fish surges  ·  watch the tension',
    card: 'click or SPACE to continue'
  };

  function hint(ctx, S) {
    var s = HINTS[S.phase];
    if (!s) return;
    ctx.font = '600 14px ' + SANS;
    var w = ctx.measureText(s).width + 40;
    U.panel(ctx, 640 - w / 2, 678, w, 32, { r: 16, alpha: 0.62, shadow: false });
    U.text(ctx, s, 640, 699, { font: '600 14px ' + SANS, align: 'center', shadow: false });
  }

  function banner(ctx, S) {
    var b = S.banner;
    if (!b) return;
    var k = b.t / b.dur, a = k < 0.12 ? k / 0.12 : (k > 0.75 ? (1 - k) / 0.25 : 1), sc = 1 + (1 - U.clamp(k / 0.15, 0, 1)) * 0.3;
    ctx.save();
    ctx.translate(640, 258); ctx.scale(sc, sc);
    U.text(ctx, b.text, 0, 0, { font: '800 ' + b.size + 'px ' + SANS, color: b.color, align: 'center', alpha: U.clamp(a, 0, 1), stroke: 'rgba(5,20,40,0.75)', strokeWidth: 7 });
    ctx.restore();
  }

  Hud.draw = function (ctx, S, t) {
    topBar(ctx, S, t);
    creel(ctx, S, t);
    if (S.screen === 'play') {
      actionPanel(ctx, S, t);
      hint(ctx, S);
      banner(ctx, S);
    }
  };
})(window.MC = window.MC || {});

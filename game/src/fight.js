/* fight.js - the tug of war. Hold to reel: that gains line but raises tension. The fish rests, then
   telegraphs a surge (arrow + splash); release during the surge or the line snaps. Reel through the
   calm to wear it out, then it arcs onto the dock and is counted. */
(function (MC) {
  'use strict';
  var U = MC.U, L = MC.Lake, Sp = MC.Species, Fx = MC.Fx, Au = MC.Audio, Eco = MC.Eco;
  var F = MC.Fight = {};
  var WY = L.WATER_Y;

  F.begin = function (S, fish) {
    var sp = Sp.BY_ID[fish.id], size = Sp.ratio(fish.id, fish.w);
    var power = U.clamp(sp.power * (0.78 + 0.55 * size), 0.35, 1.6);
    fish.state = 'hooked';
    S.f = {
      fish: fish, id: fish.id, w: fish.w, sp: sp, size: size, power: power, len: Sp.lenFor(fish.id, fish.w),
      p: 1, sx: fish.x, sy: fish.y, T: 0.18, stamina: 1, overload: 0, slack: 0, mode: 'calm', timer: 1.6, warnT: 0, surge: null,
      ox: 0, oy: 0, x: fish.x, y: fish.y, t: 0, ph: 0, kick: 0, leapU: -1, leapX0: 0, leapY0: 0,
      reeling: false, ringT: 0, msg: '', msgCol: '#fff6e0', surges: 0
    };
    S.phase = 'fight'; S.target = null; S.w = null;
    S.bob.vis = false;
    Au.hook();
    Fx.splash(S.bob.x, 14, 0.9);
    Eco.say(S, 'HOOKED!', '#ffe27a', 1.1, 44);
  };

  function startWarn(S, f) {
    var types = ['left', 'right', 'dive'], type, dur;
    if (f.sp.leap) types.push('leap', 'leap');
    type = S.rng.pick(types);
    dur = type === 'leap' ? 1.0 : S.rng.range(1.2, 1.75) * (0.75 + 0.25 * f.power);
    f.surge = { type: type, t: 0, dur: dur };
    f.mode = 'warn'; f.warnT = 0.85;
    Au.warn();
    Fx.ring(f.x, 34, 0.9, 0.8);
  }
  function startSurge(S, f) {
    f.mode = 'surge';
    if (f.surge.type === 'leap') {
      f.leapX0 = f.x; f.leapY0 = f.y;
      Fx.splash(f.x, 16, 1.0);
      Au.splash(true);
    } else {
      Fx.ring(f.x, 40, 0.8, 0.7);
      Au.splash(false);
    }
  }
  function endSurge(S, f) {
    var leap = f.surge.type === 'leap';
    f.mode = 'calm';
    f.timer = S.rng.range(1.7, 3.2);
    f.surges++;
    if (leap) {
      f.kick = 1;
      Fx.splash(f.x, 20, 1.15);
      Au.splash(true);
    }
    f.leapU = -1;
  }

  function fail(S, f, kind) {
    var tip = MC.Angler.tip(S);
    S.fail = { kind: kind, t: 0, tipX: tip.x, tipY: tip.y, fx: f.x, fy: f.y };
    S.phase = 'fail';
    if (kind === 'snap') {
      S.today.snaps++;
      Au.snap();
      Fx.sprinkle(tip.x, tip.y + 20, 10);
      Eco.say(S, 'SNAP! The line broke.', '#ff8a7a', 2.2, 42);
    } else {
      S.today.escapes++;
      Au.lost();
      Eco.say(S, 'It threw the hook!', '#ffb59a', 2.2, 38);
    }
    MC.Cast.shoo(f.fish, 1);
    Au.tension(0, false);
    S.f = null;
  }

  function land(S, f) {
    S.phase = 'land';
    S.land = { t: 0, dur: 0.95, x0: f.x, y0: f.y, x1: 112, y1: L.DECK_Y - 22, peak: 190, size: f.size, id: f.id, w: f.w, len: f.len, x: f.x, y: f.y, heading: -2.4, sway: 0 };
    Au.splash(true);
    Au.tension(0, false);
    Fx.splash(f.x, 22, 1.2);
    MC.Cast.shoo(f.fish, 1);
    S.f = null;
  }

  F.update = function (S, dt) {
    var f = S.f;
    if (!f) return;
    var sp = f.sp, k = Eco.tensionScale(S), rod = Eco.rod(S);
    var reel = !!S.hold, st = f.surge;
    var surging = f.mode === 'surge', calm = f.mode === 'calm';
    var pull, Tt;

    f.t += dt; f.reeling = reel;
    f.ph += dt * (6 + (surging ? 10 : 0) + f.power * 3);
    f.kick = Math.max(0, f.kick - dt * 3);

    /* the fish's schedule: rest, telegraph, surge */
    if (calm) {
      f.timer -= dt;
      if (f.timer <= 0) { if (f.stamina > 0.12) startWarn(S, f); else f.timer = 1.2; }
    } else if (f.mode === 'warn') {
      f.warnT -= dt;
      if (f.warnT <= 0) startSurge(S, f);
    } else if (surging) {
      st.t += dt;
      if (st.t >= st.dur) endSurge(S, f);
    }
    surging = f.mode === 'surge'; calm = f.mode === 'calm';
    st = f.surge;
    var leaping = surging && st.type === 'leap';
    var running = surging && !leaping;

    /* tension: where it is heading depends on reeling and on what the fish is doing */
    pull = f.power * (0.55 + 0.45 * f.stamina);
    if (leaping) Tt = reel ? 0.3 : 0.1;
    else if (running) Tt = reel ? (0.2 + 0.6 * pull * 2.1) * k : 0.1 + 0.1 * pull * k;
    else Tt = reel ? (0.2 + 0.6 * pull * 0.62) * k : 0.07 + 0.1 * pull;
    if (reel && f.kick > 0) Tt += f.kick * 0.55 * k;
    f.T += (Tt - f.T) * Math.min(1, dt * (Tt > f.T ? 3.2 : 2.4));

    /* snap if it sits in the red for too long; lose the fish if the line stays slack */
    if (f.T > 0.96) f.overload += dt; else f.overload = Math.max(0, f.overload - dt * 1.5);
    if (f.overload > 0.4) { fail(S, f, 'snap'); return; }
    if (!reel && calm) f.slack += dt; else f.slack = Math.max(0, f.slack - dt * 1.2);
    if (f.slack > 2.4) { fail(S, f, 'lost'); return; }

    /* line in / line out */
    var reelSpeed = 0.115 * rod.reel * (0.42 + 0.58 * (1 - f.stamina * 0.75));
    if (reel) {
      if (running) f.p -= reelSpeed * 0.35 * dt;
      else f.p -= reelSpeed * (f.T > 0.55 ? 1.25 : 1) * dt;
    } else if (running) {
      f.p += 0.075 * f.power * (0.5 + 0.5 * f.stamina) * dt;
    }
    f.p = U.clamp(f.p, 0, 1);

    /* stamina: reeling under load tires it; letting it run tires it too */
    if (reel && f.T > 0.25 && !leaping) f.stamina -= dt * (0.05 + 0.12 * Math.max(0, f.T - 0.3)) / (0.6 + 0.7 * f.size);
    else if (running && !reel) f.stamina -= dt * 0.07;
    else if (!reel && calm) f.stamina += dt * 0.025;
    f.stamina = U.clamp(f.stamina, 0, 1);

    /* where the fish is: along the line toward the dock, plus its run direction */
    var bx = U.lerp(L.LAND.x, f.sx, f.p), by = U.lerp(L.LAND.y, f.sy, f.p);
    var wob = U.clamp(f.p * 1.2, 0.3, 1);
    var tox = Math.sin(f.t * 1.1) * 26 * wob, toy = Math.sin(f.t * 1.7 + 1) * 14 * wob, rate = 3;
    if (f.mode === 'warn' || surging) {
      var amp = f.mode === 'warn' ? 0.22 : 1, ty = st.type;
      rate = f.mode === 'warn' ? 5 : 6;
      if (ty === 'left') tox = -(70 + 190 * f.p) * amp;
      else if (ty === 'right') tox = (70 + 170 * f.p) * amp;
      else if (ty === 'dive') toy = (95 + 85 * f.p) * amp;
      else if (ty === 'leap') {
        var rise = f.mode === 'warn' ? U.smooth(1 - f.warnT / 0.85) : 1;
        toy = ((WY + 34) - by) * rise;
      }
      if (f.mode === 'warn') tox += Math.sin(f.t * 40) * 3;
    }
    f.ox += (tox - f.ox) * Math.min(1, dt * rate);
    f.oy += (toy - f.oy) * Math.min(1, dt * rate);
    var x = U.clamp(bx + f.ox, 300, 1245);
    var y = U.clamp(by + f.oy, WY + 30, L.floorY(x) - 24);
    if (leaping) {
      var u = U.clamp(st.t / st.dur, 0, 1), dirx = f.leapX0 < 1000 ? 1 : -1;
      f.leapU = u;
      x = f.leapX0 + dirx * 95 * u;
      y = f.leapY0 - 4 * u * (1 - u) * (f.leapY0 - (WY - 105));
      f.ox = x - bx; f.oy = y - by;
      if (u > 0.05 && u < 0.95) { f.ringT -= dt; if (f.ringT <= 0) { f.ringT = 0.08; Fx.sprinkle(x, y, 2); } }
    }
    f.x = x; f.y = y;

    /* where the line cuts the water: a small wake, and bubbles from the fish */
    f.ringT -= dt;
    if (!leaping && f.ringT <= 0) {
      f.ringT = reel ? 0.35 : 0.8;
      var tip = MC.Angler.tip(S), tt = (WY - tip.y) / Math.max(1, y - tip.y);
      Fx.ring(tip.x + (x - tip.x) * U.clamp(tt, 0, 1), 12 + f.T * 14, 0.7, 0.5);
      if (y > WY + 40) Fx.bubble(x - 20, y - 10);
    }

    /* what the HUD should say */
    if (f.mode === 'warn') { f.msg = 'SURGE COMING: LET GO!'; f.msgCol = '#ffb347'; }
    else if (running) { f.msg = 'RELEASE: LET IT RUN'; f.msgCol = '#ffb347'; }
    else if (leaping) { f.msg = 'IT JUMPED! KEEP REELING'; f.msgCol = '#8be9c4'; }
    else if (reel && f.T > 0.8) { f.msg = 'EASE OFF!'; f.msgCol = '#ff7b6b'; }
    else if (reel) { f.msg = 'GOOD: KEEP REELING'; f.msgCol = '#8be9c4'; }
    else if (f.slack > 1.2) { f.msg = 'REEL! LINE IS SLACK'; f.msgCol = '#ff7b6b'; }
    else { f.msg = 'HOLD TO REEL'; f.msgCol = '#fff6e0'; }

    /* sound */
    if (reel) Au.reelTick(dt, running ? 5 : 11);
    Au.tension(f.T, reel);

    if (f.p <= 0.03) land(S, f);
  };

  /* ---------------- landing on the dock ---------------- */
  F.updateLand = function (S, dt) {
    var l = S.land;
    l.t += dt;
    var u = U.clamp(l.t / l.dur, 0, 1), u2 = Math.min(1, u + 0.03);
    l.x = U.lerp(l.x0, l.x1, u);
    l.y = U.lerp(l.y0, l.y1, u) - l.peak * 4 * u * (1 - u);
    var nx = U.lerp(l.x0, l.x1, u2), ny = U.lerp(l.y0, l.y1, u2) - l.peak * 4 * u2 * (1 - u2);
    l.heading = Math.atan2(ny - l.y, nx - l.x);
    l.sway += dt * 20;
    if (u > 0.1 && u < 0.9) Fx.sprinkle(l.x, l.y, 1);
    if (u >= 1) finishLand(S);
  };

  function finishLand(S) {
    var l = S.land, c = Eco.makeCatch(l.id, l.w), flags = Eco.addCatch(S, c);
    var rare = flags.newSpecies || flags.trophy || l.id === 'koi';
    S.card = { c: c, flags: flags, t: 0 };
    S.deckFish = { id: l.id, w: l.w, len: l.len, t: 0 };
    S.phase = 'card';
    S.shake = 0.7 + 1.6 * l.size;
    S.bump = 1;
    Au.thump(l.size);
    Au.land(rare);
    Fx.pop('+' + c.value, 112, L.DECK_Y - 70, '#ffd479', 30);
    if (rare) Fx.sparkle(112, L.DECK_Y - 40, 18);
    S.land = null;
  }
})(window.MC = window.MC || {});

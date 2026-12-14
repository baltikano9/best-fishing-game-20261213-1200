/* cast.js - everything between "pick a spot" and "fish on": charging and throwing the cast,
   the shadows that swim under the lake, the approach / nibble / bite sequence and the hook window. */
(function (MC) {
  'use strict';
  var U = MC.U, L = MC.Lake, Sp = MC.Species, Fx = MC.Fx, Au = MC.Audio, Eco = MC.Eco;
  var C = MC.Cast = {};
  var WY = L.WATER_Y, PER_ZONE = 4;

  /* ---------------- shadows swimming under the lake ---------------- */
  function depthY(f) {
    var sp = Sp.BY_ID[f.id];
    var lo = WY + 44, hi = L.floorY(f.x) - 28;
    return lo + (hi - lo) * U.lerp(sp.depth[0], sp.depth[1], f.dy);
  }

  /* Give fish `f` a fresh species for the current phase and lure, somewhere in its home zone. */
  function reroll(S, f) {
    var zone = L.ZONE_BY_ID[f.zone];
    f.id = Sp.roll(f.zone, S.phaseIdx, Eco.lure(S).rare, S.rng);
    f.w = Sp.rollWeight(f.id, S.rng);
    f.len = Sp.lenFor(f.id, f.w) * 0.85;
    f.x = S.rng.range(zone.x0 + 40, zone.x1 - 40);
    f.dy = S.rng.range(0, 1);
    f.y = depthY(f);
    f.dir = S.rng() < 0.5 ? -1 : 1;
    f.speed = S.rng.range(16, 40);
    f.phaseIdx = S.phaseIdx;
    f.state = 'free'; f.fade = 0; f.fadeDir = 1; f.fadeRate = 1.1;
  }

  C.initAmbient = function (S) {
    var zi, i, f;
    S.ambient = [];
    for (zi = 0; zi < L.ZONES.length; zi++) {
      for (i = 0; i < PER_ZONE; i++) {
        f = { zone: L.ZONES[zi].id, ph: S.rng.range(0, 6), t: 0 };
        reroll(S, f);
        f.fade = 1; f.fadeDir = 0;
        S.ambient.push(f);
      }
    }
  };

  C.updateAmbient = function (S, dt) {
    var i, f, zone, ty;
    for (i = 0; i < S.ambient.length; i++) {
      f = S.ambient[i];
      f.t += dt;
      f.ph += dt * (3 + f.speed * 0.09);
      if (f.fadeDir !== 0) {
        f.fade += f.fadeDir * dt * f.fadeRate;
        if (f.fadeDir > 0 && f.fade >= 1) { f.fade = 1; f.fadeDir = 0; }
        else if (f.fadeDir < 0 && f.fade <= 0) { reroll(S, f); }
      }
      if (f.state === 'free') {
        zone = L.ZONE_BY_ID[f.zone];
        f.x += f.dir * f.speed * dt;
        if (f.x < zone.x0 + 24) { f.x = zone.x0 + 24; f.dir = 1; }
        if (f.x > zone.x1 - 24) { f.x = zone.x1 - 24; f.dir = -1; }
        ty = depthY(f);
        f.y += (ty - f.y) * Math.min(1, dt * 1.2);
        if (f.phaseIdx !== S.phaseIdx && f.fadeDir === 0 && (S.phase === 'idle' || S.phase === 'charge')) {
          f.fadeDir = -1; f.fadeRate = 1.1;
        }
      } else if (f.state === 'flee') {
        f.x = U.clamp(f.x + f.dir * 230 * dt, 300, 1260);
      }
    }
  };

  /* A fish is done (caught, escaped, spooked): it swims off and a new one fades in elsewhere. */
  C.shoo = function (f, fleeDir) {
    f.state = 'flee'; f.dir = fleeDir || (f.dir || 1);
    f.fadeDir = -1; f.fadeRate = 2.2;
  };

  /* ---------------- charging and throwing ---------------- */
  C.toIdle = function (S) {
    var used = S.castsMax - S.castsLeft;
    S.bob.vis = false; S.bob.dip = 0; S.bob.twitch = 0;
    S.target = null; S.w = null; S.f = null; S.flight = null; S.reelBack = null;
    S.todTarget = L.todFor(used, S.castsMax);
    S.phaseIdx = L.phaseOf(Math.min(used, S.castsMax - 1), S.castsMax);
    Au.setPhase(S.phaseIdx);
    if (S.castsLeft <= 0) { S.phase = 'dayend'; S.endT = 0; Eco.say(S, 'Last light. That is the day!', '#ffd479', 2.2, 34); }
    else S.phase = 'idle';
  };

  C.startCharge = function (S) {
    if (S.phase !== 'idle' || S.castsLeft <= 0) return;
    S.phase = 'charge'; S.powerQ = 0; S.power = 0;
    Au.charge();
  };

  C.updateCharge = function (S, dt) {
    S.powerQ += dt / 1.25;
    var q = S.powerQ % 2, tri = q < 1 ? q : 2 - q;
    S.power = 0.5 - 0.5 * Math.cos(Math.PI * tri);
  };

  C.aimX = function (S) { return L.castX(S.power, Eco.rod(S).maxX); };

  C.throwCast = function (S) {
    if (S.phase !== 'charge') return;
    var tx = C.aimX(S);
    S.castsLeft--; S.today.casts++;
    S.phase = 'cast'; S.castT = 0;
    S.flight = { t: 0, dur: 0.5 + 0.45 * S.power, x0: L.REST_TIP.x, y0: L.REST_TIP.y - 6, x1: tx, y1: WY - 3, peak: 110 + 150 * S.power };
    S.bob.x = S.flight.x0; S.bob.y = S.flight.y0; S.bob.vis = true; S.bob.dip = 0; S.bob.twitch = 0;
    Au.whoosh();
  };

  C.updateFlight = function (S, dt) {
    var fl = S.flight;
    fl.t += dt;
    var u = U.clamp(fl.t / fl.dur, 0, 1);
    S.bob.x = U.lerp(fl.x0, fl.x1, u);
    S.bob.y = U.lerp(fl.y0, fl.y1, u) - fl.peak * 4 * u * (1 - u);
    if (u >= 1) {
      S.bob.x = fl.x1; S.bob.y = WY - 3;
      Fx.splash(fl.x1, 16, 0.8);
      Au.plop();
      var z = L.zoneAt(fl.x1);
      Fx.pop(z.name, fl.x1, WY - 38, '#ffffff', 20);
      S.phase = 'wait';
      S.w = { t: 0, state: 'settle', nibbles: 0, nt: 0, biteT: 0, idleT: 0, retry: -1, circ: 0, ringT: 1.5 };
      S.target = null;
    }
  };

  /* ---------------- waiting, nibbles, the bite ---------------- */
  function lureY(S) { return Math.min(WY + 76, L.floorY(S.bob.x) - 34); }

  function pickTarget(S) {
    var zone = L.zoneAt(S.bob.x), i, f, wts = [], tot = 0, r;
    for (i = 0; i < S.ambient.length; i++) {
      f = S.ambient[i];
      var ok = f.state === 'free' && f.zone === zone.id && f.fadeDir === 0 && f.fade > 0.95;
      var wt = ok ? 1 / (1 + Math.abs(f.x - S.bob.x) / 150) : 0;
      wts.push(wt); tot += wt;
    }
    if (tot <= 0) return null;
    r = S.rng() * tot;
    for (i = 0; i < S.ambient.length; i++) { r -= wts[i]; if (r <= 0) return S.ambient[i]; }
    return null;
  }

  C.giveUp = function (S, msg) {
    var f = S.target;
    if (f) C.shoo(f);
    S.target = null;
    Eco.say(S, msg || 'Nothing is biting here.', '#cfe6ff', 2.0, 28);
    C.startReel(S);
  };

  C.startReel = function (S) {
    S.phase = 'reel';
    S.reelBack = { t: 0, x0: S.bob.x, y0: S.bob.y };
    Au.tick();
  };

  C.updateReel = function (S, dt) {
    var rb = S.reelBack, tip = MC.Angler.tip(S);
    rb.t += dt / 0.5;
    var u = U.smooth(rb.t);
    S.bob.x = U.lerp(rb.x0, tip.x, u);
    S.bob.y = U.lerp(rb.y0, tip.y, u) - 60 * Math.sin(Math.PI * u) * (rb.y0 > WY - 10 ? 1 : 0);
    if (rb.t >= 1) C.toIdle(S);
  };

  C.updateWait = function (S, dt) {
    var w = S.w, b = S.bob, f = S.target, lure = Eco.lure(S), ly = lureY(S);
    var dx, dy, dist, step;
    w.t += dt;
    w.ringT -= dt;
    if (w.ringT <= 0) { w.ringT = 2.6; Fx.ring(b.x, 16, 1.6, 0.35); }

    if (w.state === 'settle') {
      if (w.t >= 0.9) {
        w.idleT = 0;
        if (S.rng() < 0.15) { w.state = 'idle'; }
        else {
          f = pickTarget(S);
          if (f) { S.target = f; f.state = 'approach'; w.state = 'approach'; }
          else w.state = 'idle';
        }
      }
    } else if (w.state === 'approach' && f) {
      dx = b.x - f.x; dy = ly - f.y; dist = Math.sqrt(dx * dx + dy * dy);
      step = (88 / lure.speed) * dt;
      f.dir = dx >= 0 ? 1 : -1;
      if (dist > 1) { f.x += dx / dist * Math.min(step, dist); f.y += dy / dist * Math.min(step, dist); }
      f.ph += dt * 2;
      if (dist < 44) {
        w.state = 'inspect';
        w.nibbles = 1 + (S.rng() < 0.5 ? 1 : 0) + (S.rng() < 0.3 ? 1 : 0);
        w.nt = 0.8 * lure.speed; w.circ = 0;
      }
      if (w.t > 22) C.giveUp(S, 'Nothing is biting here.');
    } else if (w.state === 'inspect' && f) {
      w.circ += dt;
      f.x = b.x + Math.cos(w.circ * 1.8) * 34;
      f.y = ly + Math.sin(w.circ * 2.6) * 9;
      f.dir = -Math.sin(w.circ * 1.8) >= 0 ? 1 : -1;
      f.ph += dt * 2.5;
      w.nt -= dt;
      if (w.nt <= 0) {
        if (w.nibbles > 0) {
          b.twitch = 1; w.nibbles--;
          w.nt = S.rng.range(0.9, 1.7) * lure.speed;
          Fx.ring(b.x, 16, 0.8, 0.6);
          Au.tick();
        } else {
          S.phase = 'bite'; w.state = 'bite'; w.biteT = Eco.rod(S).biteWin; w.biteMax = w.biteT;
          Au.ping();
          Fx.ring(b.x, 54, 1.1, 0.95);
          Fx.ring(b.x, 28, 0.7, 0.9);
        }
      }
    } else if (w.state === 'idle') {
      w.idleT += dt;
      if (w.retry > 0) {
        w.retry -= dt;
        if (w.retry <= 0) {
          f = pickTarget(S);
          if (f) { S.target = f; f.state = 'approach'; w.state = 'approach'; w.t = 0; }
        }
      }
      if (w.state === 'idle' && w.idleT > 9) C.giveUp(S, 'Nothing is biting here.');
    }
    easeBobber(S, dt);
  };

  function easeBobber(S, dt) {
    var b = S.bob;
    var target = S.phase === 'bite' ? 30 + Math.sin(S.time * 26) * 4 : b.twitch * 8;
    b.dip += (target - b.dip) * Math.min(1, dt * 16);
    b.y = WY - 3 + Math.sin(S.time * 2.2) * 1.3 + b.dip;
  }

  C.updateBite = function (S, dt) {
    var w = S.w, f = S.target, b = S.bob;
    w.biteT -= dt;
    if (f) {
      f.x = b.x + Math.sin(S.time * 30) * 3; f.y = lureY(S); f.ph += dt * 6;
      f.dir = 1;
    }
    easeBobber(S, dt);
    if (w.biteT <= 0) {
      S.today.escapes++;
      Au.lost();
      Eco.say(S, 'Too slow, it spat the lure.', '#ffb59a', 2.0, 28);
      if (f) C.shoo(f);
      S.target = null;
      C.startReel(S);
    }
  };

  /* Player pressed the hook button. */
  C.hook = function (S) {
    var w = S.w;
    if (S.phase === 'bite') {
      MC.Fight.begin(S, S.target);
      return;
    }
    if (S.phase !== 'wait' || !w) return;
    if (w.state === 'inspect') {
      /* too early: the fish bolts */
      var f = S.target;
      Au.lost();
      Eco.say(S, 'Too soon! It bolted.', '#ffb59a', 1.8, 28);
      Fx.ring(S.bob.x, 30, 0.8, 0.8);
      if (f) C.shoo(f, f.x >= S.bob.x ? 1 : -1);
      S.target = null;
      w.state = 'idle'; w.idleT = 0;
      w.retry = S.rng() < 0.4 ? 1.8 : -1;
      S.today.escapes++;
    } else if (w.state === 'approach' || w.state === 'settle' || w.state === 'idle') {
      Eco.say(S, 'Wait for the bite...', '#cfe6ff', 1.1, 22);
    }
  };

  /* R or right click: reel the line in early (the cast stays spent). */
  C.retrieve = function (S) {
    if (S.phase !== 'wait' && S.phase !== 'bite') return;
    if (S.target) C.shoo(S.target);
    S.target = null;
    C.startReel(S);
  };
})(window.MC = window.MC || {});

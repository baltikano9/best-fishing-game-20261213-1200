/* staging.js - deterministic scenes for ?shot=play|start|mid|end&seed=N. Each one builds a believable
   mid-game state with the real game code (real fish, real fight, real log) and freezes it, so a
   screenshot always shows the same frame. Normal play never touches this file. */
(function (MC) {
  'use strict';
  var U = MC.U, L = MC.Lake, Eco = MC.Eco, Fx = MC.Fx;
  var St = MC.Staging = {};

  function log(S, list) {
    var i;
    for (i = 0; i < list.length; i++) Eco.addCatch(S, Eco.makeCatch(list[i][0], list[i][1]));
  }

  function base(S, tod, seed) {
    S.rng = U.makeRng(seed * 7919 + 13);
    S.frozen = true;
    S.time = 3.2;
    S.tod = S.todTarget = tod;
    S.phaseIdx = tod < 0.6 ? 0 : (tod < 1.5 ? 1 : (tod < 2.4 ? 2 : 3));
    MC.Cast.initAmbient(S);
    Fx.reset();
  }

  /* cover: a big golden koi mid-leap on a taut line, three fish already in the creel */
  function play(S, seed) {
    base(S, 0.3, seed);
    S.screen = 'play';
    S.day = 1; S.coins = 138; S.castsLeft = 9;
    S.gear.lure = 1;
    S.today.casts = 3;
    log(S, [['perch', 0.62], ['bass', 2.4], ['trout', 1.35]]);
    S.records = { perch: 0.62, bass: 2.4, trout: 1.35 };

    var koi = { id: 'koi', w: 4.62, x: 900, y: 520, state: 'free', dir: 1, ph: 0 };
    S.bob.x = 900; S.bob.y = L.WATER_Y - 3;
    S.hold = true;
    MC.Fight.begin(S, koi);
    var f = S.f;
    f.p = 0.6; f.sx = 905; f.sy = 540; f.stamina = 0.62; f.T = 0.66; f.timer = 2;
    f.mode = 'surge'; f.surge = { type: 'leap', t: 0.5, dur: 1.0 };
    f.leapX0 = 800; f.leapY0 = L.WATER_Y + 34;
    f.ox = 40; f.oy = -60;
    MC.Fight.update(S, 0.001);
    f.T = 0.66;
    S.banner = null;
    Fx.splash(800, 20, 1.2);
    Fx.sprinkle(f.x, f.y + 20, 12);
    var i;
    for (i = 0; i < 9; i++) Fx.update(0.03);
    for (i = 0; i < 6; i++) MC.Angler.update(S, 0.4);
  }

  function start(S, seed) {
    base(S, 0.14, seed);
    S.screen = 'title';
    S.phase = 'idle';
    var i;
    for (i = 0; i < 4; i++) MC.Angler.update(S, 0.4);
  }

  /* tackle shop after day 2, a decent haul sold */
  function mid(S, seed) {
    base(S, 0.95, seed);
    S.day = 2; S.castsLeft = 0;
    S.gear.rod = 1; S.gear.lure = 1; S.gear.line = 0;
    S.today.casts = 12; S.today.snaps = 1; S.today.escapes = 2;
    log(S, [['perch', 0.84], ['perch', 0.55], ['bass', 2.9], ['bass', 1.7], ['trout', 2.1], ['catfish', 6.4], ['koi', 4.2], ['eel', 1.9], ['perch', 1.02]]);
    var sum = Eco.sellAll(S);
    S.coins = 412 + sum.total.value;
    S.lastSold = sum.total.value;
    S.screen = 'shop';
  }

  /* end of day 3: the log before selling */
  function end(S, seed) {
    base(S, 2.85, seed);
    S.day = 3; S.castsLeft = 0; S.coins = 874;
    S.gear.rod = 1; S.gear.lure = 1; S.gear.line = 1;
    S.today.casts = 12; S.today.snaps = 1; S.today.escapes = 1;
    log(S, [['perch', 0.71], ['trout', 1.8], ['bass', 3.3], ['catfish', 7.8], ['eel', 2.6], ['catfish', 3.1], ['koi', 5.9], ['perch', 0.93], ['bass', 1.2], ['eel', 1.4]]);
    S.screen = 'summary';
  }

  St.apply = function (S, name, seed) {
    if (name === 'play') play(S, seed);
    else if (name === 'start') start(S, seed);
    else if (name === 'mid') mid(S, seed);
    else if (name === 'end') end(S, seed);
    else return false;
    return true;
  };
})(window.MC = window.MC || {});

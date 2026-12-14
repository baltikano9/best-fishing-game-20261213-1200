/* shop-log.js - game state, the day's catch log, selling, and the tackle shop (rod / lure / line). */
(function (MC) {
  'use strict';
  var U = MC.U, Sp = MC.Species;
  var Eco = MC.Eco = {};

  Eco.CASTS_PER_DAY = 12;

  /* Rod: cast reach, strain tolerance, reel speed, hook window.  Lure: attracts rare fish, speeds bites.
     Line: resists snapping. Three tiers each. */
  Eco.RODS = [
    { name: 'Willow Twig', maxX: 1030, tol: 1.0, reel: 1.0, biteWin: 0.85, cost: 0, desc: 'Bendy and honest. Reaches the Open Water and Deep Hole.' },
    { name: 'Carbon Spinner', maxX: 1130, tol: 1.1, reel: 1.15, biteWin: 0.95, cost: 380, desc: 'Longer casts, more strain tolerance, faster reel.' },
    { name: 'Master Graphite', maxX: 1240, tol: 1.22, reel: 1.3, biteWin: 1.05, cost: 1100, desc: 'Reaches deep into the reeds. Calm in a surge.' }
  ];
  Eco.LURES = [
    { name: 'Plain Worm', rare: 0, speed: 1.0, cost: 0, desc: 'Honest bait for common fish.' },
    { name: 'Silver Spinner', rare: 1.2, speed: 0.85, cost: 260, desc: 'Flash draws catfish, eels and the odd koi.' },
    { name: 'Glow Minnow', rare: 2.6, speed: 0.7, cost: 700, desc: 'Rare species crowd in, and bite sooner.' }
  ];
  Eco.LINES = [
    { name: '6 lb Mono', snap: 1.0, cost: 0, desc: 'Fine for small fish. Sings under strain.' },
    { name: '10 lb Braid', snap: 1.25, cost: 300, desc: 'Takes a surge without a sweat.' },
    { name: '16 lb Fluoro', snap: 1.55, cost: 850, desc: 'Nearly invisible, nearly unbreakable.' }
  ];
  Eco.ITEMS = [
    { key: 'rod', label: 'ROD', list: Eco.RODS, perk: 'Cast reach + strain' },
    { key: 'lure', label: 'LURE', list: Eco.LURES, perk: 'Rarer fish, faster bites' },
    { key: 'line', label: 'LINE', list: Eco.LINES, perk: 'Snap resistance' }
  ];

  Eco.newState = function (seed) {
    return {
      screen: 'title', phase: 'idle', seed: seed || 1, rng: U.makeRng(seed || 1),
      time: 0, tod: 0, todTarget: 0, phaseIdx: 0, frozen: false,
      day: 1, coins: 0, castsMax: Eco.CASTS_PER_DAY, castsLeft: Eco.CASTS_PER_DAY,
      gear: { rod: 0, lure: 0, line: 0 },
      today: { catches: [], casts: 0, snaps: 0, escapes: 0 },
      records: {}, lastSold: 0, soldDay: 0,
      hold: false, power: 0, powerQ: 0, castT: 9, shake: 0, bump: 0,
      bob: { x: 0, y: 0, dip: 0, twitch: 0, vis: false },
      rod: { a: -0.62, bend: 0.15 },
      ambient: [], target: null, w: null, f: null, flight: null, land: null, card: null, deckFish: null,
      banner: null, hint: '', mouse: { x: 640, y: 360 }, fail: null, reelBack: null, cardClose: 0
    };
  };

  /* Big centre-screen message that fades by itself. */
  Eco.say = function (S, text, color, dur, size) {
    S.banner = { text: text, color: color || '#fff6e0', t: 0, dur: dur || 1.6, size: size || 30 };
  };

  Eco.rod = function (S) { return Eco.RODS[S.gear.rod]; };
  Eco.lure = function (S) { return Eco.LURES[S.gear.lure]; };
  Eco.line = function (S) { return Eco.LINES[S.gear.line]; };
  /* How hard each unit of fish pull is felt on the tension meter (lower is safer). */
  Eco.tensionScale = function (S) { return 1 / (Eco.rod(S).tol * Eco.line(S).snap); };

  Eco.valueOf = function (id, w) {
    var sp = Sp.BY_ID[id];
    var trophy = w >= sp.minW + (sp.maxW - sp.minW) * 0.72;
    return Math.round(w * sp.price * (trophy ? 1.25 : 1));
  };
  Eco.isTrophy = function (id, w) {
    var sp = Sp.BY_ID[id];
    return w >= sp.minW + (sp.maxW - sp.minW) * 0.72;
  };

  Eco.makeCatch = function (id, w, n) {
    return { id: id, w: w, value: Eco.valueOf(id, w), n: n || 0 };
  };

  /* Log a landed fish. Returns flags for the catch card. */
  Eco.addCatch = function (S, c) {
    var prev = S.records[c.id];
    var flags = { newSpecies: prev === undefined, newBest: prev !== undefined && c.w > prev, trophy: Eco.isTrophy(c.id, c.w) };
    if (prev === undefined || c.w > prev) S.records[c.id] = c.w;
    c.n = S.today.catches.length + 1;
    S.today.catches.push(c);
    return flags;
  };

  /* One row per species: count, best weight, total value. */
  Eco.summarize = function (catches) {
    var rows = [], tot = { count: 0, kg: 0, value: 0, best: null }, i, j, r, c;
    for (i = 0; i < Sp.LIST.length; i++) rows.push({ id: Sp.LIST[i].id, count: 0, best: 0, value: 0, kg: 0 });
    for (j = 0; j < catches.length; j++) {
      c = catches[j];
      for (i = 0; i < rows.length; i++) {
        if (rows[i].id === c.id) {
          r = rows[i]; r.count++; r.value += c.value; r.kg += c.w; if (c.w > r.best) r.best = c.w;
        }
      }
      tot.count++; tot.kg += c.w; tot.value += c.value;
      if (!tot.best || c.value > tot.best.value) tot.best = c;
    }
    return { rows: rows, total: tot };
  };

  /* Sell everything caught today. */
  Eco.sellAll = function (S) {
    var sum = Eco.summarize(S.today.catches);
    S.coins += sum.total.value;
    S.lastSold = sum.total.value;
    S.soldDay = S.day;
    return sum;
  };

  Eco.nextCost = function (S, key) {
    var it = Eco.ITEMS.filter(function (x) { return x.key === key; })[0];
    var lvl = S.gear[key];
    if (lvl >= it.list.length - 1) return null;
    return it.list[lvl + 1].cost;
  };
  Eco.canBuy = function (S, key) {
    var c = Eco.nextCost(S, key);
    return c !== null && S.coins >= c;
  };
  Eco.buy = function (S, key) {
    if (!Eco.canBuy(S, key)) return false;
    S.coins -= Eco.nextCost(S, key);
    S.gear[key]++;
    return true;
  };

  Eco.nextDay = function (S) {
    S.day++;
    S.castsLeft = S.castsMax;
    S.today = { catches: [], casts: 0, snaps: 0, escapes: 0 };
    S.tod = 0; S.todTarget = 0; S.phaseIdx = 0;
    S.phase = 'idle'; S.banner = null; S.card = null; S.deckFish = null; S.f = null; S.w = null; S.target = null;
    S.bob.vis = false;
  };
})(window.MC = window.MC || {});

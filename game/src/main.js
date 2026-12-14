/* main.js - boots the canvas, owns the game state machine, input and the frame loop.
   Screens: title -> play (idle / charge / cast / wait / bite / fight / land / card / fail / dayend)
   -> summary -> shop -> next day. ?shot=play|start|mid|end&seed=N freezes a staged scene. */
(function (MC) {
  'use strict';
  var U = MC.U, Eco = MC.Eco, Cast = MC.Cast, Fight = MC.Fight, Au = MC.Audio, Fx = MC.Fx, An = MC.Angler;
  var Scr = MC.Screens, Hud = MC.Hud, Render = MC.Render;

  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var params = new URLSearchParams(window.location.search);
  var shot = params.get('shot');
  var seed = parseInt(params.get('seed') || '', 10);
  if (!seed) seed = shot ? 1 : ((Date.now() ^ 0x5bd1e995) & 0xffffff) || 1;

  var S = Eco.newState(seed);
  var mouseHeld = false, spaceHeld = false;
  window.__game = { S: S, MC: MC };

  /* ---------------- sizing ---------------- */
  function resize() {
    var k = Math.min(window.innerWidth / U.W, window.innerHeight / U.H);
    canvas.style.width = Math.floor(U.W * k) + 'px';
    canvas.style.height = Math.floor(U.H * k) + 'px';
  }
  window.addEventListener('resize', resize);
  resize();

  function setMouse(e) {
    var r = canvas.getBoundingClientRect();
    S.mouse.x = (e.clientX - r.left) * U.W / r.width;
    S.mouse.y = (e.clientY - r.top) * U.H / r.height;
  }

  /* ---------------- flow ---------------- */
  function startGame() {
    S.screen = 'play';
    Au.start();
    Au.setPhase(0);
    Eco.say(S, 'First light. Pick a spot.', '#fff6e0', 2.4, 32);
  }
  function dismissCard() {
    S.card = null; S.deckFish = null;
    Cast.toIdle(S);
  }
  function doSell() {
    Eco.sellAll(S);
    S.screen = 'shop';
    Au.coin();
  }
  function doBuy(key) {
    if (Eco.buy(S, key)) Au.buy(); else Au.deny();
  }
  function startDay() {
    Eco.nextDay(S);
    Cast.initAmbient(S);
    Fx.reset();
    S.screen = 'play';
    S.fadeIn = 1;
    Cast.toIdle(S);
    Au.start();
    Eco.say(S, 'Day ' + S.day + ': first light', '#fff6e0', 2.2, 34);
  }

  /* ---------------- input ---------------- */
  function syncHold() { S.hold = mouseHeld || spaceHeld; }

  function onPress(viaMouse) {
    Au.init();
    var id;
    if (S.screen === 'title') { startGame(); return; }
    if (S.screen === 'summary') {
      if (!viaMouse || Scr.hit(S.mouse.x, S.mouse.y) === 'sell') doSell();
      return;
    }
    if (S.screen === 'shop') {
      if (viaMouse) {
        id = Scr.hit(S.mouse.x, S.mouse.y);
        if (id === 'start') startDay();
        else if (id && id.indexOf('buy_') === 0) doBuy(id.slice(4));
      } else startDay();
      return;
    }
    if (S.screen !== 'play') return;
    switch (S.phase) {
      case 'idle': Cast.startCharge(S); break;
      case 'wait':
      case 'bite': Cast.hook(S); break;
      case 'card': if (S.card && S.card.t > 0.5) dismissCard(); break;
      default: break;
    }
  }

  function onRelease() {
    syncHold();
    if (S.screen === 'play' && S.phase === 'charge' && !S.hold) Cast.throwCast(S);
  }

  canvas.addEventListener('mousedown', function (e) {
    e.preventDefault();
    canvas.focus();
    setMouse(e);
    if (e.button === 2) { if (S.screen === 'play') Cast.retrieve(S); return; }
    if (e.button !== 0) return;
    mouseHeld = true; syncHold();
    onPress(true);
  });
  window.addEventListener('mouseup', function (e) {
    if (e.button !== 0) return;
    mouseHeld = false;
    onRelease();
  });
  canvas.addEventListener('mousemove', setMouse);
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  window.addEventListener('keydown', function (e) {
    var k = e.code;
    if (k === 'Space' || k === 'Enter') {
      e.preventDefault();
      if (e.repeat) return;
      if (k === 'Space') { spaceHeld = true; syncHold(); }
      onPress(false);
    } else if (k === 'KeyR') {
      if (S.screen === 'play') Cast.retrieve(S);
    } else if (k === 'KeyM') {
      Au.init();
      var m = Au.toggleMute();
      Fx.pop(m ? 'Sound off' : 'Sound on', 640, 120, '#ffffff', 20);
    } else if (S.screen === 'shop' && (k === 'Digit1' || k === 'Digit2' || k === 'Digit3')) {
      doBuy(['rod', 'lure', 'line'][+k.slice(5) - 1]);
    }
  });
  window.addEventListener('keyup', function (e) {
    if (e.code === 'Space') { e.preventDefault(); spaceHeld = false; onRelease(); }
  });
  window.addEventListener('blur', function () { mouseHeld = false; spaceHeld = false; onRelease(); });

  /* ---------------- simulation ---------------- */
  function update(dt) {
    S.time += dt;
    S.castT += dt;
    S.tod += (S.todTarget - S.tod) * Math.min(1, dt * 0.9);
    S.shake = Math.max(0, S.shake - dt * 3);
    S.bump = Math.max(0, S.bump - dt * 3);
    if (S.fadeIn > 0) S.fadeIn = Math.max(0, S.fadeIn - dt * 1.2);
    if (S.banner) { S.banner.t += dt; if (S.banner.t >= S.banner.dur) S.banner = null; }
    Fx.update(dt);
    An.update(S, dt);
    Cast.updateAmbient(S, dt);
    Au.ambience(dt, S.tod);
    if (S.phase !== 'fight') Au.tension(0, false);
    if (S.screen !== 'play') return;

    switch (S.phase) {
      case 'charge': Cast.updateCharge(S, dt); break;
      case 'cast': Cast.updateFlight(S, dt); break;
      case 'wait': Cast.updateWait(S, dt); break;
      case 'bite': Cast.updateBite(S, dt); break;
      case 'reel': Cast.updateReel(S, dt); break;
      case 'fight': Fight.update(S, dt); break;
      case 'land': Fight.updateLand(S, dt); break;
      case 'card':
        S.card.t += dt;
        if (S.card.t > 9) dismissCard();
        break;
      case 'fail':
        S.fail.t += dt;
        if (S.fail.t > 1.8) Cast.toIdle(S);
        break;
      case 'dayend':
        S.endT += dt;
        if (S.endT > 2.0) { S.screen = 'summary'; Au.dayEnd(); }
        break;
      default: break;
    }
  }

  /* ---------------- drawing ---------------- */
  function draw() {
    Scr.resetButtons();
    Render.draw(ctx, S, S.time);
    if (S.screen === 'title') Scr.title(ctx, S, S.time);
    else if (S.screen === 'play') {
      Hud.draw(ctx, S, S.time);
      if (S.phase === 'card') Scr.card(ctx, S, S.time);
    } else if (S.screen === 'summary') Scr.summary(ctx, S, S.time);
    else if (S.screen === 'shop') Scr.shop(ctx, S, S.time);
    if (S.fadeIn > 0) {
      ctx.fillStyle = 'rgba(4,10,24,' + S.fadeIn.toFixed(3) + ')';
      ctx.fillRect(0, 0, U.W, U.H);
    }
  }

  var last = performance.now();
  /* a hidden tab should not let a charge run on or a fish pull for free: drop inputs */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { mouseHeld = false; spaceHeld = false; syncHold(); }
    last = performance.now();
  });
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!S.frozen) update(dt);
    draw();
    window.requestAnimationFrame(frame);
  }

  /* ---------------- boot ---------------- */
  S.fadeIn = 0;
  S.endT = 0;
  Cast.initAmbient(S);
  Cast.toIdle(S);
  S.tod = S.todTarget = 0;

  if (shot && MC.Staging.apply(S, shot, seed)) {
    draw();
    window.requestAnimationFrame(function () {
      draw();
      window.requestAnimationFrame(function () {
        draw();
        window.__shotReady = true;
      });
    });
  }
  window.requestAnimationFrame(function (t0) { last = t0; frame(t0); });
})(window.MC = window.MC || {});

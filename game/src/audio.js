/* audio.js - every sound is synthesised live with WebAudio oscillators and filtered noise.
   No audio files. The context starts on the first click or key press. */
(function (MC) {
  'use strict';
  var U = MC.U;
  var A = MC.Audio = {};
  var ctx = null, master = null, noiseBuf = null, muted = false;
  var tensionOsc = null, tensionGain = null, padGain = null;
  var chirpT = 2, cricketT = 1, lapT = 1, nextTick = 0;

  A.init = function () {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.55;
      master.connect(ctx.destination);
      var len = ctx.sampleRate * 1.2, i, d;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      d = noiseBuf.getChannelData(0);
      for (i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      startPad();
      startTension();
    } catch (e) { ctx = null; }
  };
  A.toggleMute = function () {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : 0.55;
    return muted;
  };
  A.isMuted = function () { return muted; };

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!ctx || muted) return;
    var t0 = ctx.currentTime + (delay || 0);
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function noise(dur, vol, f0, f1, q, delay) {
    if (!ctx || muted) return;
    var t0 = ctx.currentTime + (delay || 0);
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf;
    f.type = 'bandpass';
    f.Q.value = q || 0.9;
    f.frequency.setValueAtTime(f0, t0);
    f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t0, Math.random() * 0.5, dur + 0.05);
  }

  /* a quiet two-oscillator pad that changes root with the time of day */
  var padOscs = [];
  function startPad() {
    padGain = ctx.createGain();
    padGain.gain.value = 0.035;
    padGain.connect(master);
    [110, 164.81, 220.5].forEach(function (f, i) {
      var o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f * (i === 2 ? 1.003 : 1);
      var g = ctx.createGain();
      g.gain.value = i === 2 ? 0.4 : 1;
      o.connect(g); g.connect(padGain);
      o.start();
      padOscs.push(o);
    });
  }
  var padRoots = [[110, 164.81, 220.5], [123.47, 185, 246.9], [98, 146.83, 196], [82.41, 123.47, 164.81]];
  A.setPhase = function (idx) {
    if (!ctx) return;
    var r = padRoots[U.clamp(idx, 0, 3)], i;
    for (i = 0; i < padOscs.length; i++) padOscs[i].frequency.setTargetAtTime(r[i], ctx.currentTime, 1.5);
  };

  /* continuous line-tension whine, silent unless reeling under load */
  function startTension() {
    tensionOsc = ctx.createOscillator();
    tensionGain = ctx.createGain();
    tensionOsc.type = 'triangle';
    tensionOsc.frequency.value = 200;
    tensionGain.gain.value = 0;
    tensionOsc.connect(tensionGain); tensionGain.connect(master);
    tensionOsc.start();
  }
  A.tension = function (T, on) {
    if (!ctx || !tensionOsc) return;
    var t = ctx.currentTime;
    var v = (!on || muted) ? 0 : U.clamp((T - 0.3) * 0.12, 0, 0.09);
    tensionGain.gain.setTargetAtTime(v, t, 0.06);
    tensionOsc.frequency.setTargetAtTime(180 + T * 620, t, 0.05);
  };

  /* reel clicker: call every frame while reeling */
  A.reelTick = function (dt, rate) {
    if (!ctx || muted) return;
    nextTick -= dt * rate;
    if (nextTick <= 0) {
      nextTick = 1;
      tone(1500 + Math.random() * 200, 0.03, 'square', 0.04);
    }
  };

  A.charge = function () { tone(220, 0.18, 'sine', 0.08, 330); };
  A.whoosh = function () { noise(0.32, 0.22, 3200, 500, 0.7); };
  A.plop = function () { tone(420, 0.16, 'sine', 0.22, 120); noise(0.18, 0.12, 1800, 500, 1.2); };
  A.tick = function () { tone(900, 0.05, 'triangle', 0.1, 600); };
  A.ping = function () { tone(988, 0.14, 'triangle', 0.22); tone(1480, 0.22, 'triangle', 0.2, null, 0.09); };
  A.hook = function () { tone(180, 0.14, 'sawtooth', 0.14, 90); noise(0.16, 0.15, 2600, 900, 1.4); };
  A.warn = function () { tone(150, 0.4, 'sawtooth', 0.1, 220); tone(300, 0.4, 'triangle', 0.06, 420); };
  A.splash = function (big) {
    noise(big ? 0.55 : 0.3, big ? 0.34 : 0.2, 2200, 380, 0.6);
    if (big) tone(160, 0.3, 'sine', 0.16, 60);
  };
  A.snap = function () { noise(0.25, 0.3, 5200, 800, 0.5); tone(1100, 0.3, 'sawtooth', 0.12, 90); };
  A.lost = function () { tone(330, 0.5, 'triangle', 0.14, 140); };
  A.thump = function (size) { tone(120, 0.3, 'sine', 0.3 + size * 0.2, 42); noise(0.2, 0.16, 700, 160, 0.8); };
  A.land = function (rare) {
    var base = rare ? 523.25 : 392, ns = rare ? [1, 1.26, 1.5, 2] : [1, 1.26, 1.5];
    ns.forEach(function (n, i) { tone(base * n, 0.4, 'triangle', 0.15, null, 0.18 + i * 0.1); });
  };
  A.coin = function () { tone(1318, 0.07, 'square', 0.07); tone(1976, 0.2, 'square', 0.07, null, 0.07); };
  A.buy = function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.22, 'triangle', 0.14, null, i * 0.07); }); };
  A.deny = function () { tone(180, 0.18, 'square', 0.08, 120); };
  A.click = function () { tone(700, 0.06, 'triangle', 0.1, 520); };
  A.dayEnd = function () { [392, 330, 262, 196].forEach(function (f, i) { tone(f, 0.5, 'sine', 0.14, null, i * 0.18); }); };
  A.start = function () { [262, 330, 392, 523].forEach(function (f, i) { tone(f, 0.5, 'triangle', 0.13, null, i * 0.1); }); };

  /* birdsong at dawn, crickets at night */
  A.ambience = function (dt, tod) {
    if (!ctx || muted) return;
    chirpT -= dt; cricketT -= dt; lapT -= dt;
    if (lapT <= 0) {
      lapT = 2.2 + Math.random() * 2.2;
      noise(0.9, 0.025, 500, 260, 0.5);   /* soft water lapping against the posts */
    }
    if (tod < 0.9 && chirpT <= 0) {
      chirpT = 1.4 + Math.random() * 3;
      var f = 2200 + Math.random() * 1200;
      tone(f, 0.09, 'sine', 0.035, f * 1.4);
      tone(f * 1.2, 0.08, 'sine', 0.03, f * 1.7, 0.11);
    }
    if (tod > 2.1 && cricketT <= 0) {
      cricketT = 0.32;
      tone(4300, 0.04, 'square', 0.012);
      tone(4300, 0.04, 'square', 0.012, null, 0.07);
    }
  };
})(window.MC = window.MC || {});

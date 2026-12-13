window.EkoAudio = (function () {
  var ctx = null;
  var masterGain = null;
  var noiseBuffer = null;
  var muted = false;
  var lastStepTime = 0;

  // Afrobeats percussion groove scheduler state
  var groovePlaying = false;
  var currentBpm = 108;
  var stepIndex = 0;
  var nextNoteTime = 0;
  var grooveTimerId = null;

  // Okada / vehicle engine rumble state
  var lastHornTime = 0;
  var lastRumbleTime = 0;

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        ctx = new AudioCtx();
        masterGain = ctx.createGain();
        masterGain.gain.value = 0.85;
        masterGain.connect(ctx.destination);

        // Pre-build reusable 0.3s white noise buffer
        var len = Math.floor(ctx.sampleRate * 0.3);
        noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
        var data = noiseBuffer.getChannelData(0);
        for (var i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function setMuted(isMuted) {
    muted = !!isMuted;
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(muted ? 0 : 0.85, ctx.currentTime, 0.03);
    }
    if (muted) {
      stopGroove();
    }
  }

  // Afrobeats 16-step percussion synthesizer
  // Kick on 0, 6, 8, 12; Clave/rimshot on 0, 3, 6, 10, 12; Shaker on all 16ths with groove accents
  function scheduleGrooveStep(step, time) {
    if (!ctx || !masterGain || muted) return;

    // 1. Warm log-drum / kick
    if (step === 0 || step === 6 || step === 8 || step === 12) {
      var kickOsc = ctx.createOscillator();
      var kickGain = ctx.createGain();
      kickOsc.type = 'sine';
      kickOsc.frequency.setValueAtTime(110, time);
      kickOsc.frequency.exponentialRampToValueAtTime(44, time + 0.09);
      kickGain.gain.setValueAtTime(step === 0 || step === 8 ? 0.14 : 0.09, time);
      kickGain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
      kickOsc.connect(kickGain);
      kickGain.connect(masterGain);
      kickOsc.start(time);
      kickOsc.stop(time + 0.13);
    }

    // 2. Syncopated Afrobeats rimshot / clave
    if (step === 3 || step === 6 || step === 10 || step === 14) {
      var rimOsc = ctx.createOscillator();
      var rimGain = ctx.createGain();
      rimOsc.type = 'triangle';
      rimOsc.frequency.setValueAtTime(step === 10 ? 780 : 660, time);
      rimOsc.frequency.exponentialRampToValueAtTime(340, time + 0.035);
      rimGain.gain.setValueAtTime(0.048, time);
      rimGain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);
      rimOsc.connect(rimGain);
      rimGain.connect(masterGain);
      rimOsc.start(time);
      rimOsc.stop(time + 0.05);
    }

    // 3. Talking drum subtle bend on step 11 & 15
    if (step === 11 || step === 15) {
      var talkOsc = ctx.createOscillator();
      var talkGain = ctx.createGain();
      talkOsc.type = 'sine';
      talkOsc.frequency.setValueAtTime(185, time);
      talkOsc.frequency.exponentialRampToValueAtTime(step === 11 ? 260 : 145, time + 0.09);
      talkGain.gain.setValueAtTime(0.055, time);
      talkGain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);
      talkOsc.connect(talkGain);
      talkGain.connect(masterGain);
      talkOsc.start(time);
      talkOsc.stop(time + 0.11);
    }

    // 4. Crisp cabasa / shaker
    if (noiseBuffer && (step % 2 === 0 || step === 5 || step === 13)) {
      var src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      var hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(5200, time);
      var shGain = ctx.createGain();
      var amp = step % 4 === 2 ? 0.036 : 0.018;
      shGain.gain.setValueAtTime(amp, time);
      shGain.gain.exponentialRampToValueAtTime(0.001, time + 0.035);
      src.connect(hp);
      hp.connect(shGain);
      shGain.connect(masterGain);
      src.start(time, 0, 0.04);
    }
  }

  function grooveTick() {
    if (!groovePlaying || !ctx || muted) return;
    var secondsPerSixteenth = 60.0 / currentBpm / 4.0;
    while (nextNoteTime < ctx.currentTime + 0.12) {
      scheduleGrooveStep(stepIndex, nextNoteTime);
      nextNoteTime += secondsPerSixteenth;
      stepIndex = (stepIndex + 1) % 16;
    }
    grooveTimerId = setTimeout(grooveTick, 30);
  }

  function startGroove() {
    var c = ensureContext();
    if (!c || groovePlaying) return;
    groovePlaying = true;
    stepIndex = 0;
    nextNoteTime = c.currentTime + 0.04;
    grooveTick();
  }

  function stopGroove() {
    groovePlaying = false;
    if (grooveTimerId) {
      clearTimeout(grooveTimerId);
      grooveTimerId = null;
    }
  }

  function updateGrooveSpeed(isRunning, speed) {
    if (!isRunning || muted) {
      if (groovePlaying) stopGroove();
      return;
    }
    // Scale BPM smoothly from 108 to 146 as player speed ramps up
    var norm = Math.max(0, Math.min(1, (speed - 16.5) / 24.0));
    currentBpm = 108 + norm * 38;
    if (!groovePlaying) {
      startGroove();
    }
  }

  // Classic Lagos Danfo Twin-Horn ("pa-paaa!")
  function playDanfoHorn() {
    var c = ensureContext();
    if (!c || !masterGain) return;
    var now = c.currentTime;
    if (now - lastHornTime < 0.7) return;
    lastHornTime = now;

    function blast(start, dur, vol) {
      [349.23, 440.0].forEach(function (freq) {
        var osc = c.createOscillator();
        var filter = c.createBiquadFilter();
        var gain = c.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, start);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1650, start);

        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(vol, start + 0.015);
        gain.gain.setValueAtTime(vol, start + dur - 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, start + dur);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(masterGain);
        osc.start(start);
        osc.stop(start + dur + 0.01);
      });
    }

    // "pa!" (short) + "paaa!" (long)
    blast(now, 0.095, 0.07);
    blast(now + 0.13, 0.28, 0.085);
  }

  // Low vehicle / Okada engine rumble
  function playEngineRumble(durationSec) {
    var c = ensureContext();
    if (!c || !masterGain) return;
    var now = c.currentTime;
    if (now - lastRumbleTime < 0.25) return;
    lastRumbleTime = now;

    var dur = durationSec || 0.28;
    var osc = c.createOscillator();
    var filter = c.createBiquadFilter();
    var gain = c.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(62, now);
    osc.frequency.linearRampToValueAtTime(84, now + dur * 0.5);
    osc.frequency.linearRampToValueAtTime(56, now + dur);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(220, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function playLaneSwitch() {
    var c = ensureContext();
    if (!c || !masterGain) return;
    var now = c.currentTime;
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(360, now + 0.08);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  function playJump() {
    var c = ensureContext();
    if (!c || !masterGain) return;
    var now = c.currentTime;
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.16);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  function playSlide() {
    var c = ensureContext();
    if (!c || !masterGain || !noiseBuffer) return;
    var now = c.currentTime;
    var noise = c.createBufferSource();
    noise.buffer = noiseBuffer;

    var filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1050, now);
    filter.frequency.exponentialRampToValueAtTime(360, now + 0.22);

    var gain = c.createGain();
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    noise.start(now, 0, 0.24);
  }

  function playFootstep() {
    var c = ensureContext();
    if (!c || !masterGain) return;
    var now = c.currentTime;
    if (now - lastStepTime < 0.11) return;
    lastStepTime = now;

    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(98, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.045);
    gain.gain.setValueAtTime(0.042, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  function playCollect(isNote) {
    var c = ensureContext();
    if (!c || !masterGain) return;
    var now = c.currentTime;
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isNote ? 880 : 1046.5, now);
    osc.frequency.exponentialRampToValueAtTime(isNote ? 1318.5 : 1567.98, now + 0.09);
    gain.gain.setValueAtTime(0.085, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  function playPowerUp() {
    var c = ensureContext();
    if (!c || !masterGain) return;
    var now = c.currentTime;
    [440, 554.37, 659.25, 880].forEach(function (freq, idx) {
      var osc = c.createOscillator();
      var gain = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.05);
      gain.gain.setValueAtTime(0.09, now + idx * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.18);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(now + idx * 0.05);
      osc.stop(now + idx * 0.05 + 0.18);
    });
  }

  function playCloseCall() {
    var c = ensureContext();
    if (!c || !masterGain) return;
    var now = c.currentTime;
    [587.33, 880, 1174.66].forEach(function (freq, idx) {
      var osc = c.createOscillator();
      var gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.045);
      gain.gain.setValueAtTime(0.09, now + idx * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.15);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 0.15);
    });
  }

  function playStumble() {
    var c = ensureContext();
    if (!c || !masterGain) return;
    var now = c.currentTime;
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.22);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.23);

    var whistle = c.createOscillator();
    var wGain = c.createGain();
    whistle.type = 'sine';
    whistle.frequency.setValueAtTime(2400, now + 0.08);
    whistle.frequency.setValueAtTime(2700, now + 0.14);
    wGain.gain.setValueAtTime(0.07, now + 0.08);
    wGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    whistle.connect(wGain);
    wGain.connect(masterGain);
    whistle.start(now + 0.08);
    whistle.stop(now + 0.34);
  }

  function playMilestone() {
    var c = ensureContext();
    if (!c || !masterGain) return;
    var now = c.currentTime;
    [523.25, 659.25, 783.99].forEach(function (freq, idx) {
      var osc = c.createOscillator();
      var gain = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      gain.gain.setValueAtTime(0.08, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.22);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.22);
    });
  }

  function playCrash() {
    stopGroove();
    var c = ensureContext();
    if (!c || !masterGain) return;
    var now = c.currentTime;
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.38);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.39);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.39);
  }

  return {
    unlock: ensureContext,
    setMuted: setMuted,
    updateGrooveSpeed: updateGrooveSpeed,
    stopGroove: stopGroove,
    playDanfoHorn: playDanfoHorn,
    playEngineRumble: playEngineRumble,
    playLaneSwitch: playLaneSwitch,
    playJump: playJump,
    playSlide: playSlide,
    playFootstep: playFootstep,
    playCollect: playCollect,
    playPowerUp: playPowerUp,
    playCloseCall: playCloseCall,
    playStumble: playStumble,
    playMilestone: playMilestone,
    playCrash: playCrash
  };
})();

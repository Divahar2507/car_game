/* ==========================================================================
   TurboLane — Tiny Web Audio Sound Synthesizer
   Creates arcade sound effects purely with code (no MP3 files needed!).
   ========================================================================== */

(function (global) {
  'use strict';

  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, duration, type, volume, endFreq) {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(volume || 0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  const sfx = {
    unlock() {
      ensureContext();
    },
    setMuted(m) {
      muted = Boolean(m);
    },
    isMuted() {
      return muted;
    },
    lane() {
      tone(280, 0.06, 'triangle', 0.05, 380);
    },
    coin() {
      tone(740, 0.07, 'sine', 0.08, 1080);
      setTimeout(() => tone(1180, 0.09, 'sine', 0.07, 1480), 55);
    },
    correct() {
      tone(523, 0.09, 'triangle', 0.09);
      setTimeout(() => tone(659, 0.09, 'triangle', 0.09), 75);
      setTimeout(() => tone(784, 0.16, 'triangle', 0.1), 150);
    },
    wrong() {
      tone(220, 0.18, 'sawtooth', 0.08, 120);
    },
    crash() {
      tone(140, 0.28, 'sawtooth', 0.14, 38);
      tone(90, 0.34, 'square', 0.08, 28);
    },
    nitro() {
      tone(220, 0.26, 'sawtooth', 0.07, 680);
    },
    gameOver() {
      tone(340, 0.15, 'triangle', 0.09, 260);
      setTimeout(() => tone(260, 0.18, 'triangle', 0.09, 190), 150);
      setTimeout(() => tone(190, 0.32, 'triangle', 0.1, 110), 320);
    }
  };

  global.TurboAudio = sfx;
})(typeof window !== 'undefined' ? window : globalThis);

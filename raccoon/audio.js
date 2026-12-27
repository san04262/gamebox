// Web Audio API 기반 귀여운 레트로 효과음 (외부 파일 불필요)
(function () {
  let ctx = null;
  let enabled = true;
  let lastStepAt = 0;

  function ensureCtx() {
    if (!enabled) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, endFreq, duration, type = "sine", gainVal = 0.14, delay = 0) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  window.RaccoonAudio = {
    unlock() {
      ensureCtx();
    },
    isEnabled() {
      return enabled;
    },
    toggle() {
      enabled = !enabled;
      if (enabled) ensureCtx();
      return enabled;
    },
    playJump() {
      tone(290, 560, 0.14, "triangle", 0.16);
    },
    playStep() {
      const now = performance.now();
      if (now - lastStepAt < 120) return;
      lastStepAt = now;
      tone(220, 260, 0.045, "triangle", 0.07);
    },
    playFruit() {
      tone(523.25, 783.99, 0.09, "sine", 0.16, 0);
      tone(783.99, 1046.5, 0.11, "triangle", 0.14, 0.06);
    },
    playPot() {
      tone(440, 660, 0.08, "triangle", 0.15, 0);
      tone(660, 880, 0.08, "triangle", 0.15, 0.07);
      tone(880, 1320, 0.14, "sine", 0.16, 0.14);
    },
    playClear() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
      const times = [0, 0.1, 0.2, 0.32, 0.48, 0.6];
      notes.forEach((n, i) => {
        tone(n, n, i === notes.length - 1 ? 0.32 : 0.12, "triangle", 0.16, times[i]);
      });
    },
    playBounce() {
      tone(260, 390, 0.1, "sine", 0.1);
    },
  };
})();

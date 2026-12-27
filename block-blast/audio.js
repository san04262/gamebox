// Web Audio API 기반 시원한 "팡!" 팝 사운드 & 콤보 효과음
(function () {
  let ctx = null;
  let enabled = true;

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

  function tone(freq, endFreq, duration, type = "sine", gainVal = 0.16, delay = 0) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  // 시원한 "팡!" 노이즈 버스트 (짧은 필터링 팝!)
  function noisePop(duration = 0.11, gainVal = 0.22, cutoff = 1800, delay = 0) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const bufferSize = Math.max(1, Math.floor(c.sampleRate * duration));
    const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.8);
    }
    const src = c.createBufferSource();
    src.buffer = buffer;

    const filter = c.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(cutoff, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + duration);
    filter.Q.value = 1.2;

    const gain = c.createGain();
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  window.BlastAudio = {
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
    playPickup() {
      tone(340, 480, 0.06, "sine", 0.09);
    },
    playPlace() {
      // 쫀득하게 착! 붙는 소리
      tone(220, 125, 0.075, "triangle", 0.16, 0);
      tone(380, 520, 0.06, "sine", 0.08, 0.015);
    },
    playReturn() {
      tone(280, 180, 0.07, "sine", 0.07);
    },
    playClear(lineCount, combo) {
      // 시원한 팡! 타격음 + 콤보에 따라 높아지는 반짝 화음!
      const boost = Math.min(6, combo - 1);
      const base = 392 * Math.pow(1.09, boost);

      // 1) 저음 펀치 + 팝 노이즈 = 시원한 "팡!"
      tone(190 + lineCount * 20, 58, 0.16, "triangle", 0.28, 0);
      noisePop(0.12, Math.min(0.32, 0.2 + lineCount * 0.04), 2200, 0);

      // 2) 경쾌한 아르페지오 스파클
      tone(base, base * 1.02, 0.12, "triangle", 0.14, 0.02);
      tone(base * 1.25, base * 1.26, 0.14, "sine", 0.14, 0.065);
      tone(base * 1.5, base * 1.52, 0.18, "sine", 0.15, 0.11);
      if (lineCount >= 2 || combo >= 2) {
        tone(base * 2.0, base * 2.05, 0.24, "triangle", 0.15, 0.16);
      }
      if (lineCount >= 3 || combo >= 4) {
        noisePop(0.1, 0.18, 3200, 0.08);
        tone(base * 2.5, base * 2.6, 0.28, "sine", 0.13, 0.21);
      }
    },
    playGameOver() {
      const notes = [392.0, 349.23, 311.13, 261.63];
      notes.forEach((n, i) => {
        tone(n, n * 0.96, i === 3 ? 0.34 : 0.14, "triangle", 0.13, i * 0.13);
      });
    },
  };
})();

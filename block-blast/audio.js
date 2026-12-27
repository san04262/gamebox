// Web Audio API 기반 시원한 "팡!" 팝 사운드 & 마스터 볼륨 조절 (더 크고 묵직한 기본 볼륨!)
(function () {
  const VOL_KEY = "block_blast_volume_v1";
  let ctx = null;
  let masterGain = null;
  let enabled = true;
  let volume = 0.85;

  try {
    const saved = parseFloat(localStorage.getItem(VOL_KEY));
    if (!Number.isNaN(saved) && saved >= 0 && saved <= 1) {
      volume = saved;
    }
  } catch (_) {}

  function applyMasterGain() {
    if (!masterGain || !ctx) return;
    // 전체 출력을 2.4배 부스트한 뒤 컴프레서로 깔끔하고 빵빵하게 유지
    const target = enabled ? volume * 2.4 : 0;
    masterGain.gain.setTargetAtTime(target, ctx.currentTime, 0.015);
  }

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      masterGain = ctx.createGain();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -9;
      comp.knee.value = 18;
      comp.ratio.value = 6;
      comp.attack.value = 0.004;
      comp.release.value = 0.12;
      masterGain.connect(comp);
      comp.connect(ctx.destination);
      applyMasterGain();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, endFreq, duration, type = "sine", gainVal = 0.22, delay = 0) {
    if (!enabled || volume <= 0) return;
    const c = ensureCtx();
    if (!c || !masterGain) return;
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
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  // 시원한 "팡!" 노이즈 버스트
  function noisePop(duration = 0.12, gainVal = 0.34, cutoff = 1800, delay = 0) {
    if (!enabled || volume <= 0) return;
    const c = ensureCtx();
    if (!c || !masterGain) return;
    const now = c.currentTime + delay;
    const bufferSize = Math.max(1, Math.floor(c.sampleRate * duration));
    const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.7);
    }
    const src = c.createBufferSource();
    src.buffer = buffer;

    const filter = c.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(cutoff, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + duration);
    filter.Q.value = 1.1;

    const gain = c.createGain();
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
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
    getVolume() {
      return volume;
    },
    setVolume(v) {
      const nv = Math.max(0, Math.min(1, Number(v)));
      volume = Number.isNaN(nv) ? 0.85 : nv;
      try { localStorage.setItem(VOL_KEY, String(volume)); } catch (_) {}
      if (volume > 0 && !enabled) {
        enabled = true;
      }
      applyMasterGain();
      return volume;
    },
    toggle() {
      enabled = !enabled;
      applyMasterGain();
      if (enabled) ensureCtx();
      return enabled;
    },
    playTest() {
      tone(523.25, 659.25, 0.08, "triangle", 0.22);
    },
    playPickup() {
      tone(340, 480, 0.06, "sine", 0.14);
    },
    playPlace() {
      tone(220, 125, 0.08, "triangle", 0.26, 0);
      tone(380, 520, 0.06, "sine", 0.14, 0.015);
    },
    playReturn() {
      tone(280, 180, 0.07, "sine", 0.13);
    },
    playClear(lineCount, combo) {
      const boost = Math.min(6, combo - 1);
      const base = 392 * Math.pow(1.09, boost);

      // 1) 묵직하고 시원한 "팡!" 타격감
      tone(195 + lineCount * 22, 55, 0.17, "triangle", 0.42, 0);
      noisePop(0.13, Math.min(0.46, 0.3 + lineCount * 0.05), 2200, 0);

      // 2) 경쾌한 아르페지오 스파클
      tone(base, base * 1.02, 0.12, "triangle", 0.22, 0.02);
      tone(base * 1.25, base * 1.26, 0.14, "sine", 0.22, 0.065);
      tone(base * 1.5, base * 1.52, 0.18, "sine", 0.24, 0.11);
      if (lineCount >= 2 || combo >= 2) {
        tone(base * 2.0, base * 2.05, 0.24, "triangle", 0.23, 0.16);
      }
      if (lineCount >= 3 || combo >= 4) {
        noisePop(0.11, 0.26, 3200, 0.08);
        tone(base * 2.5, base * 2.6, 0.28, "sine", 0.2, 0.21);
      }
    },
    playGameOver() {
      const notes = [392.0, 349.23, 311.13, 261.63];
      notes.forEach((n, i) => {
        tone(n, n * 0.96, i === 3 ? 0.34 : 0.14, "triangle", 0.22, i * 0.13);
      });
    },
  };
})();

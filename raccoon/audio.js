// Web Audio API 기반 레트로 아케이드 사운드 (마스터 볼륨 조절 + 더 크고 선명한 기본 사운드)
(function () {
  const VOL_KEY = "raccoon_volume_v1";
  let ctx = null;
  let masterGain = null;
  let enabled = true;
  let volume = 0.85;
  let lastStepAt = 0;
  let lastWalkAt = 0;
  let walkToggle = false;

  try {
    const saved = parseFloat(localStorage.getItem(VOL_KEY));
    if (!Number.isNaN(saved) && saved >= 0 && saved <= 1) {
      volume = saved;
    }
  } catch (_) {}

  // BGM 스케줄러 상태
  let bgmEnabled = true;
  let bgmTimer = null;
  let bgmWantPlay = false;
  let bgmStep = 0;
  const BPM = 138;
  const EIGHTH_SEC = 60 / BPM / 2;

  const NOTE = {
    _: 0,
    G3: 196.00, A3: 220.00, B3: 246.94,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00,
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61,
  };

  const MELODY = [
    "E5", "_", "G5", "E5", "C5", "_", "D5", "E5",
    "F5", "E5", "D5", "C5", "G4", "_", "_", "_",
    "D5", "_", "F5", "D5", "B4", "_", "C5", "D5",
    "E5", "D5", "C5", "G4", "C5", "_", "_", "_",
    "A4", "C5", "F5", "_", "E5", "D5", "C5", "_",
    "G4", "C5", "E5", "_", "D5", "C5", "A4", "_",
    "B4", "D5", "G5", "F5", "E5", "D5", "C5", "B4",
    "C5", "_", "G4", "_", "C5", "_", "_", "_",
  ];

  const BASS = [
    "C3", "_", "G3", "_", "C3", "_", "G3", "_",
    "C3", "_", "G3", "_", "E3", "_", "C3", "_",
    "G3", "_", "D3", "_", "G3", "_", "B3", "_",
    "C3", "_", "G3", "_", "C3", "_", "G3", "_",
    "F3", "_", "C3", "_", "F3", "_", "C3", "_",
    "C3", "_", "G3", "_", "C3", "_", "E3", "_",
    "G3", "_", "D3", "_", "G3", "_", "F3", "_",
    "C3", "_", "G3", "_", "C3", "_", "_", "_",
  ];

  function applyMasterGain() {
    if (!masterGain || !ctx) return;
    // 전체 출력을 2.2배 부스트한 뒤 컴프레서로 깔끔하게 유지
    const target = enabled ? volume * 2.2 : 0;
    masterGain.gain.setTargetAtTime(target, ctx.currentTime, 0.015);
  }

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      masterGain = ctx.createGain();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.knee.value = 18;
      comp.ratio.value = 6;
      comp.attack.value = 0.005;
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

  function tone(freq, endFreq, duration, type = "sine", gainVal = 0.18, delay = 0) {
    if (!enabled || volume <= 0) return;
    const c = ensureCtx();
    if (!c || !masterGain) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function bgmTick() {
    if (!enabled || !bgmEnabled || !bgmWantPlay || volume <= 0) return;
    const c = ensureCtx();
    if (!c || c.state !== "running") return;

    const i = bgmStep % MELODY.length;
    const mName = MELODY[i];
    const bName = BASS[i];

    if (mName !== "_" && NOTE[mName]) {
      tone(NOTE[mName], NOTE[mName], EIGHTH_SEC * 0.82, "square", 0.075);
    }
    if (bName !== "_" && NOTE[bName]) {
      tone(NOTE[bName], NOTE[bName], EIGHTH_SEC * 0.9, "triangle", 0.125);
    }

    bgmStep = (bgmStep + 1) % MELODY.length;
  }

  function startBgmLoop() {
    if (bgmTimer) return;
    bgmTimer = window.setInterval(bgmTick, Math.round(EIGHTH_SEC * 1000));
  }

  function stopBgmLoop() {
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
  }

  window.RaccoonAudio = {
    unlock() {
      ensureCtx();
      if (enabled && bgmWantPlay) startBgmLoop();
    },
    isEnabled() {
      return enabled;
    },
    isBgmEnabled() {
      return bgmEnabled;
    },
    toggleBgm() {
      bgmEnabled = !bgmEnabled;
      if (bgmEnabled && enabled && bgmWantPlay) {
        ensureCtx();
        startBgmLoop();
      }
      return bgmEnabled;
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
        if (bgmWantPlay) startBgmLoop();
      }
      applyMasterGain();
      return volume;
    },
    toggle() {
      enabled = !enabled;
      applyMasterGain();
      if (enabled) {
        ensureCtx();
        if (bgmWantPlay) startBgmLoop();
      } else {
        stopBgmLoop();
      }
      return enabled;
    },
    startBgm() {
      bgmWantPlay = true;
      if (enabled) {
        ensureCtx();
        startBgmLoop();
      }
    },
    stopBgm() {
      bgmWantPlay = false;
      stopBgmLoop();
    },
    playTest() {
      tone(523.25, 659.25, 0.09, "triangle", 0.18);
    },
    playWalk() {
      const now = performance.now();
      if (now - lastWalkAt < 135) return;
      lastWalkAt = now;
      walkToggle = !walkToggle;
      const f = walkToggle ? 185 : 225;
      tone(f, f * 0.72, 0.048, "triangle", 0.15);
    },
    playJump() {
      tone(290, 590, 0.14, "triangle", 0.24);
    },
    playStep() {
      const now = performance.now();
      if (now - lastStepAt < 120) return;
      lastStepAt = now;
      tone(235, 290, 0.045, "triangle", 0.13);
    },
    playFruit() {
      tone(523.25, 783.99, 0.09, "sine", 0.24, 0);
      tone(783.99, 1046.5, 0.11, "triangle", 0.22, 0.06);
    },
    playPot() {
      tone(440, 660, 0.08, "triangle", 0.22, 0);
      tone(660, 880, 0.08, "triangle", 0.22, 0.07);
      tone(880, 1320, 0.14, "sine", 0.24, 0.14);
    },
    playClear() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
      const times = [0, 0.1, 0.2, 0.32, 0.48, 0.6];
      notes.forEach((n, i) => {
        tone(n, n, i === notes.length - 1 ? 0.32 : 0.12, "triangle", 0.24, times[i]);
      });
    },
    playBounce() {
      tone(260, 390, 0.1, "sine", 0.18);
    },
    playLoseLife() {
      tone(420, 120, 0.34, "sawtooth", 0.16, 0);
      tone(220, 90, 0.25, "triangle", 0.18, 0.16);
    },
    playGameOver() {
      const notes = [392.0, 349.23, 329.63, 261.63];
      const times = [0, 0.16, 0.32, 0.48];
      notes.forEach((n, i) => {
        tone(n, n * 0.94, i === notes.length - 1 ? 0.36 : 0.14, "triangle", 0.22, times[i]);
      });
    },
  };
})();

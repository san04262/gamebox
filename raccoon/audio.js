// Web Audio API 기반 레트로 아케이드 사운드 (걷기 효과음 + 경쾌한 오리지널 스타일 BGM + 효과음)
(function () {
  let ctx = null;
  let enabled = true;
  let lastStepAt = 0;
  let lastWalkAt = 0;
  let walkToggle = false;

  // BGM 스케줄러 상태
  let bgmTimer = null;
  let bgmWantPlay = false;
  let bgmStep = 0;
  const BPM = 138;
  const EIGHTH_SEC = 60 / BPM / 2;

  // 경쾌한 고전 아케이드 폴카/행진풍 멜로디 (C장조, 64 스텝 = 8마디 루프)
  const NOTE = {
    _: 0,
    G3: 196.00, A3: 220.00, B3: 246.94,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00,
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61,
  };

  // 리드 멜로디 (통통 튀는 고전 아케이드 너구리 풍 테마)
  const MELODY = [
    // Bar 1 (C)
    "E5", "_", "G5", "E5", "C5", "_", "D5", "E5",
    // Bar 2 (C)
    "F5", "E5", "D5", "C5", "G4", "_", "_", "_",
    // Bar 3 (G7)
    "D5", "_", "F5", "D5", "B4", "_", "C5", "D5",
    // Bar 4 (C)
    "E5", "D5", "C5", "G4", "C5", "_", "_", "_",
    // Bar 5 (F)
    "A4", "C5", "F5", "_", "E5", "D5", "C5", "_",
    // Bar 6 (C)
    "G4", "C5", "E5", "_", "D5", "C5", "A4", "_",
    // Bar 7 (G7)
    "B4", "D5", "G5", "F5", "E5", "D5", "C5", "B4",
    // Bar 8 (C)
    "C5", "_", "G4", "_", "C5", "_", "_", "_",
  ];

  // 워킹 베이스 라인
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
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function bgmTick() {
    if (!enabled || !bgmWantPlay) return;
    const c = ensureCtx();
    if (!c || c.state !== "running") return;

    const i = bgmStep % MELODY.length;
    const mName = MELODY[i];
    const bName = BASS[i];

    if (mName !== "_" && NOTE[mName]) {
      tone(NOTE[mName], NOTE[mName], EIGHTH_SEC * 0.82, "square", 0.038);
    }
    if (bName !== "_" && NOTE[bName]) {
      tone(NOTE[bName], NOTE[bName], EIGHTH_SEC * 0.9, "triangle", 0.068);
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
      if (enabled && bgmWantPlay) {
        startBgmLoop();
      }
    },
    isEnabled() {
      return enabled;
    },
    toggle() {
      enabled = !enabled;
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
    playWalk() {
      const now = performance.now();
      if (now - lastWalkAt < 135) return;
      lastWalkAt = now;
      walkToggle = !walkToggle;
      // 톡-톡 가벼운 발걸음 소리
      const f = walkToggle ? 185 : 225;
      tone(f, f * 0.72, 0.045, "triangle", 0.085);
    },
    playJump() {
      tone(290, 590, 0.14, "triangle", 0.16);
    },
    playStep() {
      const now = performance.now();
      if (now - lastStepAt < 120) return;
      lastStepAt = now;
      tone(235, 290, 0.045, "triangle", 0.075);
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
    playLoseLife() {
      tone(420, 120, 0.34, "sawtooth", 0.11, 0);
      tone(220, 90, 0.25, "triangle", 0.12, 0.16);
    },
    playGameOver() {
      const notes = [392.0, 349.23, 329.63, 261.63];
      const times = [0, 0.16, 0.32, 0.48];
      notes.forEach((n, i) => {
        tone(n, n * 0.94, i === notes.length - 1 ? 0.36 : 0.14, "triangle", 0.15, times[i]);
      });
    },
  };
})();

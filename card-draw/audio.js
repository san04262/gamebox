(function () {
  const VOL_KEY = "card_draw_volume_v1";
  const SOUND_KEY = "card_draw_sound_v1";
  const BGM_KEY = "card_draw_bgm_v1";

  let ctx = null;
  let masterGain = null;
  let volume = 0.85;
  let soundOn = true;
  let bgmOn = true;
  let bgmTimer = null;
  let bgmStep = 0;

  try {
    const savedVol = parseFloat(localStorage.getItem(VOL_KEY));
    if (!Number.isNaN(savedVol)) volume = Math.max(0, Math.min(1, savedVol));
    const savedSound = localStorage.getItem(SOUND_KEY);
    if (savedSound === "0") soundOn = false;
    const savedBgm = localStorage.getItem(BGM_KEY);
    if (savedBgm === "0") bgmOn = false;
  } catch (_) {}

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = soundOn ? volume : 0;
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function applyGain() {
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(soundOn ? volume : 0, ctx.currentTime, 0.02);
    }
  }

  function tone(freq, dur, type = "sine", gainVal = 0.18, delay = 0, slideTo = null) {
    if (!soundOn || volume <= 0) return;
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function noiseBurst(dur = 0.09, gainVal = 0.12, delay = 0, freq = 1400) {
    if (!soundOn || volume <= 0) return;
    const c = ensureContext();
    if (!c) return;
    const bufferSize = Math.floor(c.sampleRate * dur);
    const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const src = c.createBufferSource();
    src.buffer = buffer;

    const filter = c.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = freq;
    filter.Q.value = 1.2;

    const g = c.createGain();
    const now = c.currentTime + delay;
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(filter);
    filter.connect(g);
    g.connect(masterGain);
    src.start(now);
  }

  // 통통 튀는 카드 테이블 BGM
  const melody = [
    392.0, 0, 523.25, 0, 587.33, 659.25, 523.25, 0,
    440.0, 0, 523.25, 0, 392.0, 0, 0, 0,
    349.23, 0, 440.0, 0, 523.25, 587.33, 659.25, 0,
    587.33, 0, 523.25, 493.88, 523.25, 0, 0, 0
  ];
  const bass = [
    130.81, 0, 196.0, 0, 130.81, 0, 196.0, 0,
    174.61, 0, 220.0, 0, 196.0, 0, 146.83, 0,
    174.61, 0, 220.0, 0, 130.81, 0, 196.0, 0,
    146.83, 0, 196.0, 0, 130.81, 0, 196.0, 0
  ];

  function startBgm() {
    if (bgmTimer || !soundOn || !bgmOn) return;
    ensureContext();
    bgmTimer = setInterval(() => {
      if (!soundOn || !bgmOn || !ctx || ctx.state !== "running") return;
      const m = melody[bgmStep % melody.length];
      const b = bass[bgmStep % bass.length];
      if (m > 0) tone(m, 0.14, "triangle", 0.06);
      if (b > 0) tone(b, 0.16, "sine", 0.045);
      bgmStep++;
    }, 230);
  }

  function stopBgm() {
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
  }

  window.CardDrawAudio = {
    unlock: ensureContext,
    startBgm,
    stopBgm,
    getVolume: () => volume,
    setVolume(val) {
      volume = Math.max(0, Math.min(1, val));
      applyGain();
      try { localStorage.setItem(VOL_KEY, String(volume)); } catch (_) {}
    },
    isSoundOn: () => soundOn,
    setSoundOn(on) {
      soundOn = !!on;
      applyGain();
      try { localStorage.setItem(SOUND_KEY, soundOn ? "1" : "0"); } catch (_) {}
      if (!soundOn) stopBgm();
    },
    isBgmOn: () => bgmOn,
    setBgmOn(on) {
      bgmOn = !!on;
      try { localStorage.setItem(BGM_KEY, bgmOn ? "1" : "0"); } catch (_) {}
      if (!bgmOn) stopBgm();
    },
    playCountdown(num) {
      if (num === 3) {
        tone(440, 0.16, "triangle", 0.22, 0, 460);
        noiseBurst(0.03, 0.08, 0, 1800);
      } else if (num === 2) {
        tone(587.33, 0.16, "triangle", 0.25, 0, 620);
        tone(880, 0.08, "sine", 0.12, 0.01);
        noiseBurst(0.03, 0.1, 0, 2200);
      } else {
        tone(783.99, 0.18, "square", 0.16, 0, 840);
        tone(1174.66, 0.12, "triangle", 0.16, 0.01);
        noiseBurst(0.04, 0.13, 0, 2600);
      }
    },
    playGo() {
      tone(1046.5, 0.12, "triangle", 0.26, 0);
      tone(1318.5, 0.24, "triangle", 0.26, 0.05);
      tone(1567.98, 0.28, "sine", 0.22, 0.1);
      noiseBurst(0.05, 0.14, 0, 2800);
    },
    playGrab() {
      noiseBurst(0.08, 0.18, 0, 1100);
      tone(220, 0.07, "sine", 0.14, 0, 120);
    },
    playFlip() {
      noiseBurst(0.07, 0.15, 0, 2200);
      tone(640, 0.11, "triangle", 0.12, 0.01, 960);
    },
    playEarly() {
      tone(240, 0.1, "sawtooth", 0.1, 0, 160);
      tone(180, 0.14, "sawtooth", 0.09, 0.09, 130);
    },
    playRoundWin() {
      tone(523.25, 0.12, "triangle", 0.2, 0);
      tone(659.25, 0.12, "triangle", 0.2, 0.08);
      tone(783.99, 0.22, "triangle", 0.22, 0.16);
    },
    playRoundLose() {
      tone(392.0, 0.14, "triangle", 0.16, 0, 349.23);
      tone(329.63, 0.22, "triangle", 0.16, 0.13, 261.63);
    },
    playStageWin() {
      tone(523.25, 0.12, "triangle", 0.2, 0);
      tone(659.25, 0.12, "triangle", 0.2, 0.1);
      tone(783.99, 0.12, "triangle", 0.22, 0.2);
      tone(1046.5, 0.36, "triangle", 0.26, 0.3);
    },
    playStageLose() {
      tone(349.23, 0.16, "triangle", 0.18, 0);
      tone(329.63, 0.16, "triangle", 0.18, 0.14);
      tone(293.66, 0.16, "triangle", 0.18, 0.28);
      tone(261.63, 0.34, "triangle", 0.18, 0.42);
    }
  };
})();

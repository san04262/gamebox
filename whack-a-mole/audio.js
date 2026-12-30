(function () {
  const VOL_KEY = "whack_mole_volume_v1";
  const SOUND_KEY = "whack_mole_sound_v1";
  const BGM_KEY = "whack_mole_bgm_v1";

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

  // 경쾌한 두더지 밭 BGM (도-미-솔 경쾌한 멜로디)
  const melody = [
    523.25, 0, 659.25, 587.33, 523.25, 0, 392.0, 0,
    440.0, 523.25, 587.33, 0, 659.25, 587.33, 523.25, 0,
    587.33, 0, 698.46, 659.25, 587.33, 0, 440.0, 0,
    392.0, 493.88, 587.33, 0, 523.25, 0, 0, 0
  ];
  const bass = [
    130.81, 0, 196.0, 0, 130.81, 0, 196.0, 0,
    174.61, 0, 220.0, 0, 130.81, 0, 196.0, 0,
    146.83, 0, 220.0, 0, 146.83, 0, 220.0, 0,
    196.0, 0, 146.83, 0, 130.81, 0, 196.0, 0
  ];

  function startBgm() {
    if (bgmTimer || !soundOn || !bgmOn) return;
    ensureContext();
    bgmTimer = setInterval(() => {
      if (!soundOn || !bgmOn || !ctx || ctx.state !== "running") return;
      const m = melody[bgmStep % melody.length];
      const b = bass[bgmStep % bass.length];
      if (m > 0) tone(m, 0.14, "triangle", 0.085);
      if (b > 0) tone(b, 0.16, "sine", 0.065);
      bgmStep++;
    }, 185);
  }

  function stopBgm() {
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
  }

  window.MoleAudio = {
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
    playPop() {
      tone(280, 0.08, "sine", 0.07, 0, 480);
    },
    playHit(combo = 1) {
      const pitchBoost = Math.min(combo - 1, 8) * 32;
      tone(210, 0.08, "square", 0.14, 0, 95);
      tone(520 + pitchBoost, 0.12, "triangle", 0.18, 0.02, 760 + pitchBoost);
    },
    playGold() {
      tone(587.33, 0.1, "triangle", 0.2, 0);
      tone(783.99, 0.12, "triangle", 0.22, 0.06);
      tone(1046.5, 0.22, "sine", 0.22, 0.12);
    },
    playTimeBonus() {
      tone(523.25, 0.1, "sine", 0.18, 0);
      tone(659.25, 0.1, "sine", 0.18, 0.05);
      tone(783.99, 0.1, "sine", 0.18, 0.1);
      tone(1046.5, 0.2, "triangle", 0.2, 0.15);
    },
    playMiss() {
      tone(170, 0.09, "sine", 0.08, 0, 115);
    },
    playTick() {
      tone(880, 0.06, "triangle", 0.13, 0, 660);
    },
    playGameOver() {
      tone(523.25, 0.14, "triangle", 0.2, 0);
      tone(659.25, 0.14, "triangle", 0.2, 0.12);
      tone(783.99, 0.14, "triangle", 0.22, 0.24);
      tone(1046.5, 0.34, "triangle", 0.24, 0.36);
    }
  };
})();

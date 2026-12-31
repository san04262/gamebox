(function () {
  const VOL_KEY = "tictactoe_volume_v1";
  const SOUND_KEY = "tictactoe_sound_v1";
  const BGM_KEY = "tictactoe_bgm_v1";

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

  // 잔잔하고 기분 좋은 보드게임 BGM
  const melody = [
    523.25, 0, 440.0, 0, 493.88, 0, 392.0, 0,
    349.23, 0, 392.0, 0, 440.0, 0, 523.25, 0,
    587.33, 0, 523.25, 0, 440.0, 0, 392.0, 0,
    349.23, 0, 440.0, 0, 392.0, 0, 0, 0
  ];

  function startBgm() {
    if (bgmTimer || !soundOn || !bgmOn) return;
    ensureContext();
    bgmTimer = setInterval(() => {
      if (!soundOn || !bgmOn || !ctx || ctx.state !== "running") return;
      const m = melody[bgmStep % melody.length];
      if (m > 0) tone(m, 0.2, "sine", 0.05);
      bgmStep++;
    }, 320);
  }

  function stopBgm() {
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
  }

  window.TicTacAudio = {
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
    playPlaceO() {
      // 바둑돌/백(O) 맑은 톡! 소리
      tone(520, 0.11, "triangle", 0.22, 0, 660);
      tone(1040, 0.08, "sine", 0.09, 0.01);
    },
    playPlaceX() {
      // 바둑돌/흑(X) 단단한 딱! 소리
      tone(320, 0.11, "triangle", 0.22, 0, 220);
      tone(640, 0.06, "sine", 0.08, 0.01);
    },
    playWin() {
      // 화려한 승리 팡파레!
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
      const times = [0, 0.09, 0.18, 0.28, 0.42, 0.52, 0.64];
      notes.forEach((n, i) => {
        tone(n, i === notes.length - 1 ? 0.55 : 0.18, "triangle", 0.24, times[i]);
      });
      tone(261.63, 0.45, "sine", 0.14, 0.28);
      tone(329.63, 0.45, "sine", 0.14, 0.28);
      tone(392.0, 0.45, "sine", 0.14, 0.28);
    },
    playDraw() {
      tone(440, 0.14, "triangle", 0.16, 0);
      tone(392, 0.22, "triangle", 0.16, 0.14);
    }
  };
})();

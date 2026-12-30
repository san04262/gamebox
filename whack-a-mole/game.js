(function () {
  const HOLE_COUNT = 9;
  const BEST_KEY_PREFIX = "whack_mole_best_";

  // DOM 요소
  const moleGrid = document.getElementById("moleGrid");
  const hammerFx = document.getElementById("hammerFx");
  const timeModeBadge = document.getElementById("timeModeBadge");
  const timerPill = document.getElementById("timerPill");
  const timeText = document.getElementById("timeText");
  const scoreText = document.getElementById("scoreText");
  const bestText = document.getElementById("bestText");

  const startOverlay = document.getElementById("startOverlay");
  const startBtn = document.getElementById("startBtn");
  const durationBtns = Array.from(document.querySelectorAll(".duration-btn"));

  const gameOverOverlay = document.getElementById("gameOverOverlay");
  const resultMsg = document.getElementById("resultMsg");
  const finalScore = document.getElementById("finalScore");
  const finalBest = document.getElementById("finalBest");
  const finalCaught = document.getElementById("finalCaught");
  const finalCombo = document.getElementById("finalCombo");
  const newRecordBadge = document.getElementById("newRecordBadge");
  const retryBtn = document.getElementById("retryBtn");
  const changeTimeBtn = document.getElementById("changeTimeBtn");
  const restartBtn = document.getElementById("restartBtn");
  const restartModal = document.getElementById("restartModal");
  const confirmRestartBtn = document.getElementById("confirmRestartBtn");
  const cancelRestartBtn = document.getElementById("cancelRestartBtn");

  // 옵션 모달
  const openOptionsBtn = document.getElementById("openOptionsBtn");
  const closeOptionsBtn = document.getElementById("closeOptionsBtn");
  const optionsModal = document.getElementById("optionsModal");
  const soundToggleBtn = document.getElementById("soundToggleBtn");
  const bgmToggleBtn = document.getElementById("bgmToggleBtn");
  const volSlider = document.getElementById("volSlider");
  const volPercent = document.getElementById("volPercent");

  // 상태
  let gameDuration = 30;
  let timeLeft = 30;
  let score = 0;
  let caught = 0;
  let combo = 0;
  let maxCombo = 0;
  let running = false;
  let paused = false;

  let clockTimer = null;
  let spawnTimer = null;

  const holes = [];

  function bestKey(sec) {
    return `${BEST_KEY_PREFIX}${sec}_v1`;
  }

  function loadBest(sec) {
    try {
      return parseInt(localStorage.getItem(bestKey(sec)) || "0", 10) || 0;
    } catch (_) {
      return 0;
    }
  }

  function saveBest(sec, val) {
    try {
      localStorage.setItem(bestKey(sec), String(val));
    } catch (_) {}
  }

  // 귀여운 SVG 두더지 생성
  function moleSvg(type) {
    const furMain = type === "gold" ? "#f5b82e" : type === "time" ? "#56b4e9" : "#9c6239";
    const furDark = type === "gold" ? "#c9860d" : type === "time" ? "#267cb3" : "#704222";
    const belly = type === "gold" ? "#fff0a6" : type === "time" ? "#e0f7ff" : "#e6c39c";
    const badge =
      type === "gold"
        ? `<polygon points="34,26 42,8 50,20 58,8 66,26" fill="#ffe066" stroke="#b45309" stroke-width="2.5" stroke-linejoin="round"/>
           <circle cx="42" cy="8" r="2.6" fill="#fff"/>
           <circle cx="58" cy="8" r="2.6" fill="#fff"/>`
        : type === "time"
        ? `<circle cx="50" cy="18" r="11" fill="#ffffff" stroke="#0369a1" stroke-width="3"/>
           <line x1="50" y1="18" x2="50" y2="11" stroke="#0369a1" stroke-width="2.5" stroke-linecap="round"/>
           <line x1="50" y1="18" x2="56" y2="19" stroke="#ef4444" stroke-width="2.5" stroke-linecap="round"/>`
        : "";

    return `
      <svg viewBox="0 0 100 105" class="mole-svg" aria-hidden="true">
        <!-- 귀 -->
        <circle cx="24" cy="40" r="11" fill="${furDark}" />
        <circle cx="24" cy="40" r="6" fill="#f7b2a4" />
        <circle cx="76" cy="40" r="11" fill="${furDark}" />
        <circle cx="76" cy="40" r="6" fill="#f7b2a4" />
        <!-- 몸통/머리 -->
        <path d="M16,102 L16,54 C16,28 84,28 84,54 L84,102 Z" fill="${furMain}" stroke="${furDark}" stroke-width="3" />
        <!-- 배 -->
        <ellipse cx="50" cy="86" rx="22" ry="18" fill="${belly}" opacity="0.92" />
        <!-- 왕관 / 시계 장식 -->
        ${badge}
        <!-- 볼터치 -->
        <ellipse cx="29" cy="60" rx="7" ry="4.5" fill="#ff9ebb" opacity="0.72" />
        <ellipse cx="71" cy="60" rx="7" ry="4.5" fill="#ff9ebb" opacity="0.72" />
        <!-- 눈 -->
        <circle cx="37" cy="49" r="5.5" fill="#231914" />
        <circle cx="63" cy="49" r="5.5" fill="#231914" />
        <circle cx="35.2" cy="47" r="2" fill="#ffffff" />
        <circle cx="61.2" cy="47" r="2" fill="#ffffff" />
        <!-- 코 -->
        <ellipse cx="50" cy="59" rx="7.5" ry="5.5" fill="#ff758f" />
        <ellipse cx="47.5" cy="57.2" rx="2.5" ry="1.4" fill="#ffd6e0" />
        <!-- 앞니 -->
        <rect x="44.5" y="65" width="5" height="6" rx="1.5" fill="#ffffff" stroke="#d4c4ac" stroke-width="0.8" />
        <rect x="50.5" y="65" width="5" height="6" rx="1.5" fill="#ffffff" stroke="#d4c4ac" stroke-width="0.8" />
        <!-- 수염 -->
        <g stroke="${furDark}" stroke-width="2" stroke-linecap="round" opacity="0.75">
          <line x1="16" y1="57" x2="27" y2="59" />
          <line x1="18" y1="64" x2="28" y2="63" />
          <line x1="84" y1="57" x2="73" y2="59" />
          <line x1="82" y1="64" x2="72" y2="63" />
        </g>
      </svg>
    `;
  }

  // 3×3 구멍 DOM 생성
  function buildGrid() {
    moleGrid.innerHTML = "";
    holes.length = 0;

    for (let i = 0; i < HOLE_COUNT; i++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "hole";
      btn.dataset.index = String(i);
      btn.setAttribute("aria-label", `${i + 1}번 두더지 구멍`);

      btn.innerHTML = `
        <div class="hole-pit">
          <div class="hole-back"></div>
          <div class="mole">${moleSvg("normal")}</div>
          <div class="hole-front"></div>
        </div>
      `;

      const moleEl = btn.querySelector(".mole");
      const holeObj = {
        index: i,
        el: btn,
        moleEl,
        up: false,
        whacked: false,
        type: "normal",
        hideTimer: null
      };

      btn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        handleWhack(holeObj);
      });

      holes.push(holeObj);
      moleGrid.appendChild(btn);
    }
  }

  function showHammerAt(holeEl) {
    const fieldRect = hammerFx.parentElement.getBoundingClientRect();
    const holeRect = holeEl.getBoundingClientRect();
    const x = holeRect.left - fieldRect.left + holeRect.width * 0.62;
    const y = holeRect.top - fieldRect.top + holeRect.height * 0.42;

    hammerFx.classList.remove("hidden");
    hammerFx.style.left = `${x}px`;
    hammerFx.style.top = `${y}px`;
    // 애니메이션 리스타트
    hammerFx.style.animation = "none";
    void hammerFx.offsetWidth;
    hammerFx.style.animation = "";
  }

  function triggerHitEffects(holeEl, type, comboCount) {
    const field = hammerFx.parentElement;
    const isBig = type === "gold" || type === "time" || comboCount >= 4;

    // 1. 밭 흔들림 (타격감)
    field.classList.remove("hit-shake", "hit-shake-big");
    void field.offsetWidth;
    field.classList.add(isBig ? "hit-shake-big" : "hit-shake");

    // 2. 맞은 두더지 구멍 중앙 섬광
    const flash = document.createElement("div");
    flash.className = `hit-flash ${type === "gold" ? "gold" : type === "time" ? "time" : ""}`.trim();
    holeEl.appendChild(flash);
    setTimeout(() => flash.remove(), 340);

    // 3. 맞은 두더지 구멍 중앙 충격파 링
    const ring = document.createElement("div");
    const ringCls =
      type === "gold" ? "gold" : type === "time" ? "time" : comboCount >= 3 ? "combo" : "";
    ring.className = `hit-ring ${ringCls}`.trim();
    holeEl.appendChild(ring);
    setTimeout(() => ring.remove(), 440);

    // 4. 만화 스타일 타격 버스트(별 폭발) — 맞은 두더지 바로 위
    const burst = document.createElement("div");
    burst.className = "hit-burst";
    const burstFill = type === "gold" ? "#ffe04d" : type === "time" ? "#67e8f9" : "#fff066";
    const burstStroke = type === "gold" ? "#ea580c" : type === "time" ? "#0284c7" : "#f97316";
    burst.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">
      <polygon points="50,4 61,32 92,24 72,50 96,74 64,68 50,96 36,68 4,74 28,50 8,24 39,32"
        fill="${burstFill}" stroke="${burstStroke}" stroke-width="5" stroke-linejoin="round"/>
    </svg>`;
    holeEl.appendChild(burst);
    setTimeout(() => burst.remove(), 400);

    // 5. 방사형 별·스파크·색종이 파티클 (맞은 두더지 구멍 중앙에서 발사)
    const count = isBig ? 16 : 12;
    const palette =
      type === "gold"
        ? ["#ffe04d", "#ffae00", "#ffffff", "#fff3a1"]
        : type === "time"
        ? ["#67e8f9", "#38bdf8", "#ffffff", "#a5f3fc"]
        : comboCount >= 3
        ? ["#ff6b9d", "#ffe066", "#ff922b", "#ffffff", "#7ef9ff"]
        : ["#ffe066", "#ff922b", "#ffffff", "#a3e635", "#d4a373"];
    const symbols =
      type === "gold"
        ? ["⭐", "✨", "👑"]
        : type === "time"
        ? ["✨", "⏰", "💫"]
        : ["✨", "⭐", "💥"];

    for (let i = 0; i < count; i++) {
      const p = document.createElement("span");
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const dist = (isBig ? 74 : 58) + Math.random() * (isBig ? 64 : 46);
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist - 18;
      const useSymbol = i % 3 === 0;

      if (useSymbol) {
        p.className = "hit-particle";
        p.textContent = symbols[i % symbols.length];
        p.style.setProperty("--psize", `${isBig ? 24 : 20}px`);
      } else {
        const col = palette[i % palette.length];
        p.className = "hit-particle dot";
        p.style.background = col;
        p.style.color = col;
        p.style.setProperty("--psize", `${9 + Math.random() * 8}px`);
      }

      p.style.setProperty("--dx", `${dx.toFixed(1)}px`);
      p.style.setProperty("--dy", `${dy.toFixed(1)}px`);
      p.style.setProperty("--rot", `${Math.round((Math.random() - 0.5) * 420)}deg`);
      p.style.setProperty("--pdur", `${(0.44 + Math.random() * 0.22).toFixed(2)}s`);
      holeEl.appendChild(p);
      setTimeout(() => p.remove(), 700);
    }

    // 6. 모바일 짧은 진동 피드백 (지원 기기만)
    if (navigator.vibrate) {
      try { navigator.vibrate(isBig ? 28 : 16); } catch (_) {}
    }
  }

  function spawnPopText(holeEl, text, variant = "") {
    const span = document.createElement("span");
    span.className = `pop-text ${variant}`.trim();
    span.textContent = text;
    holeEl.appendChild(span);
    setTimeout(() => span.remove(), 680);
  }

  function spawnComboText(holeEl, comboCount) {
    if (comboCount < 2) return;
    const prev = holeEl.querySelector(".combo-pop");
    if (prev) prev.remove();
    const span = document.createElement("span");
    span.className = "combo-pop";
    span.textContent = `🔥 ${comboCount}콤보!`;
    holeEl.appendChild(span);
    setTimeout(() => span.remove(), 700);
  }

  function updateHud() {
    scoreText.textContent = String(score);
    timeText.textContent = String(timeLeft);
    bestText.textContent = String(Math.max(loadBest(gameDuration), score));
    timeModeBadge.textContent = `⏱️ ${gameDuration}초`;
    timerPill.classList.toggle("urgent", running && timeLeft <= 5);
  }

  function hideHole(hole) {
    clearTimeout(hole.hideTimer);
    hole.hideTimer = null;
    hole.up = false;
    hole.whacked = false;
    hole.el.classList.remove("up", "whacked");
  }

  function hideAllHoles() {
    holes.forEach(hideHole);
  }

  function pickMoleType() {
    const r = Math.random();
    if (r < 0.14) return "gold";
    if (r < 0.22) return "time";
    return "normal";
  }

  function spawnMole() {
    if (!running || paused) return;

    const available = holes.filter((h) => !h.up);
    if (available.length > 0) {
      // 초반엔 1마리, 후반엔 가끔 2마리 동시 등장
      const progress = 1 - Math.max(0, timeLeft) / gameDuration;
      const count = progress > 0.45 && Math.random() < 0.32 && available.length >= 2 ? 2 : 1;

      for (let i = 0; i < count; i++) {
        const pickIdx = Math.floor(Math.random() * available.length);
        const hole = available.splice(pickIdx, 1)[0];
        const type = pickMoleType();

        hole.type = type;
        hole.up = true;
        hole.whacked = false;
        hole.moleEl.innerHTML = moleSvg(type);
        hole.el.classList.remove("whacked");
        hole.el.classList.add("up");

        MoleAudio.playPop();

        // 올라와 있는 시간 (아이들이 충분히 누를 수 있게 넉넉하게 시작해서 서서히 빨라짐)
        const baseStay = type === "gold" ? 950 : type === "time" ? 1050 : 1280;
        const speedCut = progress * 380;
        const stayMs = Math.max(620, baseStay - speedCut + Math.random() * 260);

        clearTimeout(hole.hideTimer);
        hole.hideTimer = setTimeout(() => {
          if (hole.up && !hole.whacked) {
            combo = 0;
          }
          hideHole(hole);
        }, stayMs);
      }
    }

    const progress = 1 - Math.max(0, timeLeft) / gameDuration;
    const nextDelay = Math.max(420, 860 - progress * 320 + Math.random() * 180);
    spawnTimer = setTimeout(spawnMole, nextDelay);
  }

  function handleWhack(hole) {
    if (!running || paused) return;
    MoleAudio.unlock();
    showHammerAt(hole.el);

    if (!hole.up || hole.whacked) {
      combo = 0;
      MoleAudio.playMiss();
      return;
    }

    hole.whacked = true;
    hole.el.classList.add("whacked");
    clearTimeout(hole.hideTimer);

    caught++;
    combo++;
    if (combo > maxCombo) maxCombo = combo;

    triggerHitEffects(hole.el, hole.type, combo);

    if (hole.type === "gold") {
      const pts = 30;
      score += pts;
      spawnPopText(hole.el, `+${pts} 👑`, "gold");
      MoleAudio.playGold();
    } else if (hole.type === "time") {
      const pts = 15;
      score += pts;
      timeLeft += 2;
      spawnPopText(hole.el, `+2초!`, "time");
      MoleAudio.playTimeBonus();
    } else {
      const pts = 10 + (combo >= 5 ? 5 : 0);
      score += pts;
      spawnPopText(hole.el, `+${pts}`);
      MoleAudio.playHit(combo);
    }

    spawnComboText(hole.el, combo);
    updateHud();

    hole.hideTimer = setTimeout(() => {
      hideHole(hole);
    }, 220);
  }

  function startClock() {
    clearInterval(clockTimer);
    clockTimer = setInterval(() => {
      if (!running || paused) return;
      timeLeft--;
      if (timeLeft <= 5 && timeLeft > 0) {
        MoleAudio.playTick();
      }
      updateHud();
      if (timeLeft <= 0) {
        endGame();
      }
    }, 1000);
  }

  function startGame() {
    MoleAudio.unlock();
    clearInterval(clockTimer);
    clearTimeout(spawnTimer);
    hideAllHoles();

    score = 0;
    caught = 0;
    combo = 0;
    maxCombo = 0;
    timeLeft = gameDuration;
    running = true;
    paused = false;

    startOverlay.classList.add("hidden");
    gameOverOverlay.classList.add("hidden");
    optionsModal.classList.add("hidden");
    hammerFx.classList.add("hidden");

    updateHud();
    MoleAudio.startBgm();
    startClock();
    spawnTimer = setTimeout(spawnMole, 450);
  }

  function endGame() {
    running = false;
    paused = false;
    clearInterval(clockTimer);
    clearTimeout(spawnTimer);
    hideAllHoles();
    MoleAudio.stopBgm();
    MoleAudio.playGameOver();

    const prevBest = loadBest(gameDuration);
    const isNewRecord = score > prevBest && score > 0;
    const finalBestVal = Math.max(prevBest, score);
    if (isNewRecord) saveBest(gameDuration, score);

    finalScore.textContent = String(score);
    finalBest.textContent = String(finalBestVal);
    finalCaught.textContent = `${caught}마리`;
    finalCombo.textContent = String(maxCombo);
    newRecordBadge.classList.toggle("hidden", !isNewRecord);

    if (score >= 300) {
      resultMsg.textContent = "와아~ 두더지 잡기 전설이야!!";
    } else if (score >= 180) {
      resultMsg.textContent = "엄청 빠르다! 최고예요!";
    } else if (score >= 80) {
      resultMsg.textContent = "우와! 잘 잡았어요! 한 판 더?";
    } else {
      resultMsg.textContent = "좋아요! 다음엔 더 많이 잡아보자!";
    }

    updateHud();
    gameOverOverlay.classList.remove("hidden");
  }

  // ===== 옵션 모달 UI =====
  function syncOptionsUI() {
    const sOn = MoleAudio.isSoundOn();
    const bOn = MoleAudio.isBgmOn();
    const vol = Math.round(MoleAudio.getVolume() * 100);

    soundToggleBtn.textContent = sOn ? "🔊 켜짐" : "🔇 꺼짐";
    soundToggleBtn.classList.toggle("off", !sOn);

    bgmToggleBtn.textContent = bOn ? "🎵 켜짐" : "🔇 꺼짐";
    bgmToggleBtn.classList.toggle("off", !bOn);

    volSlider.value = String(vol);
    volPercent.textContent = `${vol}%`;
  }

  function openOptions() {
    syncOptionsUI();
    optionsModal.classList.remove("hidden");
    if (running) {
      paused = true;
      clearTimeout(spawnTimer);
      MoleAudio.stopBgm();
    }
  }

  function closeOptions() {
    optionsModal.classList.add("hidden");
    if (running && paused) {
      paused = false;
      if (MoleAudio.isSoundOn() && MoleAudio.isBgmOn()) {
        MoleAudio.startBgm();
      }
      spawnTimer = setTimeout(spawnMole, 450);
    }
  }

  // 이벤트 연결
  durationBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const sec = parseInt(btn.dataset.sec || "30", 10);
      gameDuration = sec;
      timeLeft = sec;
      durationBtns.forEach((b) => b.classList.toggle("active", b === btn));
      updateHud();
    });
  });

  startBtn.addEventListener("click", startGame);
  retryBtn.addEventListener("click", startGame);
  function closeRestartModal() {
    restartModal.classList.add("hidden");
    if (running && paused && optionsModal.classList.contains("hidden")) {
      paused = false;
      if (MoleAudio.isSoundOn() && MoleAudio.isBgmOn()) {
        MoleAudio.startBgm();
      }
      spawnTimer = setTimeout(spawnMole, 450);
    }
  }

  restartBtn.addEventListener("click", () => {
    if (!running) {
      startGame();
      return;
    }
    paused = true;
    clearTimeout(spawnTimer);
    MoleAudio.stopBgm();
    restartModal.classList.remove("hidden");
  });

  cancelRestartBtn.addEventListener("click", closeRestartModal);
  restartModal.addEventListener("click", (e) => {
    if (e.target === restartModal) closeRestartModal();
  });

  confirmRestartBtn.addEventListener("click", () => {
    restartModal.classList.add("hidden");
    startGame();
  });

  changeTimeBtn.addEventListener("click", () => {
    gameOverOverlay.classList.add("hidden");
    startOverlay.classList.remove("hidden");
    updateHud();
  });

  openOptionsBtn.addEventListener("click", openOptions);
  closeOptionsBtn.addEventListener("click", closeOptions);
  optionsModal.addEventListener("click", (e) => {
    if (e.target === optionsModal) closeOptions();
  });

  soundToggleBtn.addEventListener("click", () => {
    const next = !MoleAudio.isSoundOn();
    MoleAudio.setSoundOn(next);
    if (next) MoleAudio.unlock();
    syncOptionsUI();
  });

  bgmToggleBtn.addEventListener("click", () => {
    const next = !MoleAudio.isBgmOn();
    MoleAudio.setBgmOn(next);
    syncOptionsUI();
  });

  volSlider.addEventListener("input", () => {
    const v = parseInt(volSlider.value, 10) / 100;
    MoleAudio.setVolume(v);
    volPercent.textContent = `${volSlider.value}%`;
  });

  // 초기화
  buildGrid();
  syncOptionsUI();
  updateHud();
})();

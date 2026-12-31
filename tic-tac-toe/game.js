(function () {
  const SCORE_KEY = "tictactoe_score_v1";
  const MODE_KEY = "tictactoe_mode_v1";
  const AI_KEY = "tictactoe_ai_v1";

  const WIN_LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], // 가로
    [0, 3, 6], [1, 4, 7], [2, 5, 8], // 세로
    [0, 4, 8], [2, 4, 6]             // 대각선
  ];

  // DOM
  const modeBadge = document.getElementById("modeBadge");
  const scoreOEl = document.getElementById("scoreO");
  const scoreXEl = document.getElementById("scoreX");
  const scoreDrawEl = document.getElementById("scoreDraw");
  const turnBanner = document.getElementById("turnBanner");
  const turnStone = document.getElementById("turnStone");
  const turnText = document.getElementById("turnText");
  const boardEl = document.getElementById("board");
  const winLineSvg = document.getElementById("winLineSvg");
  const winLineGlow = document.getElementById("winLineGlow");
  const winLineCore = document.getElementById("winLineCore");
  const confettiLayer = document.getElementById("confettiLayer");
  const quickResetBtn = document.getElementById("quickResetBtn");

  // 모달 & 버튼
  const startOverlay = document.getElementById("startOverlay");
  const startBtn = document.getElementById("startBtn");
  const modeBtns = document.querySelectorAll(".mode-btn");
  const resultOverlay = document.getElementById("resultOverlay");
  const resultCard = document.getElementById("resultCard");
  const victoryRays = document.getElementById("victoryRays");
  const resultBadge = document.getElementById("resultBadge");
  const resultHeroStone = document.getElementById("resultHeroStone");
  const resultTitle = document.getElementById("resultTitle");
  const resultDesc = document.getElementById("resultDesc");
  const finalO = document.getElementById("finalO");
  const finalX = document.getElementById("finalX");
  const finalDraw = document.getElementById("finalDraw");
  const changeModeBtn = document.getElementById("changeModeBtn");
  const playAgainBtn = document.getElementById("playAgainBtn");

  const openOptionsBtn = document.getElementById("openOptionsBtn");
  const optionsModal = document.getElementById("optionsModal");
  const closeOptionsBtn = document.getElementById("closeOptionsBtn");
  const soundToggleBtn = document.getElementById("soundToggleBtn");
  const bgmToggleBtn = document.getElementById("bgmToggleBtn");
  const volSlider = document.getElementById("volSlider");
  const volPercent = document.getElementById("volPercent");
  const modeSoloBtn = document.getElementById("modeSoloBtn");
  const modeDuoBtn = document.getElementById("modeDuoBtn");
  const aiDiffRow = document.getElementById("aiDiffRow");
  const aiEasyBtn = document.getElementById("aiEasyBtn");
  const aiHardBtn = document.getElementById("aiHardBtn");
  const resetScoreBtn = document.getElementById("resetScoreBtn");
  const restartBtn = document.getElementById("restartBtn");
  const restartModal = document.getElementById("restartModal");
  const cancelRestartBtn = document.getElementById("cancelRestartBtn");
  const confirmRestartBtn = document.getElementById("confirmRestartBtn");

  // 상태
  let cells = Array(9).fill(null); // null | "O" | "X"
  let currentTurn = "O"; // 백(O) 선공
  let mode = "solo";     // "solo" | "duo"
  let aiDiff = "easy";   // "easy" | "hard"
  let gameOver = false;
  let aiThinking = false;
  let aiTimer = null;
  let resultTimer = null;
  let scores = { O: 0, X: 0, draw: 0 };

  // 저장값 불러오기
  try {
    const savedMode = localStorage.getItem(MODE_KEY);
    if (savedMode === "solo" || savedMode === "duo") mode = savedMode;
    const savedAi = localStorage.getItem(AI_KEY);
    if (savedAi === "easy" || savedAi === "hard") aiDiff = savedAi;
    const savedScore = JSON.parse(localStorage.getItem(SCORE_KEY) || "null");
    if (savedScore && typeof savedScore.O === "number") {
      scores = { O: savedScore.O || 0, X: savedScore.X || 0, draw: savedScore.draw || 0 };
    }
  } catch (_) {}

  function saveScores() {
    try { localStorage.setItem(SCORE_KEY, JSON.stringify(scores)); } catch (_) {}
  }

  function clearTimers() {
    if (aiTimer) { clearTimeout(aiTimer); aiTimer = null; }
    if (resultTimer) { clearTimeout(resultTimer); resultTimer = null; }
  }

  function buildBoard() {
    boardEl.innerHTML = "";
    for (let i = 0; i < 9; i++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cell";
      btn.dataset.idx = String(i);
      btn.setAttribute("aria-label", `${Math.floor(i / 3) + 1}줄 ${(i % 3) + 1}칸`);
      btn.addEventListener("click", () => onCellClick(i));
      boardEl.appendChild(btn);
    }
  }

  function renderScores() {
    scoreOEl.textContent = String(scores.O);
    scoreXEl.textContent = String(scores.X);
    scoreDrawEl.textContent = String(scores.draw);
    finalO.textContent = String(scores.O);
    finalX.textContent = String(scores.X);
    finalDraw.textContent = String(scores.draw);
  }

  function syncModeUI() {
    modeBadge.textContent = mode === "solo" ? "🤖 혼자하기" : "👫 둘이하기";
    modeBtns.forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
    modeSoloBtn.classList.toggle("active", mode === "solo");
    modeDuoBtn.classList.toggle("active", mode === "duo");
    aiDiffRow.classList.toggle("hidden", mode !== "solo");
    aiEasyBtn.classList.toggle("active", aiDiff === "easy");
    aiHardBtn.classList.toggle("active", aiDiff === "hard");
  }

  function syncAudioUI() {
    const sOn = window.TicTacAudio.isSoundOn();
    const bOn = window.TicTacAudio.isBgmOn();
    const vol = Math.round(window.TicTacAudio.getVolume() * 100);

    soundToggleBtn.textContent = sOn ? "🔊 켜짐" : "🔇 꺼짐";
    soundToggleBtn.classList.toggle("off", !sOn);
    bgmToggleBtn.textContent = bOn ? "🎵 켜짐" : "🚫 꺼짐";
    bgmToggleBtn.classList.toggle("off", !bOn);
    volSlider.value = String(vol);
    volPercent.textContent = vol + "%";
  }

  function updateTurnBanner() {
    if (currentTurn === "O") {
      turnBanner.classList.remove("turn-x");
      turnStone.className = "turn-stone white";
      turnStone.textContent = "O";
      turnText.textContent = mode === "solo" ? "내 차례! 백(O)을 놓아주세요" : "백(O) 차례예요!";
    } else {
      turnBanner.classList.add("turn-x");
      turnStone.className = "turn-stone black";
      turnStone.textContent = "X";
      turnText.textContent = mode === "solo" ? "로봇(X)이 생각 중..." : "흑(X) 차례예요!";
    }
  }

  function checkWinner(boardState = cells) {
    for (const line of WIN_LINES) {
      const [a, b, c] = line;
      if (boardState[a] && boardState[a] === boardState[b] && boardState[a] === boardState[c]) {
        return { winner: boardState[a], line };
      }
    }
    if (boardState.every((v) => v !== null)) {
      return { winner: "draw", line: null };
    }
    return null;
  }

  function drawWinLine(line) {
    const centers = [
      [50, 50], [150, 50], [250, 50],
      [50, 150], [150, 150], [250, 150],
      [50, 250], [150, 250], [250, 250]
    ];
    const [x1, y1] = centers[line[0]];
    const [x2, y2] = centers[line[2]];
    winLineGlow.setAttribute("x1", String(x1));
    winLineGlow.setAttribute("y1", String(y1));
    winLineGlow.setAttribute("x2", String(x2));
    winLineGlow.setAttribute("y2", String(y2));
    winLineCore.setAttribute("x1", String(x1));
    winLineCore.setAttribute("y1", String(y1));
    winLineCore.setAttribute("x2", String(x2));
    winLineCore.setAttribute("y2", String(y2));
    winLineSvg.classList.remove("hidden");
  }

  function launchConfetti() {
    confettiLayer.innerHTML = "";
    const colors = ["#fde047", "#ff6b6b", "#38bdf8", "#4ade80", "#e879f9", "#fb923c", "#ffffff"];
    for (let i = 0; i < 64; i++) {
      const p = document.createElement("span");
      p.className = "confetti-piece";
      p.style.left = Math.random() * 100 + "%";
      p.style.background = colors[i % colors.length];
      p.style.width = 8 + Math.random() * 8 + "px";
      p.style.height = 10 + Math.random() * 10 + "px";
      p.style.animationDuration = 1.6 + Math.random() * 1.6 + "s";
      p.style.animationDelay = Math.random() * 0.45 + "s";
      confettiLayer.appendChild(p);
    }
    setTimeout(() => { confettiLayer.innerHTML = ""; }, 3600);
  }

  function placeStone(idx, symbol) {
    cells[idx] = symbol;
    const cellBtn = boardEl.children[idx];
    const stone = document.createElement("span");
    stone.className = "stone " + (symbol === "O" ? "white" : "black");
    stone.textContent = symbol;
    cellBtn.innerHTML = "";
    cellBtn.appendChild(stone);
    cellBtn.disabled = true;

    if (symbol === "O") window.TicTacAudio.playPlaceO();
    else window.TicTacAudio.playPlaceX();
  }

  function finishGame(result) {
    gameOver = true;
    aiThinking = false;
    Array.from(boardEl.children).forEach((btn) => (btn.disabled = true));

    if (result.winner === "draw") {
      scores.draw++;
      saveScores();
      renderScores();
      turnText.textContent = "비겼어요! 다시 한 판!";
      window.TicTacAudio.playDraw();

      resultTimer = setTimeout(() => {
        resultCard.classList.remove("is-win");
        victoryRays.classList.add("hidden");
        resultBadge.classList.add("hidden");
        resultHeroStone.className = "stone-hero draw";
        resultHeroStone.textContent = "🤝";
        resultTitle.textContent = "아쉽다! 무승부!";
        resultDesc.textContent = "둘 다 정말 잘 뒀어요! 한 판 더 해볼까요?";
        resultOverlay.classList.remove("hidden");
      }, 500);
      return;
    }

    const winSym = result.winner;
    scores[winSym]++;
    saveScores();
    renderScores();
    result.line.forEach((i) => boardEl.children[i].classList.add("win-cell"));
    drawWinLine(result.line);
    launchConfetti();
    window.TicTacAudio.playWin();

    const label = winSym === "O" ? "백(O)" : "흑(X)";
    turnText.textContent = `🎉 ${label} 승리!!`;

    resultTimer = setTimeout(() => {
      resultCard.classList.add("is-win");
      victoryRays.classList.remove("hidden");
      resultBadge.classList.remove("hidden");
      resultHeroStone.className = "stone-hero " + (winSym === "O" ? "white" : "black");
      resultHeroStone.textContent = winSym;
      resultTitle.textContent = `${label} 대승리!!`;
      resultDesc.textContent =
        mode === "solo" && winSym === "X"
          ? "로봇 친구가 이겼어요! 다음 판엔 꼭 이겨요!"
          : "반짝반짝 3줄 완성!! 정말 멋져요!";
      resultOverlay.classList.remove("hidden");
    }, 950);
  }

  function pickAiMove() {
    const empty = cells.map((v, i) => (v === null ? i : -1)).filter((i) => i !== -1);
    if (empty.length === 0) return -1;

    // 똑똑함 모드: 이기는 수 -> 막는 수 -> 중앙 -> 모서리 -> 랜덤
    // 쉬움 모드: 50% 확률로 이기거나 막는 수, 아니면 랜덤
    const trySmart = aiDiff === "hard" || Math.random() < 0.5;
    if (trySmart) {
      // 1) 내가 이길 수 있는 칸
      for (const i of empty) {
        const test = cells.slice();
        test[i] = "X";
        if (checkWinner(test)?.winner === "X") return i;
      }
      // 2) 상대(O)가 이기는 칸 막기
      for (const i of empty) {
        const test = cells.slice();
        test[i] = "O";
        if (checkWinner(test)?.winner === "O") return i;
      }
      // 3) 중앙 우선
      if (aiDiff === "hard" && cells[4] === null) return 4;
      // 4) 모서리 우선
      if (aiDiff === "hard") {
        const corners = [0, 2, 6, 8].filter((i) => cells[i] === null);
        if (corners.length > 0) return corners[Math.floor(Math.random() * corners.length)];
      }
    }
    return empty[Math.floor(Math.random() * empty.length)];
  }

  function onCellClick(idx) {
    window.TicTacAudio.unlock();
    if (gameOver || aiThinking || cells[idx] !== null) return;
    if (!startOverlay.classList.contains("hidden")) return;

    placeStone(idx, currentTurn);
    const res = checkWinner();
    if (res) {
      finishGame(res);
      return;
    }

    currentTurn = currentTurn === "O" ? "X" : "O";
    updateTurnBanner();

    if (mode === "solo" && currentTurn === "X") {
      aiThinking = true;
      aiTimer = setTimeout(() => {
        if (gameOver) return;
        const aiIdx = pickAiMove();
        if (aiIdx >= 0) {
          placeStone(aiIdx, "X");
          const aiRes = checkWinner();
          if (aiRes) {
            finishGame(aiRes);
            return;
          }
          currentTurn = "O";
          updateTurnBanner();
        }
        aiThinking = false;
      }, 420);
    }
  }

  function startNewGame() {
    clearTimers();
    cells = Array(9).fill(null);
    currentTurn = "O";
    gameOver = false;
    aiThinking = false;
    confettiLayer.innerHTML = "";
    winLineSvg.classList.add("hidden");
    resultOverlay.classList.add("hidden");
    startOverlay.classList.add("hidden");
    buildBoard();
    updateTurnBanner();
    syncModeUI();
    window.TicTacAudio.unlock();
    window.TicTacAudio.startBgm();
  }

  // 이벤트 연결
  modeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      mode = btn.dataset.mode;
      try { localStorage.setItem(MODE_KEY, mode); } catch (_) {}
      syncModeUI();
    });
  });

  function requestNewGame() {
    if (!startOverlay.classList.contains("hidden")) return;
    if (gameOver || cells.every((v) => v === null)) {
      startNewGame();
      return;
    }
    restartModal.classList.remove("hidden");
  }

  startBtn.addEventListener("click", startNewGame);
  playAgainBtn.addEventListener("click", startNewGame);
  quickResetBtn.addEventListener("click", requestNewGame);
  restartBtn.addEventListener("click", requestNewGame);

  cancelRestartBtn.addEventListener("click", () => {
    restartModal.classList.add("hidden");
  });

  confirmRestartBtn.addEventListener("click", () => {
    restartModal.classList.add("hidden");
    startNewGame();
  });

  changeModeBtn.addEventListener("click", () => {
    resultOverlay.classList.add("hidden");
    startOverlay.classList.remove("hidden");
    syncModeUI();
  });

  openOptionsBtn.addEventListener("click", () => {
    syncAudioUI();
    syncModeUI();
    optionsModal.classList.remove("hidden");
  });

  closeOptionsBtn.addEventListener("click", () => {
    optionsModal.classList.add("hidden");
  });

  soundToggleBtn.addEventListener("click", () => {
    const next = !window.TicTacAudio.isSoundOn();
    window.TicTacAudio.setSoundOn(next);
    if (next && window.TicTacAudio.isBgmOn() && startOverlay.classList.contains("hidden")) {
      window.TicTacAudio.startBgm();
    }
    syncAudioUI();
  });

  bgmToggleBtn.addEventListener("click", () => {
    const next = !window.TicTacAudio.isBgmOn();
    window.TicTacAudio.setBgmOn(next);
    if (next && window.TicTacAudio.isSoundOn() && startOverlay.classList.contains("hidden")) {
      window.TicTacAudio.startBgm();
    }
    syncAudioUI();
  });

  volSlider.addEventListener("input", () => {
    const val = parseInt(volSlider.value, 10) / 100;
    window.TicTacAudio.setVolume(val);
    volPercent.textContent = Math.round(val * 100) + "%";
  });

  modeSoloBtn.addEventListener("click", () => {
    mode = "solo";
    try { localStorage.setItem(MODE_KEY, mode); } catch (_) {}
    syncModeUI();
    if (startOverlay.classList.contains("hidden")) startNewGame();
  });

  modeDuoBtn.addEventListener("click", () => {
    mode = "duo";
    try { localStorage.setItem(MODE_KEY, mode); } catch (_) {}
    syncModeUI();
    if (startOverlay.classList.contains("hidden")) startNewGame();
  });

  aiEasyBtn.addEventListener("click", () => {
    aiDiff = "easy";
    try { localStorage.setItem(AI_KEY, aiDiff); } catch (_) {}
    syncModeUI();
  });

  aiHardBtn.addEventListener("click", () => {
    aiDiff = "hard";
    try { localStorage.setItem(AI_KEY, aiDiff); } catch (_) {}
    syncModeUI();
  });

  resetScoreBtn.addEventListener("click", () => {
    scores = { O: 0, X: 0, draw: 0 };
    saveScores();
    renderScores();
  });

  // 초기 세팅
  buildBoard();
  renderScores();
  syncModeUI();
  syncAudioUI();
  updateTurnBanner();
})();

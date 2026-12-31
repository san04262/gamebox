(function () {
  const MAX_STAGE = 10;
  const WINS_NEEDED = 2;
  const UNLOCK_KEY = "card_draw_unlocked_max_v1";

  // 10스테이지 동물 NPC 정보 (1스테이지 1.0초 -> 10스테이지 0.1초, 0.1초씩 감소)
  const NPC_LIST = [
    { stage: 1, name: "느긋한 토끼", short: "토끼", fur: "#fff5f7", furDark: "#e9d5da", ear: "#f472b6", nose: "#fb7185", sleeve: "#f472b6", type: "rabbit", winLine: "야호! 내가 빨랐지~", loseLine: "우와, 엄청 빠르다!" },
    { stage: 2, name: "졸린 고양이", short: "고양이", fur: "#fde68a", furDark: "#eab308", ear: "#f59e0b", nose: "#f472b6", sleeve: "#a855f7", type: "cat", winLine: "냥! 내 카드야!", loseLine: "어라? 깜짝이야!" },
    { stage: 3, name: "신난 강아지", short: "강아지", fur: "#e7c9a9", furDark: "#c69c6d", ear: "#8d5b33", nose: "#292524", sleeve: "#38bdf8", type: "dog", winLine: "멍! 내가 잡았어!", loseLine: "대단해! 다음엔 안 져!" },
    { stage: 4, name: "폴짝 개구리", short: "개구리", fur: "#86efac", furDark: "#22c55e", ear: "#4ade80", nose: "#166534", sleeve: "#0ea5e9", type: "frog", winLine: "개굴! 빠르지?", loseLine: "우와아, 번개 같다!" },
    { stage: 5, name: "먹보 판다", short: "판다", fur: "#f8fafc", furDark: "#e2e8f0", ear: "#1e293b", nose: "#1e293b", sleeve: "#10b981", type: "panda", winLine: "대나무보다 빠르다!", loseLine: "흐앗! 놓쳤어!" },
    { stage: 6, name: "영리한 여우", short: "여우", fur: "#fdba74", furDark: "#ea580c", ear: "#c2410c", nose: "#1e293b", sleeve: "#f59e0b", type: "fox", winLine: "후후! 내가 먼저!", loseLine: "오~ 실력이 좋은걸?" },
    { stage: 7, name: "힘센 아기곰", short: "아기곰", fur: "#d6a57a", furDark: "#9a6842", ear: "#7c4a26", nose: "#292524", sleeve: "#ef4444", type: "bear", winLine: "어흥! 내 손이 빠르지!", loseLine: "우와, 깜짝 놀랐어!" },
    { stage: 8, name: "날쌘 호랑이", short: "호랑이", fur: "#fbbf24", furDark: "#d97706", ear: "#b45309", nose: "#be123c", sleeve: "#f97316", type: "tiger", winLine: "어흥! 쉽지 않을걸!", loseLine: "말도 안 돼! 빨라!" },
    { stage: 9, name: "용감한 사자", short: "사자", fur: "#fcd34d", furDark: "#ca8a04", ear: "#b45309", nose: "#78350f", sleeve: "#ec4899", type: "lion", winLine: "왕의 손은 빠르다!", loseLine: "대단한 도전자구나!" },
    { stage: 10, name: "전설의 황금용", short: "황금용", fur: "#fef08a", furDark: "#eab308", ear: "#dc2626", nose: "#b91c1c", sleeve: "#6366f1", type: "dragon", winLine: "번개처럼 잡았다!", loseLine: "네가 진정한 챔피언!" }
  ];

  // 뒤집힌 카드 앞면 그림 목록
  const CARD_FACES = [
    { emoji: "👑", label: "챔피언!", corner: "♛" },
    { emoji: "⭐", label: "슈퍼 스타!", corner: "★" },
    { emoji: "💎", label: "다이아몬드!", corner: "◆" },
    { emoji: "🍀", label: "행운 카드!", corner: "♣" },
    { emoji: "🚀", label: "스피드 왕!", corner: "▲" },
    { emoji: "🌈", label: "무지개 카드!", corner: "●" }
  ];

  // DOM 요소
  const stageBadge = document.getElementById("stageBadge");
  const playerDots = document.getElementById("playerDots");
  const npcDots = document.getElementById("npcDots");
  const npcShortName = document.getElementById("npcShortName");
  const npcSpeedText = document.getElementById("npcSpeedText");

  const npcZone = document.getElementById("npcZone");
  const npcFaceWrap = document.getElementById("npcFaceWrap");
  const npcCharacter = document.getElementById("npcCharacter");
  const npcNameTag = document.getElementById("npcNameTag");
  const npcSpeech = document.getElementById("npcSpeech");
  const npcArmRight = document.getElementById("npcArmRight");

  const tableSignal = document.getElementById("tableSignal");
  const signalText = document.getElementById("signalText");
  const reactionChip = document.getElementById("reactionChip");
  const cardDeckBtn = document.getElementById("cardDeckBtn");
  const actionCardWrap = document.getElementById("actionCardWrap");
  const flipCard = document.getElementById("flipCard");
  const frontCornerTL = document.getElementById("frontCornerTL");
  const frontCornerBR = document.getElementById("frontCornerBR");
  const frontEmoji = document.getElementById("frontEmoji");
  const frontLabel = document.getElementById("frontLabel");

  const playerZone = document.getElementById("playerZone");
  const playerArmLeft = document.getElementById("playerArmLeft");
  const playerArmRight = document.getElementById("playerArmRight");
  const playerTip = document.getElementById("playerTip");

  // 모달 & 버튼
  const startOverlay = document.getElementById("startOverlay");
  const startBtn = document.getElementById("startBtn");
  const stageResultOverlay = document.getElementById("stageResultOverlay");
  const resultEmoji = document.getElementById("resultEmoji");
  const resultTitle = document.getElementById("resultTitle");
  const resultDesc = document.getElementById("resultDesc");
  const finalScoreText = document.getElementById("finalScoreText");
  const finalSpeedText = document.getElementById("finalSpeedText");
  const stageRetryBtn = document.getElementById("stageRetryBtn");
  const nextStageBtn = document.getElementById("nextStageBtn");

  const openOptionsBtn = document.getElementById("openOptionsBtn");
  const optionsModal = document.getElementById("optionsModal");
  const closeOptionsBtn = document.getElementById("closeOptionsBtn");
  const soundToggleBtn = document.getElementById("soundToggleBtn");
  const bgmToggleBtn = document.getElementById("bgmToggleBtn");
  const volSlider = document.getElementById("volSlider");
  const volPercent = document.getElementById("volPercent");
  const unlockedPill = document.getElementById("unlockedPill");
  const stagePicker = document.getElementById("stagePicker");

  const restartBtn = document.getElementById("restartBtn");
  const restartModal = document.getElementById("restartModal");
  const cancelRestartBtn = document.getElementById("cancelRestartBtn");
  const confirmRestartBtn = document.getElementById("confirmRestartBtn");

  // 게임 상태
  let currentStage = 1;
  let unlockedMax = 1;
  let playerWins = 0;
  let npcWins = 0;
  let phase = "idle"; // idle | countdown | ready | resolving | stage_end
  let goTimestamp = 0;
  let timers = [];
  let pausedByModal = false;

  try {
    const savedUnlock = parseInt(localStorage.getItem(UNLOCK_KEY), 10);
    if (!Number.isNaN(savedUnlock) && savedUnlock >= 1 && savedUnlock <= MAX_STAGE) {
      unlockedMax = savedUnlock;
    }
  } catch (_) {}

  function getNpcReactionMs(stage) {
    // 1스테이지 1.0초 -> 10스테이지 0.1초 (1초 / 10씩 감소)
    return Math.round((1000 * (11 - stage)) / 10);
  }

  function formatSec(ms) {
    return (ms / 1000).toFixed(1) + "초";
  }

  function clearAllTimers() {
    for (const id of timers) clearTimeout(id);
    timers = [];
  }

  function later(fn, ms) {
    const id = setTimeout(() => {
      timers = timers.filter((t) => t !== id);
      fn();
    }, ms);
    timers.push(id);
    return id;
  }

  // 동물 NPC SVG 생성
  function buildNpcSvg(npc) {
    let ears = "";
    let extra = "";

    if (npc.type === "rabbit") {
      ears = `
        <ellipse cx="48" cy="36" rx="14" ry="34" transform="rotate(-12 48 36)" fill="${npc.fur}" stroke="#6b4226" stroke-width="3"/>
        <ellipse cx="48" cy="39" rx="7" ry="22" transform="rotate(-12 48 39)" fill="${npc.ear}" opacity="0.65"/>
        <ellipse cx="112" cy="36" rx="14" ry="34" transform="rotate(12 112 36)" fill="${npc.fur}" stroke="#6b4226" stroke-width="3"/>
        <ellipse cx="112" cy="39" rx="7" ry="22" transform="rotate(12 112 39)" fill="${npc.ear}" opacity="0.65"/>
      `;
    } else if (npc.type === "cat" || npc.type === "fox" || npc.type === "tiger") {
      ears = `
        <polygon points="36,78 46,24 78,56" fill="${npc.fur}" stroke="#6b4226" stroke-width="3" stroke-linejoin="round"/>
        <polygon points="46,66 51,38 70,56" fill="${npc.ear}" opacity="0.7"/>
        <polygon points="124,78 114,24 82,56" fill="${npc.fur}" stroke="#6b4226" stroke-width="3" stroke-linejoin="round"/>
        <polygon points="114,66 109,38 90,56" fill="${npc.ear}" opacity="0.7"/>
      `;
      if (npc.type === "tiger") {
        extra = `
          <path d="M68,62 L80,76 L92,62" fill="none" stroke="#7c2d12" stroke-width="4" stroke-linecap="round"/>
          <path d="M36,96 L50,100" stroke="#7c2d12" stroke-width="4" stroke-linecap="round"/>
          <path d="M124,96 L110,100" stroke="#7c2d12" stroke-width="4" stroke-linecap="round"/>
        `;
      }
      if (npc.type === "fox") {
        extra = `<ellipse cx="80" cy="126" rx="34" ry="20" fill="#fff7ed" opacity="0.88"/>`;
      }
    } else if (npc.type === "dog") {
      ears = `
        <ellipse cx="30" cy="100" rx="16" ry="30" transform="rotate(18 30 100)" fill="${npc.ear}" stroke="#5c3317" stroke-width="3"/>
        <ellipse cx="130" cy="100" rx="16" ry="30" transform="rotate(-18 130 100)" fill="${npc.ear}" stroke="#5c3317" stroke-width="3"/>
      `;
    } else if (npc.type === "frog") {
      ears = `
        <circle cx="52" cy="58" r="20" fill="${npc.fur}" stroke="#15803d" stroke-width="3"/>
        <circle cx="108" cy="58" r="20" fill="${npc.fur}" stroke="#15803d" stroke-width="3"/>
      `;
      extra = `<circle cx="52" cy="58" r="8" fill="#1e293b"/><circle cx="49" cy="55" r="3" fill="#fff"/>
               <circle cx="108" cy="58" r="8" fill="#1e293b"/><circle cx="105" cy="55" r="3" fill="#fff"/>`;
    } else if (npc.type === "panda") {
      ears = `
        <circle cx="42" cy="58" r="18" fill="#1e293b"/>
        <circle cx="118" cy="58" r="18" fill="#1e293b"/>
      `;
      extra = `
        <ellipse cx="58" cy="96" rx="14" ry="11" transform="rotate(-14 58 96)" fill="#1e293b"/>
        <ellipse cx="102" cy="96" rx="14" ry="11" transform="rotate(14 102 96)" fill="#1e293b"/>
      `;
    } else if (npc.type === "lion") {
      ears = `
        <circle cx="80" cy="96" r="62" fill="#d97706" stroke="#92400e" stroke-width="3"/>
        <circle cx="46" cy="56" r="14" fill="${npc.fur}" stroke="#92400e" stroke-width="3"/>
        <circle cx="114" cy="56" r="14" fill="${npc.fur}" stroke="#92400e" stroke-width="3"/>
      `;
    } else if (npc.type === "dragon") {
      ears = `
        <polygon points="44,68 32,22 62,56" fill="#ef4444" stroke="#991b1b" stroke-width="3" stroke-linejoin="round"/>
        <polygon points="116,68 128,22 98,56" fill="#ef4444" stroke="#991b1b" stroke-width="3" stroke-linejoin="round"/>
        <polygon points="62,52 72,32 80,48 88,32 98,52" fill="#fde047" stroke="#b45309" stroke-width="2.5" stroke-linejoin="round"/>
      `;
    } else {
      ears = `
        <circle cx="42" cy="58" r="18" fill="${npc.fur}" stroke="#5c3317" stroke-width="3"/>
        <circle cx="42" cy="58" r="9" fill="${npc.ear}" opacity="0.65"/>
        <circle cx="118" cy="58" r="18" fill="${npc.fur}" stroke="#5c3317" stroke-width="3"/>
        <circle cx="118" cy="58" r="9" fill="${npc.ear}" opacity="0.65"/>
      `;
    }

    const eyes =
      npc.type === "frog"
        ? ""
        : npc.type === "panda"
          ? `<circle cx="59" cy="95" r="5" fill="#fff"/><circle cx="60" cy="95" r="2.6" fill="#0f172a"/>
             <circle cx="101" cy="95" r="5" fill="#fff"/><circle cx="100" cy="95" r="2.6" fill="#0f172a"/>`
          : `<circle cx="60" cy="94" r="6" fill="#231914"/><circle cx="58" cy="92" r="2.2" fill="#fff"/>
             <circle cx="100" cy="94" r="6" fill="#231914"/><circle cx="98" cy="92" r="2.2" fill="#fff"/>`;

    return `
      <svg viewBox="0 0 160 156" aria-hidden="true">
        ${ears}
        <ellipse cx="80" cy="100" rx="50" ry="44" fill="${npc.fur}" stroke="#6b4226" stroke-width="3.2"/>
        ${extra}
        ${eyes}
        <ellipse cx="46" cy="108" rx="9" ry="5.5" fill="#fb7185" opacity="0.45"/>
        <ellipse cx="114" cy="108" rx="9" ry="5.5" fill="#fb7185" opacity="0.45"/>
        <ellipse cx="80" cy="108" rx="8" ry="5.5" fill="${npc.nose}"/>
        <path d="M68,120 Q80,130 92,120" fill="none" stroke="#5c3317" stroke-width="3" stroke-linecap="round"/>
      </svg>
    `;
  }

  function applyStageTheme() {
    const npc = NPC_LIST[currentStage - 1];
    document.documentElement.style.setProperty("--npc-fur", npc.fur);
    document.documentElement.style.setProperty("--npc-fur-dark", npc.furDark);
    document.documentElement.style.setProperty("--npc-sleeve", npc.sleeve);

    stageBadge.textContent = `STAGE ${currentStage}`;
    npcShortName.textContent = npc.short;
    npcNameTag.textContent = `Lv.${currentStage} ${npc.name}`;
    npcSpeedText.textContent = formatSec(getNpcReactionMs(currentStage));
    npcFaceWrap.innerHTML = buildNpcSvg(npc);
    renderScoreDots();
    renderStagePicker();
  }

  function renderScoreDots() {
    const pDots = playerDots.querySelectorAll(".dot");
    const nDots = npcDots.querySelectorAll(".dot");
    pDots.forEach((d, idx) => {
      d.className = "dot" + (idx < playerWins ? " win-player" : "");
    });
    nDots.forEach((d, idx) => {
      d.className = "dot" + (idx < npcWins ? " win-npc" : "");
    });
  }

  function renderStagePicker() {
    unlockedPill.textContent = `최고 ${unlockedMax}`;
    stagePicker.innerHTML = "";
    for (let s = 1; s <= MAX_STAGE; s++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "stage-pick-btn" + (s === currentStage ? " active" : "");
      btn.textContent = String(s);
      btn.disabled = s > unlockedMax;
      btn.title = s <= unlockedMax ? `STAGE ${s} (${formatSec(getNpcReactionMs(s))})` : "이전 스테이지를 클리어하면 열려요";
      btn.addEventListener("click", () => {
        if (s > unlockedMax) return;
        currentStage = s;
        optionsModal.classList.add("hidden");
        pausedByModal = false;
        startStage(currentStage);
      });
      stagePicker.appendChild(btn);
    }
  }

  function setSignal(text, mode = "") {
    signalText.textContent = text;
    signalText.className = "signal-text " + mode;
    void signalText.offsetWidth;
    signalText.classList.add("pop");
    tableSignal.classList.remove("hidden");
  }

  function showSpeech(text, ms = 1400) {
    npcSpeech.textContent = text;
    npcSpeech.classList.remove("hidden");
    if (ms > 0) {
      later(() => npcSpeech.classList.add("hidden"), ms);
    }
  }

  function resetRoundVisuals() {
    reactionChip.classList.add("hidden");
    reactionChip.classList.remove("npc-won");
    cardDeckBtn.classList.remove("go-ready", "grabbed", "shake");
    actionCardWrap.classList.add("hidden");
    actionCardWrap.classList.remove("to-player", "to-npc");
    flipCard.classList.remove("flipped");
    npcArmRight.classList.remove("reach-win", "reach-miss");
    playerArmLeft.classList.remove("reach-win", "reach-miss");
    playerArmRight.classList.remove("reach-win", "reach-miss");
    npcCharacter.classList.remove("npc-happy", "npc-sad", "npc-ready");
    npcCharacter.classList.add("npc-bounce");
    npcZone.classList.remove("tense");
    playerZone.classList.remove("tense");
    npcSpeech.classList.add("hidden");
  }

  function startStage(stageNum) {
    clearAllTimers();
    currentStage = stageNum;
    playerWins = 0;
    npcWins = 0;
    phase = "idle";
    applyStageTheme();
    startOverlay.classList.add("hidden");
    stageResultOverlay.classList.add("hidden");
    resetRoundVisuals();
    window.CardDrawAudio.unlock();
    window.CardDrawAudio.startBgm();
    showSpeech("준비됐어? 시작!", 2200);
    later(startRound, 700);
  }

  function startRound() {
    if (pausedByModal) return;
    clearAllTimers();
    resetRoundVisuals();
    phase = "countdown";
    npcZone.classList.add("tense");
    playerZone.classList.add("tense");
    npcCharacter.classList.remove("npc-bounce");
    npcCharacter.classList.add("npc-ready");
    playerTip.textContent = "지금! 신호가 뜨면 카드를 톡! 터치하세요!";

    setSignal("3", "c3");
    window.CardDrawAudio.playCountdown(3);

    later(() => {
      if (phase !== "countdown") return;
      setSignal("2", "c2");
      window.CardDrawAudio.playCountdown(2);
    }, 850);

    later(() => {
      if (phase !== "countdown") return;
      setSignal("1", "c1");
      window.CardDrawAudio.playCountdown(1);
    }, 1700);

    later(() => {
      if (phase !== "countdown") return;
      phase = "ready";
      goTimestamp = performance.now();
      setSignal("지금!", "go");
      cardDeckBtn.classList.add("go-ready");
      playerTip.textContent = "지금이에요! 카드를 빠르게 터치!!";
      window.CardDrawAudio.playGo();

      const npcDelay = getNpcReactionMs(currentStage);
      later(() => {
        if (phase === "ready") {
          resolveRound("npc", npcDelay, "right");
        }
      }, npcDelay);
    }, 2550);
  }

  function pickCardFace() {
    return CARD_FACES[Math.floor(Math.random() * CARD_FACES.length)];
  }

  function resolveRound(winner, elapsedMs, playerHandSide = "right") {
    if (phase !== "ready") return;
    clearAllTimers();
    phase = "resolving";

    const npc = NPC_LIST[currentStage - 1];
    npcZone.classList.remove("tense");
    playerZone.classList.remove("tense");
    npcCharacter.classList.remove("npc-ready");
    cardDeckBtn.classList.remove("go-ready");

    // 카드 앞면 세팅
    const face = pickCardFace();
    frontEmoji.textContent = face.emoji;
    frontLabel.textContent = winner === "player" ? face.label : `${npc.short} 승!`;
    frontCornerTL.textContent = face.corner;
    frontCornerBR.textContent = face.corner;

    // 잡아서 가져오는 액션 (이긴 쪽 빈손만 먼저 뻗고, 잡는 순간 카드가 손과 함께 이동!)
    actionCardWrap.classList.add("hidden");
    actionCardWrap.classList.remove("to-player", "to-npc");
    flipCard.classList.remove("flipped");

    const secText = (elapsedMs / 1000).toFixed(2) + "초!";
    reactionChip.textContent = winner === "player" ? `내 속도 ${secText}` : `${npc.short} ${secText}`;
    reactionChip.classList.toggle("npc-won", winner === "npc");
    reactionChip.classList.remove("hidden");

    if (winner === "player") {
      playerWins++;
      const winArm = playerHandSide === "left" ? playerArmLeft : playerArmRight;
      winArm.classList.remove("reach-win");
      void winArm.offsetWidth;
      winArm.classList.add("reach-win");
      setSignal("승리!", "win");
      showSpeech(npc.loseLine, 2600);
      playerTip.textContent = "나이스 캐치! 내가 먼저 가져왔어요!";
      window.CardDrawAudio.playRoundWin();
    } else {
      npcWins++;
      npcArmRight.classList.remove("reach-win");
      void npcArmRight.offsetWidth;
      npcArmRight.classList.add("reach-win");
      setSignal("아쉽다!", "lose");
      showSpeech(npc.winLine, 2600);
      playerTip.textContent = `${npc.short}가 조금 더 빨랐어요!`;
      window.CardDrawAudio.playRoundLose();
    }

    renderScoreDots();

    // 손이 테이블 위에서 중앙 카드에 닿는 순간 카드를 집어 함께 되돌아옴
    later(() => {
      cardDeckBtn.classList.add("grabbed");
      window.CardDrawAudio.playGrab();
      actionCardWrap.classList.remove("hidden", "to-player", "to-npc");
      void actionCardWrap.offsetWidth;
      actionCardWrap.classList.add(winner === "player" ? "to-player" : "to-npc");
    }, 205);

    // 카드를 자기 위치로 끌어온 뒤 뒤집고, NPC 표정 리액션!
    later(() => {
      flipCard.classList.add("flipped");
      window.CardDrawAudio.playFlip();
      npcCharacter.classList.add(winner === "player" ? "npc-sad" : "npc-happy");
    }, 690);

    // 3판 2승 체크 (말풍선과 뒤집힌 카드를 충분히 볼 수 있게 여유 대기)
    later(() => {
      if (playerWins >= WINS_NEEDED || npcWins >= WINS_NEEDED) {
        finishStage(playerWins >= WINS_NEEDED);
      } else {
        startRound();
      }
    }, 2700);
  }

  function finishStage(isPlayerWin) {
    phase = "stage_end";
    const npc = NPC_LIST[currentStage - 1];
    finalScoreText.textContent = `${playerWins} : ${npcWins}`;
    finalSpeedText.textContent = formatSec(getNpcReactionMs(currentStage));

    if (isPlayerWin) {
      window.CardDrawAudio.playStageWin();
      if (currentStage < MAX_STAGE && currentStage + 1 > unlockedMax) {
        unlockedMax = currentStage + 1;
        try { localStorage.setItem(UNLOCK_KEY, String(unlockedMax)); } catch (_) {}
      }
      renderStagePicker();

      if (currentStage === MAX_STAGE) {
        resultEmoji.textContent = "👑";
        resultTitle.textContent = "전설의 챔피언!";
        resultDesc.textContent = "10스테이지 황금용까지 모두 이겼어요! 정말 대단해요!";
        nextStageBtn.textContent = "1스테이지부터 ▶";
      } else {
        resultEmoji.textContent = "🎉";
        resultTitle.textContent = `STAGE ${currentStage} 클리어!`;
        resultDesc.textContent = `${npc.name}보다 더 빨랐어요! 다음 친구가 기다려요!`;
        nextStageBtn.textContent = "다음 스테이지 ▶";
      }
      nextStageBtn.classList.remove("hidden");
    } else {
      window.CardDrawAudio.playStageLose();
      resultEmoji.textContent = "😅";
      resultTitle.textContent = "아쉽다! 다시 도전!";
      resultDesc.textContent = `${npc.name}의 속도는 ${formatSec(getNpcReactionMs(currentStage))}예요! 한 번 더 해볼까요?`;
      nextStageBtn.classList.add("hidden");
    }

    stageResultOverlay.classList.remove("hidden");
  }

  function handlePlayerTap(clientX) {
    window.CardDrawAudio.unlock();
    if (pausedByModal) return;

    if (phase === "countdown") {
      // 부정출발은 친절하게 경고만 표시
      cardDeckBtn.classList.remove("shake");
      void cardDeckBtn.offsetWidth;
      cardDeckBtn.classList.add("shake");
      playerTip.textContent = "앗! 조금 일렀어요! '지금!'을 기다려요!";
      window.CardDrawAudio.playEarly();
      return;
    }

    if (phase === "ready") {
      const elapsed = Math.max(10, Math.round(performance.now() - goTimestamp));
      const side = typeof clientX === "number" && clientX < window.innerWidth * 0.48 ? "left" : "right";
      resolveRound("player", elapsed, side);
    }
  }

  // 입력 이벤트 (카드 덱 & 하단 유저 영역 터치 지원)
  cardDeckBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    handlePlayerTap(e.clientX);
  });

  playerZone.addEventListener("pointerdown", (e) => {
    if (phase !== "ready" && phase !== "countdown") return;
    e.preventDefault();
    handlePlayerTap(e.clientX);
  });

  window.addEventListener("keydown", (e) => {
    if (e.code === "Space" || e.code === "Enter") {
      if (phase === "ready" || phase === "countdown") {
        e.preventDefault();
        handlePlayerTap(window.innerWidth * 0.65);
      }
    }
  });

  // 버튼 이벤트
  startBtn.addEventListener("click", () => startStage(currentStage));

  stageRetryBtn.addEventListener("click", () => startStage(currentStage));

  nextStageBtn.addEventListener("click", () => {
    const next = currentStage >= MAX_STAGE ? 1 : currentStage + 1;
    startStage(next);
  });

  restartBtn.addEventListener("click", () => {
    if (!startOverlay.classList.contains("hidden")) return;
    pausedByModal = true;
    clearAllTimers();
    restartModal.classList.remove("hidden");
  });

  cancelRestartBtn.addEventListener("click", () => {
    restartModal.classList.add("hidden");
    pausedByModal = false;
    if (phase === "countdown" || phase === "ready") {
      startRound();
    }
  });

  confirmRestartBtn.addEventListener("click", () => {
    restartModal.classList.add("hidden");
    pausedByModal = false;
    startStage(currentStage);
  });

  // 옵션 모달 동기화
  function syncAudioUI() {
    const sOn = window.CardDrawAudio.isSoundOn();
    const bOn = window.CardDrawAudio.isBgmOn();
    const vol = Math.round(window.CardDrawAudio.getVolume() * 100);

    soundToggleBtn.textContent = sOn ? "🔊 켜짐" : "🔇 꺼짐";
    soundToggleBtn.classList.toggle("off", !sOn);

    bgmToggleBtn.textContent = bOn ? "🎵 켜짐" : "🚫 꺼짐";
    bgmToggleBtn.classList.toggle("off", !bOn);

    volSlider.value = String(vol);
    volPercent.textContent = vol + "%";
  }

  openOptionsBtn.addEventListener("click", () => {
    syncAudioUI();
    renderStagePicker();
    pausedByModal = true;
    clearAllTimers();
    optionsModal.classList.remove("hidden");
  });

  closeOptionsBtn.addEventListener("click", () => {
    optionsModal.classList.add("hidden");
    pausedByModal = false;
    if (startOverlay.classList.contains("hidden") && stageResultOverlay.classList.contains("hidden")) {
      if (phase === "countdown" || phase === "ready") {
        startRound();
      }
    }
  });

  soundToggleBtn.addEventListener("click", () => {
    const next = !window.CardDrawAudio.isSoundOn();
    window.CardDrawAudio.setSoundOn(next);
    if (next && window.CardDrawAudio.isBgmOn() && startOverlay.classList.contains("hidden")) {
      window.CardDrawAudio.startBgm();
    }
    syncAudioUI();
  });

  bgmToggleBtn.addEventListener("click", () => {
    const next = !window.CardDrawAudio.isBgmOn();
    window.CardDrawAudio.setBgmOn(next);
    if (next && window.CardDrawAudio.isSoundOn() && startOverlay.classList.contains("hidden")) {
      window.CardDrawAudio.startBgm();
    }
    syncAudioUI();
  });

  volSlider.addEventListener("input", () => {
    const val = parseInt(volSlider.value, 10) / 100;
    window.CardDrawAudio.setVolume(val);
    volPercent.textContent = Math.round(val * 100) + "%";
  });

  // 초기 화면 세팅
  syncAudioUI();
  applyStageTheme();
})();

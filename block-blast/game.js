(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const playArea = document.getElementById("playArea");

  const scoreEl = document.getElementById("scoreEl");
  const bestEl = document.getElementById("bestEl");
  const easyBtn = document.getElementById("easyBtn");
  const openOptionsBtn = document.getElementById("openOptionsBtn");
  const optionsModal = document.getElementById("optionsModal");
  const closeOptionsBtn = document.getElementById("closeOptionsBtn");
  const soundToggleBtn = document.getElementById("soundToggleBtn");
  const bgmToggleBtn = document.getElementById("bgmToggleBtn");
  const volSlider = document.getElementById("volSlider");
  const volPercent = document.getElementById("volPercent");
  const restartBtn = document.getElementById("restartBtn");
  const restartModal = document.getElementById("restartModal");
  const confirmRestartBtn = document.getElementById("confirmRestartBtn");
  const cancelRestartBtn = document.getElementById("cancelRestartBtn");
  const gameOverOverlay = document.getElementById("gameOverOverlay");
  const finalScoreEl = document.getElementById("finalScore");
  const finalBestEl = document.getElementById("finalBest");
  const newRecordBadge = document.getElementById("newRecordBadge");
  const retryBtn = document.getElementById("retryBtn");

  const GRID = 8;
  const BEST_KEY = "block_blast_best_v1";
  const EASY_KEY = "block_blast_easy_v1";

  // 선명하고 통통한 젤리/보석 컬러 팔레트
  const PALETTE = [
    { top: "#ff7b7b", main: "#ef4444", dark: "#b91c1c" }, // 빨강
    { top: "#ffb366", main: "#f97316", dark: "#c2410c" }, // 주황
    { top: "#ffe66d", main: "#facc15", dark: "#ca8a04" }, // 노랑
    { top: "#6ee7b7", main: "#22c55e", dark: "#15803d" }, // 초록
    { top: "#67e8f9", main: "#06b6d4", dark: "#0e7490" }, // 청록
    { top: "#7dd3fc", main: "#3b82f6", dark: "#1d4ed8" }, // 파랑
    { top: "#c4b5fd", main: "#8b5cf6", dark: "#6d28d9" }, // 보라
    { top: "#f9a8d4", main: "#ec4899", dark: "#be185d" }, // 핑크
  ];

  // 블록 모양 라이브러리 (cells: [[r, c], ...], big: 이지모드에서 제외할 큰 블록)
  const SHAPES = [
    { cells: [[0,0]], w: 1, h: 1, weight: 3, easyWeight: 5 },
    { cells: [[0,0],[0,1]], w: 2, h: 1, weight: 5, easyWeight: 7 },
    { cells: [[0,0],[1,0]], w: 1, h: 2, weight: 5, easyWeight: 7 },
    { cells: [[0,0],[0,1],[0,2]], w: 3, h: 1, weight: 6, easyWeight: 7 },
    { cells: [[0,0],[1,0],[2,0]], w: 1, h: 3, weight: 6, easyWeight: 7 },
    { cells: [[0,0],[0,1],[0,2],[0,3]], w: 4, h: 1, weight: 4, easyWeight: 3 },
    { cells: [[0,0],[1,0],[2,0],[3,0]], w: 1, h: 4, weight: 4, easyWeight: 3 },
    { cells: [[0,0],[0,1],[0,2],[0,3],[0,4]], w: 5, h: 1, weight: 2, big: true },
    { cells: [[0,0],[1,0],[2,0],[3,0],[4,0]], w: 1, h: 5, weight: 2, big: true },
    // 2x2 / 3x3
    { cells: [[0,0],[0,1],[1,0],[1,1]], w: 2, h: 2, weight: 6, easyWeight: 7 },
    { cells: [[0,0],[0,1],[0,2],[1,0],[1,1],[1,2],[2,0],[2,1],[2,2]], w: 3, h: 3, weight: 2, big: true },
    // 작은 L (2x2 중 3칸)
    { cells: [[0,0],[1,0],[1,1]], w: 2, h: 2, weight: 5, easyWeight: 6 },
    { cells: [[0,1],[1,0],[1,1]], w: 2, h: 2, weight: 5, easyWeight: 6 },
    { cells: [[0,0],[0,1],[1,0]], w: 2, h: 2, weight: 5, easyWeight: 6 },
    { cells: [[0,0],[0,1],[1,1]], w: 2, h: 2, weight: 5, easyWeight: 6 },
    // 큰 L (3x3 코너)
    { cells: [[0,0],[1,0],[2,0],[2,1],[2,2]], w: 3, h: 3, weight: 2, big: true },
    { cells: [[0,2],[1,2],[2,0],[2,1],[2,2]], w: 3, h: 3, weight: 2, big: true },
    { cells: [[0,0],[0,1],[0,2],[1,0],[2,0]], w: 3, h: 3, weight: 2, big: true },
    { cells: [[0,0],[0,1],[0,2],[1,2],[2,2]], w: 3, h: 3, weight: 2, big: true },
    // J / L (3x2)
    { cells: [[0,0],[1,0],[2,0],[2,1]], w: 2, h: 3, weight: 3, easyWeight: 2 },
    { cells: [[0,1],[1,1],[2,0],[2,1]], w: 2, h: 3, weight: 3, easyWeight: 2 },
    { cells: [[0,0],[0,1],[0,2],[1,0]], w: 3, h: 2, weight: 3, easyWeight: 2 },
    { cells: [[0,0],[0,1],[0,2],[1,2]], w: 3, h: 2, weight: 3, easyWeight: 2 },
    // T 모양
    { cells: [[0,0],[0,1],[0,2],[1,1]], w: 3, h: 2, weight: 3, easyWeight: 2 },
    { cells: [[0,1],[1,0],[1,1],[1,2]], w: 3, h: 2, weight: 3, easyWeight: 2 },
    // S / Z 모양
    { cells: [[0,1],[0,2],[1,0],[1,1]], w: 3, h: 2, weight: 2, easyWeight: 0 },
    { cells: [[0,0],[0,1],[1,1],[1,2]], w: 3, h: 2, weight: 2, easyWeight: 0 },
  ];

  // 상태
  let board = [];
  let tray = [null, null, null];
  let score = 0;
  let best = 0;
  let combo = 0;
  let easyMode = false;
  let gameOver = false;

  // 드래그 상태
  let drag = null; // { idx, pointerId, pointerType, px, py, snapR, snapC, clearRows, clearCols }

  // 이펙트
  let particles = [];
  let flashes = []; // { type: 'row'|'col', index, life, maxLife, color }
  let popups = []; // { x, y, text, color, scale, life, maxLife }
  let cellPops = []; // 보드 착지 팝 애니메이션
  let shakeTime = 0;
  let shakeMag = 0;
  let time = 0;

  // 레이아웃 메트릭 (resize 시 계산)
  let vw = 400;
  let vh = 600;
  let boardX = 0;
  let boardY = 0;
  let boardSize = 320;
  let cellSize = 40;
  let trayY = 360;
  let trayH = 140;
  let slotW = 100;
  let trayCell = 22;

  try {
    best = parseInt(localStorage.getItem(BEST_KEY) || "0", 10) || 0;
    easyMode = localStorage.getItem(EASY_KEY) === "1";
  } catch (_) {}

  function updateEasyUI() {
    easyBtn.textContent = easyMode ? "🐣 이지" : "😊 일반";
    easyBtn.classList.toggle("easy-on", easyMode);
  }

  function resize() {
    const rect = playArea.getBoundingClientRect();
    vw = Math.max(260, rect.width);
    vh = Math.max(360, rect.height);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 보드 크기 계산 (하단 트레이 공간 넉넉하게 확보)
    const padX = Math.max(8, Math.min(18, vw * 0.03));
    const maxBoardW = vw - padX * 2;
    const maxBoardH = vh * 0.70;
    boardSize = Math.floor(Math.min(maxBoardW, maxBoardH));
    cellSize = boardSize / GRID;
    boardSize = cellSize * GRID;
    boardX = (vw - boardSize) / 2;
    boardY = Math.max(8, Math.floor((vh * 0.73 - boardSize) / 2));

    trayY = boardY + boardSize + 14;
    trayH = Math.max(92, vh - trayY - 8);
    slotW = boardSize / 3;
    trayCell = Math.max(15, Math.min(cellSize * 0.56, (slotW - 18) / 5, (trayH - 20) / 5));
    // 3칸 이하 블록도 작아 보이지 않게 적당한 크기 유지
    if (trayCell < cellSize * 0.44) trayCell = Math.min((slotW - 16) / 3.8, (trayH - 20) / 3.8);
  }

  function emptyBoard() {
    return Array.from({ length: GRID }, () => Array(GRID).fill(null));
  }

  function randomShape() {
    const pool = SHAPES.map((s) => ({
      shape: s,
      w: easyMode ? (s.big ? 0 : (s.easyWeight ?? s.weight)) : s.weight,
    })).filter((item) => item.w > 0);
    const total = pool.reduce((sum, it) => sum + it.w, 0);
    let r = Math.random() * total;
    for (const it of pool) {
      r -= it.w;
      if (r <= 0) return it.shape;
    }
    return pool[0].shape;
  }

  function makePiece(shape) {
    const color = PALETTE[Math.floor(Math.random() * PALETTE.length)];
    return {
      shape,
      color,
      spawnAnim: 0, // 0 -> 1
    };
  }

  function canPlace(shape, r0, c0) {
    for (const [dr, dc] of shape.cells) {
      const r = r0 + dr;
      const c = c0 + dc;
      if (r < 0 || r >= GRID || c < 0 || c >= GRID) return false;
      if (board[r][c] !== null) return false;
    }
    return true;
  }

  function canFitAnywhere(shape) {
    for (let r = 0; r <= GRID - shape.h; r++) {
      for (let c = 0; c <= GRID - shape.w; c++) {
        if (canPlace(shape, r, c)) return true;
      }
    }
    return false;
  }

  function spawnTray() {
    tray = [makePiece(randomShape()), makePiece(randomShape()), makePiece(randomShape())];

    // 최소 1개는 무조건 놓을 수 있도록 보정 (답답함 방지!)
    if (!tray.some((p) => p && canFitAnywhere(p.shape))) {
      const fitShapes = SHAPES.filter((s) => canFitAnywhere(s));
      if (fitShapes.length > 0) {
        // 비교적 작은 블록 우선 선택
        fitShapes.sort((a, b) => a.cells.length - b.cells.length);
        const pick = fitShapes[Math.floor(Math.random() * Math.min(4, fitShapes.length))];
        tray[1] = makePiece(pick);
      }
    }

    checkGameOver();
  }

  function checkGameOver() {
    const active = tray.filter(Boolean);
    if (active.length === 0) return false;
    const anyFits = active.some((p) => canFitAnywhere(p.shape));
    if (!anyFits) {
      gameOver = true;
      drag = null;
      const isNew = score >= best && score > 0;
      if (score > best) {
        best = score;
        try { localStorage.setItem(BEST_KEY, String(best)); } catch (_) {}
      }
      updateHud();
      finalScoreEl.textContent = score.toLocaleString();
      finalBestEl.textContent = best.toLocaleString();
      newRecordBadge.classList.toggle("hidden", !isNew);
      window.BlastAudio.playGameOver();
      setTimeout(() => {
        if (gameOver) gameOverOverlay.classList.remove("hidden");
      }, 360);
      return true;
    }
    return false;
  }

  function findFullLinesAfterPlacement(shape, r0, c0) {
    const temp = new Set();
    for (const [dr, dc] of shape.cells) {
      temp.add(`${r0 + dr},${c0 + dc}`);
    }
    const clearRows = [];
    const clearCols = [];
    for (let r = 0; r < GRID; r++) {
      let full = true;
      for (let c = 0; c < GRID; c++) {
        if (board[r][c] === null && !temp.has(`${r},${c}`)) {
          full = false;
          break;
        }
      }
      if (full) clearRows.push(r);
    }
    for (let c = 0; c < GRID; c++) {
      let full = true;
      for (let r = 0; r < GRID; r++) {
        if (board[r][c] === null && !temp.has(`${r},${c}`)) {
          full = false;
          break;
        }
      }
      if (full) clearCols.push(c);
    }
    return { clearRows, clearCols };
  }

  function placePiece(idx, r0, c0) {
    const piece = tray[idx];
    if (!piece) return;

    // 1. 보드에 블록 채우기
    for (const [dr, dc] of piece.shape.cells) {
      const r = r0 + dr;
      const c = c0 + dc;
      board[r][c] = piece.color;
      cellPops.push({ r, c, life: 0.2, maxLife: 0.2 });
    }
    tray[idx] = null;

    // 기본 배치 점수
    const placePts = piece.shape.cells.length;
    score += placePts;

    // 2. 완성된 가로/세로 줄 확인
    const clearRows = [];
    const clearCols = [];
    for (let r = 0; r < GRID; r++) {
      if (board[r].every((v) => v !== null)) clearRows.push(r);
    }
    for (let c = 0; c < GRID; c++) {
      let full = true;
      for (let r = 0; r < GRID; r++) {
        if (board[r][c] === null) { full = false; break; }
      }
      if (full) clearCols.push(c);
    }

    const totalLines = clearRows.length + clearCols.length;
    if (totalLines > 0) {
      combo += 1;
      const clearedCells = new Set();

      // 플래시 빔 생성
      for (const r of clearRows) {
        flashes.push({ type: "row", index: r, life: 0.34, maxLife: 0.34, color: "#fff7ae" });
        for (let c = 0; c < GRID; c++) clearedCells.add(`${r},${c}`);
      }
      for (const c of clearCols) {
        flashes.push({ type: "col", index: c, life: 0.34, maxLife: 0.34, color: "#fff7ae" });
        for (let r = 0; r < GRID; r++) clearedCells.add(`${r},${c}`);
      }

      // 터지는 파티클 버스트!
      for (const key of clearedCells) {
        const [rs, cs] = key.split(",");
        const r = Number(rs);
        const c = Number(cs);
        const col = board[r][c] || piece.color;
        const cx = boardX + (c + 0.5) * cellSize;
        const cy = boardY + (r + 0.5) * cellSize;
        spawnCellExplosion(cx, cy, col, totalLines >= 2 ? 9 : 6);
        board[r][c] = null;
      }

      // 점수 계산 (멀티 라인 + 콤보 보너스!)
      const linePts = totalLines * 100 + (totalLines > 1 ? (totalLines - 1) * 120 : 0);
      const comboBonus = combo > 1 ? (combo - 1) * 50 : 0;
      const gain = linePts + comboBonus;
      score += gain;

      // 시원한 화면 흔들림!
      shakeTime = Math.min(0.36, 0.18 + totalLines * 0.06);
      shakeMag = Math.min(13, 5 + totalLines * 2.5 + Math.min(4, combo - 1));

      // 시원한 팡! 사운드
      window.BlastAudio.playClear(totalLines, combo);

      // 칭찬 & 콤보 팝업 텍스트
      const centerX = boardX + boardSize / 2;
      const centerY = boardY + boardSize * 0.44;
      const praise =
        totalLines >= 4 ? "LEGEND!!" :
        totalLines === 3 ? "AMAZING!!" :
        totalLines === 2 ? "GREAT!!" :
        combo >= 4 ? `${combo} COMBO!!` :
        combo >= 2 ? `${combo} COMBO!` : "POP!!";

      popups.push({
        x: centerX,
        y: centerY,
        text: praise,
        color: totalLines >= 2 || combo >= 2 ? "#fde047" : "#7ef9ff",
        scale: 1.25,
        life: 0.9,
        maxLife: 0.9,
      });
      popups.push({
        x: centerX,
        y: centerY + 34,
        text: `+${gain}`,
        color: "#ffffff",
        scale: 0.95,
        life: 0.85,
        maxLife: 0.85,
      });
    } else {
      combo = 0;
      window.BlastAudio.playPlace();
    }

    if (score > best) {
      best = score;
      try { localStorage.setItem(BEST_KEY, String(best)); } catch (_) {}
    }
    updateHud();

    // 3개 다 썼으면 새 블록 3개 등장
    if (tray.every((p) => p === null)) {
      spawnTray();
    } else {
      checkGameOver();
    }
  }

  function spawnCellExplosion(cx, cy, colorObj, count) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 210;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        size: 4 + Math.random() * 6,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 10,
        color: i % 3 === 0 ? "#ffffff" : i % 2 === 0 ? colorObj.top : colorObj.main,
        life: 0.42 + Math.random() * 0.28,
        maxLife: 0.7,
      });
    }
  }

  function updateHud() {
    scoreEl.textContent = score.toLocaleString();
    bestEl.textContent = best.toLocaleString();
  }

  function startNewGame() {
    board = emptyBoard();
    score = 0;
    combo = 0;
    gameOver = false;
    drag = null;
    particles = [];
    flashes = [];
    popups = [];
    cellPops = [];
    shakeTime = 0;
    gameOverOverlay.classList.add("hidden");
    updateHud();
    spawnTray();
  }

  // 트레이 슬롯 중심 좌표
  function getSlotCenter(idx) {
    return {
      x: boardX + slotW * (idx + 0.5),
      y: trayY + trayH * 0.5,
    };
  }

  function hitTestTray(px, py) {
    if (py < trayY - 24 || py > trayY + trayH + 24) return -1;
    let bestIdx = -1;
    let bestDist = Infinity;
    for (let i = 0; i < 3; i++) {
      if (!tray[i]) continue;
      const sc = getSlotCenter(i);
      const dx = Math.abs(px - sc.x);
      if (dx <= slotW * 0.52 && dx < bestDist) {
        bestDist = dx;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  function updateDragSnap() {
    if (!drag) return;
    const piece = tray[drag.idx];
    if (!piece) return;

    const offsetY = drag.pointerType === "touch" ? cellSize * 1.65 : 0;
    const centerX = drag.px;
    const centerY = drag.py - offsetY;

    const pieceW = piece.shape.w * cellSize;
    const pieceH = piece.shape.h * cellSize;
    const topLeftX = centerX - pieceW / 2;
    const topLeftY = centerY - pieceH / 2;

    const c0 = Math.round((topLeftX - boardX) / cellSize);
    const r0 = Math.round((topLeftY - boardY) / cellSize);

    if (canPlace(piece.shape, r0, c0)) {
      drag.snapR = r0;
      drag.snapC = c0;
      const lines = findFullLinesAfterPlacement(piece.shape, r0, c0);
      drag.clearRows = lines.clearRows;
      drag.clearCols = lines.clearCols;
    } else {
      drag.snapR = -1;
      drag.snapC = -1;
      drag.clearRows = [];
      drag.clearCols = [];
    }
  }

  // Pointer 입력 (버튼 없이 순수 터치/드래그!)
  canvas.addEventListener("pointerdown", (e) => {
    if (gameOver || drag) return;
    window.BlastAudio.unlock();
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    const idx = hitTestTray(px, py);
    if (idx === -1) return;

    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    drag = {
      idx,
      pointerId: e.pointerId,
      pointerType: e.pointerType || "mouse",
      px,
      py,
      snapR: -1,
      snapC: -1,
      clearRows: [],
      clearCols: [],
    };
    window.BlastAudio.playPickup();
    updateDragSnap();
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    drag.px = e.clientX - rect.left;
    drag.py = e.clientY - rect.top;
    updateDragSnap();
  });

  function endDrag(e) {
    if (!drag || (e && e.pointerId !== drag.pointerId)) return;
    const { idx, snapR, snapC } = drag;
    drag = null;
    if (snapR >= 0 && snapC >= 0) {
      placePiece(idx, snapR, snapC);
    } else {
      window.BlastAudio.playReturn();
    }
  }

  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);

  // 그리기 헬퍼: 통통하고 반짝이는 젤리 블록
  function drawBlock(x, y, size, color, alpha = 1, glow = false) {
    const gap = Math.max(1.5, size * 0.06);
    const bx = x + gap;
    const by = y + gap;
    const bs = size - gap * 2;
    const r = Math.max(4, bs * 0.22);

    ctx.save();
    ctx.globalAlpha = alpha;

    if (glow) {
      ctx.shadowColor = color.top;
      ctx.shadowBlur = 14;
    }

    // 하단 어두운 입체 테두리
    ctx.fillStyle = color.dark;
    roundRect(bx, by, bs, bs, r);
    ctx.fill();

    // 메인 면
    const grad = ctx.createLinearGradient(bx, by, bx, by + bs);
    grad.addColorStop(0, color.top);
    grad.addColorStop(1, color.main);
    ctx.fillStyle = grad;
    roundRect(bx + 1, by + 1, bs - 2, bs - 4, Math.max(3, r - 1));
    ctx.fill();

    // 상단 광택 하이라이트
    ctx.fillStyle = "rgba(255, 255, 255, 0.36)";
    roundRect(bx + bs * 0.14, by + bs * 0.12, bs * 0.72, Math.max(3, bs * 0.22), bs * 0.11);
    ctx.fill();

    ctx.restore();
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function update(dt) {
    time += dt;

    if (shakeTime > 0) {
      shakeTime = Math.max(0, shakeTime - dt);
    }

    for (const p of tray) {
      if (p && p.spawnAnim < 1) {
        p.spawnAnim = Math.min(1, p.spawnAnim + dt * 5.2);
      }
    }

    for (let i = cellPops.length - 1; i >= 0; i--) {
      cellPops[i].life -= dt;
      if (cellPops[i].life <= 0) cellPops.splice(i, 1);
    }

    for (let i = flashes.length - 1; i >= 0; i--) {
      flashes[i].life -= dt;
      if (flashes[i].life <= 0) flashes.splice(i, 1);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 420 * dt;
      pt.rot += pt.vrot * dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.life -= dt;
      pop.y -= 48 * dt;
      if (pop.life <= 0) popups.splice(i, 1);
    }
  }

  function draw() {
    ctx.clearRect(0, 0, vw, vh);

    // 화면 흔들림 오프셋
    let sx = 0;
    let sy = 0;
    if (shakeTime > 0) {
      const power = shakeMag * (shakeTime / 0.25);
      sx = (Math.random() * 2 - 1) * power;
      sy = (Math.random() * 2 - 1) * power;
    }

    ctx.save();
    ctx.translate(sx, sy);

    // 1. 8x8 보드 외곽 프레임
    const framePad = 8;
    ctx.fillStyle = "rgba(10, 14, 38, 0.72)";
    roundRect(boardX - framePad, boardY - framePad, boardSize + framePad * 2, boardSize + framePad * 2, 18);
    ctx.fill();
    ctx.strokeStyle = "rgba(165, 180, 252, 0.32)";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // 2. 빈 칸 슬롯
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        const cx = boardX + c * cellSize + 2;
        const cy = boardY + r * cellSize + 2;
        const cs = cellSize - 4;
        ctx.fillStyle = (r + c) % 2 === 0 ? "rgba(255, 255, 255, 0.065)" : "rgba(255, 255, 255, 0.045)";
        roundRect(cx, cy, cs, cs, Math.max(4, cs * 0.16));
        ctx.fill();
      }
    }

    // 3. 완성 예정 줄 미리보기 하이라이트!
    if (drag && drag.snapR >= 0) {
      const pulse = 0.25 + 0.15 * Math.sin(time * 12);
      ctx.fillStyle = `rgba(253, 224, 71, ${pulse.toFixed(2)})`;
      for (const r of drag.clearRows) {
        roundRect(boardX, boardY + r * cellSize, boardSize, cellSize, 8);
        ctx.fill();
      }
      for (const c of drag.clearCols) {
        roundRect(boardX + c * cellSize, boardY, cellSize, boardSize, 8);
        ctx.fill();
      }
    }

    // 4. 채워진 보드 블록
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        const col = board[r][c];
        if (!col) continue;
        const isAboutToClear =
          drag &&
          drag.snapR >= 0 &&
          (drag.clearRows.includes(r) || drag.clearCols.includes(c));
        const pop = cellPops.find((p) => p.r === r && p.c === c);
        if (pop) {
          const t = 1 - pop.life / pop.maxLife;
          const sc = 0.85 + 0.22 * Math.sin(t * Math.PI);
          const cx = boardX + (c + 0.5) * cellSize;
          const cy = boardY + (r + 0.5) * cellSize;
          drawBlock(cx - (cellSize * sc) / 2, cy - (cellSize * sc) / 2, cellSize * sc, col, 1, false);
        } else {
          drawBlock(boardX + c * cellSize, boardY + r * cellSize, cellSize, col, 1, isAboutToClear);
        }
      }
    }

    // 5. 드래그 고스트 미리보기
    if (drag && drag.snapR >= 0) {
      const piece = tray[drag.idx];
      if (piece) {
        for (const [dr, dc] of piece.shape.cells) {
          const x = boardX + (drag.snapC + dc) * cellSize;
          const y = boardY + (drag.snapR + dr) * cellSize;
          drawBlock(x, y, cellSize, piece.color, 0.42, false);
        }
      }
    }

    // 6. 줄 클리어 플래시 빔
    for (const fl of flashes) {
      const a = Math.max(0, fl.life / fl.maxLife);
      ctx.save();
      ctx.globalAlpha = a * 0.88;
      ctx.fillStyle = fl.color;
      if (fl.type === "row") {
        roundRect(boardX, boardY + fl.index * cellSize, boardSize, cellSize, 8);
      } else {
        roundRect(boardX + fl.index * cellSize, boardY, cellSize, boardSize, 8);
      }
      ctx.fill();
      ctx.restore();
    }

    ctx.restore(); // 흔들림 종료

    // 7. 하단 3개 블록 트레이
    ctx.fillStyle = "rgba(10, 14, 38, 0.42)";
    roundRect(boardX - framePad, trayY, boardSize + framePad * 2, trayH, 18);
    ctx.fill();

    for (let i = 0; i < 3; i++) {
      const piece = tray[i];
      if (!piece) continue;
      if (drag && drag.idx === i) continue;

      const sc = getSlotCenter(i);
      const t = piece.spawnAnim;
      const ease = 1 - Math.pow(1 - t, 3);
      const sz = trayCell * (0.4 + 0.6 * ease);
      const pw = piece.shape.w * sz;
      const ph = piece.shape.h * sz;
      const startX = sc.x - pw / 2;
      const startY = sc.y - ph / 2;

      for (const [dr, dc] of piece.shape.cells) {
        drawBlock(startX + dc * sz, startY + dr * sz, sz, piece.color, ease, false);
      }
    }

    // 8. 드래그 중인 블록 (손가락 위쪽에 띄워 시인성 완벽 확보!)
    if (drag) {
      const piece = tray[drag.idx];
      if (piece) {
        const offsetY = drag.pointerType === "touch" ? cellSize * 1.65 : 0;
        const ds = cellSize * 1.02;
        const pw = piece.shape.w * ds;
        const ph = piece.shape.h * ds;
        const startX = drag.px - pw / 2;
        const startY = drag.py - offsetY - ph / 2;
        for (const [dr, dc] of piece.shape.cells) {
          drawBlock(startX + dc * ds, startY + dr * ds, ds, piece.color, 0.96, true);
        }
      }
    }

    // 9. 폭발 파티클
    for (const pt of particles) {
      const a = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      ctx.fillStyle = pt.color;
      ctx.fillRect(-pt.size / 2, -pt.size / 2, pt.size, pt.size);
      ctx.restore();
    }

    // 10. 콤보 / 칭찬 팝업 텍스트
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const pop of popups) {
      const a = Math.min(1, (pop.life / pop.maxLife) * 1.6);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = `bold ${Math.round(30 * pop.scale)}px 'Jua', 'Noto Sans KR', sans-serif`;
      ctx.lineWidth = 6;
      ctx.strokeStyle = "rgba(15, 23, 42, 0.8)";
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
  }

  // 상단 버튼 이벤트
  easyBtn.addEventListener("click", () => {
    window.BlastAudio.unlock();
    easyMode = !easyMode;
    try { localStorage.setItem(EASY_KEY, easyMode ? "1" : "0"); } catch (_) {}
    updateEasyUI();
  });

  function syncVolumeUI() {
    const on = window.BlastAudio.isEnabled();
    const bgmOn = window.BlastAudio.isBgmEnabled();
    const pct = Math.round(window.BlastAudio.getVolume() * 100);
    volSlider.value = String(pct);
    volPercent.textContent = `${pct}%`;
    soundToggleBtn.textContent = on && pct > 0 ? "🔊 켜짐" : "🔇 꺼짐";
    soundToggleBtn.classList.toggle("off", !on || pct === 0);
    bgmToggleBtn.textContent = bgmOn ? "🎵 켜짐" : "🔇 꺼짐";
    bgmToggleBtn.classList.toggle("off", !bgmOn);
  }

  openOptionsBtn.addEventListener("click", () => {
    window.BlastAudio.unlock();
    syncVolumeUI();
    optionsModal.classList.remove("hidden");
  });

  closeOptionsBtn.addEventListener("click", () => {
    optionsModal.classList.add("hidden");
  });

  optionsModal.addEventListener("click", (e) => {
    if (e.target === optionsModal) optionsModal.classList.add("hidden");
  });

  volSlider.addEventListener("input", () => {
    window.BlastAudio.unlock();
    const v = Number(volSlider.value) / 100;
    window.BlastAudio.setVolume(v);
    syncVolumeUI();
    if (v > 0) window.BlastAudio.playTest();
  });

  soundToggleBtn.addEventListener("click", () => {
    window.BlastAudio.toggle();
    syncVolumeUI();
  });

  bgmToggleBtn.addEventListener("click", () => {
    window.BlastAudio.unlock();
    window.BlastAudio.toggleBgm();
    syncVolumeUI();
  });

  syncVolumeUI();

  restartBtn.addEventListener("click", () => {
    window.BlastAudio.unlock();
    if (!gameOverOverlay.classList.contains("hidden")) {
      startNewGame();
      return;
    }
    restartModal.classList.remove("hidden");
  });

  cancelRestartBtn.addEventListener("click", () => {
    restartModal.classList.add("hidden");
  });

  restartModal.addEventListener("click", (e) => {
    if (e.target === restartModal) restartModal.classList.add("hidden");
  });

  confirmRestartBtn.addEventListener("click", () => {
    window.BlastAudio.unlock();
    restartModal.classList.add("hidden");
    startNewGame();
  });

  retryBtn.addEventListener("click", () => {
    window.BlastAudio.unlock();
    startNewGame();
  });

  window.addEventListener("resize", resize);

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  updateEasyUI();
  resize();
  startNewGame();
  requestAnimationFrame(loop);
})();

(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const W = 720;
  const H = 480;
  const FLOOR_Y = window.RACCOON_FLOOR_Y; // [442, 356, 270, 184, 98]
  const PLAT_H = 18;
  const GROUND_H = 38;
  const LADDER_W = 36;
  const LADDER_GRAB = 24;

  // 물리 상수 (낮고 날렵한 오리지널 점프! 높이 절반으로 조정)
  const RUN_SPEED = 200;
  const JUMP_SHORT_VX = 135;
  const JUMP_LONG_VX = 290;
  const JUMP_VEL_SHORT = -245;
  const JUMP_HOLD_MAX = 0.24;
  const JUMP_HOLD_GRAV_MULT = 0.62;
  const CLIMB_SPEED = 155;
  const GRAVITY = 1500;
  const COYOTE_TIME = 0.12;
  const JUMP_BUFFER = 0.12;

  // UI 요소
  const stageBadge = document.getElementById("stageBadge");
  const livesTextEl = document.getElementById("livesText");
  const fruitCountEl = document.getElementById("fruitCount");
  const scoreTextEl = document.getElementById("scoreText");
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
  const startOverlay = document.getElementById("startOverlay");
  const clearOverlay = document.getElementById("clearOverlay");
  const gameOverOverlay = document.getElementById("gameOverOverlay");
  const startBtn = document.getElementById("startBtn");
  const nextStageBtn = document.getElementById("nextStageBtn");
  const replayStageBtn = document.getElementById("replayStageBtn");
  const retryFromOverBtn = document.getElementById("retryFromOverBtn");
  const clearTitle = document.getElementById("clearTitle");
  const clearDesc = document.getElementById("clearDesc");
  const clearScore = document.getElementById("clearScore");
  const stageSelectRow = document.getElementById("stageSelectRow");

  // 입력 상태
  const input = { left: false, right: false, up: false, down: false, jump: false };
  let jumpBufferTimer = 0;

  // 게임 상태
  const MAX_LIVES = 3;
  const UNLOCK_KEY = "raccoon_unlocked_max_v1";
  let unlockedMax = 0;
  try {
    const saved = parseInt(localStorage.getItem(UNLOCK_KEY) || "0", 10);
    if (!Number.isNaN(saved) && saved >= 0) {
      unlockedMax = Math.min(window.RACCOON_STAGES.length - 1, saved);
    }
  } catch (_) {}

  let mode = "title"; // title | playing | falling | clear | gameover
  let stageIdx = unlockedMax;
  let score = 0;
  let lives = MAX_LIVES;
  let fallTimer = 0;
  let blinkTimer = 0;
  let totalFruits = 0;
  let collectedFruits = 0;
  let fruits = [];
  let pots = [];
  let spikes = [];
  let particles = [];
  let popups = [];
  let stars = [];
  let time = 0;

  const player = {
    x: 66,
    y: FLOOR_Y[0],
    w: 32,
    h: 42,
    vx: 0,
    vy: 0,
    facing: 1,
    onGround: true,
    onLadder: false,
    ladderX: 0,
    isJumping: false,
    jumpVx: 0,
    jumpDir: 1,
    jumpHoldTime: 0,
    fallStartY: FLOOR_Y[0],
    coyote: 0,
    anim: 0,
  };

  // 배경 별 생성
  for (let i = 0; i < 42; i++) {
    stars.push({
      x: Math.random() * W,
      y: Math.random() * (H - 80),
      r: 1 + Math.random() * 2,
      p: Math.random() * Math.PI * 2,
    });
  }

  // 깬 스테이지만 선택 가능 (처음에는 1단계만 가능하므로 선택 버튼 숨김)
  function buildStageChips() {
    stageSelectRow.innerHTML = "";
    if (unlockedMax <= 0) {
      stageSelectRow.classList.add("hidden");
      return;
    }
    stageSelectRow.classList.remove("hidden");
    for (let i = 0; i <= unlockedMax; i++) {
      const st = window.RACCOON_STAGES[i];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "stage-chip" + (i === stageIdx ? " active" : "");
      btn.textContent = `${i + 1}단계`;
      btn.title = `${i + 1}단계 - ${st.name}`;
      btn.addEventListener("click", () => {
        window.RaccoonAudio.unlock();
        stageIdx = i;
        loadStage(stageIdx);
        buildStageChips();
      });
      stageSelectRow.appendChild(btn);
    }
  }

  function loadStage(idx) {
    const st = window.RACCOON_STAGES[idx];
    stageBadge.textContent = `S${idx + 1}`;
    fruits = st.fruits.map((f) => ({
      x: f.x,
      y: FLOOR_Y[f.f] - 20,
      emoji: f.t,
      collected: false,
      phase: Math.random() * Math.PI * 2,
    }));
    pots = (st.pots || []).map((p) => ({
      x: p.x,
      y: FLOOR_Y[p.f] - 18,
      opened: false,
      phase: Math.random() * Math.PI * 2,
    }));
    spikes = (st.spikes || []).map((sp) => {
      const count = sp.n || 1;
      const w = count * 18;
      return {
        x: sp.x,
        y: FLOOR_Y[sp.f],
        n: count,
        w,
        halfW: w / 2,
      };
    });
    totalFruits = fruits.length;
    collectedFruits = 0;
    lives = MAX_LIVES;
    fallTimer = 0;
    blinkTimer = 0;
    particles = [];
    popups = [];

    resetPlayerToStart(st);
    updateHud();
  }

  function resetPlayerToStart(st) {
    player.x = st.start.x;
    player.y = FLOOR_Y[st.start.f];
    player.vx = 0;
    player.vy = 0;
    player.facing = 1;
    player.onGround = true;
    player.onLadder = false;
    player.isJumping = false;
    player.jumpVx = 0;
    player.jumpDir = 1;
    player.jumpHoldTime = 0;
    player.fallStartY = FLOOR_Y[st.start.f];
    player.coyote = COYOTE_TIME;
    player.anim = 0;
  }

  function updateHud() {
    livesTextEl.textContent = "❤️".repeat(Math.max(0, lives)) + "🖤".repeat(Math.max(0, MAX_LIVES - lives));
    fruitCountEl.textContent = `${collectedFruits}/${totalFruits}`;
    scoreTextEl.textContent = score.toLocaleString();
  }

  function triggerFallDeath(reason = "fall") {
    if (mode !== "playing") return;
    mode = "falling";
    fallTimer = 0.85;
    clearInputs();
    lives = Math.max(0, lives - 1);
    updateHud();
    if (reason === "spike") {
      player.vy = -260;
    }
    window.RaccoonAudio.playLoseLife();
    spawnBurst(player.x, Math.min(player.y - 14, H - 16), ["#ff6b6b", "#ffd43b", "#ffffff"], 18);
    const msg = lives <= 0 ? "목숨 끝!" : reason === "spike" ? "앗! 가시다!" : "앗! 떨어졌다!";
    spawnPopup(player.x, Math.min(player.y - 36, H - 40), msg, "#ff8787");
  }

  function spawnBurst(x, y, colors, count = 14) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 65 + Math.random() * 145;
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        life: 0.48 + Math.random() * 0.25,
        maxLife: 0.72,
        r: 3 + Math.random() * 4,
        color: colors[i % colors.length],
      });
    }
  }

  function spawnPopup(x, y, text, color = "#ffe066") {
    popups.push({ x, y, text, color, life: 0.85, maxLife: 0.85 });
  }

  function findLadderNear(px, py, modeDir) {
    const st = window.RACCOON_STAGES[stageIdx];
    let best = null;
    let bestDist = LADDER_GRAB;

    for (const l of st.ladders) {
      const dx = Math.abs(px - l.x);
      if (dx > bestDist) continue;
      const bottomY = FLOOR_Y[l.from];
      const topY = FLOOR_Y[l.to];

      // 위/아래 방향에 따라 잡을 수 있는 구간 체크
      if (modeDir === "up") {
        if (py <= bottomY + 10 && py > topY + 2) {
          bestDist = dx;
          best = l;
        }
      } else if (modeDir === "down") {
        if (py >= topY - 12 && py < bottomY - 2) {
          bestDist = dx;
          best = l;
        }
      }
    }
    return best;
  }

  function update(dt) {
    time += dt;

    // 파티클 / 팝업은 항상 업데이트
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 320 * dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.life -= dt;
      pop.y -= 42 * dt;
      if (pop.life <= 0) popups.splice(i, 1);
    }

    if (mode === "falling") {
      fallTimer -= dt;
      player.vy = Math.min(player.vy + GRAVITY * dt, 620);
      player.y += player.vy * dt;
      player.anim += dt * 16;

      if (fallTimer <= 0) {
        if (lives > 0) {
          resetPlayerToStart(window.RACCOON_STAGES[stageIdx]);
          blinkTimer = 1.2;
          mode = "playing";
        } else {
          mode = "gameover";
          window.RaccoonAudio.stopBgm();
          window.RaccoonAudio.playGameOver();
          gameOverOverlay.classList.remove("hidden");
        }
      }
      return;
    }

    if (mode !== "playing") return;

    if (blinkTimer > 0) blinkTimer = Math.max(0, blinkTimer - dt);

    const st = window.RACCOON_STAGES[stageIdx];

    if (jumpBufferTimer > 0) jumpBufferTimer -= dt;

    // 사다리 진입 체크
    if (!player.onLadder) {
      if (input.up) {
        const l = findLadderNear(player.x, player.y, "up");
        if (l) {
          player.onLadder = true;
          player.ladderX = l.x;
          player.x = l.x;
          player.vx = 0;
          player.vy = 0;
          player.onGround = false;
        }
      } else if (input.down) {
        const l = findLadderNear(player.x, player.y, "down");
        if (l) {
          player.onLadder = true;
          player.ladderX = l.x;
          player.x = l.x;
          player.vx = 0;
          player.vy = 0;
          player.onGround = false;
        }
      }
    }

    if (player.onLadder) {
      // 점프로 사다리에서 뛰어내리기 (살짝=기본 점프, 쭉=긴 점프)
      if (jumpBufferTimer > 0) {
        const dir = input.left ? -1 : input.right ? 1 : player.facing;
        player.facing = dir;
        player.onLadder = false;
        player.isJumping = true;
        player.jumpDir = dir;
        player.jumpHoldTime = 0;
        player.jumpVx = dir * JUMP_SHORT_VX;
        player.vx = player.jumpVx;
        player.vy = JUMP_VEL_SHORT * 0.94;
        player.fallStartY = null; // 사다리에서 뛰어내릴 때는 추락 판정 제외
        jumpBufferTimer = 0;
        window.RaccoonAudio.playJump();
      } else {
        let dirY = 0;
        if (input.up) dirY -= 1;
        if (input.down) dirY += 1;

        player.x += (player.ladderX - player.x) * Math.min(1, dt * 16);
        player.y += dirY * CLIMB_SPEED * dt;

        if (dirY !== 0) {
          player.anim += dt * 10;
          window.RaccoonAudio.playStep();
        }

        // 현재 잡은 사다리 범위 확인
        const activeLadder = st.ladders.find(
          (l) =>
            Math.abs(l.x - player.ladderX) < 4 &&
            player.y <= FLOOR_Y[l.from] + 10 &&
            player.y >= FLOOR_Y[l.to] - 10
        );

        if (!activeLadder) {
          player.onLadder = false;
        } else {
          const topY = FLOOR_Y[activeLadder.to];
          const botY = FLOOR_Y[activeLadder.from];

          // 꼭대기 도착 시 사다리 위층에 부드럽게 착지
          if (player.y <= topY && input.up) {
            player.y = topY;
            player.onLadder = false;
            player.onGround = true;
            player.vy = 0;
          }
          // 바닥 도착 시 착지
          else if (player.y >= botY && input.down) {
            player.y = botY;
            player.onLadder = false;
            player.onGround = true;
            player.vy = 0;
          }
          // 좌우로 크게 움직이면 중간에서도 탈출 (편안한 조작감)
          else if (input.left || input.right) {
            const onSomeFloor = isStandingOnFloor(st, player.x, player.y, 10);
            if (onSomeFloor !== null) {
              player.y = onSomeFloor;
              player.onLadder = false;
              player.onGround = true;
              player.vy = 0;
            } else {
              // 공중에서도 옆으로 빠져나올 수 있게
              player.onLadder = false;
              player.vx = (input.right ? 1 : -1) * RUN_SPEED * 0.7;
            }
          }
        }
      }
    } else {
      // 좌우 이동 (오리지널 점프 중에는 앞쪽으로 포물선 이동 유지)
      let moveX = 0;
      if (input.left) moveX -= 1;
      if (input.right) moveX += 1;

      if (player.onGround) {
        player.isJumping = false;
        player.vx = moveX * RUN_SPEED;
        if (moveX !== 0) {
          player.facing = moveX;
          player.anim += dt * 11;
          window.RaccoonAudio.playWalk();
        }
      } else if (player.isJumping) {
        // 점프 버튼을 쭉 누르고 있는 동안 더 높고 멀리(긴 점프) 가속!
        if (input.jump && player.jumpHoldTime < JUMP_HOLD_MAX && player.vy < 0) {
          player.jumpHoldTime += dt;
          const t = Math.min(1, player.jumpHoldTime / JUMP_HOLD_MAX);
          const curSpeed = JUMP_SHORT_VX + (JUMP_LONG_VX - JUMP_SHORT_VX) * t;
          player.jumpVx = player.jumpDir * curSpeed;
        }
        player.vx = player.jumpVx;
      } else {
        player.vx = moveX * RUN_SPEED;
        if (moveX !== 0) player.facing = moveX;
      }

      // 코요테 타임
      if (player.onGround) {
        player.coyote = COYOTE_TIME;
        player.fallStartY = player.y;
      } else if (player.coyote > 0) {
        player.coyote -= dt;
      }

      // 오리지널 너구리 스타일 전진 점프 (살짝=기본 점프, 쭉=긴 점프!)
      if (jumpBufferTimer > 0 && player.coyote > 0) {
        const dir = moveX !== 0 ? moveX : player.facing;
        player.facing = dir;
        player.isJumping = true;
        player.jumpDir = dir;
        player.jumpHoldTime = 0;
        player.jumpVx = dir * JUMP_SHORT_VX;
        player.vx = player.jumpVx;
        player.vy = JUMP_VEL_SHORT;
        player.fallStartY = player.y;
        player.onGround = false;
        player.coyote = 0;
        jumpBufferTimer = 0;
        window.RaccoonAudio.playJump();
        spawnBurst(player.x, player.y, ["#ffffff", "#fde68a"], 6);
      }

      // 중력 및 위치 이동 (점프 유지 중엔 중력을 줄여 긴 포물선 형성)
      const prevY = player.y;
      const holdingLongJump = player.isJumping && input.jump && player.jumpHoldTime < JUMP_HOLD_MAX && player.vy < 0;
      const curGrav = holdingLongJump ? GRAVITY * JUMP_HOLD_GRAV_MULT : GRAVITY;
      player.vy = Math.min(player.vy + curGrav * dt, 780);
      player.x += player.vx * dt;
      player.y += player.vy * dt;

      // 화면 좌우 경계
      const halfW = player.w / 2;
      if (player.x < halfW + 4) player.x = halfW + 4;
      if (player.x > W - halfW - 4) player.x = W - halfW - 4;

      // 아래 방향키 + 점프 없이 바닥 내려가기(통과) 대신 사다리 사용, 플랫폼 위에서 내려올 때만 착지 충돌
      player.onGround = false;
      if (player.vy >= 0) {
        for (let f = FLOOR_Y.length - 1; f >= 0; f--) {
          const fy = FLOOR_Y[f];
          if (prevY <= fy + 6 && player.y >= fy) {
            const segs = st.floors[f] || [];
            const hit = segs.some(([x1, x2]) => player.x + 10 >= x1 && player.x - 10 <= x2);
            if (hit) {
              const fellTooFar = player.fallStartY !== null && fy - player.fallStartY > 45;
              player.y = fy;
              player.vy = 0;
              player.onGround = true;
              player.isJumping = false;
              player.jumpVx = 0;
              player.jumpHoldTime = 0;
              player.fallStartY = fy;
              if (fellTooFar) {
                triggerFallDeath("fall");
                return;
              }
              break;
            }
          }
        }
      }

      // 화면 맨 아래 밖으로 떨어진 경우에도 사망 처리
      if (!player.onGround && player.y > H + 20) {
        triggerFallDeath("fall");
        return;
      }
    }

    // 평지 가시/압정 충돌 체크 (깜빡이는 무적 시간 중에는 통과, 히트박스는 살짝 넉넉하게)
    if (blinkTimer <= 0 && !player.onLadder) {
      for (const sp of spikes) {
        const dx = Math.abs(player.x - sp.x);
        const hitX = sp.halfW + 4;
        const footNearSpike = player.y >= sp.y - 13 && player.y <= sp.y + 8;
        if (dx < hitX && footNearSpike) {
          triggerFallDeath("spike");
          return;
        }
      }
    }

    // 과일 수집
    const px = player.x;
    const py = player.y - player.h * 0.45;
    for (const f of fruits) {
      if (f.collected) continue;
      if (Math.hypot(px - f.x, py - f.y) < 30) {
        f.collected = true;
        collectedFruits += 1;
        score += 100;
        updateHud();
        window.RaccoonAudio.playFruit();
        spawnBurst(f.x, f.y, ["#ffe066", "#ff6b6b", "#ffffff", "#69db7c"], 12);
        spawnPopup(f.x, f.y - 12, "+100", "#fff3a1");
      }
    }

    // 보너스 항아리 열기
    for (const p of pots) {
      if (p.opened) continue;
      if (Math.hypot(px - p.x, py - p.y) < 30) {
        p.opened = true;
        score += 300;
        updateHud();
        window.RaccoonAudio.playPot();
        spawnBurst(p.x, p.y, ["#ffd43b", "#ff922b", "#fff3bf", "#74c0fc"], 18);
        spawnPopup(p.x, p.y - 16, "보너스 +300!", "#7ef9ff");
      }
    }

    // 스테이지 클리어! (깬 다음 스테이지 해금 저장)
    if (collectedFruits >= totalFruits && totalFruits > 0) {
      mode = "clear";
      clearInputs();
      if (stageIdx + 1 > unlockedMax && stageIdx + 1 < window.RACCOON_STAGES.length) {
        unlockedMax = stageIdx + 1;
        try {
          localStorage.setItem(UNLOCK_KEY, String(unlockedMax));
        } catch (_) {}
        buildStageChips();
      }
      window.RaccoonAudio.stopBgm();
      window.RaccoonAudio.playClear();
      spawnBurst(W / 2, H / 2 - 40, ["#ffd43b", "#ff6b6b", "#69db7c", "#74c0fc", "#da77f2"], 32);

      const isLast = stageIdx >= window.RACCOON_STAGES.length - 1;
      clearTitle.textContent = isLast ? "모든 스테이지 클리어!" : `STAGE ${stageIdx + 1} 클리어!`;
      clearDesc.textContent = isLast
        ? "너구리가 모든 과일을 다 모았어요! 정말 최고예요! 🏆"
        : `${st.name} 과일을 모두 모았어요!`;
      clearScore.textContent = score.toLocaleString();
      nextStageBtn.textContent = isLast ? "처음부터 다시 ▶" : "다음 스테이지 ▶";
      clearOverlay.classList.remove("hidden");
    }
  }

  function isStandingOnFloor(st, x, y, tol) {
    for (let f = 0; f < FLOOR_Y.length; f++) {
      const fy = FLOOR_Y[f];
      if (Math.abs(y - fy) <= tol) {
        const segs = st.floors[f] || [];
        if (segs.some(([x1, x2]) => x + 8 >= x1 && x - 8 <= x2)) {
          return fy;
        }
      }
    }
    return null;
  }

  // 그리기
  function draw() {
    const st = window.RACCOON_STAGES[stageIdx];
    const th = st.theme;

    // 1. 하늘 그라데이션
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, th.skyTop);
    sky.addColorStop(1, th.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // 2. 반짝이는 별 / 구름
    if (th.stars) {
      for (const s of stars) {
        const alpha = 0.35 + 0.55 * Math.abs(Math.sin(time * 2.2 + s.p));
        ctx.fillStyle = `rgba(255,255,230,${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      drawCloud(110 + Math.sin(time * 0.2) * 14, 72, 1.0);
      drawCloud(560 + Math.cos(time * 0.18) * 16, 118, 0.85);
      drawCloud(340 + Math.sin(time * 0.15 + 1) * 12, 54, 0.72);
    }

    // 3. 사다리
    for (const l of st.ladders) {
      drawLadder(l.x, FLOOR_Y[l.to], FLOOR_Y[l.from], th);
    }

    // 4. 플랫폼 (벽돌) 및 바닥 (잔디)
    for (let f = 0; f < FLOOR_Y.length; f++) {
      const fy = FLOOR_Y[f];
      const segs = st.floors[f] || [];
      for (const [x1, x2] of segs) {
        if (f === 0) {
          ctx.fillStyle = th.ground;
          ctx.fillRect(x1, fy, x2 - x1, GROUND_H);
          ctx.fillStyle = th.groundTop;
          ctx.fillRect(x1, fy, x2 - x1, 9);
          // 잔디 무늬
          ctx.fillStyle = "rgba(255,255,255,0.16)";
          for (let gx = x1 + 14; gx < x2 - 10; gx += 34) {
            ctx.fillRect(gx, fy + 16, 14, 5);
          }
        } else {
          drawBricks(x1, fy, x2 - x1, PLAT_H, th);
        }
      }
    }

    // 5. 보너스 항아리
    for (const p of pots) {
      if (p.opened) continue;
      const bob = Math.sin(time * 4 + p.phase) * 2;
      drawPot(p.x, p.y + bob);
    }

    // 5.5. 평지 가시/압정 (오리지널 너구리 스타일)
    for (const sp of spikes) {
      drawSpikeCluster(sp.x, sp.y, sp.n);
    }

    // 6. 과일 (진하고 선명한 아케이드 스티커 스타일)
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const f of fruits) {
      if (f.collected) continue;
      const bob = Math.sin(time * 3.6 + f.phase) * 3.5;
      const fy = f.y + bob;

      // 바닥 그림자
      ctx.fillStyle = "rgba(0, 0, 0, 0.34)";
      ctx.beginPath();
      ctx.ellipse(f.x, fy + 16, 12, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // 진한 원형 배경 배지 + 흰 테두리 (어떤 배경에서도 선명하게!)
      ctx.fillStyle = "#fff8dc";
      ctx.beginPath();
      ctx.arc(f.x, fy, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#f59e0b";
      ctx.stroke();

      // 선명하고 큰 과일
      ctx.save();
      ctx.globalAlpha = 1;
      ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 2;
      ctx.font = "bold 30px 'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif";
      ctx.fillText(f.emoji, f.x, fy + 1);
      ctx.restore();
    }

    // 7. 귀여운 너구리 캐릭터
    drawRaccoon(player);

    // 8. 파티클
    for (const p of particles) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 9. 점수 팝업
    for (const pop of popups) {
      const a = Math.max(0, pop.life / pop.maxLife);
      ctx.globalAlpha = a;
      ctx.font = "bold 18px 'Jua', 'Noto Sans KR', sans-serif";
      ctx.strokeStyle = "rgba(15,23,42,0.7)";
      ctx.lineWidth = 4;
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawCloud(cx, cy, s) {
    ctx.beginPath();
    ctx.arc(cx, cy, 20 * s, 0, Math.PI * 2);
    ctx.arc(cx + 22 * s, cy - 6 * s, 22 * s, 0, Math.PI * 2);
    ctx.arc(cx + 46 * s, cy, 18 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBricks(x, y, w, h, th) {
    // 그림자
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.fillRect(x + 2, y + h, w, 5);

    ctx.fillStyle = th.brick;
    roundRect(x, y, w, h, 5);
    ctx.fill();

    // 윗면 하이라이트
    ctx.fillStyle = th.brickTop;
    ctx.fillRect(x + 3, y + 1, w - 6, 4);

    // 아랫면
    ctx.fillStyle = th.brickDark;
    ctx.fillRect(x + 2, y + h - 4, w - 4, 4);

    // 벽돌 세로 줄눈
    ctx.strokeStyle = "rgba(0,0,0,0.22)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let bx = x + 28; bx < x + w - 8; bx += 28) {
      ctx.moveTo(bx, y + 3);
      ctx.lineTo(bx, y + h - 2);
    }
    ctx.stroke();
  }

  function drawLadder(cx, topY, botY, th) {
    const leftX = cx - LADDER_W / 2;
    const rightX = cx + LADDER_W / 2;

    // 기둥 그림자
    ctx.strokeStyle = "rgba(0,0,0,0.22)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(leftX + 2, topY);
    ctx.lineTo(leftX + 2, botY);
    ctx.moveTo(rightX + 2, topY);
    ctx.lineTo(rightX + 2, botY);
    ctx.stroke();

    // 가로대
    ctx.strokeStyle = th.ladderDark;
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let ry = topY + 14; ry < botY - 4; ry += 18) {
      ctx.moveTo(leftX + 2, ry);
      ctx.lineTo(rightX - 2, ry);
    }
    ctx.stroke();

    // 세로 기둥
    ctx.strokeStyle = th.ladder;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(leftX, topY - 2);
    ctx.lineTo(leftX, botY);
    ctx.moveTo(rightX, topY - 2);
    ctx.lineTo(rightX, botY);
    ctx.stroke();
  }

  function drawSpikeCluster(cx, floorY, count) {
    const spikeW = 20;
    const spikeH = 18;
    const totalW = count * spikeW;
    const startX = cx - totalW / 2;

    ctx.save();

    // 가시 하나하나 진하고 날카롭게
    for (let i = 0; i < count; i++) {
      const x0 = startX + i * spikeW;
      const midX = x0 + spikeW / 2;

      const grad = ctx.createLinearGradient(midX, floorY - spikeH, midX, floorY - 5);
      grad.addColorStop(0, "#ff1744");
      grad.addColorStop(0.45, "#ff4d6d");
      grad.addColorStop(0.62, "#ffffff");
      grad.addColorStop(1, "#cbd5e1");

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x0 + 0.5, floorY - 5);
      ctx.lineTo(midX, floorY - spikeH);
      ctx.lineTo(x0 + spikeW - 0.5, floorY - 5);
      ctx.closePath();
      ctx.fill();

      // 진한 검정 외곽선으로 시인성 극대화
      ctx.strokeStyle = "#111827";
      ctx.lineWidth = 2.6;
      ctx.lineJoin = "miter";
      ctx.stroke();
    }

    // 노랑/검정 위험 경고 줄무늬 받침대
    const baseY = floorY - 6;
    ctx.fillStyle = "#18181b";
    ctx.fillRect(startX - 3, baseY, totalW + 6, 6);
    ctx.fillStyle = "#facc15";
    for (let sx = startX - 1; sx < startX + totalW; sx += 8) {
      ctx.fillRect(sx, baseY + 1, 4, 4);
    }
    ctx.strokeStyle = "#111827";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(startX - 3, baseY, totalW + 6, 6);
    ctx.restore();
  }

  function drawPot(x, y) {
    // 은은한 반짝임
    ctx.fillStyle = "rgba(255, 224, 102, 0.25)";
    ctx.beginPath();
    ctx.arc(x, y, 19, 0, Math.PI * 2);
    ctx.fill();

    // 항아리 몸통
    ctx.fillStyle = "#e07a3a";
    ctx.beginPath();
    ctx.ellipse(x, y + 3, 13, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#7c3210";
    ctx.lineWidth = 2;
    ctx.stroke();

    // 입구
    ctx.fillStyle = "#f4a261";
    roundRect(x - 10, y - 13, 20, 6, 3);
    ctx.fill();
    ctx.stroke();

    // 물음표
    ctx.fillStyle = "#fff8dc";
    ctx.font = "bold 14px 'Jua', sans-serif";
    ctx.fillText("?", x, y + 4);
  }

  function drawRaccoon(p) {
    ctx.save();
    ctx.translate(p.x, p.y);

    // 부활 직후 깜빡임
    if (blinkTimer > 0 && Math.floor(blinkTimer * 12) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    // 떨어질 때 빙글빙글 회전
    if (mode === "falling") {
      ctx.translate(0, -22);
      ctx.rotate(p.anim * 0.45);
      ctx.translate(0, 22);
    }

    // 그림자
    if (p.onGround) {
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.beginPath();
      ctx.ellipse(0, 0, 16, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const walkSwing = p.onGround && Math.abs(p.vx) > 5 ? Math.sin(p.anim) * 6 : 0;
    const climbSwing = p.onLadder ? Math.sin(p.anim) * 5 : 0;

    if (!p.onLadder) ctx.scale(p.facing, 1);

    // 줄무늬 꼬리
    ctx.save();
    const tailWag = Math.sin(time * 7 + (p.vx !== 0 ? p.anim : 0)) * 0.2;
    ctx.translate(-12, -16);
    ctx.rotate(-0.4 + tailWag);
    ctx.fillStyle = "#9c7a5f";
    ctx.beginPath();
    ctx.ellipse(-8, 0, 11, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#4b3621";
    ctx.fillRect(-13, -5, 4, 10);
    ctx.fillRect(-6, -5, 4, 10);
    ctx.restore();

    // 다리
    ctx.fillStyle = "#5c4033";
    ctx.beginPath();
    ctx.arc(-6 + walkSwing, -5 + climbSwing, 5, 0, Math.PI * 2);
    ctx.arc(6 - walkSwing, -5 - climbSwing, 5, 0, Math.PI * 2);
    ctx.fill();

    // 몸통 (통통하고 귀엽게)
    ctx.fillStyle = "#a68265";
    ctx.beginPath();
    ctx.ellipse(0, -17, 13, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // 배
    ctx.fillStyle = "#f0dfc8";
    ctx.beginPath();
    ctx.ellipse(2, -16, 8, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // 머리
    ctx.fillStyle = "#a68265";
    ctx.beginPath();
    ctx.ellipse(0, -32, 14, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // 귀
    ctx.fillStyle = "#8a684d";
    ctx.beginPath();
    ctx.arc(-10, -41, 5.5, 0, Math.PI * 2);
    ctx.arc(10, -41, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f5d0b5";
    ctx.beginPath();
    ctx.arc(-10, -41, 2.8, 0, Math.PI * 2);
    ctx.arc(10, -41, 2.8, 0, Math.PI * 2);
    ctx.fill();

    if (!p.onLadder) {
      // 얼굴 마스크
      ctx.fillStyle = "#4b3621";
      ctx.beginPath();
      ctx.ellipse(-4, -32, 5.5, 4.2, 0, 0, Math.PI * 2);
      ctx.ellipse(6, -32, 5.5, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // 눈 반짝이
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(-3, -33, 2.1, 0, Math.PI * 2);
      ctx.arc(7, -33, 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#111827";
      ctx.beginPath();
      ctx.arc(-2.4, -33, 1.1, 0, Math.PI * 2);
      ctx.arc(7.6, -33, 1.1, 0, Math.PI * 2);
      ctx.fill();

      // 주둥이 & 코
      ctx.fillStyle = "#f5e6d3";
      ctx.beginPath();
      ctx.ellipse(2, -26, 6, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#2b1d12";
      ctx.beginPath();
      ctx.arc(3, -27, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // 사다리 탈 때는 뒷모습 귀여운 팔
      ctx.fillStyle = "#8a684d";
      ctx.beginPath();
      ctx.arc(-13, -26 - climbSwing, 4.5, 0, Math.PI * 2);
      ctx.arc(13, -26 + climbSwing, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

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

  // 입력 바인딩
  function setKey(k, pressed) {
    if (k === "jump") {
      if (pressed && !input.jump) {
        jumpBufferTimer = JUMP_BUFFER;
      }
      input.jump = pressed;
    } else if (k in input) {
      input[k] = pressed;
    }
  }

  function clearInputs() {
    input.left = input.right = input.up = input.down = input.jump = false;
    jumpBufferTimer = 0;
    if (typeof dpadPointers !== "undefined") dpadPointers.clear();
    document.querySelectorAll(".ctrl-btn").forEach((b) => b.classList.remove("pressed"));
  }

  // 좌측 방향 패드: 개별 탭 + 누른 채 드래그(조이패드) 두 가지 방식 모두 지원
  const dpadEl = document.querySelector(".dpad");
  const dpadBtns = {
    up: dpadEl ? dpadEl.querySelector('[data-key="up"]') : null,
    down: dpadEl ? dpadEl.querySelector('[data-key="down"]') : null,
    left: dpadEl ? dpadEl.querySelector('[data-key="left"]') : null,
    right: dpadEl ? dpadEl.querySelector('[data-key="right"]') : null,
  };
  const dpadDirs = ["up", "down", "left", "right"];
  const dpadPointers = new Map();

  function syncDpadState() {
    const active = { up: false, down: false, left: false, right: false };
    for (const dir of dpadPointers.values()) {
      if (dir && dir in active) active[dir] = true;
    }
    for (const dir of dpadDirs) {
      setKey(dir, active[dir]);
      if (dpadBtns[dir]) {
        dpadBtns[dir].classList.toggle("pressed", active[dir]);
      }
    }
  }

  function resolveDpadDir(clientX, clientY, isInitialDown, target) {
    if (isInitialDown && target && target.closest) {
      const hitBtn = target.closest(".ctrl-btn[data-key]");
      if (hitBtn && hitBtn.dataset.key in dpadBtns) {
        return hitBtn.dataset.key;
      }
    }
    const rect = dpadEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const deadzone = Math.min(rect.width, rect.height) * 0.14;
    if (Math.hypot(dx, dy) < deadzone) return null;
    if (Math.abs(dx) >= Math.abs(dy)) {
      return dx < 0 ? "left" : "right";
    }
    return dy < 0 ? "up" : "down";
  }

  if (dpadEl) {
    dpadEl.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      window.RaccoonAudio.unlock();
      if (dpadEl.setPointerCapture) {
        try { dpadEl.setPointerCapture(e.pointerId); } catch (_) {}
      }
      const dir = resolveDpadDir(e.clientX, e.clientY, true, e.target);
      dpadPointers.set(e.pointerId, dir);
      syncDpadState();
    });

    dpadEl.addEventListener("pointermove", (e) => {
      if (!dpadPointers.has(e.pointerId)) return;
      e.preventDefault();
      const nextDir = resolveDpadDir(e.clientX, e.clientY, false, null);
      if (dpadPointers.get(e.pointerId) !== nextDir) {
        dpadPointers.set(e.pointerId, nextDir);
        syncDpadState();
      }
    });

    const releaseDpad = (e) => {
      if (!dpadPointers.has(e.pointerId)) return;
      e.preventDefault();
      dpadPointers.delete(e.pointerId);
      syncDpadState();
    };

    dpadEl.addEventListener("pointerup", releaseDpad);
    dpadEl.addEventListener("pointercancel", releaseDpad);
    dpadEl.addEventListener("lostpointercapture", releaseDpad);
    dpadEl.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  // 점프 등 방향 패드 외 버튼 (멀티터치 대응 pointer events)
  document.querySelectorAll(".ctrl-btn").forEach((btn) => {
    if (dpadEl && dpadEl.contains(btn)) return;
    const key = btn.dataset.key;
    const activePointers = new Set();

    const press = (e) => {
      e.preventDefault();
      window.RaccoonAudio.unlock();
      if (btn.setPointerCapture) {
        try { btn.setPointerCapture(e.pointerId); } catch (_) {}
      }
      activePointers.add(e.pointerId);
      btn.classList.add("pressed");
      setKey(key, true);
    };

    const release = (e) => {
      e.preventDefault();
      activePointers.delete(e.pointerId);
      if (activePointers.size === 0) {
        btn.classList.remove("pressed");
        setKey(key, false);
      }
    };

    btn.addEventListener("pointerdown", press);
    btn.addEventListener("pointerup", release);
    btn.addEventListener("pointercancel", release);
    btn.addEventListener("lostpointercapture", release);
    btn.addEventListener("contextmenu", (e) => e.preventDefault());
  });

  // 키보드 조작 지원
  const keyMap = {
    ArrowLeft: "left",
    KeyA: "left",
    ArrowRight: "right",
    KeyD: "right",
    ArrowUp: "up",
    KeyW: "up",
    ArrowDown: "down",
    KeyS: "down",
    Space: "jump",
    KeyZ: "jump",
    KeyX: "jump",
  };

  window.addEventListener("keydown", (e) => {
    const k = keyMap[e.code];
    if (!k) return;
    e.preventDefault();
    window.RaccoonAudio.unlock();
    setKey(k, true);
  });

  window.addEventListener("keyup", (e) => {
    const k = keyMap[e.code];
    if (!k) return;
    e.preventDefault();
    setKey(k, false);
  });

  window.addEventListener("blur", clearInputs);

  // 버튼 액션
  startBtn.addEventListener("click", () => {
    window.RaccoonAudio.unlock();
    score = 0;
    loadStage(stageIdx);
    startOverlay.classList.add("hidden");
    clearOverlay.classList.add("hidden");
    gameOverOverlay.classList.add("hidden");
    mode = "playing";
    window.RaccoonAudio.startBgm();
  });

  function doRestartStage() {
    clearInputs();
    loadStage(stageIdx);
    clearOverlay.classList.add("hidden");
    startOverlay.classList.add("hidden");
    gameOverOverlay.classList.add("hidden");
    mode = "playing";
    window.RaccoonAudio.startBgm();
  }

  restartBtn.addEventListener("click", () => {
    window.RaccoonAudio.unlock();
    const isOverlayOpen =
      !startOverlay.classList.contains("hidden") ||
      !clearOverlay.classList.contains("hidden") ||
      !gameOverOverlay.classList.contains("hidden");
    if (isOverlayOpen) {
      doRestartStage();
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
    window.RaccoonAudio.unlock();
    restartModal.classList.add("hidden");
    doRestartStage();
  });

  replayStageBtn.addEventListener("click", () => {
    window.RaccoonAudio.unlock();
    clearInputs();
    loadStage(stageIdx);
    clearOverlay.classList.add("hidden");
    gameOverOverlay.classList.add("hidden");
    mode = "playing";
    window.RaccoonAudio.startBgm();
  });

  retryFromOverBtn.addEventListener("click", () => {
    window.RaccoonAudio.unlock();
    clearInputs();
    loadStage(stageIdx);
    gameOverOverlay.classList.add("hidden");
    mode = "playing";
    window.RaccoonAudio.startBgm();
  });

  nextStageBtn.addEventListener("click", () => {
    window.RaccoonAudio.unlock();
    clearInputs();
    if (stageIdx >= window.RACCOON_STAGES.length - 1) {
      stageIdx = 0;
      score = 0;
    } else {
      stageIdx += 1;
    }
    loadStage(stageIdx);
    clearOverlay.classList.add("hidden");
    mode = "playing";
    window.RaccoonAudio.startBgm();
  });

  function syncVolumeUI() {
    const on = window.RaccoonAudio.isEnabled();
    const bgmOn = window.RaccoonAudio.isBgmEnabled();
    const pct = Math.round(window.RaccoonAudio.getVolume() * 100);
    volSlider.value = String(pct);
    volPercent.textContent = `${pct}%`;
    soundToggleBtn.textContent = on && pct > 0 ? "🔊 켜짐" : "🔇 꺼짐";
    soundToggleBtn.classList.toggle("off", !on || pct === 0);
    bgmToggleBtn.textContent = bgmOn ? "🎵 켜짐" : "🔇 꺼짐";
    bgmToggleBtn.classList.toggle("off", !bgmOn);
  }

  openOptionsBtn.addEventListener("click", () => {
    window.RaccoonAudio.unlock();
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
    window.RaccoonAudio.unlock();
    const v = Number(volSlider.value) / 100;
    window.RaccoonAudio.setVolume(v);
    syncVolumeUI();
    if (v > 0) window.RaccoonAudio.playTest();
  });

  soundToggleBtn.addEventListener("click", () => {
    window.RaccoonAudio.toggle();
    syncVolumeUI();
  });

  bgmToggleBtn.addEventListener("click", () => {
    window.RaccoonAudio.unlock();
    window.RaccoonAudio.toggleBgm();
    syncVolumeUI();
  });

  syncVolumeUI();

  // 메인 루프
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  buildStageChips();
  loadStage(stageIdx);
  requestAnimationFrame(loop);
})();

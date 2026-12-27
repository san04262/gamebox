// 실제 너구리(폰포코) 게임처럼 다층 플랫폼 + 사다리 + 과일 + 보너스 항아리 구성 (적 몬스터 없음!)
// 총 30개 스테이지 (1~5 수제작 + 6~30 자동 생성·도달 보장)
// 논리 좌표: 720 x 480
// 층 Y 좌표 (윗면): 0층=442, 1층=356, 2층=270, 3층=184, 4층=98 (층 간격 86px)
window.RACCOON_FLOOR_Y = [442, 356, 270, 184, 98];

const THEMES = [
  {
    name: "해질녘 숲속",
    skyTop: "#1f2b5e", skyBottom: "#5c4d8d",
    brick: "#d97736", brickDark: "#a64f1c", brickTop: "#f7b267",
    ladder: "#ffd166", ladderDark: "#d49424",
    ground: "#3b8f4d", groundTop: "#6bd46b", stars: true,
  },
  {
    name: "민트 동산",
    skyTop: "#134e5e", skyBottom: "#42a596",
    brick: "#c96f53", brickDark: "#964632", brickTop: "#f4b393",
    ladder: "#ffe082", ladderDark: "#c99a2e",
    ground: "#2f855a", groundTop: "#68d391", stars: false,
  },
  {
    name: "별빛 성",
    skyTop: "#151a3d", skyBottom: "#3d2c6d",
    brick: "#a855a0", brickDark: "#71336d", brickTop: "#e2a2dc",
    ladder: "#ffd166", ladderDark: "#c78f1f",
    ground: "#4b3b75", groundTop: "#8973c7", stars: true,
  },
  {
    name: "노을 마을",
    skyTop: "#5b2448", skyBottom: "#e87a5d",
    brick: "#8d5524", brickDark: "#5e3614", brickTop: "#d49a6a",
    ladder: "#fff3b0", ladderDark: "#d4a84f",
    ground: "#4f772d", groundTop: "#90a955", stars: false,
  },
  {
    name: "무지개 하늘",
    skyTop: "#1d4ed8", skyBottom: "#67e8f9",
    brick: "#f472b6", brickDark: "#be185d", brickTop: "#fbcfe8",
    ladder: "#fef08a", ladderDark: "#eab308",
    ground: "#15803d", groundTop: "#4ade80", stars: true,
  },
  {
    name: "사탕 구름",
    skyTop: "#831843", skyBottom: "#f472b6",
    brick: "#60a5fa", brickDark: "#2563eb", brickTop: "#bfdbfe",
    ladder: "#fde047", ladderDark: "#ca8a04",
    ground: "#db2777", groundTop: "#f9a8d4", stars: true,
  },
  {
    name: "황금 사막",
    skyTop: "#7c2d12", skyBottom: "#f59e0b",
    brick: "#b45309", brickDark: "#78350f", brickTop: "#fcd34d",
    ladder: "#fef9c3", ladderDark: "#ca8a04",
    ground: "#92400e", groundTop: "#f59e0b", stars: false,
  },
  {
    name: "봄꽃 언덕",
    skyTop: "#0284c7", skyBottom: "#7dd3fc",
    brick: "#fb7185", brickDark: "#be123c", brickTop: "#fecdd3",
    ladder: "#fef08a", ladderDark: "#ca8a04",
    ground: "#16a34a", groundTop: "#86efac", stars: false,
  },
  {
    name: "밤하늘 기차",
    skyTop: "#0f172a", skyBottom: "#312e81",
    brick: "#38bdf8", brickDark: "#0369a1", brickTop: "#bae6fd",
    ladder: "#fdba74", ladderDark: "#c2410c",
    ground: "#334155", groundTop: "#94a3b8", stars: true,
  },
  {
    name: "바닷속 산호",
    skyTop: "#0c4a6e", skyBottom: "#06b6d4",
    brick: "#f97316", brickDark: "#9a3412", brickTop: "#fed7aa",
    ladder: "#fde047", ladderDark: "#a16207",
    ground: "#0f766e", groundTop: "#5eead4", stars: true,
  },
];

const FRUIT_EMOJIS = ["🍎", "🍌", "🍓", "🍇", "🍉", "🍊", "🍒", "🍍"];

// 1~5번 수제작 스테이지
const BASE_STAGES = [
  {
    name: "해질녘 숲속",
    theme: THEMES[0],
    floors: {
      0: [[0, 720]],
      1: [[36, 286], [356, 684]],
      2: [[36, 420], [492, 684]],
      3: [[36, 236], [308, 684]],
      4: [[86, 634]],
    },
    ladders: [
      { x: 110, from: 0, to: 1 },
      { x: 610, from: 0, to: 1 },
      { x: 220, from: 1, to: 2 },
      { x: 540, from: 1, to: 2 },
      { x: 120, from: 2, to: 3 },
      { x: 390, from: 2, to: 3 },
      { x: 620, from: 2, to: 3 },
      { x: 190, from: 3, to: 4 },
      { x: 530, from: 3, to: 4 },
    ],
    fruits: [
      { f: 0, x: 240, t: "🍎" }, { f: 0, x: 470, t: "🍌" },
      { f: 1, x: 165, t: "🍓" }, { f: 1, x: 430, t: "🍇" }, { f: 1, x: 650, t: "🍊" },
      { f: 2, x: 160, t: "🍉" }, { f: 2, x: 320, t: "🍎" }, { f: 2, x: 620, t: "🍒" },
      { f: 3, x: 80,  t: "🍌" }, { f: 3, x: 460, t: "🍓" },
      { f: 4, x: 280, t: "🍍" }, { f: 4, x: 360, t: "🍉" }, { f: 4, x: 440, t: "🍇" },
    ],
    pots: [{ f: 1, x: 490 }, { f: 3, x: 350 }],
    spikes: [
      { f: 0, x: 355, n: 1 },
    ],
    start: { f: 0, x: 66 },
  },
  {
    name: "민트 동산",
    theme: THEMES[1],
    floors: {
      0: [[0, 720]],
      1: [[36, 200], [272, 448], [520, 684]],
      2: [[36, 326], [398, 684]],
      3: [[36, 210], [282, 438], [510, 684]],
      4: [[110, 320], [394, 610]],
    },
    ladders: [
      { x: 96,  from: 0, to: 1 }, { x: 360, from: 0, to: 1 }, { x: 624, from: 0, to: 1 },
      { x: 150, from: 1, to: 2 }, { x: 570, from: 1, to: 2 },
      { x: 260, from: 2, to: 3 }, { x: 458, from: 2, to: 3 },
      { x: 170, from: 3, to: 4 }, { x: 550, from: 3, to: 4 },
    ],
    fruits: [
      { f: 0, x: 225, t: "🍊" }, { f: 0, x: 495, t: "🍎" },
      { f: 1, x: 130, t: "🍌" }, { f: 1, x: 360, t: "🍓" }, { f: 1, x: 590, t: "🍉" },
      { f: 2, x: 90,  t: "🍇" }, { f: 2, x: 300, t: "🍒" }, { f: 2, x: 430, t: "🍍" }, { f: 2, x: 635, t: "🍎" },
      { f: 3, x: 95,  t: "🍓" }, { f: 3, x: 360, t: "🍌" }, { f: 3, x: 630, t: "🍊" },
      { f: 4, x: 240, t: "🍉" }, { f: 4, x: 465, t: "🍇" },
    ],
    pots: [{ f: 2, x: 515 }, { f: 4, x: 575 }],
    spikes: [
      { f: 0, x: 310, n: 1 },
      { f: 2, x: 225, n: 1 },
    ],
    start: { f: 0, x: 54 },
  },
  {
    name: "별빛 성",
    theme: THEMES[2],
    floors: {
      0: [[0, 720]],
      1: [[36, 324], [396, 684]],
      2: [[90, 260], [332, 390], [462, 630]],
      3: [[36, 250], [322, 684]],
      4: [[64, 656]],
    },
    ladders: [
      { x: 140, from: 0, to: 1 }, { x: 580, from: 0, to: 1 },
      { x: 220, from: 1, to: 2 }, { x: 500, from: 1, to: 2 },
      { x: 145, from: 2, to: 3 }, { x: 360, from: 2, to: 3 }, { x: 575, from: 2, to: 3 },
      { x: 100, from: 3, to: 4 }, { x: 430, from: 3, to: 4 }, { x: 630, from: 3, to: 4 },
    ],
    fruits: [
      { f: 0, x: 360, t: "🍉" },
      { f: 1, x: 80,  t: "🍒" }, { f: 1, x: 285, t: "🍎" }, { f: 1, x: 435, t: "🍌" }, { f: 1, x: 640, t: "🍓" },
      { f: 2, x: 175, t: "🍇" }, { f: 2, x: 360, t: "🍍" }, { f: 2, x: 545, t: "🍊" },
      { f: 3, x: 205, t: "🍎" }, { f: 3, x: 500, t: "🍉" },
      { f: 4, x: 220, t: "🍓" }, { f: 4, x: 310, t: "🍌" }, { f: 4, x: 530, t: "🍇" },
    ],
    pots: [{ f: 0, x: 660 }, { f: 3, x: 390 }, { f: 4, x: 165 }],
    spikes: [
      { f: 0, x: 265, n: 1 },
      { f: 1, x: 185, n: 1 },
      { f: 4, x: 475, n: 1 },
    ],
    start: { f: 0, x: 60 },
  },
  {
    name: "노을 마을",
    theme: THEMES[3],
    floors: {
      0: [[0, 720]],
      1: [[36, 224], [296, 488], [560, 684]],
      2: [[36, 178], [250, 470], [542, 684]],
      3: [[36, 290], [362, 530], [600, 684]],
      4: [[90, 290], [362, 630]],
    },
    ladders: [
      { x: 100, from: 0, to: 1 }, { x: 420, from: 0, to: 1 }, { x: 630, from: 0, to: 1 },
      { x: 150, from: 1, to: 2 }, { x: 340, from: 1, to: 2 }, { x: 600, from: 1, to: 2 },
      { x: 110, from: 2, to: 3 }, { x: 440, from: 2, to: 3 }, { x: 640, from: 2, to: 3 },
      { x: 230, from: 3, to: 4 }, { x: 500, from: 3, to: 4 },
    ],
    fruits: [
      { f: 0, x: 260, t: "🍌" }, { f: 0, x: 530, t: "🍎" },
      { f: 1, x: 175, t: "🍓" }, { f: 1, x: 380, t: "🍊" }, { f: 1, x: 600, t: "🍇" },
      { f: 2, x: 65,  t: "🍉" }, { f: 2, x: 295, t: "🍒" }, { f: 2, x: 410, t: "🍍" }, { f: 2, x: 650, t: "🍎" },
      { f: 3, x: 165, t: "🍌" }, { f: 3, x: 390, t: "🍓" }, { f: 3, x: 640, t: "🍊" },
      { f: 4, x: 145, t: "🍇" }, { f: 4, x: 425, t: "🍉" }, { f: 4, x: 585, t: "🍍" },
    ],
    pots: [{ f: 1, x: 465 }, { f: 2, x: 360 }, { f: 4, x: 205 }],
    spikes: [
      { f: 0, x: 340, n: 1 },
      { f: 1, x: 425, n: 1 },
      { f: 3, x: 205, n: 1 },
    ],
    start: { f: 0, x: 52 },
  },
  {
    name: "무지개 하늘",
    theme: THEMES[4],
    floors: {
      0: [[0, 720]],
      1: [[36, 180], [250, 470], [540, 684]],
      2: [[36, 300], [372, 684]],
      3: [[36, 190], [262, 458], [530, 684]],
      4: [[64, 240], [312, 408], [480, 656]],
    },
    ladders: [
      { x: 110, from: 0, to: 1 }, { x: 360, from: 0, to: 1 }, { x: 610, from: 0, to: 1 },
      { x: 280, from: 1, to: 2 }, { x: 440, from: 1, to: 2 },
      { x: 140, from: 2, to: 3 }, { x: 580, from: 2, to: 3 },
      { x: 100, from: 3, to: 4 }, { x: 360, from: 3, to: 4 }, { x: 620, from: 3, to: 4 },
    ],
    fruits: [
      { f: 0, x: 225, t: "🍎" }, { f: 0, x: 495, t: "🍇" },
      { f: 1, x: 65,  t: "🍌" }, { f: 1, x: 360, t: "🍉" }, { f: 1, x: 650, t: "🍓" },
      { f: 2, x: 85,  t: "🍍" }, { f: 2, x: 215, t: "🍊" }, { f: 2, x: 515, t: "🍒" }, { f: 2, x: 640, t: "🍎" },
      { f: 3, x: 165, t: "🍇" }, { f: 3, x: 310, t: "🍌" }, { f: 3, x: 410, t: "🍓" }, { f: 3, x: 640, t: "🍉" },
      { f: 4, x: 185, t: "🍒" }, { f: 4, x: 360, t: "🍍" }, { f: 4, x: 545, t: "🍊" },
    ],
    pots: [{ f: 1, x: 400 }, { f: 2, x: 585 }, { f: 4, x: 145 }],
    spikes: [
      { f: 0, x: 295, n: 1 },
      { f: 0, x: 550, n: 1 },
      { f: 2, x: 460, n: 1 },
    ],
    start: { f: 0, x: 58 },
  },
];

// 결정론적 시드 난수 생성기
function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// 플랫폼 패턴 라이브러리 (모든 구멍 폭 68~74px로 전진 점프로 시원하게 통과 가능!)
const FLOOR_PATTERNS = [
  [[36, 290], [360, 684]],
  [[36, 410], [480, 684]],
  [[36, 220], [290, 440], [510, 684]],
  [[36, 330], [400, 684]],
  [[36, 196], [266, 480], [550, 684]],
  [[60, 250], [320, 400], [470, 660]],
  [[36, 260], [330, 520], [590, 684]],
  [[72, 648]],
  [[92, 310], [380, 628]],
  [[64, 240], [310, 410], [480, 656]],
];

function overlapRange(a, b) {
  const x1 = Math.max(a[0], b[0]);
  const x2 = Math.min(a[1], b[1]);
  return x2 - x1 >= 52 ? [x1 + 26, x2 - 26] : null;
}

function generateStage(index) {
  const rng = makeRng(1000 + index * 7919);
  const theme = THEMES[index % THEMES.length];

  const floors = {
    0: [[0, 720]],
    1: FLOOR_PATTERNS[Math.floor(rng() * 7)],
    2: FLOOR_PATTERNS[Math.floor(rng() * 7)],
    3: FLOOR_PATTERNS[Math.floor(rng() * 7)],
    4: FLOOR_PATTERNS[7 + Math.floor(rng() * 3)],
  };

  // 모든 세그먼트가 아래층과 사다리로 연결되도록 보장
  const ladders = [];
  for (let f = 1; f <= 4; f++) {
    const upperSegs = floors[f];
    const lowerSegs = floors[f - 1];
    const usedXs = [];

    for (const seg of upperSegs) {
      let placed = false;
      for (const lseg of lowerSegs) {
        const ov = overlapRange(seg, lseg);
        if (ov) {
          const lx = Math.round(ov[0] + rng() * Math.max(0, ov[1] - ov[0]));
          if (!usedXs.some((ux) => Math.abs(ux - lx) < 70)) {
            ladders.push({ x: lx, from: f - 1, to: f });
            usedXs.push(lx);
            placed = true;
            break;
          }
        }
      }
      if (!placed) {
        // 겹침이 좁은 경우 세그먼트 중앙 근처에 배치
        const lx = Math.round((seg[0] + seg[1]) / 2);
        ladders.push({ x: lx, from: f - 1, to: f });
        usedXs.push(lx);
      }
    }
  }

  // 과일 배치 (사다리 위치와 겹치지 않도록, 층마다 2~4개)
  const fruits = [];
  let fruitSerial = index;
  for (let f = 0; f <= 4; f++) {
    const segs = floors[f];
    const targetCount = f === 0 ? 2 : 2 + Math.floor(rng() * 2) + (index >= 15 ? 1 : 0);
    let placed = 0;
    let tries = 0;
    while (placed < targetCount && tries < 30) {
      tries++;
      const seg = segs[Math.floor(rng() * segs.length)];
      const minX = seg[0] + 24;
      const maxX = seg[1] - 24;
      if (maxX <= minX) continue;
      const fx = Math.round(minX + rng() * (maxX - minX));
      if (f === 0 && fx < 120) continue; // 시작 위치 피하기
      if (fruits.some((it) => it.f === f && Math.abs(it.x - fx) < 58)) continue;
      if (ladders.some((l) => (l.from === f || l.to === f) && Math.abs(l.x - fx) < 28)) continue;
      fruits.push({ f, x: fx, t: FRUIT_EMOJIS[fruitSerial % FRUIT_EMOJIS.length] });
      fruitSerial++;
      placed++;
    }
  }

  // 보너스 항아리 2~4개 배치
  const pots = [];
  const potTarget = index >= 20 ? 4 : index >= 10 ? 3 : 2;
  let potTries = 0;
  while (pots.length < potTarget && potTries < 40) {
    potTries++;
    const f = 1 + Math.floor(rng() * 4);
    const seg = floors[f][Math.floor(rng() * floors[f].length)];
    const minX = seg[0] + 28;
    const maxX = seg[1] - 28;
    if (maxX <= minX) continue;
    const px = Math.round(minX + rng() * (maxX - minX));
    if (fruits.some((it) => it.f === f && Math.abs(it.x - px) < 42)) continue;
    if (pots.some((it) => it.f === f && Math.abs(it.x - px) < 60)) continue;
    if (ladders.some((l) => (l.from === f || l.to === f) && Math.abs(l.x - px) < 30)) continue;
    pots.push({ f, x: px });
  }

  // 난이도별 평지 가시/압정 배치 (사다리·과일·시작 지점과 충분한 간격 보장)
  const spikes = [];
  const spikeTarget = index < 8 ? 3 : index < 14 ? 4 : index < 20 ? 5 : index < 25 ? 6 : 7;
  let spikeTries = 0;
  while (spikes.length < spikeTarget && spikeTries < 80) {
    spikeTries++;
    const f = Math.floor(rng() * 5);
    const seg = floors[f][Math.floor(rng() * floors[f].length)];
    // 충분한 도약/착지 여유가 있는 평지 구간만 선택
    if (seg[1] - seg[0] < 120) continue;
    const minX = seg[0] + 42;
    const maxX = seg[1] - 42;
    if (maxX <= minX) continue;
    const sx = Math.round(minX + rng() * (maxX - minX));
    if (f === 0 && sx < 175) continue; // 시작 지점 보호
    if (ladders.some((l) => (l.from === f || l.to === f) && Math.abs(l.x - sx) < 48)) continue;
    if (fruits.some((it) => it.f === f && Math.abs(it.x - sx) < 38)) continue;
    if (pots.some((it) => it.f === f && Math.abs(it.x - sx) < 38)) continue;
    if (spikes.some((it) => it.f === f && Math.abs(it.x - sx) < 92)) continue;
    const n = index >= 14 && seg[1] - seg[0] >= 180 && rng() < 0.35 ? 2 : 1;
    spikes.push({ f, x: sx, n });
  }

  return {
    name: `${theme.name} ${index + 1}`,
    theme,
    floors,
    ladders,
    fruits,
    pots,
    spikes,
    start: { f: 0, x: 58 },
  };
}

const ALL_STAGES = [...BASE_STAGES];
for (let i = 5; i < 30; i++) {
  ALL_STAGES.push(generateStage(i));
}

window.RACCOON_STAGES = ALL_STAGES;

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const distanceEl = document.getElementById("distance");
const speedEl = document.getElementById("speed");
const progressBar = document.getElementById("progressBar");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlayText = document.getElementById("overlayText");
const restartBtn = document.getElementById("restartBtn");
const leftBtn = document.getElementById("leftBtn");
const rightBtn = document.getElementById("rightBtn");

const W = canvas.width;
const H = canvas.height;

const enemyFrames = [1, 2, 3, 4].map((n) => {
  const img = new Image();
  img.src = `aseets/boy_walk${n}.png`;
  return img;
});

const obstacleSprites = ["rock1.png", "rock2.png", "rock3.png", "drum_barrel.png"].map((name) => {
  const img = new Image();
  img.src = `aseets/${name}`;
  return { img, name };
});

const keys = {
  left: false,
  right: false,
};

const state = {
  running: true,
  won: false,
  t: 0,
  roadOffset: 0,
  distance: 0,
  targetDistance: 3600,
  baseScrollSpeed: 190,
  hitFlash: 0,
  player: {
    x: W / 2,
    y: H - 130,
    w: 34,
    h: 42,
    speed: 290,
    slowTimer: 0,
    color: "#22d3ee",
  },
  enemy: {
    y: 26,
    w: 90,
    h: 108,
    animFps: 11,
  },
  obstacles: [],
  spawnTimer: 0,
  spawnEvery: 0.5,
};

function rand(min, max) {
  return Math.random() * (max - min) + min;
}

function pickObstacleSprite() {
  return obstacleSprites[Math.floor(Math.random() * obstacleSprites.length)];
}

function showOverlay(title, text) {
  overlayTitle.textContent = title;
  overlayText.textContent = text;
  overlay.classList.remove("hidden");
}

function hideOverlay() {
  overlay.classList.add("hidden");
}

function resetGame() {
  state.running = true;
  state.won = false;
  state.t = 0;
  state.roadOffset = 0;
  state.distance = 0;
  state.hitFlash = 0;
  state.player.x = W / 2;
  state.player.slowTimer = 0;
  state.enemy.y = 26;
  state.obstacles = [];
  state.spawnTimer = 0;
  hideOverlay();
}

function spawnObstacle() {
  const sprite = pickObstacleSprite();
  const barrel = sprite.name.includes("drum");
  const size = barrel ? rand(42, 56) : rand(36, 50);

  state.obstacles.push({
    x: rand(24, W - size - 24),
    y: -size - 18,
    w: size,
    h: size,
    sprite,
  });
}

function rectHit(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function update(dt) {
  if (!state.running) return;

  state.t += dt;

  if (keys.left) state.player.x -= state.player.speed * dt;
  if (keys.right) state.player.x += state.player.speed * dt;
  state.player.x = Math.max(22, Math.min(W - 22 - state.player.w, state.player.x));

  state.spawnTimer += dt;
  if (state.spawnTimer >= state.spawnEvery) {
    state.spawnTimer = 0;
    spawnObstacle();
  }

  const slowed = state.player.slowTimer > 0;
  const scrollSpeed = slowed ? state.baseScrollSpeed * 0.58 : state.baseScrollSpeed;

  state.distance += scrollSpeed * dt;
  state.roadOffset += scrollSpeed * dt;

  if (state.player.slowTimer > 0) {
    state.player.slowTimer -= dt;
  }
  if (state.hitFlash > 0) {
    state.hitFlash -= dt;
  }

  state.obstacles.forEach((obs) => {
    obs.y += scrollSpeed * dt;
  });
  state.obstacles = state.obstacles.filter((obs) => obs.y < H + 80);

  const playerHitbox = {
    x: state.player.x + 2,
    y: state.player.y + 3,
    w: state.player.w - 4,
    h: state.player.h - 6,
  };

  for (const obs of state.obstacles) {
    if (rectHit(playerHitbox, obs)) {
      state.player.slowTimer = 1.1;
      state.hitFlash = 0.18;
      obs.y = H + 120;
      break;
    }
  }

  const progress = Math.min(1, state.distance / state.targetDistance);
  const desiredEnemyY = 26 + progress * (H - 290);
  const catchUpBoost = slowed ? 120 : 0;
  state.enemy.y += (desiredEnemyY - state.enemy.y) * Math.min(1, dt * 2.8);
  state.enemy.y += catchUpBoost * dt;

  const enemyHitbox = {
    x: state.player.x - 24,
    y: state.enemy.y + 10,
    w: state.enemy.w - 18,
    h: state.enemy.h - 12,
  };

  if (enemyHitbox.y + enemyHitbox.h >= state.player.y - 2) {
    state.running = false;
    showOverlay("GAME OVER", "つかまってしまった... もう一度トライしよう");
    return;
  }

  if (state.distance >= state.targetDistance) {
    state.running = false;
    state.won = true;
    showOverlay("CLEAR", "逃げ切り成功! さらに上手く避けられるはず");
  }
}

function drawRoad() {
  const grd = ctx.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, "#0f1b32");
  grd.addColorStop(1, "#13213b");
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "#213656";
  for (let y = -44 + (state.roadOffset % 44); y < H + 44; y += 44) {
    ctx.fillRect(W / 2 - 5, y, 10, 26);
  }

  ctx.fillStyle = "#0b162a";
  ctx.fillRect(0, 0, 20, H);
  ctx.fillRect(W - 20, 0, 20, H);

  ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
  ctx.fillRect(20, 0, 2, H);
  ctx.fillRect(W - 22, 0, 2, H);
}

function drawPlayer() {
  const p = state.player;
  ctx.fillStyle = p.slowTimer > 0 ? "#fde047" : p.color;
  ctx.fillRect(p.x, p.y, p.w, p.h);

  ctx.fillStyle = "#082f49";
  ctx.fillRect(p.x + 8, p.y + 8, 5, 5);
  ctx.fillRect(p.x + 20, p.y + 8, 5, 5);

  ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
  ctx.fillRect(p.x + 5, p.y + p.h, p.w - 10, 4);
}

function drawEnemy() {
  const frameIndex = Math.floor(state.t * state.enemy.animFps) % enemyFrames.length;
  const img = enemyFrames[frameIndex];
  const x = state.player.x - 28;
  const y = state.enemy.y;

  if (img.complete && img.naturalWidth > 0) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, x, y, state.enemy.w, state.enemy.h);
  } else {
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(x, y, state.enemy.w, state.enemy.h);
  }
}

function drawObstacles() {
  for (const obs of state.obstacles) {
    const { img } = obs.sprite;
    if (img.complete && img.naturalWidth > 0) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, obs.x, obs.y, obs.w, obs.h);
    } else {
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
    }
  }
}

function drawHitFlash() {
  if (state.hitFlash <= 0) return;
  ctx.fillStyle = `rgba(255, 59, 48, ${Math.min(0.4, state.hitFlash * 2.2)})`;
  ctx.fillRect(0, 0, W, H);
}

function drawHud() {
  const progress = Math.min(100, Math.floor((state.distance / state.targetDistance) * 100));
  const slowed = state.player.slowTimer > 0;
  const speed = Math.floor(slowed ? state.baseScrollSpeed * 0.58 : state.baseScrollSpeed);

  distanceEl.textContent = `DIST ${progress}%`;
  speedEl.textContent = slowed ? `SCROLL ${speed} (SLOW)` : `SCROLL ${speed}`;
  progressBar.style.width = `${progress}%`;
}

let last = performance.now();
function loop(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;

  update(dt);
  drawRoad();
  drawObstacles();
  drawEnemy();
  drawPlayer();
  drawHitFlash();
  drawHud();

  requestAnimationFrame(loop);
}

function setMove(button, direction, pressed) {
  if (direction === "left") keys.left = pressed;
  if (direction === "right") keys.right = pressed;
  button.classList.toggle("active", pressed);
}

window.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") keys.left = true;
  if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") keys.right = true;
  if (e.key.toLowerCase() === "r") resetGame();
});

window.addEventListener("keyup", (e) => {
  if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") keys.left = false;
  if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") keys.right = false;
});

const holdEvents = ["pointerdown", "pointerup", "pointercancel", "pointerleave"];

for (const ev of holdEvents) {
  leftBtn.addEventListener(ev, (e) => {
    e.preventDefault();
    if (ev === "pointerdown") setMove(leftBtn, "left", true);
    else setMove(leftBtn, "left", false);
  });

  rightBtn.addEventListener(ev, (e) => {
    e.preventDefault();
    if (ev === "pointerdown") setMove(rightBtn, "right", true);
    else setMove(rightBtn, "right", false);
  });
}

canvas.addEventListener(
  "touchstart",
  (e) => {
    if (!state.running) return;
    const touch = e.touches[0];
    if (!touch) return;
    const rect = canvas.getBoundingClientRect();
    const ratioX = W / rect.width;
    const tx = (touch.clientX - rect.left) * ratioX;
    state.player.x = tx - state.player.w / 2;
  },
  { passive: true }
);

canvas.addEventListener(
  "touchmove",
  (e) => {
    if (!state.running) return;
    const touch = e.touches[0];
    if (!touch) return;
    const rect = canvas.getBoundingClientRect();
    const ratioX = W / rect.width;
    const tx = (touch.clientX - rect.left) * ratioX;
    state.player.x = Math.max(22, Math.min(W - 22 - state.player.w, tx - state.player.w / 2));
    e.preventDefault();
  },
  { passive: false }
);

restartBtn.addEventListener("click", resetGame);

hideOverlay();
requestAnimationFrame(loop);

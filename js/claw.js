const CLAW_COST = 50;

const PLUSH_TYPES = [
  { id: "bear", emoji: "🧸", name: "곰돌이", color: "#8d6e63" },
  { id: "bunny", emoji: "🐰", name: "토끼", color: "#f48fb1" },
  { id: "cat", emoji: "🐱", name: "고양이", color: "#ffab91" },
  { id: "dog", emoji: "🐶", name: "강아지", color: "#bcaaa4" },
  { id: "panda", emoji: "🐼", name: "판다", color: "#eceff1" },
  { id: "frog", emoji: "🐸", name: "개구리", color: "#81c784" },
  { id: "unicorn", emoji: "🦄", name: "유니콘", color: "#ce93d8", rare: true },
  { id: "dragon", emoji: "🐉", name: "드래곤", color: "#ef5350", rare: true },
];

let clawGame = null;

class ClawMachine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.w = canvas.width;
    this.h = canvas.height;

    this.clawX = this.w / 2;
    this.clawY = 50;
    this.armLength = 0;
    this.state = "idle"; // idle | dropping | rising | done
    this.grabbed = null;
    this.toys = [];
    this.animId = null;
    this.moveDir = 0;

    this.initToys();
    this.loop = this.loop.bind(this);
    this.animId = requestAnimationFrame(this.loop);
  }

  initToys() {
    this.toys = [];
    const cols = 4;
    const startX = 70;
    const gapX = 95;
    const baseY = this.h - 55;

    for (let i = 0; i < 8; i++) {
      const type = PLUSH_TYPES[i % PLUSH_TYPES.length];
      const col = i % cols;
      const row = Math.floor(i / cols);
      this.toys.push({
        ...type,
        x: startX + col * gapX + (row % 2) * 20,
        y: baseY - row * 8 + Math.random() * 6,
        radius: 28,
        grabbed: false,
      });
    }
  }

  move(dir) {
    if (this.state !== "idle") return;
    this.moveDir = dir;
  }

  stopMove() {
    this.moveDir = 0;
  }

  drop() {
    if (this.state !== "idle") return false;
    if (!spendCoins(CLAW_COST)) {
      showToast("코인이 부족해요! (50🪙 필요)");
      return false;
    }
    this.state = "dropping";
    this.armLength = 0;
    this.grabbed = null;
    return true;
  }

  update() {
    const speed = 4;
    const maxArm = this.h - 120;

    if (this.state === "idle" && this.moveDir) {
      this.clawX += this.moveDir * speed;
      this.clawX = Math.max(40, Math.min(this.w - 40, this.clawX));
    }

    if (this.state === "dropping") {
      this.armLength += 3;
      if (this.armLength >= maxArm) {
        this.armLength = maxArm;
        this.tryGrab();
        this.state = "rising";
      }
    }

    if (this.state === "rising") {
      this.armLength -= 2.5;
      if (this.grabbed) {
        this.grabbed.x = this.clawX;
        this.grabbed.y = 50 + this.armLength + 35;
      }
      if (this.armLength <= 0) {
        this.armLength = 0;
        this.finishGrab();
        this.state = "idle";
      }
    }
  }

  tryGrab() {
    const clawTipY = 50 + this.armLength + 20;
    let best = null;
    let bestDist = Infinity;

    for (const toy of this.toys) {
      if (toy.grabbed) continue;
      const dx = toy.x - this.clawX;
      const dy = toy.y - clawTipY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < toy.radius + 15 && dist < bestDist) {
        bestDist = dist;
        best = toy;
      }
    }

    if (!best) return;

    const alignment = 1 - Math.min(1, Math.abs(best.x - this.clawX) / 40);
    const rarePenalty = best.rare ? 0.35 : 0;
    const chance = 0.25 + alignment * 0.55 - rarePenalty;

    if (Math.random() < chance) {
      best.grabbed = true;
      this.grabbed = best;
    }
  }

  finishGrab() {
    if (this.grabbed) {
      addPlush(this.grabbed.id, this.grabbed);
      renderPlushCollection();
      showToast(`${this.grabbed.emoji} ${this.grabbed.name} 획득!`);
      this.toys = this.toys.filter((t) => t !== this.grabbed);
      if (this.toys.filter((t) => !t.grabbed).length < 4) {
        this.initToys();
      }
    } else {
      showToast("아쉽게 놓쳤어요... 다시 도전!");
    }
    this.grabbed = null;
  }

  draw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);

    // glass frame
    ctx.fillStyle = "#15122a";
    ctx.fillRect(0, 0, this.w, this.h);

    // floor
    const grad = ctx.createLinearGradient(0, this.h - 40, 0, this.h);
    grad.addColorStop(0, "#2a2348");
    grad.addColorStop(1, "#1a1530");
    ctx.fillStyle = grad;
    ctx.fillRect(0, this.h - 45, this.w, 45);

    // toys
    for (const toy of this.toys) {
      if (toy.grabbed && toy !== this.grabbed) continue;
      this.drawToy(toy);
    }

    if (this.grabbed) {
      this.drawToy(this.grabbed);
    }

    // rail
    ctx.strokeStyle = "#5a4f90";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(20, 42);
    ctx.lineTo(this.w - 20, 42);
    ctx.stroke();

    // arm + claw
    const topY = 42;
    const clawY = topY + this.armLength;

    ctx.strokeStyle = "#b0bec5";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(this.clawX, topY);
    ctx.lineTo(this.clawX, clawY);
    ctx.stroke();

    ctx.fillStyle = "#eceff1";
    ctx.beginPath();
    ctx.arc(this.clawX, topY - 8, 10, 0, Math.PI * 2);
    ctx.fill();

    const open = this.state === "dropping" && this.armLength < this.h - 130;
    const spread = open ? 18 : 10;

    ctx.strokeStyle = "#ffd54f";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";

    ctx.beginPath();
    ctx.moveTo(this.clawX, clawY);
    ctx.lineTo(this.clawX - spread, clawY + 22);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(this.clawX, clawY);
    ctx.lineTo(this.clawX + spread, clawY + 22);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(this.clawX, clawY);
    ctx.lineTo(this.clawX, clawY + 26);
    ctx.stroke();
  }

  drawToy(toy) {
    const ctx = this.ctx;
    ctx.font = "36px serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(toy.emoji, toy.x, toy.y);

    if (toy.rare) {
      ctx.strokeStyle = "#ffd54f88";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(toy.x, toy.y, toy.radius - 4, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  loop() {
    this.update();
    this.draw();
    this.animId = requestAnimationFrame(this.loop);
  }

  destroy() {
    cancelAnimationFrame(this.animId);
  }
}

function renderPlushCollection() {
  const list = document.getElementById("plushList");
  const countEl = document.getElementById("plushCount");
  if (!list) return;

  const entries = Object.entries(gameState.plushies);
  let total = 0;
  list.innerHTML = "";

  for (const [id, cnt] of entries) {
    total += cnt;
    const type = PLUSH_TYPES.find((p) => p.id === id) || { emoji: "❓", name: id };
    const li = document.createElement("li");
    if (type.rare) li.classList.add("rare");
    li.innerHTML = `${type.emoji}<span class="name">${type.name}</span><span class="count">×${cnt}</span>`;
    list.appendChild(li);
  }

  if (countEl) countEl.textContent = total;
}

function initClaw() {
  const canvas = document.getElementById("clawCanvas");
  if (!canvas) return;

  clawGame = new ClawMachine(canvas);
  renderPlushCollection();

  const left = document.getElementById("clawLeft");
  const right = document.getElementById("clawRight");
  const drop = document.getElementById("clawDrop");

  const bindHold = (btn, dir) => {
    const start = (e) => {
      e.preventDefault();
      clawGame.move(dir);
    };
    const end = () => clawGame.stopMove();
    btn.addEventListener("mousedown", start);
    btn.addEventListener("mouseup", end);
    btn.addEventListener("mouseleave", end);
    btn.addEventListener("touchstart", start, { passive: false });
    btn.addEventListener("touchend", end);
  };

  bindHold(left, -1);
  bindHold(right, 1);

  drop.addEventListener("click", () => clawGame.drop());

  document.addEventListener("keydown", (e) => {
    if (!document.getElementById("clawPanel").classList.contains("active")) return;
    if (e.code === "ArrowLeft") clawGame.move(-1);
    if (e.code === "ArrowRight") clawGame.move(1);
    if (e.code === "Space") {
      e.preventDefault();
      clawGame.drop();
    }
  });

  document.addEventListener("keyup", (e) => {
    if (e.code === "ArrowLeft" || e.code === "ArrowRight") clawGame.stopMove();
  });
}

const GACHA_SINGLE = 100;
const GACHA_TEN = 900;
const PITY_MAX = 90;

const GACHA_POOL = [
  { id: "coin", emoji: "🪙", name: "코인 주머니", tier: "common", weight: 20 },
  { id: "apple", emoji: "🍎", name: "사과", tier: "common", weight: 18 },
  { id: "star", emoji: "⭐", name: "별", tier: "common", weight: 15 },
  { id: "flower", emoji: "🌸", name: "벚꽃", tier: "common", weight: 12 },
  { id: "cookie", emoji: "🍪", name: "쿠키", tier: "common", weight: 10 },
  { id: "sword", emoji: "⚔️", name: "검", tier: "rare", weight: 12 },
  { id: "gem", emoji: "💎", name: "보석", tier: "rare", weight: 10 },
  { id: "crown", emoji: "👑", name: "왕관", tier: "rare", weight: 8 },
  { id: "phoenix", emoji: "🔥", name: "불사조", tier: "epic", weight: 7 },
  { id: "moon", emoji: "🌙", name: "달의 정수", tier: "epic", weight: 6 },
  { id: "rainbow", emoji: "🌈", name: "무지개", tier: "epic", weight: 5 },
  { id: "dragon_g", emoji: "🐲", name: "황금 용", tier: "legend", weight: 2 },
  { id: "crystal", emoji: "✨", name: "크리스탈", tier: "legend", weight: 1 },
];

const TIER_RATES = {
  common: 0.6,
  rare: 0.25,
  epic: 0.12,
  legend: 0.03,
};

function pickTier(forceLegend = false) {
  if (forceLegend) return "legend";
  const r = Math.random();
  if (r < TIER_RATES.legend) return "legend";
  if (r < TIER_RATES.legend + TIER_RATES.epic) return "epic";
  if (r < TIER_RATES.legend + TIER_RATES.epic + TIER_RATES.rare) return "rare";
  return "common";
}

function pickFromPool(tier) {
  const pool = GACHA_POOL.filter((i) => i.tier === tier);
  const total = pool.reduce((s, i) => s + i.weight, 0);
  let r = Math.random() * total;
  for (const item of pool) {
    r -= item.weight;
    if (r <= 0) return { ...item };
  }
  return { ...pool[pool.length - 1] };
}

function rollOne() {
  const pity = getPity();
  const forceLegend = pity >= PITY_MAX - 1;
  const tier = pickTier(forceLegend);
  const item = pickFromPool(tier);

  if (tier === "legend") {
    resetPity();
  } else {
    incrementPity();
  }

  addGachaItem(item.id);
  return item;
}

function renderGachaCollection() {
  const list = document.getElementById("gachaList");
  const countEl = document.getElementById("gachaCount");
  const pityEl = document.getElementById("pityCount");
  if (!list) return;

  let total = 0;
  list.innerHTML = "";

  for (const [id, cnt] of Object.entries(gameState.gachaItems)) {
    total += cnt;
    const item = GACHA_POOL.find((g) => g.id === id) || { emoji: "❓", name: id, tier: "common" };
    const li = document.createElement("li");
    li.classList.add(item.tier);
    li.innerHTML = `${item.emoji}<span class="name">${item.name}</span><span class="count">×${cnt}</span>`;
    list.appendChild(li);
  }

  if (countEl) countEl.textContent = total;
  if (pityEl) pityEl.textContent = getPity();
}

function showGachaResults(items) {
  const container = document.getElementById("gachaResult");
  const ball = document.getElementById("capsuleBall");
  if (!container || !ball) return;

  container.classList.remove("hidden");
  container.innerHTML = '<div class="result-grid"></div>';
  const grid = container.querySelector(".result-grid");

  items.forEach((item, i) => {
    setTimeout(() => {
      const card = document.createElement("div");
      card.className = `result-card ${item.tier}`;
      card.style.animationDelay = `${i * 0.08}s`;
      card.innerHTML = `<span class="emoji">${item.emoji}</span><span class="label">${item.name}</span>`;
      grid.appendChild(card);

      if (item.tier === "legend") {
        showToast(`🎉 레전드! ${item.name} 등장!`);
      }
    }, i * 120);
  });

  const best = items.reduce((a, b) => {
    const order = { common: 0, rare: 1, epic: 2, legend: 3 };
    return order[b.tier] > order[a.tier] ? b : a;
  }, items[0]);

  ball.classList.remove("spinning");
  ball.classList.add("reveal");
  ball.textContent = best.emoji;
  setTimeout(() => ball.classList.remove("reveal"), 600);
}

async function runGacha(count) {
  const cost = count === 10 ? GACHA_TEN : GACHA_SINGLE;
  const ball = document.getElementById("capsuleBall");
  const singleBtn = document.getElementById("gachaSingle");
  const tenBtn = document.getElementById("gachaTen");

  if (!spendCoins(cost)) {
    showToast(`코인이 부족해요! (${cost}🪙 필요)`);
    return;
  }

  singleBtn.disabled = true;
  tenBtn.disabled = true;
  ball.classList.add("spinning");
  ball.textContent = "?";

  await new Promise((r) => setTimeout(r, count === 10 ? 1200 : 800));

  const results = [];
  for (let i = 0; i < count; i++) {
    results.push(rollOne());
  }

  showGachaResults(results);
  renderGachaCollection();

  singleBtn.disabled = false;
  tenBtn.disabled = false;
}

function initGacha() {
  renderGachaCollection();

  document.getElementById("gachaSingle")?.addEventListener("click", () => runGacha(1));
  document.getElementById("gachaTen")?.addEventListener("click", () => runGacha(10));
}

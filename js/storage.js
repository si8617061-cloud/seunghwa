const STORAGE_KEY = "seunghwa_arcade_v1";

const defaultState = () => ({
  coins: 500,
  plushies: {},
  gachaItems: {},
  pity: 0,
});

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    return { ...defaultState(), ...JSON.parse(raw) };
  } catch {
    return defaultState();
  }
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

let gameState = loadState();

function getCoins() {
  return gameState.coins;
}

function addCoins(amount) {
  gameState.coins += amount;
  persist();
  updateCoinUI();
}

function spendCoins(amount) {
  if (gameState.coins < amount) return false;
  gameState.coins -= amount;
  persist();
  updateCoinUI();
  return true;
}

function persist() {
  saveState(gameState);
}

function updateCoinUI() {
  const el = document.getElementById("coinBalance");
  if (el) el.textContent = gameState.coins;
}

function addPlush(id, data) {
  gameState.plushies[id] = (gameState.plushies[id] || 0) + 1;
  persist();
}

function addGachaItem(id) {
  gameState.gachaItems[id] = (gameState.gachaItems[id] || 0) + 1;
  persist();
}

function getPity() {
  return gameState.pity;
}

function setPity(n) {
  gameState.pity = n;
  persist();
}

function incrementPity() {
  gameState.pity += 1;
  persist();
}

function resetPity() {
  gameState.pity = 0;
  persist();
}

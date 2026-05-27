let toastTimer = null;

function showToast(msg) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add("hidden"), 2500);
}

function initTabs() {
  const tabs = document.querySelectorAll(".tab");
  const panels = {
    claw: document.getElementById("clawPanel"),
    gacha: document.getElementById("gachaPanel"),
  };

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.tab;
      tabs.forEach((t) => {
        t.classList.toggle("active", t === tab);
        t.setAttribute("aria-selected", t === tab ? "true" : "false");
      });
      Object.entries(panels).forEach(([key, panel]) => {
        const on = key === target;
        panel.classList.toggle("active", on);
        panel.hidden = !on;
      });
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  updateCoinUI();
  initTabs();
  initClaw();
  initGacha();
});

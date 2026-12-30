renderLayout("consume-first");

const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// [recipe name, emoji, ingredient keywords, time]
const RECIPES = [
  ["Tomato soup", "🍲", ["tomato"], "25 min"],
  ["Vegetable pulao", "🍛", ["carrot", "peas", "beans", "potato", "rice", "onion"], "30 min"],
  ["Palak paneer", "🥘", ["spinach", "palak", "paneer"], "30 min"],
  ["Lettuce and tomato salad", "🥗", ["lettuce", "tomato", "cucumber", "carrot"], "10 min"],
  ["Bread toast with egg", "🍳", ["bread", "egg"], "10 min"],
  ["French toast", "🍞", ["bread", "milk", "egg"], "15 min"],
  ["Milkshake or kheer", "🥛", ["milk", "banana", "mango", "rice"], "15 min"],
  ["Curd rice", "🍚", ["yogurt", "curd", "rice"], "10 min"],
  ["Fruit raita or smoothie", "🥤", ["yogurt", "curd", "apple", "banana", "mango"], "10 min"],
  ["Chicken curry", "🍗", ["chicken", "tomato", "onion"], "40 min"],
  ["Apple oats bowl", "🍎", ["apple", "oats", "milk"], "10 min"],
  ["Aloo sabzi", "🥔", ["potato", "onion", "tomato"], "25 min"],
  ["Veg sandwich", "🥪", ["bread", "tomato", "cucumber", "lettuce", "carrot"], "10 min"],
  ["Fried rice", "🍚", ["rice", "carrot", "peas", "beans", "egg"], "20 min"]
];

// sweets are not cooking ingredients
const NOT_INGREDIENTS = /dairy\s*milk|chocolate|kitkat|ice\s*cream/i;

const IS_REAL = typeof FOODS_REAL !== "undefined" && FOODS_REAL;
const GONE_STATUS = ["SOLD", "CONSUMED", "EXPIRED", "WASTED", "DONATED"];

let foods = [];

function barColor(f) { return f.days < 0 ? "#d64545" : f.days <= 3 ? "#e8892b" : "#2e9d5f"; }

function shelfPercent(f) {
  const total = Math.max(1, Math.round((new Date(f.expiry_date) - new Date(f.purchase_date)) / 86400000));
  return Math.max(0, Math.min(100, Math.round((f.days / total) * 100)));
}

function label(f) {
  if (f.days < 0) return `Expired ${Math.abs(f.days)} d ago`;
  if (f.days === 0) return "Expires today";
  if (f.days === 1) return "Expires tomorrow";
  return `${f.days} days left`;
}

function badgeClass(f) { return f.days < 0 ? "danger" : f.days <= 3 ? "warning" : "success"; }

function renderBanner() {
  const urgent = foods.filter(f => f.days >= 0 && f.days <= 1);
  const box = document.getElementById("todayBanner");
  if (!urgent.length) { box.innerHTML = ""; return; }
  box.innerHTML = `<div class="today-banner">
    <h2>🔥 Use these today or tomorrow</h2>
    <div>${urgent.map(f => `${esc(f.emoji || "🍽️")} ${esc(f.name)}`).join(" &nbsp;·&nbsp; ")}</div>
  </div>`;
}

function renderStats() {
  const expired = foods.filter(f => f.days < 0).length;
  const soon = foods.filter(f => f.days >= 0 && f.days <= 3).length;
  const week = foods.filter(f => f.days > 3 && f.days <= 7).length;
  const money = foods.filter(f => f.days >= 0 && f.days <= 3).reduce((s, f) => s + (Number(f.price) || 0), 0);
  const cards = [
    ["Expired", expired, "#d64545"],
    ["Within 3 days", soon, "#e8892b"],
    ["4 to 7 days", week, "#2e9d5f"],
    ["₹ at risk soon", "₹" + money, "#1f3d2e"]
  ];
  document.getElementById("cfStats").innerHTML = cards.map(c => `
    <div class="col-6 col-lg-3"><div class="card-fs cf-stat">
      <div class="num" style="color:${c[2]}">${c[1]}</div><div class="lbl">${c[0]}</div>
    </div></div>`).join("");
}

function renderList() {
  const list = foods.filter(f => f.days <= 14).sort((a, b) => a.days - b.days);
  const box = document.getElementById("cfList");
  if (!list.length) {
    box.innerHTML = `<p class="text-muted mb-0">🎉 Nothing needs eating soon. Great job!</p>`;
    return;
  }
  box.innerHTML = list.map(f => `
    <div class="cf-item">
      <div class="cf-emoji">${esc(f.emoji || "🍽️")}</div>
      <div class="flex-grow-1">
        <div class="d-flex justify-content-between align-items-center flex-wrap gap-1">
          <strong>${esc(f.name)}</strong>
          <span class="badge text-bg-${badgeClass(f)}">${label(f)}</span>
        </div>
        <div class="small text-muted">${esc(f.quantity)} ${esc(f.unit)} · ${esc(f.category)}</div>
        <div class="cf-bar"><span style="width:${f.days < 0 ? 100 : shelfPercent(f)}%;background:${barColor(f)}"></span></div>
      </div>
      <div>
        <button class="cf-btn" onclick="markConsumed('${f.id}')">✅ Consumed</button>
      </div>
    </div>`).join("");
}

function renderRecipes() {
  const box = document.getElementById("cfRecipes");
  const urgent = foods.filter(f => f.days >= 0 && f.days <= 7 && !NOT_INGREDIENTS.test(f.name));

  const matches = RECIPES.map(([name, emoji, keys, time]) => {
    const used = urgent.filter(f => keys.some(k => f.name.toLowerCase().includes(k)));
    return { name, emoji, time, used };
  }).filter(r => r.used.length > 0)
    .sort((a, b) => b.used.length - a.used.length)
    .slice(0, 5);

  if (!matches.length) {
    box.innerHTML = `<p class="text-muted mb-0">Add foods that expire soon and we will suggest recipes.</p>`;
    return;
  }
  box.innerHTML = matches.map(r => `
    <div class="recipe">
      <div class="recipe-emoji">${r.emoji}</div>
      <div>
        <strong>${r.name}</strong> <span class="small text-muted">· ${r.time}</span>
        <div>${r.used.map(f => `<span class="tag">${esc(f.name)}</span>`).join("")}</div>
      </div>
    </div>`).join("");
}

function renderAll() {
  renderBanner();
  renderStats();
  renderList();
  renderRecipes();
  if (window.lucide) lucide.createIcons();
}

async function markConsumed(id) {
  try {
    if (IS_REAL) {
      await setRealFoodStatus(id, "SOLD");
    } else if (DEMO_MODE) {
      const added = storeRead("demoFoods", []);
      localStorage.setItem("demoFoods", JSON.stringify(added.filter(f => String(f.id) !== String(id))));
      const hidden = storeRead("demoConsumed", []);
      hidden.push(String(id));
      localStorage.setItem("demoConsumed", JSON.stringify(hidden));
    } else {
      const result = await apiPost(`/foods/${id}/consume`);
      if (!result) return;
    }
  } catch (err) {
    showToast(err.message || "Could not update item.", "error");
    return;
  }
  foods = foods.filter(f => String(f.id) !== String(id));
  renderAll();
  showToast("Marked as consumed 🌱");
}

(async function init() {
  try {
    foods = await loadAllFoods();
    foods = foods.filter(f => !GONE_STATUS.includes(String(f.status || "").toUpperCase()));
    if (!IS_REAL && DEMO_MODE) {
      const hidden = storeRead("demoConsumed", []).map(String);
      foods = foods.filter(f => !hidden.includes(String(f.id)));
    }
  } catch (err) {
    document.getElementById("cfList").innerHTML =
      `<div class="alert alert-danger">Could not load foods: ${esc(err.message)}</div>`;
    console.error(err);
    return;
  }
  renderAll();
})();
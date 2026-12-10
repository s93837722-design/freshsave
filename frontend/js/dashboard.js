renderLayout("dashboard");

let dashboardData = null;
let trendChart = null;

// ---------- 1. Load real data ----------
async function loadDashboard() {
  try {
    let foods;
    if (typeof loadAllFoods === "function") {
      foods = await loadAllFoods();
    } else {
      foods = await apiGet("/batches");
    }
    if (!Array.isArray(foods)) foods = (foods && (foods.data || foods.batches || foods.foods)) || [];
    dashboardData = buildDashboardData(foods);
  } catch (e) {
    console.error("Dashboard load failed:", e);
    showToast((e && e.message) || "Could not load your data.");
    const box = document.getElementById("expiringList");
    if (box) box.innerHTML = `<div class="empty-state">Could not load data: ${(e && e.message) || "unknown error"}</div>`;
    return;
  }
  renderAll();
}

function daysUntil(dateStr) {
  if (!dateStr) return 999;
  const d = new Date(dateStr);
  const today = new Date();
  d.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  return Math.round((d - today) / 86400000);
}

function buildDashboardData(foods) {
  const st = f => String(f.status || "").toUpperCase();

  // normalise each item so the page always has the fields it needs
  const items = foods.map(f => {
    const expiry = f.expiry_date || f.expiryDate || f.expiry || f.expires_on;
    return {
      ...f,
      id: f.id !== undefined ? f.id : f._id,
      emoji: f.emoji || "🍽️",
      expiry_date: expiry,
      days_remaining: typeof f.days === "number" ? f.days : daysUntil(expiry)
    };
  });

  const consumed = items.filter(f => st(f) === "SOLD" || st(f) === "CONSUMED");
  const wasted = items.filter(f => st(f) === "EXPIRED" || st(f) === "WASTED");
  const donated = items.filter(f => st(f) === "DONATED");
  const active = items.filter(f => !["SOLD", "CONSUMED", "EXPIRED", "WASTED", "DONATED"].includes(st(f)));

  const soon = (typeof STATUS_THRESHOLDS !== "undefined" && STATUS_THRESHOLDS.soon) || 5;
  const expiring = active
    .filter(f => f.days_remaining >= 0 && f.days_remaining <= soon)
    .sort((a, b) => a.days_remaining - b.days_remaining);

  // last 6 weeks, grouped by expiry date
  const labels = [], c = [], w = [];
  for (let k = 5; k >= 0; k--) {
    const start = -(k + 1) * 7, end = -k * 7;
    labels.push(k === 0 ? "This week" : `${k}w ago`);
    const inWeek = f => f.days_remaining > start && f.days_remaining <= end;
    c.push(consumed.filter(inWeek).length);
    w.push(wasted.filter(inWeek).length);
  }

  // demo mode keeps donations in localStorage, so count them here
  let demoDonatedCount = 0;
  try {
    if (typeof DEMO_MODE !== "undefined" && DEMO_MODE) {
      demoDonatedCount = (JSON.parse(localStorage.getItem("demoDonations")) || []).length;
    }
  } catch (e) {}
  return {
    savedKg: ((consumed.length + donated.length + demoDonatedCount) * 0.5).toFixed(1),
    summary: {
      total: { value: active.length, trend: 0 },
      expiring: { value: expiring.length, trend: 0 },
      consumed: { value: consumed.length, trend: 0 },
      wasted: { value: wasted.length, trend: 0 }
    },
    expiringSoon: expiring.slice(0, 4),
    consumeFirst: active
      .filter(f => f.days_remaining <= 14)
      .sort((a, b) => a.days_remaining - b.days_remaining)
      .slice(0, 5)
      .map(f => ({
        ...f,
        priority_score: Math.max(10, Math.min(100, 100 - Math.max(f.days_remaining, 0) * 7))
      })),
    trend: { labels, consumed: c, wasted: w }
  };
}

function renderAll() {
  let fsUser = {}; try { fsUser = JSON.parse(localStorage.getItem("demoUser") || "{}"); } catch (e) {} document.getElementById("userName").textContent = ((fsUser.name || "there") + "").split(" ")[0];
  document.getElementById("savedKg").textContent = dashboardData.savedKg;
  renderStatCards();
  renderExpiring();
  renderConsumeFirst();
  renderTrendChart();
  lucide.createIcons();
}

// ---------- 2. Summary cards ----------
function renderStatCards() {
  const s = dashboardData.summary;
  const cards = [
    { label: "Total Food Items", data: s.total, icon: "package", color: "green", goodWhenUp: true },
    { label: "Expiring Soon", data: s.expiring, icon: "clock", color: "orange", goodWhenUp: false },
    { label: "Consumed", data: s.consumed, icon: "check-circle", color: "blue", goodWhenUp: true },
    { label: "Wasted", data: s.wasted, icon: "trash-2", color: "red", goodWhenUp: false }
  ];
  document.getElementById("statCards").innerHTML = cards.map(c => {
    const up = c.data.trend >= 0;
    const good = up === c.goodWhenUp;
    return `
      <div class="col-6 col-md-3 col-lg-6 col-xl-3">
        <div class="card-fs hoverable">
          <div class="stat-icon ${c.color} mb-3"><i data-lucide="${c.icon}"></i></div>
          <div class="stat-number">${c.data.value}</div>
          <div class="stat-label">${c.label}</div>
          ${c.data.trend ? `<div class="trend ${good ? "up" : "down"} mt-1">${up ? "▲" : "▼"} ${Math.abs(c.data.trend)}% this month</div>` : ""}
        </div>
      </div>`;
  }).join("");
}

// ---------- 3. Expiring Soon list ----------
function renderExpiring() {
  const box = document.getElementById("expiringList");
  const items = dashboardData.expiringSoon;
  if (items.length === 0) {
    box.innerHTML = `<div class="empty-state">🎉 Nothing is expiring soon!</div>`;
    return;
  }
  box.innerHTML = items.map(item => {
    const status = getStatus(item.days_remaining);
    return `
      <div class="food-row">
        <div class="food-img">${item.emoji}</div>
        <div class="food-info">
          <div class="food-name">${item.name}</div>
          <div class="food-meta">Expires ${formatDate(item.expiry_date)} · ${item.days_remaining} days left</div>
        </div>
        <span class="badge-fs ${status.cls}">${status.label}</span>
        <button class="btn-fs btn-sm-fs" onclick="useFirst('${item.id}')">Use First</button>
      </div>`;
  }).join("");
}

// ---------- 4. Consume First list ----------
function renderConsumeFirst() {
  const box = document.getElementById("consumeList");
  const items = dashboardData.consumeFirst;
  if (items.length === 0) {
    box.innerHTML = `<div class="empty-state">Nothing to consume right now.</div>`;
    return;
  }
  box.innerHTML = items.map(item => {
    const level = item.priority_score >= 90 ? "high" : item.priority_score >= 70 ? "medium" : "";
    return `
      <div class="food-row">
        <div class="food-img">${item.emoji}</div>
        <div class="food-info">
          <div class="food-name">${item.name}</div>
          <div class="food-meta">${item.days_remaining} days remaining</div>
        </div>
        <div class="score ${level}" title="Priority score">${item.priority_score}</div>
        <button class="btn-fs btn-fs-outline btn-sm-fs" onclick="markConsumed('${item.id}')">Mark as Consumed</button>
      </div>`;
  }).join("");
}

// ---------- 5. Chart.js line chart ----------
function renderTrendChart() {
  const t = dashboardData.trend;
  if (trendChart) trendChart.destroy();
  trendChart = new Chart(document.getElementById("trendChart"), {
    type: "line",
    data: {
      labels: t.labels,
      datasets: [
        { label: "Consumed", data: t.consumed, borderColor: "#3f8f5b", backgroundColor: "rgba(63,143,91,0.12)", fill: true, tension: 0.4 },
        { label: "Wasted", data: t.wasted, borderColor: "#d64545", backgroundColor: "rgba(214,69,69,0.1)", fill: true, tension: 0.4 }
      ]
    },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "bottom" } } }
  });
}

// ---------- 6. Actions ----------
async function markConsumed(id) {
  // only saves to the backend if food-store.js has a status function
  if (typeof setRealFoodStatus === "function") {
    try {
      await setRealFoodStatus(id, "SOLD");
    } catch (e) {
      showToast((e && e.message) || "Could not update item.");
      return;
    }
  }
  dashboardData.consumeFirst = dashboardData.consumeFirst.filter(i => String(i.id) !== String(id));
  dashboardData.expiringSoon = dashboardData.expiringSoon.filter(i => String(i.id) !== String(id));
  renderExpiring();
  renderConsumeFirst();
  showToast("Marked as consumed. Great job! 🌱");
}

function useFirst(id) {
  showToast("Added to your 'Use First' plan!");
}

loadDashboard();
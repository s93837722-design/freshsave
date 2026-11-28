renderLayout("dashboard");

let trendChart = null;
let foods = [];

const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function readList(key) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return Array.isArray(v) ? v : [];
  } catch (err) {
    return [];
  }
}

function getFirstName() {
  try {
    const user = JSON.parse(localStorage.getItem("demoUser") || "null");
    if (user && user.name) return user.name.trim().split(" ")[0];
  } catch (err) {
    console.error(err);
  }
  return "there";
}

function calcDays(expiry) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const exp = new Date(String(expiry).slice(0, 10) + "T00:00:00");
  return Math.round((exp - today) / 86400000);
}

function thumb(f) {
  if (f.image_url) return `<img src="${f.image_url}" alt="${esc(f.name)}" style="width:100%;height:100%;object-fit:cover;border-radius:12px">`;
  return f.emoji || "🍽️";
}

// Simple, transparent score: fewer days left = higher score
function priorityScore(days) {
  if (days <= 0) return 100;
  return Math.max(5, 100 - days * 10);
}

// ---------- Load real data ----------
async function loadDashboard() {
  try {
    if (DEMO_MODE) {
      foods = await loadAllFoods();
      const consumedIds = readList("demoConsumed").map(String);
      const donations = readList("demoDonations").filter(d => d && d.status !== "Cancelled");
      const donatedIds = [];
      const donatedNames = [];
      donations.forEach(d => {
        const id = d.foodId ?? d.food_id ?? d.itemId ?? d.sourceId;
        if (id !== undefined && id !== null) donatedIds.push(String(id));
        else {
          const name = d.name ?? d.foodName ?? d.food_name ?? d.food;
          if (name) donatedNames.push(String(name).trim().toLowerCase());
        }
      });
      foods = (foods || []).filter(f =>
        !consumedIds.includes(String(f.id)) &&
        !donatedIds.includes(String(f.id)) &&
        !donatedNames.includes(String(f.name || "").trim().toLowerCase())
      );
    } else {
      const data = await apiGet("/foods");
      if (!data) return;
      foods = data.foods || data;
    }
    foods = foods.filter(f => f && f.name && f.expiry_date)
      .map(f => ({ ...f, days: calcDays(f.expiry_date) }));
    renderAll();
  } catch (err) {
    console.error(err);
    document.getElementById("expiringList").innerHTML =
      `<div class="alert alert-danger">Could not load dashboard: ${esc(err.message)}</div>`;
  }
}

function renderAll() {
  document.getElementById("userName").textContent = getFirstName();
  renderStatCards();
  renderExpiring();
  renderConsumeFirst();
  renderChart();
  lucide.createIcons();
}

// ---------- Summary cards ----------
function renderStatCards() {
  const soonLimit = STATUS_THRESHOLDS.soon;
  const consumedCount = readList("demoConsumed").length;
  const donatedCount = readList("demoDonations").filter(d => d && d.status !== "Cancelled").length;
  const expiringSoon = foods.filter(f => f.days >= 0 && f.days <= soonLimit).length;
  const expired = foods.filter(f => f.days < 0).length;

  // Rough estimate: about 0.5 kg per item eaten or donated
  document.getElementById("savedKg").textContent = ((consumedCount + donatedCount) * 0.5).toFixed(1);

  const cards = [
    { label: "Total Food Items", value: foods.length, note: "In your kitchen now", icon: "package", color: "green" },
    { label: "Expiring Soon", value: expiringSoon, note: `Within ${soonLimit} days`, icon: "clock", color: "orange" },
    { label: "Consumed", value: consumedCount, note: "Eaten or removed", icon: "check-circle", color: "blue" },
    { label: "Expired", value: expired, note: "Still in stock", icon: "trash-2", color: "red" }
  ];
  document.getElementById("statCards").innerHTML = cards.map(c => `
    <div class="col-6 col-md-3 col-lg-6 col-xl-3">
      <div class="card-fs hoverable">
        <div class="stat-icon ${c.color} mb-3"><i data-lucide="${c.icon}"></i></div>
        <div class="stat-number">${c.value}</div>
        <div class="stat-label">${c.label}</div>
        <div class="stat-label mt-1" style="font-size:.78rem">${c.note}</div>
      </div>
    </div>`).join("");
}

// ---------- Expiring soon ----------
function renderExpiring() {
  const box = document.getElementById("expiringList");
  const items = foods.filter(f => f.days <= STATUS_THRESHOLDS.soon)
    .sort((a, b) => a.days - b.days).slice(0, 4);

  if (!items.length) {
    box.innerHTML = `<div class="empty-state">🎉 Nothing is expiring soon!</div>`;
    return;
  }
  box.innerHTML = items.map(f => {
    const status = getStatus(f.days);
    const when = f.days < 0 ? `Expired ${Math.abs(f.days)} day(s) ago` : `${f.days} days left`;
    return `
      <div class="food-row">
        <div class="food-img">${thumb(f)}</div>
        <div class="food-info">
          <div class="food-name">${esc(f.name)}</div>
          <div class="food-meta">Expires ${formatDate(f.expiry_date)} · ${when}</div>
        </div>
        <span class="badge-fs ${status.cls}">${status.label}</span>
        <a class="btn-fs btn-sm-fs" href="${f.days < 0 ? "inventory.html" : "consume-first.html"}">${f.days < 0 ? "Review" : "Use First"}</a>
      </div>`;
  }).join("");
}

// ---------- Consume first (expired food is never recommended) ----------
function renderConsumeFirst() {
  const box = document.getElementById("consumeList");
  const items = foods.filter(f => f.days >= 0)
    .sort((a, b) => a.days - b.days).slice(0, 3);

  if (!items.length) {
    box.innerHTML = `<div class="empty-state">Nothing to consume right now.</div>`;
    return;
  }
  box.innerHTML = items.map(f => {
    const score = priorityScore(f.days);
    const level = score >= 90 ? "high" : score >= 70 ? "medium" : "";
    return `
      <div class="food-row">
        <div class="food-img">${thumb(f)}</div>
        <div class="food-info">
          <div class="food-name">${esc(f.name)}</div>
          <div class="food-meta">${f.days === 0 ? "Expires today" : f.days + " days remaining"}</div>
        </div>
        <div class="score ${level}" title="Priority score (fewer days left = higher)">${score}</div>
        <button class="btn-fs btn-fs-outline btn-sm-fs" onclick="markConsumed('${esc(f.id)}')">Mark as Consumed</button>
      </div>`;
  }).join("");
}

// ---------- Chart: real stock grouped by time left ----------
function renderChart() {
  const buckets = [
    { label: "Expired", count: foods.filter(f => f.days < 0).length, color: "#8a8f8c" },
    { label: "0-2 days", count: foods.filter(f => f.days >= 0 && f.days <= 2).length, color: "#d64545" },
    { label: "3-5 days", count: foods.filter(f => f.days >= 3 && f.days <= 5).length, color: "#f08a24" },
    { label: "6-14 days", count: foods.filter(f => f.days >= 6 && f.days <= 14).length, color: "#7bbf8e" },
    { label: "15+ days", count: foods.filter(f => f.days >= 15).length, color: "#3f8f5b" }
  ];
  if (trendChart) trendChart.destroy();
  trendChart = new Chart(document.getElementById("trendChart"), {
    type: "bar",
    data: {
      labels: buckets.map(b => b.label),
      datasets: [{ label: "Items", data: buckets.map(b => b.count), backgroundColor: buckets.map(b => b.color), borderRadius: 8 }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
    }
  });
}

// ---------- Actions ----------
async function markConsumed(id) {
  if (DEMO_MODE) {
    const list = readList("demoConsumed");
    if (!list.map(String).includes(String(id))) list.push(id);
    localStorage.setItem("demoConsumed", JSON.stringify(list));
  } else {
    const result = await apiPost(`/foods/${id}/consume`);
    if (!result) return;
  }
  foods = foods.filter(f => String(f.id) !== String(id));
  renderAll();
  showToast("Marked as consumed. Great job! 🌱");
}

loadDashboard();
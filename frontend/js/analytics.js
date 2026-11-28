renderLayout("analytics");

const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = n => "₹" + Math.round(n).toLocaleString("en-IN");

function renderAnalytics(foods) {
  const donations = storeRead("demoDonations", []);
  const consumedIds = storeRead("demoConsumed", []);
  const donatedIds = donations.map(d => String(d.foodId));
  const consumedCount = consumedIds.filter(id => !donatedIds.includes(id)).length;

  const expired = foods.filter(f => f.days < 0);
  const soon = foods.filter(f => f.days >= 0 && f.days <= 3);
  const fresh = foods.filter(f => f.days > 3);
  const val = list => list.reduce((s, f) => s + (Number(f.price) || 0), 0);
  const picked = donations.filter(d => d.status === "Picked up").length;

  // Stat cards
  const stats = [
    ["Items in stock", foods.length, "#1f3d2e"],
    ["Value in stock", money(val(foods)), "#1f3d2e"],
    ["Wasted (expired)", money(val(expired)), "#d64545"],
    ["At risk (3 days)", money(val(soon)), "#e8892b"],
    ["Eaten in time", consumedCount, "#2e9d5f"],
    ["Donated", donations.length, "#2e9d5f"],
    ["Meals saved", picked * 2, "#2e9d5f"],
    ["Expired items", expired.length, "#d64545"]
  ];
  document.getElementById("anStats").innerHTML = stats.map(s => `
    <div class="col-6 col-lg-3"><div class="card-fs an-stat">
      <div class="num" style="color:${s[2]}">${s[1]}</div><div class="lbl">${s[0]}</div>
    </div></div>`).join("");

  // Score: share of items not expired, minus a small penalty for items at risk
  const total = foods.length || 1;
  let score = Math.round(((total - expired.length) / total) * 100 - (soon.length / total) * 10);
  score = Math.max(0, Math.min(100, score));
  const color = score >= 80 ? "#2e9d5f" : score >= 50 ? "#e8892b" : "#d64545";
  document.getElementById("scoreNum").textContent = score;
  document.getElementById("scoreRing").style.background =
    `conic-gradient(${color} ${score * 3.6}deg, #e9e9df 0deg)`;
  document.getElementById("scoreText").textContent =
    score >= 80 ? "Great job. Very little food is going to waste."
    : score >= 50 ? "Good, but eat or donate the items that expire soon."
    : "Many items are expired or about to expire. Check Consume First.";

  // Freshness doughnut
  new Chart(document.getElementById("statusChart"), {
    type: "doughnut",
    data: {
      labels: ["Fresh", "Expiring in 3 days", "Expired"],
      datasets: [{ data: [fresh.length, soon.length, expired.length], backgroundColor: ["#2e9d5f", "#e8892b", "#d64545"] }]
    },
    options: { maintainAspectRatio: false, plugins: { legend: { position: "bottom" } } }
  });

  // Category bar
  const cats = {};
  foods.forEach(f => { cats[f.category] = (cats[f.category] || 0) + 1; });
  new Chart(document.getElementById("catChart"), {
    type: "bar",
    data: {
      labels: Object.keys(cats),
      datasets: [{ label: "Items", data: Object.values(cats), backgroundColor: "#2e9d5f", borderRadius: 6 }]
    },
    options: {
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
    }
  });

  // Next 14 days
  const labels = [], counts = [];
  for (let i = 0; i < 14; i++) {
    const d = new Date(); d.setDate(d.getDate() + i);
    labels.push(d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }));
    counts.push(foods.filter(f => f.days === i).length);
  }
  new Chart(document.getElementById("weekChart"), {
    type: "bar",
    data: { labels, datasets: [{ label: "Items expiring", data: counts, backgroundColor: "#e8892b", borderRadius: 6 }] },
    options: {
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
    }
  });

  // Money at risk by category (expired + within 3 days)
  const risk = {};
  expired.concat(soon).forEach(f => { risk[f.category] = (risk[f.category] || 0) + (Number(f.price) || 0); });
  const rows = Object.entries(risk).sort((a, b) => b[1] - a[1]);
  document.getElementById("riskList").innerHTML = rows.length
    ? rows.map(r => `<div class="d-flex justify-content-between py-2 border-bottom"><span>${esc(r[0])}</span><strong>${money(r[1])}</strong></div>`).join("")
    : `<p class="text-muted mb-0">🎉 No money at risk right now.</p>`;
}

(async function init() {
  try {
    let foods = await loadAllFoods();
    if (DEMO_MODE) {
      const hidden = storeRead("demoConsumed", []);
      foods = foods.filter(f => !hidden.includes(String(f.id)));
    }
    renderAnalytics(foods);
  } catch (err) {
    document.querySelector("main.content").insertAdjacentHTML("beforeend",
      `<div class="alert alert-danger mt-3">Could not load analytics: ${esc(err.message)}</div>`);
    console.error(err);
  }
})();
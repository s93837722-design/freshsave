renderLayout("donations");

const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

let foods = [];
let donations = [];
let ngos = [];
let location_ = "";
let selectedFood = null;
let editingNgoId = null;

const donateModal = new bootstrap.Modal(document.getElementById("donateModal"));
const ngoModal = new bootstrap.Modal(document.getElementById("ngoModal"));

// ---------- Storage ----------
function loadAll() {
  donations = storeRead("demoDonations", []);
  if (!Array.isArray(donations)) donations = [];
  ngos = storeRead("demoNgos", []);
  if (!Array.isArray(ngos)) ngos = [];
  location_ = localStorage.getItem("donationLocation") || "";
}
const saveDonations = () => localStorage.setItem("demoDonations", JSON.stringify(donations));
const saveNgos = () => localStorage.setItem("demoNgos", JSON.stringify(ngos));

// ---------- Location ----------
function renderLocation() {
  document.getElementById("locInput").value = location_;
  document.getElementById("locName").textContent = location_ || "you";
  document.getElementById("locNote").textContent = location_
    ? `Showing NGOs you saved for ${location_}.`
    : "Type your city or area, then add NGOs near you.";
  const q = encodeURIComponent(`food bank NGO near ${location_ || "me"}`);
  document.getElementById("mapLink").href = `https://www.google.com/maps/search/${q}`;
}

document.getElementById("locSave").addEventListener("click", () => {
  const v = document.getElementById("locInput").value.trim();
  if (!v) { showToast("Type a city or area first.", "error"); return; }
  location_ = v;
  localStorage.setItem("donationLocation", v);
  renderLocation();
  showToast("Location set to " + v + " 📍");
});

document.getElementById("locInput").addEventListener("keydown", e => {
  if (e.key === "Enter") document.getElementById("locSave").click();
});

document.getElementById("locGps").addEventListener("click", () => {
  if (!navigator.geolocation) { showToast("Your browser cannot share location.", "error"); return; }
  showToast("Finding your location...");
  navigator.geolocation.getCurrentPosition(async pos => {
    const { latitude, longitude } = pos.coords;
    let name = `${latitude.toFixed(3)}, ${longitude.toFixed(3)}`;
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
      const j = await r.json();
      const a = j.address || {};
      name = a.city || a.town || a.village || a.suburb || a.county || a.state_district || name;
    } catch (e) { /* keep coordinates */ }
    location_ = name;
    localStorage.setItem("donationLocation", name);
    renderLocation();
    showToast("Location set to " + name + " 📍");
  }, () => showToast("Location permission was denied. Type your city instead.", "error"));
});

// ---------- NGOs ----------
function renderNgos() {
  const box = document.getElementById("dnNgos");
  if (!ngos.length) {
    box.innerHTML = `<p class="text-muted mb-0">No NGOs added yet. Click <strong>+ Add</strong> and enter a real NGO, food bank or orphanage near you.</p>`;
    return;
  }
  box.innerHTML = ngos.map(n => `
    <div class="ngo">
      <div class="d-flex justify-content-between align-items-start gap-2">
        <div>
          <strong>${esc(n.name)}</strong>
          ${n.area ? `<div class="small text-muted">📍 ${esc(n.area)}</div>` : ""}
          ${n.phone ? `<div class="small text-muted">📞 ${esc(n.phone)}</div>` : ""}
          <div class="mt-1">${(n.takes || []).map(t => `<span class="ngo-tag">${esc(t)}</span>`).join("")}</div>
        </div>
        <div class="d-flex flex-column gap-1 align-items-end">
          <button class="dn-btn small" onclick="donateToNgo('${n.id}')">Donate</button>
          ${n.phone ? `<a class="dn-btn light small" href="tel:${esc(n.phone)}">Call</a>` : ""}
          <span>
            <button class="dn-btn light small" onclick="editNgo('${n.id}')">Edit</button>
            <button class="dn-btn light small" onclick="deleteNgo('${n.id}')">Delete</button>
          </span>
        </div>
      </div>
    </div>`).join("");
}

function openNgoModal(n) {
  editingNgoId = n ? n.id : null;
  document.getElementById("ngoTitle").textContent = n ? "Edit NGO" : "Add NGO";
  document.getElementById("ngoName").value = n ? n.name : "";
  document.getElementById("ngoArea").value = n ? (n.area || "") : (location_ || "");
  document.getElementById("ngoPhone").value = n ? (n.phone || "") : "";
  document.getElementById("ngoTakes").value = n ? (n.takes || []).join(", ") : "";
  document.getElementById("ngoName").classList.remove("is-invalid");
  ngoModal.show();
}

document.getElementById("addNgoBtn").addEventListener("click", () => openNgoModal(null));
function editNgo(id) { openNgoModal(ngos.find(n => n.id === id)); }
function deleteNgo(id) {
  ngos = ngos.filter(n => n.id !== id);
  saveNgos();
  renderNgos();
  showToast("NGO removed");
}

document.getElementById("ngoSave").addEventListener("click", () => {
  const name = document.getElementById("ngoName").value.trim();
  document.getElementById("ngoName").classList.toggle("is-invalid", !name);
  if (!name) return;
  const data = {
    name,
    area: document.getElementById("ngoArea").value.trim(),
    phone: document.getElementById("ngoPhone").value.trim(),
    takes: document.getElementById("ngoTakes").value.split(",").map(s => s.trim()).filter(Boolean)
  };
  if (editingNgoId) {
    const i = ngos.findIndex(n => n.id === editingNgoId);
    if (i !== -1) ngos[i] = { ...ngos[i], ...data };
  } else {
    ngos.push({ id: "n" + Date.now(), ...data });
  }
  saveNgos();
  ngoModal.hide();
  renderNgos();
  showToast("NGO saved 💚");
});

// ---------- Donations ----------
function donatable() {
  const done = donations.map(d => String(d.foodId));
  return foods.filter(f => f.days >= 0 && f.days <= 7 && !done.includes(String(f.id))).sort((a, b) => a.days - b.days);
}

function daysLabel(f) {
  if (f.days === 0) return "Expires today";
  if (f.days === 1) return "Expires tomorrow";
  return `${f.days} days left`;
}

function renderStats() {
  const picked = donations.filter(d => d.status === "Picked up");
  const stats = [
    ["Donations made", donations.length],
    ["Picked up", picked.length],
    ["Meals saved", picked.length * 2],
    ["Ready to donate", donatable().length]
  ];
  document.getElementById("dnStats").innerHTML = stats.map(s => `
    <div class="col-6 col-lg-3"><div class="card-fs dn-stat">
      <div class="num">${s[1]}</div><div class="lbl">${s[0]}</div>
    </div></div>`).join("");
}

function renderList() {
  const list = donatable();
  const box = document.getElementById("dnList");
  if (!list.length) {
    box.innerHTML = `<p class="text-muted mb-0">🌿 Nothing to donate right now. Items that expire within 7 days will appear here.</p>`;
    return;
  }
  box.innerHTML = list.map(f => `
    <div class="dn-item">
      <div class="dn-emoji">${esc(f.emoji || "🍽️")}</div>
      <div class="flex-grow-1">
        <strong>${esc(f.name)}</strong>
        <div class="small text-muted">${esc(f.quantity)} ${esc(f.unit)} · ${esc(f.category)} · ${daysLabel(f)}</div>
      </div>
      <button class="dn-btn" onclick="openDonate('${f.id}')">💚 Donate</button>
    </div>`).join("");
}

function renderHistory() {
  const box = document.getElementById("dnHistory");
  if (!donations.length) {
    box.innerHTML = `<p class="text-muted mb-0">No donations yet. Your first one will show up here.</p>`;
    return;
  }
  box.innerHTML = donations.slice().reverse().map(d => `
    <div class="dn-item">
      <div class="dn-emoji">${esc(d.emoji || "🍽️")}</div>
      <div class="flex-grow-1">
        <strong>${esc(d.name)}</strong> <span class="small text-muted">${esc(d.quantity)} ${esc(d.unit)}</span>
        <div class="small text-muted">To ${esc(d.ngo)} · ${esc(new Date(d.pickup).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))}</div>
        <div class="small text-muted">📍 ${esc(d.address)}</div>
      </div>
      <div class="text-end">
        <span class="badge text-bg-${d.status === "Picked up" ? "success" : "warning"}">${d.status}</span>
        ${d.status === "Pending" ? `<div class="mt-1"><button class="dn-btn light small" onclick="markPicked('${d.id}')">Mark picked up</button></div>` : ""}
      </div>
    </div>`).join("");
}

function fillNgoSelect(selectedId) {
  const sel = document.getElementById("dnNgo");
  const opts = ngos.map(n => `<option value="${n.id}">${esc(n.name)}${n.area ? " (" + esc(n.area) + ")" : ""}</option>`);
  opts.push(`<option value="other">Other / not listed</option>`);
  sel.innerHTML = opts.join("");
  if (selectedId) sel.value = selectedId;
}

function openDonate(id, ngoId) {
  selectedFood = foods.find(f => String(f.id) === String(id));
  if (!selectedFood) return;
  document.getElementById("donateTitle").textContent = `Donate ${selectedFood.name}`;
  fillNgoSelect(ngoId);
  document.getElementById("dnAddress").value = location_ ? location_ + ", " : "";
  document.getElementById("dnNote").value = "";
  const t = new Date(Date.now() + 3600000);
  t.setMinutes(0, 0, 0);
  const pad = n => String(n).padStart(2, "0");
  document.getElementById("dnTime").value = `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}T${pad(t.getHours())}:00`;
  document.getElementById("dnAddress").classList.remove("is-invalid");
  document.getElementById("dnTime").classList.remove("is-invalid");
  donateModal.show();
}

function donateToNgo(ngoId) {
  const list = donatable();
  if (!list.length) { showToast("You have no food ready to donate yet.", "error"); return; }
  openDonate(list[0].id, ngoId);
}

document.getElementById("dnConfirm").addEventListener("click", () => {
  const address = document.getElementById("dnAddress").value.trim();
  const time = document.getElementById("dnTime").value;
  document.getElementById("dnAddress").classList.toggle("is-invalid", !address);
  document.getElementById("dnTime").classList.toggle("is-invalid", !time);
  if (!address || !time || !selectedFood) return;

  const ngo = ngos.find(n => n.id === document.getElementById("dnNgo").value);
  const record = {
    id: "d" + Date.now(),
    foodId: String(selectedFood.id),
    name: selectedFood.name,
    emoji: selectedFood.emoji,
    quantity: selectedFood.quantity,
    unit: selectedFood.unit,
    ngo: ngo ? ngo.name : "Other NGO",
    address,
    pickup: time,
    note: document.getElementById("dnNote").value.trim(),
    status: "Pending"
  };

  if (DEMO_MODE) {
    donations.push(record);
    saveDonations();
    const hidden = storeRead("demoConsumed", []);
    hidden.push(String(selectedFood.id));
    localStorage.setItem("demoConsumed", JSON.stringify(hidden));
  } else {
    apiPost("/donations", record);
    donations.push(record);
  }

  donateModal.hide();
  showToast("Donation scheduled 💚");
  renderAll();
});

function markPicked(id) {
  const d = donations.find(x => x.id === id);
  if (!d) return;
  d.status = "Picked up";
  saveDonations();
  showToast("Marked as picked up 🌱");
  renderAll();
}

function renderAll() {
  renderLocation();
  renderStats();
  renderList();
  renderHistory();
  renderNgos();
  if (window.lucide) lucide.createIcons();
}

(async function init() {
  loadAll();
  try {
    foods = await loadAllFoods();
  } catch (err) {
    document.getElementById("dnList").innerHTML =
      `<div class="alert alert-danger">Could not load foods: ${esc(err.message)}</div>`;
    console.error(err);
  }
  renderAll();
})();
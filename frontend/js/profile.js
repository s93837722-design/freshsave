renderLayout("profile");

const $ = id => document.getElementById(id);
const user = storeRead("demoUser", null) || { name: "Guest" };
const prefs = storeRead("fsPrefs", {});
const COLORS = ["#2e9d5f", "#e8892b", "#3b82f6", "#8b5cf6", "#e0457b", "#0f766e"];
let avatarColor = prefs.avatarColor || COLORS[0];

const THOUGHTS = [
  "Every meal you finish is a small win for the planet.",
  "Wasting less food starts with one good habit today.",
  "A full fridge is great. A fully used fridge is better.",
  "Sharing a meal turns extra food into a kind act.",
  "Small choices in your kitchen add up to a big change.",
  "Food saved today is a meal on someone's plate tomorrow.",
  "Respect the food, and it will respect your wallet.",
  "Plan today, eat well tomorrow, waste nothing.",
  "Kindness tastes best when it is shared.",
  "The greenest meal is the one that does not get thrown away."
];

const TIPS = [
  "💡 Store tomatoes and bananas apart from other fruit. They ripen the others faster.",
  "💡 Freeze bread, cooked rice and chopped herbs before they spoil.",
  "💡 Put newer items at the back of the fridge and older ones at the front.",
  "💡 Check Consume First each morning to plan the day's meals.",
  "💡 Donate food a day or two before it expires, while it is still safe."
];

let thoughtIndex = new Date().getDate() % THOUGHTS.length;

function showThought() { $("quoteText").textContent = THOUGHTS[thoughtIndex]; }
$("quoteBtn").addEventListener("click", () => {
  thoughtIndex = (thoughtIndex + 1) % THOUGHTS.length;
  showThought();
});

function paintAvatar() {
  $("pfAvatar").style.background = avatarColor;
  $("pfAvatar").textContent = String(user.name || "U").charAt(0).toUpperCase();
}

function renderSwatches() {
  $("swatches").innerHTML = COLORS.map(c =>
    `<div class="sw ${c === avatarColor ? "sel" : ""}" style="background:${c}" data-c="${c}"></div>`).join("");
  $("swatches").querySelectorAll(".sw").forEach(el => el.addEventListener("click", () => {
    avatarColor = el.dataset.c;
    paintAvatar();
    renderSwatches();
  }));
}

function renderTiles(foods) {
  const consumed = storeRead("demoConsumed", []).map(String);
  const donations = storeRead("demoDonations", []);
  const picked = donations.filter(d => d.status === "Picked up").length;
  const stock = foods.filter(f => !consumed.includes(String(f.id)));
  const soon = stock.filter(f => f.days >= 0 && f.days <= 3).length;

  const tiles = [
    ["📦", stock.length, "Items in stock"],
    ["⏰", soon, "Expiring in 3 days"],
    ["💚", donations.length, "Donations made"],
    ["🍽️", picked * 2, "Meals shared (estimate)"]
  ];
  $("pfTiles").innerHTML = tiles.map(t => `
    <div class="col-6 col-lg-3"><div class="card-fs tile">
      <div class="ico">${t[0]}</div><div class="num">${t[1]}</div><div class="lbl">${t[2]}</div>
    </div></div>`).join("");
}

function fill() {
  const city = localStorage.getItem("donationLocation") || "";
  $("pName").value = user.name === "Guest" ? "" : (user.name || "");
  $("pEmail").value = user.email || "";
  $("pPhone").value = user.phone || "";
  $("pCity").value = city;
  $("pDays").value = String(prefs.alertDays || 3);
  $("pfName").textContent = user.name || "User";
  $("pfEmail").textContent = user.email ? "✉️ " + user.email : "";
  $("pfPhone").textContent = user.phone ? "📞 " + user.phone : "";
  $("pfCity").textContent = city ? "📍 " + city : "";
  $("pfTip").textContent = TIPS[new Date().getDate() % TIPS.length];
  paintAvatar();
  renderSwatches();
  showThought();
}

$("pSave").addEventListener("click", () => {
  const name = $("pName").value.trim();
  $("pName").classList.toggle("is-invalid", !name);
  if (!name) { showToast("Please enter your name.", "error"); return; }

  const updated = { ...user, name, email: $("pEmail").value.trim(), phone: $("pPhone").value.trim() };
  localStorage.setItem("demoUser", JSON.stringify(updated));

  const city = $("pCity").value.trim();
  if (city) localStorage.setItem("donationLocation", city);

  localStorage.setItem("fsPrefs", JSON.stringify({ ...prefs, alertDays: Number($("pDays").value), avatarColor }));

  showToast("Profile saved 🌱");
  setTimeout(() => window.location.reload(), 800);
});

$("pReset").addEventListener("click", () => {
  if (!confirm("Delete all demo foods, donations and settings in this browser?")) return;
  ["demoFoods", "demoEdits", "demoConsumed", "demoDonations", "demoNgos", "demoReadNotifs", "fsPrefs", "donationLocation"]
    .forEach(k => localStorage.removeItem(k));
  showToast("Demo data reset");
  setTimeout(() => window.location.reload(), 800);
});

$("pLogout").addEventListener("click", () => {
  localStorage.removeItem("demoUser");
  window.location.href = "login.html";
});

(async function init() {
  fill();
  let foods = [];
  try { foods = await loadAllFoods(); } catch (e) { console.error(e); }
  renderTiles(foods);
})();
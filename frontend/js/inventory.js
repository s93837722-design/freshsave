renderLayout("inventory");

const PAGE_SIZE = 10;
let foods = [];
let currentPage = 1;
let pendingAction = null;

const USE_REAL = typeof FOODS_REAL !== "undefined" && FOODS_REAL;

function daysFromToday(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

const DEMO_FOODS = [
  { id: 1, name: "Milk", emoji: "🥛", category: "Dairy", quantity: 1, unit: "L", purchase_date: daysFromToday(-4), expiry_date: daysFromToday(2), price: 60 },
  { id: 2, name: "Lettuce", emoji: "🥬", category: "Vegetables", quantity: 1, unit: "pcs", purchase_date: daysFromToday(-3), expiry_date: daysFromToday(3), price: 40 },
  { id: 3, name: "Bread", emoji: "🍞", category: "Bakery", quantity: 1, unit: "pack", purchase_date: daysFromToday(-2), expiry_date: daysFromToday(4), price: 45 },
  { id: 4, name: "Yogurt", emoji: "🥣", category: "Dairy", quantity: 500, unit: "g", purchase_date: daysFromToday(-5), expiry_date: daysFromToday(5), price: 55 },
  { id: 5, name: "Tomatoes", emoji: "🍅", category: "Vegetables", quantity: 1, unit: "kg", purchase_date: daysFromToday(-6), expiry_date: daysFromToday(1), price: 50 },
  { id: 6, name: "Rice", emoji: "🍚", category: "Grains", quantity: 5, unit: "kg", purchase_date: daysFromToday(-30), expiry_date: daysFromToday(150), price: 400 },
  { id: 7, name: "Apples", emoji: "🍎", category: "Fruits", quantity: 6, unit: "pcs", purchase_date: daysFromToday(-8), expiry_date: daysFromToday(9), price: 180 },
  { id: 8, name: "Chicken", emoji: "🍗", category: "Meat", quantity: 500, unit: "g", purchase_date: daysFromToday(-5), expiry_date: daysFromToday(-1), price: 220 },
  { id: 9, name: "Frozen Peas", emoji: "🫛", category: "Frozen food", quantity: 1, unit: "pack", purchase_date: daysFromToday(-20), expiry_date: daysFromToday(60), price: 90 }
];

function daysLeft(expiry) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const exp = new Date(expiry + "T00:00:00"); exp.setHours(0, 0, 0, 0);
  return Math.round((exp - today) / 86400000);
}

function readStore(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch (err) {
    return fallback;
  }
}

// Ids and names of foods that are no longer in the kitchen
function getGoneInfo() {
  const consumed = readStore("demoConsumed", []);
  const donations = readStore("demoDonations", []);
  const ids = (Array.isArray(consumed) ? consumed : []).map(String);
  const names = [];
  (Array.isArray(donations) ? donations : [])
    .filter(d => d && d.status !== "Cancelled")
    .forEach(d => {
      const id = d.foodId ?? d.food_id ?? d.itemId ?? d.sourceId;
      if (id !== undefined && id !== null) {
        ids.push(String(id));
      } else {
        const name = d.name ?? d.foodName ?? d.food_name ?? d.food;
        if (name) names.push(String(name).trim().toLowerCase());
      }
    });
  return { ids, names };
}

async function loadFoods() {
  try {
    if (USE_REAL) {
      // Real mode: her backend
      const batches = await realFetch("/batches");
      foods = (Array.isArray(batches) ? batches : []).map(batchToFood);
    } else if (DEMO_MODE) {
      const added = readStore("demoFoods", []);
      const edits = readStore("demoEdits", {});
      foods = DEMO_FOODS.concat(Array.isArray(added) ? added : [])
        .map(f => ({ ...f, ...(edits[f.id] || {}) }));
    } else {
      const data = await apiGet("/foods");
      if (!data) return;
      foods = data.foods || data;
    }

    // Accept items saved with older field names
    foods = foods.map(f => ({
      ...f,
      purchase_date: f.purchase_date || f.purchaseDate || daysFromToday(0),
      expiry_date: f.expiry_date || f.expiryDate,
      category: f.category || "Other",
      unit: f.unit || "pcs",
      quantity: f.quantity ?? 1
    })).filter(f => f && f.name && f.expiry_date);

    // Hide consumed, wasted, deleted and donated items (demo mode only)
    if (DEMO_MODE && !USE_REAL) {
      const gone = getGoneInfo();
      foods = foods.filter(f =>
        !gone.ids.includes(String(f.id)) &&
        !gone.names.includes(String(f.name).trim().toLowerCase())
      );
    }

    foods.forEach(f => { f.days = daysLeft(f.expiry_date); f.status = getStatus(f.days); });
    render();
  } catch (err) {
    document.getElementById("emptyBox").innerHTML =
      `<div class="alert alert-danger">Could not load inventory: ${err.message}</div>`;
    console.error(err);
  }
}

function getVisibleFoods() {
  const q = document.getElementById("searchInput").value.trim().toLowerCase();
  const cat = document.getElementById("categoryFilter").value;
  const st = document.getElementById("statusFilter").value;
  const sort = document.getElementById("sortSelect").value;

  const list = foods.filter(f =>
    f.name.toLowerCase().includes(q) &&
    (!cat || f.category === cat) &&
    (!st || f.status.label === st)
  );

  list.sort((a, b) => {
    if (sort === "name") return a.name.localeCompare(b.name);
    if (sort === "purchase") return new Date(b.purchase_date) - new Date(a.purchase_date);
    if (sort === "price") return (b.price || 0) - (a.price || 0);
    return a.days - b.days;
  });
  return list;
}

function render() {
  renderSummary();
  renderTable();
  lucide.createIcons();
}

function renderSummary() {
  const count = label => foods.filter(f => f.status.label === label).length;
  const cards = [
    { label: "Total items", value: foods.length, icon: "package", color: "green" },
    { label: "Expiring soon", value: count("Expiring Soon") + count("Urgent"), icon: "clock", color: "orange" },
    { label: "Expired", value: count("Expired"), icon: "alert-triangle", color: "red" },
    { label: "Fresh", value: count("Fresh"), icon: "check-circle", color: "blue" }
  ];
  document.getElementById("invSummary").innerHTML = cards.map(c => `
    <div class="col-6 col-lg-3">
      <div class="card-fs hoverable">
        <div class="stat-icon ${c.color} mb-2"><i data-lucide="${c.icon}"></i></div>
        <div class="stat-number">${c.value}</div>
        <div class="stat-label">${c.label}</div>
      </div>
    </div>`).join("");
}

function foodThumb(f) {
  if (f.image_url) return `<img src="${f.image_url}" alt="${f.name}">`;
  // chocolate names that contain "milk"
  if (/dairy\s*milk|chocolate/i.test(f.name)) return "🍫";
  const found = typeof detectFood === "function" ? detectFood(f.name) : null;
  return (found && found.emoji) || f.emoji || "🍽️";
}

function renderTable() {
  const list = getVisibleFoods();
  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  if (currentPage > totalPages) currentPage = totalPages;
  const pageItems = list.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const body = document.getElementById("inventoryBody");
  const empty = document.getElementById("emptyBox");

  if (list.length === 0) {
    body.innerHTML = "";
    empty.innerHTML = `<div class="empty-state">🧺 No food items match your search.</div>`;
  } else {
    empty.innerHTML = "";
    body.innerHTML = pageItems.map(f => `
      <tr>
        <td>
          <div class="d-flex align-items-center gap-2">
            <div class="food-img">${foodThumb(f)}</div>
            <strong>${f.name}</strong>
          </div>
        </td>
        <td>${f.category}</td>
        <td>${f.quantity} ${f.unit}</td>
        <td>${formatDate(f.purchase_date)}</td>
        <td>${formatDate(f.expiry_date)}</td>
        <td>${f.days < 0 ? "Expired" : f.days + " d"}</td>
        <td><span class="badge-fs ${f.status.cls}">${f.status.label}</span></td>
        <td class="text-end text-nowrap">
          <a class="action-btn" href="edit-food.html?id=${f.id}" title="View / Edit"><i data-lucide="eye"></i></a>
          <a class="action-btn" href="edit-food.html?id=${f.id}" title="Edit"><i data-lucide="pencil"></i></a>
          <button class="action-btn" title="Mark consumed" onclick="askConfirm(${f.id}, 'consume')"><i data-lucide="check"></i></button>
          <button class="action-btn" title="Mark wasted" onclick="askConfirm(${f.id}, 'waste')"><i data-lucide="trash-2"></i></button>
          <button class="action-btn danger" title="Delete" onclick="askConfirm(${f.id}, 'delete')"><i data-lucide="x"></i></button>
        </td>
      </tr>`).join("");
  }

  document.getElementById("pageInfo").textContent =
    list.length ? `Showing ${(currentPage - 1) * PAGE_SIZE + 1}-${Math.min(currentPage * PAGE_SIZE, list.length)} of ${list.length}` : "";

  let buttons = `<button class="page-btn" ${currentPage === 1 ? "disabled" : ""} onclick="goToPage(${currentPage - 1})">‹</button>`;
  for (let p = 1; p <= totalPages; p++) {
    buttons += `<button class="page-btn ${p === currentPage ? "active" : ""}" onclick="goToPage(${p})">${p}</button>`;
  }
  buttons += `<button class="page-btn" ${currentPage === totalPages ? "disabled" : ""} onclick="goToPage(${currentPage + 1})">›</button>`;
  document.getElementById("pagination").innerHTML = buttons;
}

function goToPage(p) { currentPage = p; renderTable(); lucide.createIcons(); }

const ACTIONS = {
  consume: { title: "Mark as consumed?", text: "This item will be removed from your inventory and counted as eaten.", api: id => apiPost(`/foods/${id}/consume`), toast: "Marked as consumed 🌱" },
  waste: { title: "Mark as wasted?", text: "This will be recorded in your waste analytics.", api: id => apiPost(`/foods/${id}/waste`), toast: "Marked as wasted" },
  delete: { title: "Delete this item?", text: "This cannot be undone.", api: id => apiRequest(`/foods/${id}`, { method: "DELETE" }), toast: "Item deleted" }
};

function askConfirm(id, type) {
  const a = ACTIONS[type];
  document.getElementById("confirmTitle").textContent = a.title;
  document.getElementById("confirmText").textContent = a.text;
  pendingAction = async () => {
    if (USE_REAL) {
      // Real mode: consume = SOLD, waste = EXPIRED, delete = remove
      try {
        if (type === "consume") await setRealFoodStatus(id, "SOLD");
        else if (type === "waste") await setRealFoodStatus(id, "EXPIRED");
        else await deleteRealFood(id);
      } catch (err) {
        showToast(err.message || "Action failed", "error");
        return;
      }
    } else if (!DEMO_MODE) {
      const result = await a.api(id);
      if (!result) return;
    } else {
      // Remember that this item is gone so every page hides it
      const gone = readStore("demoConsumed", []);
      const list = Array.isArray(gone) ? gone : [];
      if (!list.map(String).includes(String(id))) list.push(id);
      localStorage.setItem("demoConsumed", JSON.stringify(list));
    }
    foods = foods.filter(f => f.id !== id);
    render();
    showToast(a.toast);
  };
  bootstrap.Modal.getOrCreateInstance(document.getElementById("confirmModal")).show();
}

document.getElementById("confirmYes").addEventListener("click", async () => {
  bootstrap.Modal.getInstance(document.getElementById("confirmModal")).hide();
  if (pendingAction) await pendingAction();
  pendingAction = null;
});

["searchInput", "categoryFilter", "statusFilter", "sortSelect"].forEach(id => {
  document.getElementById(id).addEventListener("input", () => { currentPage = 1; renderTable(); lucide.createIcons(); });
});

// load the icon detector first (if the page hasn't), then show the list
if (typeof detectFood === "function") {
  loadFoods();
} else {
  const script = document.createElement("script");
  script.src = "js/food-ai.js";
  script.onload = loadFoods;
  script.onerror = loadFoods;
  document.body.appendChild(script);
}
// ---------- Food icons (this replaces the earlier foodThumb) ----------
function foodThumb(f) {
  if (f.image_url) return `<img src="${f.image_url}" alt="${f.name}">`;

  // order matters: longer or more specific names come first
  const icons = [
    ["🍫", "dairy ?milk|chocolate|kitkat"], ["🍨", "ice ?cream|kulfi"],
    ["🥜", "peanut|groundnut|almond|cashew|nut"], ["🥛", "butter ?milk|lassi"],
    ["🍞", "bread|pav"], ["🍪", "biscuit|cookie"], ["🍰", "cake|pastry"],
    ["🥛", "milk"], ["🥣", "curd|yogh?urt|dahi"], ["🧀", "paneer|cheese"],
    ["🧈", "butter|ghee"], ["🥚", "egg"], ["🍗", "chicken"], ["🥩", "mutton|meat"],
    ["🐟", "fish"], ["🦐", "prawn|shrimp"],
    ["🍚", "rice"], ["🌾", "wheat|atta|flour|ragi|dal"], ["🍜", "noodles|maggi"],
    ["🍝", "pasta"], ["🫓", "roti|chapati|paratha"],
    ["🍓", "strawberry|strawberries|strawbery"], ["🍍", "pineapple"], ["🍎", "apple"],
    ["🍌", "banana"], ["🥭", "mango|mangoes"], ["🍇", "grape"], ["🍊", "orange"],
    ["🍋", "lemon|lime"], ["🍉", "watermelon"], ["🍒", "cherry|cherries"],
    ["🥥", "coconut"], ["🥝", "kiwi"], ["🍐", "pear"], ["🍑", "peach"],
    ["🍅", "tomato"], ["🥔", "potato"], ["🧅", "onion"], ["🧄", "garlic"],
    ["🥕", "carrot"], ["🌽", "corn"], ["🥒", "cucumber"], ["🍆", "brinjal|eggplant"],
    ["🌶️", "chilli|chillies|chili"], ["🫑", "capsicum"], ["🥦", "broccoli|cauliflower|gobi"],
    ["🥬", "spinach|palak|lettuce|cabbage|coriander|methi"], ["🍄", "mushroom"],
    ["🫛", "peas|pea"], ["🫘", "beans|bean|rajma|chana"],
    ["🧃", "juice"], ["🍵", "tea"], ["☕", "coffee"], ["🍯", "honey|jam"]
  ];

  const match = icons.find(([, words]) =>
    new RegExp(`\\b(${words})(s|es)?\\b`, "i").test(f.name));
  if (match) return match[0];

  const found = typeof detectFood === "function" ? detectFood(f.name) : null;
  return (found && found.emoji) || f.emoji || "🍽️";
}
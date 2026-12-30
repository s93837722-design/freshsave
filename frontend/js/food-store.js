function isoFromToday(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const STORE_DEMO_FOODS = [
  { id: 1, name: "Milk", emoji: "🥛", category: "Dairy", quantity: 1, unit: "L", purchase_date: isoFromToday(-4), expiry_date: isoFromToday(2), price: 60 },
  { id: 2, name: "Lettuce", emoji: "🥬", category: "Vegetables", quantity: 1, unit: "pcs", purchase_date: isoFromToday(-3), expiry_date: isoFromToday(3), price: 40 },
  { id: 3, name: "Bread", emoji: "🍞", category: "Bakery", quantity: 1, unit: "pack", purchase_date: isoFromToday(-2), expiry_date: isoFromToday(4), price: 45 },
  { id: 4, name: "Yogurt", emoji: "🥣", category: "Dairy", quantity: 500, unit: "g", purchase_date: isoFromToday(-5), expiry_date: isoFromToday(5), price: 55 },
  { id: 5, name: "Tomatoes", emoji: "🍅", category: "Vegetables", quantity: 1, unit: "kg", purchase_date: isoFromToday(-6), expiry_date: isoFromToday(1), price: 50 },
  { id: 6, name: "Rice", emoji: "🍚", category: "Grains", quantity: 5, unit: "kg", purchase_date: isoFromToday(-30), expiry_date: isoFromToday(150), price: 400 },
  { id: 7, name: "Apples", emoji: "🍎", category: "Fruits", quantity: 6, unit: "pcs", purchase_date: isoFromToday(-8), expiry_date: isoFromToday(9), price: 180 },
  { id: 8, name: "Chicken", emoji: "🍗", category: "Meat", quantity: 500, unit: "g", purchase_date: isoFromToday(-5), expiry_date: isoFromToday(-1), price: 220 },
  { id: 9, name: "Frozen Peas", emoji: "🫛", category: "Frozen food", quantity: 1, unit: "pack", purchase_date: isoFromToday(-20), expiry_date: isoFromToday(60), price: 90 }
];

const CATEGORY_EMOJI = {
  Dairy: "🥛", Vegetables: "🥬", Bakery: "🍞", Grains: "🍚", Fruits: "🍎",
  Meat: "🍗", "Frozen food": "🫛", Beverages: "🥤", Snacks: "🍿"
};

function storeRead(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return v ?? fallback;
  } catch (e) {
    return fallback;
  }
}

function storeDaysLeft(expiry) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const exp = new Date(expiry + "T00:00:00");
  return Math.round((exp - today) / 86400000);
}

// ---------- Real backend helpers ----------

// Sends the token with every request. Goes to login on 401.
async function realFetch(path, options = {}) {
  const token = localStorage.getItem("fsToken");
  const res = await fetch(API_BASE_URL + path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
      ...(options.headers || {})
    }
  });
  if (res.status === 401) {
    localStorage.removeItem("fsToken");
    localStorage.removeItem("demoUser");
    window.location.replace("login.html");
    throw new Error("Please log in again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = typeof data.error === "string" ? data.error : "Request failed (" + res.status + ")";
    throw new Error(msg);
  }
  return data;
}
const NAME_EMOJI = {
  milk: "🥛", paneer: "🧀", cheese: "🧀", curd: "🥣", yogurt: "🥣", butter: "🧈",
  tomato: "🍅", tomatoes: "🍅", potato: "🥔", potatoes: "🥔", onion: "🧅",
  carrot: "🥕", lettuce: "🥬", spinach: "🥬", cabbage: "🥬", corn: "🌽",
  apple: "🍎", apples: "🍎", banana: "🍌", mango: "🥭", orange: "🍊", grapes: "🍇",
  bread: "🍞", egg: "🥚", eggs: "🥚", chicken: "🍗", fish: "🐟", rice: "🍚",
  chocolate: "🍫", dairymilk: "🍫", biscuit: "🍪", juice: "🧃", peas: "🫛"
};

function nameEmoji(name) {
  const n = String(name || "").toLowerCase();
  for (const key in NAME_EMOJI) {
    if (n.includes(key)) return NAME_EMOJI[key];
  }
  return "";
}

// Her batch -> the food shape your pages already use
function batchToFood(b) {
  const p = b.product || {};
  const category = p.category || "Other";
  return {
    id: b.id,
    name: p.name || "Unknown",
    barcode: b.barcode || p.barcode,
        emoji: nameEmoji(p.name) || CATEGORY_EMOJI[category] || "🍽️",
    category,
    quantity: b.quantity,
    unit: "pcs",
    purchase_date: (b.createdAt || "").slice(0, 10) || isoFromToday(0),
    expiry_date: String(b.expiryDate || "").slice(0, 10),
    price: b.price ?? 0,
    status: b.status
  };
}

function makeBarcode(name) {
  const code = String(name).toUpperCase().replace(/[^A-Z0-9]/g, "");
  return "MANUAL-" + (code || "ITEM");
}

// Add Food: create the product if needed, then the batch
async function createRealFood({ name, barcode, category, quantity, expiry_date, price }) {
  const code = barcode || makeBarcode(name);
  try {
    await realFetch("/products/" + encodeURIComponent(code));
  } catch (e) {
    await realFetch("/products", {
      method: "POST",
      body: JSON.stringify({ barcode: code, name, category: category || undefined })
    });
  }
  const body = {
    barcode: code,
    quantity: Math.max(1, Math.round(Number(quantity) || 1)),
    expiryDate: expiry_date
  };
  if (Number(price) > 0) body.price = Number(price);
  return realFetch("/batches", { method: "POST", body: JSON.stringify(body) });
}

// Edit: quantity and price only (her update route)
function updateRealFood(id, changes) {
  const body = {};
  if (changes.quantity !== undefined) body.quantity = Math.max(0, Math.round(Number(changes.quantity)));
  if (Number(changes.price) > 0) body.price = Number(changes.price);
  return realFetch("/batches/" + id, { method: "PATCH", body: JSON.stringify(body) });
}

// Consume -> SOLD, Waste -> EXPIRED, Donate -> DONATED
function setRealFoodStatus(id, status) {
  return realFetch("/batches/" + id, { method: "PATCH", body: JSON.stringify({ status }) });
}

function deleteRealFood(id) {
  return realFetch("/batches/" + id, { method: "DELETE" });
}

// ---------- Main loader ----------

async function loadAllFoods() {
  let foods = [];
  if (typeof FOODS_REAL !== "undefined" && FOODS_REAL) {
    const batches = await realFetch("/batches");
    foods = (Array.isArray(batches) ? batches : []).map(batchToFood);
  } else if (DEMO_MODE) {
    const added = storeRead("demoFoods", []);
    const edits = storeRead("demoEdits", {});
    foods = STORE_DEMO_FOODS.concat(Array.isArray(added) ? added : [])
      .map(f => ({ ...f, ...(edits[f.id] || {}) }));
  } else {
    const data = await apiGet("/foods");
    foods = data ? (data.foods || data) : [];
  }
  foods = foods.map(f => ({
    ...f,
    expiry_date: f.expiry_date || f.expiryDate,
    purchase_date: f.purchase_date || f.purchaseDate || isoFromToday(0),
    category: f.category || "Other",
    unit: f.unit || "pcs",
    quantity: f.quantity ?? 1
  })).filter(f => f && f.name && f.expiry_date);
  foods.forEach(f => { f.days = storeDaysLeft(f.expiry_date); });
  return foods;
}
// ---------- Correct food icons on every page ----------
(function () {
  // order matters: more specific names come first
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

  const originalBatchToFood = batchToFood;
  batchToFood = function (...args) {
    const food = originalBatchToFood(...args);
    const match = icons.find(([, words]) =>
      new RegExp(`\\b(${words})(s|es)?\\b`, "i").test(food.name));
    if (match) food.emoji = match[0];
    return food;
  };
})();
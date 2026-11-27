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

async function loadAllFoods() {
  let foods = [];
  if (DEMO_MODE) {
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
renderLayout("inventory");

const form = document.getElementById("foodForm");
const saveBtn = document.getElementById("saveBtn");
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const field = id => document.getElementById(id);

// The id comes from the address: edit-food.html?id=5
const foodId = new URLSearchParams(window.location.search).get("id");

let currentFood = null;      // the item being edited
let newImageData = "";       // resized new photo (demo mode)

// Same demo foods as inventory.js (used only if the id is a built-in demo item)
function daysFromToday(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().split("T")[0];
}
const BASE_DEMO_FOODS = [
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

// Shrinks the photo so it fits in localStorage
function resizeImage(file, maxSize = 200) {
  return new Promise(resolve => {
    if (!file) return resolve("");
    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.onerror = () => resolve("");
      img.src = e.target.result;
    };
    reader.onerror = () => resolve("");
    reader.readAsDataURL(file);
  });
}

// ---------- Load the item ----------
async function loadFood() {
  if (!foodId) { showToast("No food selected.", "error"); return; }

  if (DEMO_MODE) {
    const added = JSON.parse(localStorage.getItem("demoFoods") || "[]");
    const edits = JSON.parse(localStorage.getItem("demoEdits") || "{}");
    const all = BASE_DEMO_FOODS.concat(added);
    const base = all.find(f => String(f.id) === String(foodId));
    currentFood = base ? { ...base, ...(edits[foodId] || {}) } : null;
  } else {
    const data = await apiGet(`/foods/${foodId}`);
    currentFood = data ? (data.food || data) : null;
  }

  if (!currentFood) {
    showToast("Food item not found.", "error");
    return;
  }
  fillForm(currentFood);
}

function fillForm(f) {
  field("name").value = f.name || "";
  field("category").value = f.category || "";
  field("quantity").value = f.quantity;
  field("unit").value = f.unit || "";
  field("purchaseDate").value = f.purchase_date || "";
  field("expiryDate").value = f.expiry_date || "";
  field("storage").value = f.storage || f.storage_location || "";
  field("price").value = f.price ?? 0;
  field("notes").value = f.notes || "";
  const box = field("imagePreview");
  if (f.image_url) box.innerHTML = `<img src="${f.image_url}" alt="Current image">`;
  else box.innerHTML = `<span style="font-size:3rem">${f.emoji || "🍽️"}</span>`;
}

// ---------- Image preview ----------
field("image").addEventListener("change", async () => {
  const file = field("image").files[0];
  if (!file) return;
  const okType = ["image/png", "image/jpeg", "image/webp"].includes(file.type);
  if (!okType || file.size > MAX_IMAGE_BYTES) {
    field("image").classList.add("is-invalid");
    field("image").value = "";
    return;
  }
  field("image").classList.remove("is-invalid");
  newImageData = await resizeImage(file);
  field("imagePreview").innerHTML = `<img src="${newImageData}" alt="New image">`;
});

// ---------- Validation ----------
function setInvalid(id, isBad) {
  field(id).classList.toggle("is-invalid", isBad);
  return !isBad;
}

function validateForm() {
  let ok = true;
  ok = setInvalid("name", field("name").value.trim() === "") && ok;
  ok = setInvalid("category", field("category").value === "") && ok;
  const qty = parseFloat(field("quantity").value);
  ok = setInvalid("quantity", isNaN(qty) || qty <= 0) && ok;
  ok = setInvalid("unit", field("unit").value === "") && ok;
  ok = setInvalid("storage", field("storage").value === "") && ok;
  ok = setInvalid("purchaseDate", field("purchaseDate").value === "") && ok;

  const purchase = field("purchaseDate").value;
  const expiry = field("expiryDate").value;
  if (expiry === "") {
    field("expiryError").textContent = "Choose the expiry date.";
    ok = setInvalid("expiryDate", true) && ok;
  } else if (purchase && expiry < purchase) {
    field("expiryError").textContent = "Expiry date cannot be before the purchase date.";
    ok = setInvalid("expiryDate", true) && ok;
  } else {
    setInvalid("expiryDate", false);
  }

  const price = field("price").value;
  ok = setInvalid("price", price !== "" && parseFloat(price) < 0) && ok;
  return ok;
}

form.querySelectorAll("input, select, textarea").forEach(el => {
  el.addEventListener("input", () => el.classList.remove("is-invalid"));
});

// ---------- Save ----------
async function putFood(formData) {
  try {
    const res = await fetch(`${API_BASE_URL}/foods/${foodId}`, {
      method: "PUT",
      credentials: "include",
      body: formData
    });
    if (res.status === 401) { window.location.href = "login.html"; return null; }
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Could not update the food item.");
    return data;
  } catch (err) {
    const box = field("formError");
    box.textContent = err.message || "Network error. Is the server running?";
    box.classList.remove("d-none");
    return null;
  }
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  field("formError").classList.add("d-none");

  if (!currentFood) { showToast("Nothing to save.", "error"); return; }
  if (!validateForm()) { showToast("Please fix the highlighted fields.", "error"); return; }

  saveBtn.disabled = true;
  saveBtn.textContent = "Saving...";

  const updated = {
    name: field("name").value.trim(),
    category: field("category").value,
    quantity: parseFloat(field("quantity").value),
    unit: field("unit").value,
    purchase_date: field("purchaseDate").value,
    expiry_date: field("expiryDate").value,
    storage: field("storage").value,
    price: parseFloat(field("price").value) || 0,
    notes: field("notes").value.trim()
  };
  if (newImageData) updated.image_url = newImageData;

  let saved = true;
  if (DEMO_MODE) {
    // Items you added yourself are updated in place; built-in ones are stored as "edits"
    const added = JSON.parse(localStorage.getItem("demoFoods") || "[]");
    const index = added.findIndex(f => String(f.id) === String(foodId));
    try {
      if (index !== -1) {
        added[index] = { ...added[index], ...updated };
        localStorage.setItem("demoFoods", JSON.stringify(added));
      } else {
        const edits = JSON.parse(localStorage.getItem("demoEdits") || "{}");
        edits[foodId] = { ...(edits[foodId] || {}), ...updated };
        localStorage.setItem("demoEdits", JSON.stringify(edits));
      }
    } catch (err) {
      showToast("Browser storage is full. Delete some test items.", "error");
      saved = false;
    }
  } else {
    const formData = new FormData();
    formData.append("name", updated.name);
    formData.append("category", updated.category);
    formData.append("quantity", updated.quantity);
    formData.append("unit", updated.unit);
    formData.append("purchase_date", updated.purchase_date);
    formData.append("expiry_date", updated.expiry_date);
    formData.append("storage_location", updated.storage);
    formData.append("price", updated.price);
    formData.append("notes", updated.notes);
    if (field("image").files[0]) formData.append("image", field("image").files[0]);
    saved = await putFood(formData);
  }

  if (saved) {
    showToast("Changes saved! 🌱");
    setTimeout(() => { window.location.href = "inventory.html"; }, 1200);
  } else {
    saveBtn.disabled = false;
    saveBtn.textContent = "Save Changes";
  }
});

loadFood();
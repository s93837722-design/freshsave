renderLayout("add-food");

const form = document.getElementById("foodForm");
const saveBtn = document.getElementById("saveBtn");
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const field = id => document.getElementById(id);

let detected = null;
let newImageData = "";
let timer;
const touched = { category: false, storage: false, unit: false, expiry: false, quantity: false };

field("purchaseDate").value = toLocalISO(new Date());

// ---------- Smart detection ----------
function applyDetection() {
  detected = detectFood(field("name").value);
  const box = field("detectBox");

  if (!detected) {
    box.innerHTML = field("name").value.trim().length >= 2
      ? `<span class="text-muted">🤔 Couldn't recognise this food. Please choose the category, storage and expiry date.</span>`
      : "";
    return;
  }

  if (!touched.category) field("category").value = detected.category;
  if (!touched.storage) field("storage").value = detected.storage;
  if (!touched.unit) field("unit").value = detected.unit;
  if (!touched.quantity) field("quantity").value = detected.qty;
  if (!touched.expiry) updateExpiry();

  if (!field("image").files[0]) {
    field("imagePreview").innerHTML = `<span style="font-size:3rem">${detected.emoji}</span>`;
  }

  box.innerHTML = `<span class="text-success">✨ Detected: ${detected.emoji} <strong>${detected.category}</strong>
    · store in <strong>${detected.storage}</strong> · usually lasts ~<strong>${detected.shelf} days</strong></span>`;
}

function updateExpiry() {
  if (!detected || !field("purchaseDate").value) return;
  field("expiryDate").value = addDaysTo(field("purchaseDate").value, detected.shelf);
}

field("name").addEventListener("input", () => {
  clearTimeout(timer);
  timer = setTimeout(applyDetection, 250);
});
field("purchaseDate").addEventListener("change", () => { if (!touched.expiry) updateExpiry(); });
field("category").addEventListener("change", () => { touched.category = true; });
field("storage").addEventListener("change", () => { touched.storage = true; });
field("unit").addEventListener("change", () => { touched.unit = true; });
field("quantity").addEventListener("input", () => { touched.quantity = true; });
field("expiryDate").addEventListener("change", () => { touched.expiry = true; });

// ---------- Image ----------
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
  field("imagePreview").innerHTML = `<img src="${newImageData}" alt="Food photo">`;
});

// ---------- Validation ----------
function setInvalid(id, bad) {
  field(id).classList.toggle("is-invalid", bad);
  return !bad;
}

function validateForm() {
  let ok = true;
  ok = setInvalid("name", field("name").value.trim() === "") && ok;
  ok = setInvalid("category", field("category").value === "") && ok;
  ok = setInvalid("storage", field("storage").value === "") && ok;
  const qty = parseFloat(field("quantity").value);
  ok = setInvalid("quantity", isNaN(qty) || qty <= 0) && ok;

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
  return ok;
}

form.querySelectorAll("input, select, textarea").forEach(el => {
  el.addEventListener("input", () => el.classList.remove("is-invalid"));
});

// ---------- Clear form for the next item ----------
function resetForNextItem() {
  clearTimeout(timer);
  form.reset();
  detected = null;
  newImageData = "";
  Object.keys(touched).forEach(key => { touched[key] = false; });
  field("purchaseDate").value = toLocalISO(new Date());
  field("detectBox").innerHTML = "";
  field("imagePreview").innerHTML = `<span style="font-size:3rem">🍽️</span>`;
  saveBtn.disabled = false;
  saveBtn.textContent = "Add to Inventory";
  field("name").focus();
}

// ---------- Save ----------
async function postFood(formData) {
  try {
    const res = await fetch(`${API_BASE_URL}/foods`, { method: "POST", credentials: "include", body: formData });
    if (res.status === 401) { window.location.href = "login.html"; return null; }
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Could not add the food item.");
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
  if (!validateForm()) { showToast("Please fix the highlighted fields.", "error"); return; }

  saveBtn.disabled = true;
  saveBtn.textContent = "Adding...";

  const item = {
    name: field("name").value.trim(),
    emoji: detected ? detected.emoji : "🍽️",
    category: field("category").value,
    quantity: parseFloat(field("quantity").value),
    unit: field("unit").value,
    purchase_date: field("purchaseDate").value,
    expiry_date: field("expiryDate").value,
    storage: field("storage").value,
    price: parseFloat(field("price").value) || 0,
    notes: field("notes").value.trim()
  };
  if (newImageData) item.image_url = newImageData;

  let saved = true;
  if (typeof FOODS_REAL !== "undefined" && FOODS_REAL) {
    // Real mode: her backend (creates the product, then the batch)
    try {
      await createRealFood({
        name: item.name,
        category: item.category,
        quantity: item.quantity,
        expiry_date: item.expiry_date,
        price: item.price
      });
    } catch (err) {
      const box = field("formError");
      box.textContent = err.message || "Could not save. Is the server running?";
      box.classList.remove("d-none");
      saved = false;
    }
  } else if (DEMO_MODE) {
    try {
      let list = [];
      try { list = JSON.parse(localStorage.getItem("demoFoods") || "[]"); } catch (e) { list = []; }
      if (!Array.isArray(list)) list = [];
      item.id = Date.now();
      list.push(item);
      localStorage.setItem("demoFoods", JSON.stringify(list));
    } catch (err) {
      showToast("Browser storage is full. Delete some test items.", "error");
      saved = false;
    }
  } else {
    const fd = new FormData();
    fd.append("name", item.name);
    fd.append("category", item.category);
    fd.append("quantity", item.quantity);
    fd.append("unit", item.unit);
    fd.append("purchase_date", item.purchase_date);
    fd.append("expiry_date", item.expiry_date);
    fd.append("storage_location", item.storage);
    fd.append("price", item.price);
    fd.append("notes", item.notes);
    if (field("image").files[0]) fd.append("image", field("image").files[0]);
    saved = await postFood(fd);
  }

  if (saved) {
    showToast(`${item.name} added! Add the next one. 🌱`);
    resetForNextItem();
  } else {
    saveBtn.disabled = false;
    saveBtn.textContent = "Add to Inventory";
  }
});
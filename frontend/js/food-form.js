renderLayout("add-food");

const form = document.getElementById("foodForm");
const saveBtn = document.getElementById("saveBtn");
const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB

const field = id => document.getElementById(id);

// Default the purchase date to today
field("purchaseDate").value = new Date().toISOString().split("T")[0];

// Default emoji per category (used when no photo is uploaded)
const CATEGORY_EMOJI = {
  "Fruits": "🍎", "Vegetables": "🥕", "Dairy": "🥛", "Grains": "🌾", "Bakery": "🍞",
  "Meat": "🍗", "Seafood": "🐟", "Frozen food": "🧊", "Packaged food": "📦", "Other": "🍽️"
};

// Shrinks the photo so it fits in localStorage (which only holds about 5 MB)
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

// ---------- Image preview ----------
field("image").addEventListener("change", () => {
  const file = field("image").files[0];
  const box = field("imagePreview");
  if (!file) {
    box.innerHTML = `<span class="text-muted small">Image preview appears here</span>`;
    return;
  }
  const okType = ["image/png", "image/jpeg", "image/webp"].includes(file.type);
  if (!okType || file.size > MAX_IMAGE_BYTES) {
    field("image").classList.add("is-invalid");
    field("image").value = "";
    box.innerHTML = `<span class="text-muted small">Image preview appears here</span>`;
    return;
  }
  field("image").classList.remove("is-invalid");
  const reader = new FileReader();
  reader.onload = e => { box.innerHTML = `<img src="${e.target.result}" alt="Food preview">`; };
  reader.readAsDataURL(file);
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

// ---------- Send to backend ----------
async function postFood(formData) {
  try {
    const res = await fetch(API_BASE_URL + "/foods", {
      method: "POST",
      credentials: "include",
      body: formData
    });
    if (res.status === 401) { window.location.href = "login.html"; return null; }
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Could not save the food item.");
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

  if (!validateForm()) {
    showToast("Please fix the highlighted fields.", "error");
    return;
  }

  saveBtn.disabled = true;
  saveBtn.textContent = "Saving...";

  const formData = new FormData();
  formData.append("name", field("name").value.trim());
  formData.append("category", field("category").value);
  formData.append("quantity", field("quantity").value);
  formData.append("unit", field("unit").value);
  formData.append("purchase_date", field("purchaseDate").value);
  formData.append("expiry_date", field("expiryDate").value);
  formData.append("storage_location", field("storage").value);
  formData.append("price", field("price").value || 0);
  formData.append("notes", field("notes").value.trim());
  if (field("image").files[0]) formData.append("image", field("image").files[0]);

  let saved = true;
  if (DEMO_MODE) {
    // Demo mode: keep the item (and a small copy of its photo) in localStorage
    const imageData = await resizeImage(field("image").files[0]);
    const list = JSON.parse(localStorage.getItem("demoFoods") || "[]");
    list.push({
      id: Date.now(),
      name: field("name").value.trim(),
      emoji: CATEGORY_EMOJI[field("category").value] || "🍽️",
      image_url: imageData,
      category: field("category").value,
      quantity: parseFloat(field("quantity").value),
      unit: field("unit").value,
      purchase_date: field("purchaseDate").value,
      expiry_date: field("expiryDate").value,
      storage: field("storage").value,
      price: parseFloat(field("price").value) || 0,
      notes: field("notes").value.trim()
    });
    try {
      localStorage.setItem("demoFoods", JSON.stringify(list));
    } catch (err) {
      showToast("Browser storage is full. Delete some test items.", "error");
      saved = false;
    }
  } else {
    saved = await postFood(formData);
  }

  if (saved) {
    showToast("Food item saved! 🌱");
    setTimeout(() => { window.location.href = "inventory.html"; }, 1200);
  } else {
    saveBtn.disabled = false;
    saveBtn.textContent = "Save Food";
  }
});
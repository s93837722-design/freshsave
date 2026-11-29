// ---------- Navigation menu (edit here to change the sidebar) ----------
const NAV_ITEMS = [
  { page: "dashboard", label: "Dashboard", icon: "layout-dashboard", href: "dashboard.html" },
  { page: "inventory", label: "My Inventory", icon: "package", href: "inventory.html" },
  { page: "add-food", label: "Add Food", icon: "plus-circle", href: "add-food.html" },
  { page: "expiry", label: "Expiry Calendar", icon: "calendar-days", href: "expiry-calendar.html" },
  { page: "consume-first", label: "Consume First", icon: "flame", href: "consume-first.html" },
  { page: "donations", label: "Food Donations", icon: "heart-handshake", href: "donations.html" },
  { page: "analytics", label: "Analytics", icon: "bar-chart-3", href: "analytics.html" },
  { page: "notifications", label: "Notifications", icon: "bell", href: "notifications.html", badge: true },
  { page: "profile", label: "Profile", icon: "user", href: "profile.html" }
];

// ---------- Layout ----------
function renderLayout(activePage) {
  let user = { name: "Guest" };
  try {
    user = JSON.parse(localStorage.getItem("demoUser") || "null") || user;
  } catch (err) {
    console.error(err);
  }
  const userName = user.name || "Guest";

  const unreadCount = Number(localStorage.getItem("fsUnread") || 0);
  const badgeStyle = unreadCount > 0 ? "" : 'style="display:none"';

  const links = NAV_ITEMS.map(item => `
    <a href="${item.href}" class="nav-link-fs ${item.page === activePage ? "active" : ""}">
      <i data-lucide="${item.icon}"></i>
      <span>${item.label}</span>
      ${item.badge ? `<span class="nav-badge" ${badgeStyle}>${unreadCount}</span>` : ""}
    </a>`).join("");

  document.getElementById("sidebar-root").innerHTML = `
    <aside class="sidebar" id="sidebar">
      <a href="index.html" class="brand"><i data-lucide="leaf"></i> FoodSaver</a>
      <nav class="nav-list">${links}</nav>
      <div class="sidebar-footer">Reduce waste.<br>Save the planet. 🌍</div>
    </aside>
    <div class="sidebar-overlay" id="sidebarOverlay"></div>`;

  document.getElementById("topbar-root").innerHTML = `
    <header class="topbar">
      <button class="icon-btn menu-toggle" id="menuToggle" aria-label="Open menu">
        <i data-lucide="menu"></i>
      </button>
      <div class="search-box">
        <i data-lucide="search"></i>
        <input type="text" id="globalSearch" placeholder="Search food items...">
      </div>
      <div class="topbar-right">
        <a href="notifications.html" class="icon-btn position-relative" aria-label="Notifications">
          <i data-lucide="bell"></i><span class="dot-badge" ${badgeStyle}>${unreadCount}</span>
        </a>
        <div class="dropdown">
          <button class="user-btn" data-bs-toggle="dropdown">
            <span class="avatar">${userName.charAt(0).toUpperCase()}</span>
            <span class="user-name d-none d-md-inline">${userName}</span>
            <i data-lucide="chevron-down"></i>
          </button>
          <ul class="dropdown-menu dropdown-menu-end shadow-sm">
            <li><a class="dropdown-item" href="profile.html">Profile</a></li>
            <li><hr class="dropdown-divider"></li>
            <li><a class="dropdown-item text-danger" href="login.html" id="logoutLink">Logout</a></li>
          </ul>
        </div>
      </div>
    </header>`;

  // Mobile drawer open/close
  const sidebar = document.getElementById("sidebar");
  const overlay = document.getElementById("sidebarOverlay");
  const toggle = () => { sidebar.classList.toggle("open"); overlay.classList.toggle("show"); };
  document.getElementById("menuToggle").addEventListener("click", toggle);
  overlay.addEventListener("click", toggle);

  // Logout (clears demo user and the real login token)
  document.getElementById("logoutLink").addEventListener("click", e => {
    e.preventDefault();
    localStorage.removeItem("demoUser");
    localStorage.removeItem("fsToken");
    window.location.href = "login.html";
  });

  lucide.createIcons();
}

// ---------- Toast notifications ----------
function showToast(message, type = "success") {
  let box = document.getElementById("toastBox");
  if (!box) {
    box = document.createElement("div");
    box.id = "toastBox";
    box.className = "toast-box";
    document.body.appendChild(box);
  }
  const toast = document.createElement("div");
  toast.className = `toast-fs ${type}`;
  toast.textContent = message;
  box.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

// ---------- API helpers (used when DEMO_MODE = false) ----------
// Sends the saved login token in the Authorization header.
// The backend uses cors() without cookies, so we do not use credentials: "include".
async function apiRequest(path, options = {}) {
  try {
    const token = localStorage.getItem("fsToken");
    const headers = { ...(options.headers || {}) };
    // For file uploads (FormData) the browser sets Content-Type itself
    if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }
    if (token) headers["Authorization"] = "Bearer " + token;

    const res = await fetch(API_BASE_URL + path, { ...options, headers });

    if (res.status === 401) {
      localStorage.removeItem("fsToken");
      window.location.href = "login.html";
      return null;
    }
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || data.error || "Something went wrong");
    return data;
  } catch (err) {
    showToast(err.message || "Network error. Is the server running?", "error");
    return null;
  }
}
const apiGet = path => apiRequest(path);
const apiPost = (path, body = {}) => apiRequest(path, { method: "POST", body: JSON.stringify(body) });

// ---------- Helpers ----------
function getStatus(days) {
  if (days < 0) return { label: "Expired", cls: "badge-expired" };
  if (days <= STATUS_THRESHOLDS.urgent) return { label: "Urgent", cls: "badge-urgent" };
  if (days <= STATUS_THRESHOLDS.soon) return { label: "Expiring Soon", cls: "badge-soon" };
  return { label: "Fresh", cls: "badge-fresh" };
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

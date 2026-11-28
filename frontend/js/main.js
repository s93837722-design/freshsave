/* ============================================================
   FoodSaver shared helpers + layout (sidebar and top bar)
   Needs config.js first (DEMO_MODE, API_BASE_URL)
   ============================================================ */

// ---------- Small helpers ----------
function getStatus(days) {
  if (days < 0) return { label: "Expired", cls: "fs-expired" };
  if (days <= 2) return { label: "Urgent", cls: "fs-urgent" };
  if (days <= 5) return { label: "Expiring Soon", cls: "fs-soon" };
  return { label: "Fresh", cls: "fs-fresh" };
}

function formatDate(iso) {
  if (!iso) return "-";
  const d = new Date(String(iso).slice(0, 10) + "T00:00:00");
  if (isNaN(d)) return "-";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function formatCurrency(n) {
  return "₹" + Number(n || 0).toLocaleString("en-IN");
}

function showToast(message, type = "success") {
  let box = document.getElementById("fsToastBox");
  if (!box) {
    box = document.createElement("div");
    box.id = "fsToastBox";
    document.body.appendChild(box);
  }
  const t = document.createElement("div");
  t.className = "fs-toast " + (type === "error" ? "fs-toast-error" : "fs-toast-ok");
  t.textContent = message;
  box.appendChild(t);
  setTimeout(() => t.classList.add("show"), 10);
  setTimeout(() => {
    t.classList.remove("show");
    setTimeout(() => t.remove(), 300);
  }, 3000);
}

// ---------- API helpers (used when DEMO_MODE = false) ----------
async function apiRequest(path, options = {}) {
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      ...options
    });
    if (res.status === 401) { window.location.href = "login.html"; return null; }
    let data = null;
    try { data = await res.json(); } catch (e) { data = {}; }
    if (!res.ok) throw new Error((data && data.message) || "Request failed");
    return data || {};
  } catch (err) {
    showToast(err.message || "Network error. Is the server running?", "error");
    return null;
  }
}
const apiGet = path => apiRequest(path);
const apiPost = (path, body) => apiRequest(path, { method: "POST", body: body ? JSON.stringify(body) : undefined });

// ---------- Layout ----------
const NAV_ITEMS = [
  { key: "dashboard", label: "Dashboard", href: "dashboard.html", icon: "layout-dashboard" },
  { key: "inventory", label: "My Inventory", href: "inventory.html", icon: "package" },
  { key: "add-food", label: "Add Food", href: "add-food.html", icon: "plus-circle" },
  { key: "expiry-calendar", label: "Expiry Calendar", href: "expiry-calendar.html", icon: "calendar-days" },
  { key: "consume-first", label: "Consume First", href: "consume-first.html", icon: "flame" },
  { key: "donations", label: "Food Donations", href: "donations.html", icon: "heart-handshake" },
  { key: "analytics", label: "Analytics", href: "analytics.html", icon: "bar-chart-3" },
  { key: "notifications", label: "Notifications", href: "notifications.html", icon: "bell", badge: 3 },
  { key: "profile", label: "Profile", href: "profile.html", icon: "user" }
];

const PAGE_ALIASES = { expiry: "expiry-calendar", calendar: "expiry-calendar", donation: "donations", "food-donations": "donations" };

function injectLayoutStyles() {
  if (document.getElementById("fsLayoutStyles")) return;
  const css = `
    .fs-sidebar{position:fixed;top:0;left:0;bottom:0;width:260px;background:#1f3d2e;color:#fff;z-index:1040;
      display:flex;flex-direction:column;padding:22px 16px;transition:transform .25s;overflow-y:auto}
    .fs-brand{display:flex;align-items:center;gap:10px;font-size:1.5rem;font-weight:700;color:#fff;text-decoration:none;margin:0 8px 28px}
    .fs-nav{display:flex;flex-direction:column;gap:6px}
    .fs-link{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:12px;color:#e3efe7;text-decoration:none;font-weight:500;transition:.15s}
    .fs-link:hover{background:rgba(255,255,255,.1);color:#fff}
    .fs-link.active{background:#2e9d5f;color:#fff}
    .fs-link svg{width:20px;height:20px;flex:none}
    .fs-badge{margin-left:auto;background:#f08a24;color:#fff;font-size:.75rem;font-weight:700;border-radius:50px;min-width:24px;height:24px;
      display:inline-flex;align-items:center;justify-content:center;padding:0 6px}
    .fs-foot{margin-top:auto;padding:16px 8px 0;color:#b8cdbf;font-size:.9rem;line-height:1.5}
    .main-area{margin-left:260px;min-height:100vh;transition:margin .25s}
    body.sidebar-hidden .fs-sidebar{transform:translateX(-100%)}
    body.sidebar-hidden .main-area{margin-left:0}
    .fs-topbar{display:flex;align-items:center;gap:16px;padding:16px 28px;position:sticky;top:0;z-index:1030;background:#f6f2e8;border-bottom:1px solid #ebe6d8}
    .fs-iconbtn{width:46px;height:46px;border:1px solid #e4dfd0;background:#fff;border-radius:12px;display:inline-flex;align-items:center;justify-content:center;color:#1c2b22;position:relative;text-decoration:none}
    .fs-iconbtn svg{width:22px;height:22px}
    .fs-search{flex:1;max-width:520px;display:flex;align-items:center;gap:10px;background:#fff;border:1px solid #e4dfd0;border-radius:12px;padding:0 14px;height:46px}
    .fs-search input{border:0;outline:0;background:transparent;width:100%;font-size:1rem}
    .fs-search svg{width:20px;height:20px;color:#6b7a70}
    .fs-spacer{flex:1}
    .fs-bell-count{position:absolute;top:-6px;right:-6px;background:#d64545;color:#fff;font-size:.7rem;font-weight:700;border-radius:50px;min-width:20px;height:20px;display:flex;align-items:center;justify-content:center}
    .fs-user{display:flex;align-items:center;gap:10px;background:#fff;border:1px solid #e4dfd0;border-radius:12px;padding:6px 12px;height:46px;cursor:pointer;font-weight:600}
    .fs-user svg{width:18px;height:18px}
    .fs-user-menu a{display:flex;align-items:center;gap:8px}
    .fs-backdrop{display:none}
    @media (max-width: 991px){
      .fs-sidebar{transform:translateX(-100%)}
      .main-area{margin-left:0}
      body.sidebar-open .fs-sidebar{transform:translateX(0)}
      body.sidebar-open .fs-backdrop{display:block;position:fixed;inset:0;background:rgba(0,0,0,.4);z-index:1035}
      .fs-topbar{padding:12px 14px}
      .fs-spacer{display:none}
    }
    .badge-fs.fs-expired{background:#fde4e4;color:#b42323}
    .badge-fs.fs-urgent{background:#ffe8d1;color:#b85a00}
    .badge-fs.fs-soon{background:#fff3cd;color:#8a6500}
    .badge-fs.fs-fresh{background:#dff3e6;color:#1f7a45}
    #fsToastBox{position:fixed;right:20px;bottom:20px;z-index:2000;display:flex;flex-direction:column;gap:10px}
    .fs-toast{padding:12px 18px;border-radius:12px;color:#fff;font-weight:600;box-shadow:0 6px 20px rgba(0,0,0,.2);opacity:0;transform:translateY(10px);transition:.25s}
    .fs-toast.show{opacity:1;transform:none}
    .fs-toast-ok{background:#2e9d5f}
    .fs-toast-error{background:#d64545}
  `;
  const style = document.createElement("style");
  style.id = "fsLayoutStyles";
  style.textContent = css;
  document.head.appendChild(style);
}

function getCurrentUser() {
  try {
    const u = JSON.parse(localStorage.getItem("demoUser") || "null");
    if (u && u.name) return u;
  } catch (e) { /* ignore */ }
  return { name: "Guest" };
}

function renderLayout(activePage) {
  injectLayoutStyles();
  const user = getCurrentUser();
  const active = PAGE_ALIASES[activePage] || activePage;
  const initial = String(user.name).charAt(0).toUpperCase();

  const sidebarRoot = document.getElementById("sidebar-root");
  if (sidebarRoot) {
    sidebarRoot.innerHTML = `
      <aside class="fs-sidebar" id="fsSidebar">
        <a class="fs-brand" href="dashboard.html"><i data-lucide="leaf"></i> FoodSaver</a>
        <nav class="fs-nav">
          ${NAV_ITEMS.map(n => `
            <a class="fs-link ${n.key === active ? "active" : ""}" href="${n.href}">
              <i data-lucide="${n.icon}"></i><span>${n.label}</span>
              ${n.badge ? `<span class="fs-badge">${n.badge}</span>` : ""}
            </a>`).join("")}
        </nav>
        <div class="fs-foot">Reduce waste.<br>Save the planet. 🌍</div>
      </aside>
      <div class="fs-backdrop" id="fsBackdrop"></div>`;
  }

  const topbarRoot = document.getElementById("topbar-root");
  if (topbarRoot) {
    topbarRoot.innerHTML = `
      <header class="fs-topbar">
        <button class="fs-iconbtn" id="fsMenuBtn" aria-label="Menu"><i data-lucide="menu"></i></button>
        <div class="fs-search">
          <i data-lucide="search"></i>
          <input type="text" id="fsSearch" placeholder="Search food items...">
        </div>
        <div class="fs-spacer"></div>
        <a class="fs-iconbtn" href="notifications.html" aria-label="Notifications">
          <i data-lucide="bell"></i><span class="fs-bell-count">3</span>
        </a>
        <div class="dropdown">
          <div class="fs-user" data-bs-toggle="dropdown" aria-expanded="false">
            <span class="avatar" style="width:32px;height:32px;border-radius:50%;background:#2e9d5f;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-weight:700">${initial}</span>
            <span class="user-name d-none d-md-inline">${user.name}</span>
            <i data-lucide="chevron-down"></i>
          </div>
          <ul class="dropdown-menu dropdown-menu-end fs-user-menu">
            <li><a class="dropdown-item" href="profile.html"><i data-lucide="user"></i> Profile</a></li>
            <li><a class="dropdown-item" href="#" id="logoutLink"><i data-lucide="log-out"></i> Logout</a></li>
          </ul>
        </div>
      </header>`;
  }

  // Menu button: slide the sidebar in or out
  const menuBtn = document.getElementById("fsMenuBtn");
  if (menuBtn) {
    menuBtn.addEventListener("click", () => {
      if (window.innerWidth < 992) document.body.classList.toggle("sidebar-open");
      else document.body.classList.toggle("sidebar-hidden");
    });
  }
  const backdrop = document.getElementById("fsBackdrop");
  if (backdrop) backdrop.addEventListener("click", () => document.body.classList.remove("sidebar-open"));

  // Search: press Enter to open the inventory
  const search = document.getElementById("fsSearch");
  if (search) {
    search.addEventListener("keydown", e => {
      if (e.key === "Enter") window.location.href = "inventory.html";
    });
  }

  // Logout
  const logout = document.getElementById("logoutLink");
  if (logout) {
    logout.addEventListener("click", e => {
      e.preventDefault();
      localStorage.removeItem("demoUser");
      window.location.href = "login.html";
    });
  }

  if (window.lucide) lucide.createIcons();
}
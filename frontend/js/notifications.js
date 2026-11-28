renderLayout("notifications");

const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

let notes = [];
let onlyUnread = false;

const prefs = storeRead("fsPrefs", {});
const alertDays = Number(prefs.alertDays) || 3;

function readIds() { const r = storeRead("demoReadNotifs", []); return Array.isArray(r) ? r : []; }
function saveRead(ids) { localStorage.setItem("demoReadNotifs", JSON.stringify(ids)); }

function calcDays(expiry) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const exp = new Date(String(expiry).slice(0, 10) + "T00:00:00");
  return Math.round((exp - today) / 86400000);
}

function buildNotes(foods) {
  const out = [];
  const today = isoFromToday(0);
  foods.forEach(f => {
    const name = esc(f.name);
    if (f.days < 0) {
      out.push({ id: `exp-${f.id}-${f.expiry_date}`, icon: "🚨", level: 0, title: `${name} has expired`,
        text: `It expired ${Math.abs(f.days)} day(s) ago. Please remove it or mark it as wasted.`, link: "inventory.html", action: "Open inventory" });
    } else if (f.days === 0) {
      out.push({ id: `today-${f.id}-${today}`, icon: "🔥", level: 1, title: `${name} expires today`,
        text: "Use it today or donate it.", link: "consume-first.html", action: "Consume first" });
    } else if (f.days === 1) {
      out.push({ id: `tmr-${f.id}-${f.expiry_date}`, icon: "⏰", level: 2, title: `${name} expires tomorrow`,
        text: "Plan a meal with it or donate it today.", link: "consume-first.html", action: "Consume first" });
    } else if (f.days <= alertDays) {
      out.push({ id: `soon-${f.id}-${f.expiry_date}`, icon: "🟠", level: 3, title: `${name} expires in ${f.days} days`,
        text: "Good time to cook it or donate it.", link: "donations.html", action: "See options" });
    }
  });

  const donations = storeRead("demoDonations", []);
  donations.filter(d => d.status === "Pending").forEach(d => {
    out.push({ id: `don-${d.id}`, icon: "💚", level: 4, title: `Pickup pending: ${esc(d.name)}`,
      text: `Scheduled for ${esc(d.ngo)}. Mark it as picked up once collected.`, link: "donations.html", action: "Open donations" });
  });

  return out.sort((a, b) => a.level - b.level);
}

function saveUnreadCount() {
  const read = readIds();
  const unread = notes.filter(n => !read.includes(n.id)).length;
  localStorage.setItem("fsUnread", String(unread));
  setBadges(unread);
}

function setBadges(count) {
  document.querySelectorAll(".dot-badge, .nav-badge").forEach(el => {
    el.textContent = count;
    el.style.display = count > 0 ? "" : "none";
  });
}

function render() {
  const read = readIds();
  const list = notes.filter(n => !onlyUnread || !read.includes(n.id));
  const box = document.getElementById("ntList");
  saveUnreadCount();

  if (!list.length) {
    box.innerHTML = `<p class="text-muted mb-0 p-3">🌿 ${onlyUnread ? "No unread notifications." : "You're all caught up. No alerts right now."}</p>`;
    return;
  }
  box.innerHTML = list.map(n => {
    const isRead = read.includes(n.id);
    return `<div class="nt-item ${isRead ? "" : "unread"}">
      <div class="nt-icon">${n.icon}</div>
      <div class="flex-grow-1">
        <div>${isRead ? "" : '<span class="dot"></span>'}<strong>${n.title}</strong></div>
        <div class="small text-muted">${n.text}</div>
        <div class="mt-2 d-flex gap-2">
          <a class="nt-btn text-decoration-none text-dark" href="${n.link}">${n.action}</a>
          ${isRead ? "" : `<button class="nt-btn" onclick="markRead('${n.id}')">Mark as read</button>`}
        </div>
      </div>
    </div>`;
  }).join("");
}

function markRead(id) {
  const read = readIds();
  if (!read.includes(id)) read.push(id);
  saveRead(read);
  render();
}

document.getElementById("markAll").addEventListener("click", () => {
  saveRead(notes.map(n => n.id));
  render();
  showToast("All notifications marked as read");
});

function setFilter(unread) {
  onlyUnread = unread;
  document.getElementById("fAll").classList.toggle("active", !unread);
  document.getElementById("fUnread").classList.toggle("active", unread);
  render();
}
document.getElementById("fAll").addEventListener("click", () => setFilter(false));
document.getElementById("fUnread").addEventListener("click", () => setFilter(true));

(async function init() {
  try {
    let foods = await loadAllFoods();
    if (DEMO_MODE) {
      const hidden = storeRead("demoConsumed", []).map(String);
      foods = foods.filter(f => !hidden.includes(String(f.id)));
    }
    foods = foods.map(f => ({ ...f, days: typeof f.days === "number" ? f.days : calcDays(f.expiry_date) }));
    notes = buildNotes(foods);
  } catch (err) {
    document.getElementById("ntList").innerHTML = `<div class="alert alert-danger">Could not load notifications: ${esc(err.message)}</div>`;
    console.error(err);
    return;
  }
  render();
})();
renderLayout("expiry-calendar");

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const DOW = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

let allFoods = [];
let viewYear = new Date().getFullYear();
let viewMonth = new Date().getMonth();
let selected = null;

const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const iso = (y, m, d) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const colorOf = days => days < 0 ? "red" : days <= 3 ? "orange" : "green";

function renderCalendar() {
  document.getElementById("calTitle").textContent = `${MONTHS[viewMonth]} ${viewYear}`;
  const todayISO = isoFromToday(0);
  const first = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const prevDays = new Date(viewYear, viewMonth, 0).getDate();

  let html = DOW.map(d => `<div class="cal-dow">${d}</div>`).join("");
  const cells = Math.ceil((first + daysInMonth) / 7) * 7;

  for (let i = 0; i < cells; i++) {
    let y = viewYear, m = viewMonth, d, other = false;
    if (i < first) { d = prevDays - first + i + 1; m--; other = true; }
    else if (i >= first + daysInMonth) { d = i - first - daysInMonth + 1; m++; other = true; }
    else d = i - first + 1;
    if (m < 0) { m = 11; y--; }
    if (m > 11) { m = 0; y++; }

    const key = iso(y, m, d);
    const items = allFoods.filter(f => f.expiry_date === key);
    const chips = items.slice(0, 2).map(f =>
      `<span class="chip ${colorOf(f.days)}">${esc(f.emoji || "🍽️")} ${esc(f.name)}</span>`).join("");
    const more = items.length > 2 ? `<div class="more">+${items.length - 2} more</div>` : "";

    html += `<div class="cal-cell ${other ? "other" : ""} ${key === todayISO ? "today" : ""} ${key === selected ? "selected" : ""}" data-date="${key}">
      <div class="cal-num">${d}</div>${chips}${more}</div>`;
  }
  const grid = document.getElementById("calGrid");
  grid.innerHTML = html;
  grid.querySelectorAll(".cal-cell").forEach(c =>
    c.addEventListener("click", () => { selected = c.dataset.date; renderCalendar(); renderPanel(); }));
}

function itemRow(f) {
  const label = f.days < 0 ? `Expired ${Math.abs(f.days)} d ago` : f.days === 0 ? "Expires today" : `${f.days} d left`;
  const badge = colorOf(f.days) === "red" ? "danger" : colorOf(f.days) === "orange" ? "warning" : "success";
  return `<div class="day-item">
    <div class="day-emoji">${esc(f.emoji || "🍽️")}</div>
    <div class="flex-grow-1">
      <strong>${esc(f.name)}</strong>
      <div class="small text-muted">${esc(f.quantity)} ${esc(f.unit)} · ${esc(f.category)}</div>
    </div>
    <span class="badge text-bg-${badge}">${label}</span>
  </div>`;
}

function renderPanel() {
  const title = document.getElementById("panelTitle");
  const body = document.getElementById("panelBody");
  let list;

  if (selected) {
    const nice = new Date(selected + "T00:00:00").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
    title.textContent = nice;
    list = allFoods.filter(f => f.expiry_date === selected);
    body.innerHTML = list.length ? list.map(itemRow).join("")
      : `<p class="text-muted mb-0">🌿 Nothing expires on this day.</p>`;
  } else {
    title.textContent = "Next to expire";
    list = allFoods.filter(f => f.days >= 0).sort((a, b) => a.days - b.days).slice(0, 6);
    body.innerHTML = list.length ? list.map(itemRow).join("")
      : `<p class="text-muted mb-0">No upcoming expiries.</p>`;
  }
}

document.getElementById("prevBtn").addEventListener("click", () => {
  viewMonth--; if (viewMonth < 0) { viewMonth = 11; viewYear--; } renderCalendar();
});
document.getElementById("nextBtn").addEventListener("click", () => {
  viewMonth++; if (viewMonth > 11) { viewMonth = 0; viewYear++; } renderCalendar();
});
document.getElementById("todayBtn").addEventListener("click", () => {
  const t = new Date();
  viewYear = t.getFullYear(); viewMonth = t.getMonth();
  selected = isoFromToday(0);
  renderCalendar(); renderPanel();
});

(async function init() {
  try {
    allFoods = await loadAllFoods();
  } catch (err) {
    document.getElementById("panelBody").innerHTML =
      `<div class="alert alert-danger">Could not load foods: ${esc(err.message)}</div>`;
    console.error(err);
  }
  renderCalendar();
  renderPanel();
})();

const field = id => document.getElementById(id);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function setInvalid(id, bad) {
  field(id).classList.toggle("is-invalid", bad);
  return !bad;
}

function showError(msg) {
  const box = field("formError");
  box.textContent = msg;
  box.classList.remove("d-none");
}

document.querySelectorAll("input").forEach(el =>
  el.addEventListener("input", () => el.classList.remove("is-invalid"))
);

async function postAuth(path, body) {
  try {
    const res = await fetch(API_BASE_URL + path, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Something went wrong.");
    return data;
  } catch (err) {
    showError(err.message || "Network error. Is the server running?");
    return null;
  }
}

// ---------- LOGIN ----------
const loginForm = field("loginForm");
if (loginForm) {
  field("togglePw").addEventListener("click", () => {
    const pw = field("password");
    const show = pw.type === "password";
    pw.type = show ? "text" : "password";
    field("togglePw").textContent = show ? "Hide" : "Show";
  });

  loginForm.addEventListener("submit", async e => {
    e.preventDefault();
    field("formError").classList.add("d-none");

    const email = field("email").value.trim().toLowerCase();
    const password = field("password").value;
    let ok = setInvalid("email", !EMAIL_RE.test(email));
    ok = setInvalid("password", password === "") && ok;
    if (!ok) return;

    field("submitBtn").disabled = true;
    field("submitBtn").textContent = "Logging in...";
    let success = false;

    if (DEMO_MODE) {
      const users = JSON.parse(localStorage.getItem("demoUsers") || "[]");
      const user = users.find(u => u.email === email && u.password === password);
      if (user) {
        localStorage.setItem("demoUser", JSON.stringify({ name: user.name, email: user.email }));
        success = true;
      } else {
        showError("Wrong email or password.");
      }
    } else {
      success = !!(await postAuth("/auth/login", { email, password }));
    }

    if (success) window.location.href = "dashboard.html";
    else {
      field("submitBtn").disabled = false;
      field("submitBtn").textContent = "Log in";
    }
  });
}

// ---------- REGISTER ----------
const registerForm = field("registerForm");
if (registerForm) {
  field("password").addEventListener("input", () => {
    const p = field("password").value;
    let score = 0;
    if (p.length >= 8) score++;
    if (/[A-Z]/.test(p) && /[a-z]/.test(p)) score++;
    if (/\d/.test(p)) score++;
    if (/[^A-Za-z0-9]/.test(p)) score++;
    const colors = ["#ef4444", "#f59e0b", "#eab308", "#22c55e", "#16a34a"];
    const bar = field("strengthBar");
    bar.style.width = (score * 25) + "%";
    bar.style.background = colors[score];
  });

  registerForm.addEventListener("submit", async e => {
    e.preventDefault();
    field("formError").classList.add("d-none");

    const name = field("name").value.trim();
    const email = field("email").value.trim().toLowerCase();
    const password = field("password").value;
    const confirm = field("confirm").value;

    let ok = setInvalid("name", name === "");
    ok = setInvalid("email", !EMAIL_RE.test(email)) && ok;
    ok = setInvalid("password", password.length < 8) && ok;
    ok = setInvalid("confirm", confirm !== password) && ok;
    if (!ok) return;

    field("submitBtn").disabled = true;
    field("submitBtn").textContent = "Creating...";
    let success = false;

    if (DEMO_MODE) {
      const users = JSON.parse(localStorage.getItem("demoUsers") || "[]");
      if (users.some(u => u.email === email)) {
        showError("An account with this email already exists.");
      } else {
        users.push({ name, email, password });
        localStorage.setItem("demoUsers", JSON.stringify(users));
        localStorage.setItem("demoUser", JSON.stringify({ name, email }));
        success = true;
      }
    } else {
      success = !!(await postAuth("/auth/register", { name, email, password }));
    }

    if (success) window.location.href = "dashboard.html";
    else {
      field("submitBtn").disabled = false;
      field("submitBtn").textContent = "Create account";
    }
  });
}

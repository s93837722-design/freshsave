// Sends visitors to the login page if they are not logged in
(function () {
  if (typeof AUTH_REAL !== "undefined" && AUTH_REAL) {
    const token = localStorage.getItem("fsToken");
    if (!token) { window.location.replace("login.html"); return; }
    // Ask the server whether the token is still valid
    fetch(API_BASE_URL + "/auth/me", { headers: { Authorization: "Bearer " + token } })
      .then(res => {
        if (res.status === 401) {
          localStorage.removeItem("fsToken");
          localStorage.removeItem("demoUser");
          window.location.replace("login.html");
        }
      })
      .catch(() => { /* server offline: stay on the page */ });
  } else if (typeof DEMO_MODE !== "undefined" && DEMO_MODE) {
    if (!localStorage.getItem("demoUser")) window.location.replace("login.html");
  }
})();

function logout() {
  localStorage.removeItem("demoUser");
  localStorage.removeItem("fsToken");
  window.location.href = "login.html";
}
// Sends visitors to the login page if they are not logged in (demo mode)
(function () {
  if (typeof DEMO_MODE !== "undefined" && DEMO_MODE) {
    if (!localStorage.getItem("demoUser")) {
      window.location.replace("login.html");
    }
  }
})();

// Call logout() from any button
function logout() {
  localStorage.removeItem("demoUser");
  window.location.href = "login.html";
}

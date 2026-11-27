// All settings live here so your friend and you only change one file.
const API_BASE_URL = "http://127.0.0.1:5000/api";

// true  = use fake data from demo-data.js (backend not ready)
// false = call your friend's Flask API
const DEMO_MODE = true;

// Expiry thresholds (days). The backend may send its own status later;
// these are only used for colouring when we calculate in the browser.
const STATUS_THRESHOLDS = { urgent: 2, soon: 5 };

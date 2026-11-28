<<<<<<< HEAD
// true  = fake data from the browser (demo)
// false = call the real backend
const DEMO_MODE = true;

// Login and register use the real backend when this is true
const AUTH_REAL = true;
// Foods (batches) come from her backend when true
const FOODS_REAL = true;

// Her backend (keep the server running with npm run dev)
const API_BASE_URL = "http://localhost:5000/api";

// Expiry thresholds (days)
=======
// All settings live here so your friend and you only change one file.
const API_BASE_URL = "http://127.0.0.1:5000/api";

// true  = use fake data from demo-data.js (backend not ready)
// false = call your friend's Flask API
const DEMO_MODE = true;

// Expiry thresholds (days). The backend may send its own status later;
// these are only used for colouring when we calculate in the browser.
>>>>>>> 8e5ff3363d3439f20900c42471df74a49efe6e1d
const STATUS_THRESHOLDS = { urgent: 2, soon: 5 };
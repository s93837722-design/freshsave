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
const STATUS_THRESHOLDS = { urgent: 2, soon: 5 };
// Demo data. Never mix this with real API code.
// The shape matches what the Flask API should return from GET /api/dashboard.
const DEMO_DATA = {
  user: { name: "Samruddhi Sharma" },
  summary: {
    total: { value: 48, trend: 12 },
    expiring: { value: 7, trend: -5 },
    consumed: { value: 31, trend: 18 },
    wasted: { value: 4, trend: -20 }
  },
  savedKg: 8.5,
  expiringSoon: [
    { id: 1, name: "Milk", emoji: "🥛", expiry_date: "2026-11-29", days_remaining: 2 },
    { id: 2, name: "Lettuce", emoji: "🥬", expiry_date: "2026-11-30", days_remaining: 3 },
    { id: 3, name: "Bread", emoji: "🍞", expiry_date: "2026-12-01", days_remaining: 4 },
    { id: 4, name: "Yogurt", emoji: "🥣", expiry_date: "2026-12-02", days_remaining: 5 }
  ],
  consumeFirst: [
    { id: 1, name: "Milk", emoji: "🥛", days_remaining: 2, priority_score: 94 },
    { id: 5, name: "Tomatoes", emoji: "🍅", days_remaining: 1, priority_score: 88 },
    { id: 2, name: "Lettuce", emoji: "🥬", days_remaining: 3, priority_score: 76 }
  ],
  trend: {
    labels: ["Week 1", "Week 2", "Week 3", "Week 4", "Week 5", "Week 6"],
    consumed: [12, 15, 14, 18, 20, 22],
    wasted: [5, 4, 6, 3, 2, 2]
  }
};
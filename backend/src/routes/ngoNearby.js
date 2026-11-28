import { Router } from "express";
import { prisma } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

// Distance between two points on Earth, in km (haversine formula)
function distanceKm(lat1, lng1, lat2, lng2) {
  const rad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

// GET /api/ngos/nearby?lat=12.97&lng=77.59  (optional &limit=5)
router.get("/", async (req, res) => {
  if (req.query.lat === undefined || req.query.lng === undefined) {
    return res.status(400).json({ error: "Pass ?lat=12.97&lng=77.59" });
  }
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return res.status(400).json({ error: "lat and lng must be numbers" });
  }
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);

  const ngos = await prisma.ngo.findMany();
  const result = ngos
    .filter((n) => n.latitude != null && n.longitude != null)
    .map((n) => ({
      ...n,
      distanceKm: Math.round(distanceKm(lat, lng, n.latitude, n.longitude) * 10) / 10,
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit);

  res.json(result);
});

export default router;
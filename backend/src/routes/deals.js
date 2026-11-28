import { Router } from "express";
import { prisma } from "../db.js";

const router = Router();

function daysLeft(date) {
  return Math.ceil((new Date(date).getTime() - Date.now()) / 86400000);
}

function discountFor(days) {
  if (days < 0) return 0;
  if (days <= 1) return 50;
  if (days <= 3) return 30;
  if (days <= 5) return 20;
  if (days <= 7) return 10;
  return 0;
}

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

// PUBLIC (no login): GET /api/deals
// Optional: ?lat=12.97&lng=77.59 (sorts nearest first), &days=7, &radius=20 (km)
router.get("/", async (req, res) => {
  const days = Math.min(Math.max(Number(req.query.days) || 7, 1), 14);
  const now = new Date();
  const limit = new Date(now.getTime() + days * 86400000);

  const hasLocation = req.query.lat !== undefined && req.query.lng !== undefined;
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  if (hasLocation && (!Number.isFinite(lat) || !Number.isFinite(lng))) {
    return res.status(400).json({ error: "lat and lng must be numbers" });
  }
  const radius = Number(req.query.radius) || null;

  const batches = await prisma.batch.findMany({
    where: {
      status: "ACTIVE",
      quantity: { gt: 0 },
      price: { not: null },
      expiryDate: { gte: now, lte: limit },
    },
    include: { product: true, store: true },
  });

  let deals = batches
    .map((b) => {
      const left = daysLeft(b.expiryDate);
      const percent = discountFor(left);
      const dealPrice = Math.round(b.price * (1 - percent / 100) * 100) / 100;
      const hasStoreLocation = b.store.latitude != null && b.store.longitude != null;
      const distance =
        hasLocation && hasStoreLocation
          ? Math.round(distanceKm(lat, lng, b.store.latitude, b.store.longitude) * 10) / 10
          : null;
      return {
        batchId: b.id,
        product: b.product.name,
        category: b.product.category,
        quantity: b.quantity,
        expiryDate: b.expiryDate,
        daysLeft: left,
        originalPrice: b.price,
        discountPercent: percent,
        dealPrice,
        store: {
          name: b.store.name,
          address: b.store.address,
          latitude: b.store.latitude,
          longitude: b.store.longitude,
        },
        distanceKm: distance,
      };
    })
    .filter((d) => d.discountPercent > 0);

  if (hasLocation && radius) {
    deals = deals.filter((d) => d.distanceKm != null && d.distanceKm <= radius);
  }

  deals.sort((a, b) => {
    if (hasLocation) {
      const da = a.distanceKm ?? Infinity;
      const db = b.distanceKm ?? Infinity;
      if (da !== db) return da - db;
    }
    return b.discountPercent - a.discountPercent;
  });

  res.json(deals);
});

export default router;
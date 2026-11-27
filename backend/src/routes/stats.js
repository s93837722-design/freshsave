import { Router } from "express";
import { prisma } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

router.use((req, res, next) => {
  if (!req.user.storeId) {
    return res.status(400).json({ error: "Your account is not linked to a store" });
  }
  next();
});

// Rough assumptions for the demo; the frontend should label these as estimates
const KG_PER_UNIT = 0.5;
const CO2_KG_PER_KG_FOOD = 2.5;

const round = (n) => Math.round(n * 100) / 100;

function weekStart(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); // Monday
  return d;
}

// Headline numbers for the dashboard
router.get("/impact", async (req, res) => {
  const storeId = req.user.storeId;
  const now = new Date();

  const donations = await prisma.donation.findMany({
    where: { status: "PICKED_UP", batch: { storeId } },
    include: { batch: true },
  });
  let donatedUnits = 0;
  let donatedValue = 0;
  for (const d of donations) {
    donatedUnits += d.quantity;
    donatedValue += d.quantity * (d.batch.price || 0);
  }

  const batches = await prisma.batch.findMany({ where: { storeId } });
  let soldUnits = 0;
  let expiredUnits = 0;
  let expiredValue = 0;
  let atRiskUnits = 0;
  const soon = new Date(now.getTime() + 7 * 86400000);

  for (const b of batches) {
    if (b.status === "SOLD") soldUnits += b.quantity;
    const isExpired = b.status !== "SOLD" && b.status !== "DONATED" && b.expiryDate < now;
    if (isExpired) {
      expiredUnits += b.quantity;
      expiredValue += b.quantity * (b.price || 0);
    } else if (b.status === "ACTIVE" && b.expiryDate <= soon) {
      atRiskUnits += b.quantity;
    }
  }

  const kgSaved = donatedUnits * KG_PER_UNIT;

  res.json({
    donatedUnits,
    donationsCompleted: donations.length,
    donatedValue: round(donatedValue),
    soldUnits,
    expiredUnits,
    expiredValueLost: round(expiredValue),
    atRiskUnits,
    kgSaved: round(kgSaved),
    co2AvoidedKg: round(kgSaved * CO2_KG_PER_KG_FOOD),
    assumptions: { kgPerUnit: KG_PER_UNIT, co2KgPerKgFood: CO2_KG_PER_KG_FOOD },
  });
});

// Expired vs donated units per week, for the line chart (?weeks=8)
router.get("/waste-trend", async (req, res) => {
  const storeId = req.user.storeId;
  const weeks = Math.min(Math.max(Number(req.query.weeks) || 8, 1), 26);
  const now = new Date();

  const start = weekStart(now);
  start.setDate(start.getDate() - (weeks - 1) * 7);

  const buckets = Array.from({ length: weeks }, (_, i) => {
    const d = new Date(start);
    d.setDate(d.getDate() + i * 7);
    return { week: d.toLocaleDateString("en-CA"), expiredUnits: 0, donatedUnits: 0 };
  });

  const indexFor = (date) =>
    Math.round((weekStart(date).getTime() - start.getTime()) / (7 * 86400000));

  const expired = await prisma.batch.findMany({
    where: {
      storeId,
      status: { in: ["ACTIVE", "EXPIRED"] },
      expiryDate: { gte: start, lt: now },
    },
  });
  for (const b of expired) {
    const i = indexFor(b.expiryDate);
    if (i >= 0 && i < weeks) buckets[i].expiredUnits += b.quantity;
  }

  const donations = await prisma.donation.findMany({
    where: { status: "PICKED_UP", batch: { storeId }, createdAt: { gte: start } },
  });
  for (const d of donations) {
    const i = indexFor(d.createdAt);
    if (i >= 0 && i < weeks) buckets[i].donatedUnits += d.quantity;
  }

  res.json(buckets);
});

export default router;
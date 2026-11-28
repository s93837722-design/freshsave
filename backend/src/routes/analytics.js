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

function daysLeft(date) {
  return Math.ceil((new Date(date).getTime() - Date.now()) / 86400000);
}

// Data for the expiry bar chart
router.get("/expiry-buckets", async (req, res) => {
  const batches = await prisma.batch.findMany({
       where: { storeId: req.user.storeId, status: { in: ["ACTIVE", "EXPIRED"] } },
    select: { quantity: true, expiryDate: true },
  });

  const buckets = [
    { key: "expired", label: "Expired", batches: 0, units: 0 },
    { key: "0-3", label: "0-3 days", batches: 0, units: 0 },
    { key: "4-7", label: "4-7 days", batches: 0, units: 0 },
    { key: "8-30", label: "8-30 days", batches: 0, units: 0 },
    { key: "30+", label: "30+ days", batches: 0, units: 0 },
  ];

  for (const b of batches) {
    const d = daysLeft(b.expiryDate);
    let i;
    if (d < 0) i = 0;
    else if (d <= 3) i = 1;
    else if (d <= 7) i = 2;
    else if (d <= 30) i = 3;
    else i = 4;
    buckets[i].batches += 1;
    buckets[i].units += b.quantity;
  }

  res.json(buckets);
});

// Totals by status (active, sold, donated, expired)
router.get("/summary", async (req, res) => {
  const rows = await prisma.batch.groupBy({
    by: ["status"],
    where: { storeId: req.user.storeId },
    _sum: { quantity: true },
    _count: true,
  });
  res.json(
    rows.map((r) => ({
      status: r.status,
      batches: r._count,
      units: r._sum.quantity || 0,
    }))
  );
});

export default router;
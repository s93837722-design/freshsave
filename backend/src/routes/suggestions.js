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

function discountFor(days) {
  if (days < 0) return 0;
  if (days <= 1) return 50;
  if (days <= 3) return 30;
  if (days <= 5) return 20;
  if (days <= 7) return 10;
  return 0;
}

function suggest(batch) {
  const days = daysLeft(batch.expiryDate);
  const percent = discountFor(days);
  const suggestedPrice =
    batch.price != null ? Math.round(batch.price * (1 - percent / 100) * 100) / 100 : null;
  const actions = days < 0 ? ["DONATE"] : ["DISCOUNT", "DONATE", "RECIPE"];
  return {
    batchId: batch.id,
    product: batch.product.name,
    quantity: batch.quantity,
    expiryDate: batch.expiryDate,
    daysLeft: days,
    currentPrice: batch.price,
    discountPercent: percent,
    suggestedPrice,
    actions,
  };
}

// Near-expiry batches with a suggested discount (default: next 7 days)
router.get("/", async (req, res) => {
  const days = Number(req.query.days) || 7;
  const limit = new Date(Date.now() + days * 86400000);
  const batches = await prisma.batch.findMany({
    where: { storeId: req.user.storeId, status: "ACTIVE", expiryDate: { lte: limit } },
    include: { product: true },
    orderBy: { expiryDate: "asc" },
  });
  res.json(batches.map(suggest));
});

export default router;
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

function daysLeft(date) {
  return Math.ceil((new Date(date).getTime() - Date.now()) / 86400000);
}

function withDays(batch) {
  return { ...batch, daysLeft: daysLeft(batch.expiryDate) };
}

function needStore(req, res, next) {
  if (!req.user.storeId) {
    return res.status(400).json({ error: "Your account is not linked to a store" });
  }
  next();
}
router.use(needStore);

const createSchema = z.object({
  barcode: z.string().min(4),
  quantity: z.number().int().positive(),
  expiryDate: z.string().refine((v) => !isNaN(Date.parse(v)), "Invalid date"),
  price: z.number().positive().optional().nullable(),
});

const updateSchema = z.object({
  quantity: z.number().int().min(0).optional(),
  price: z.number().positive().optional().nullable(),
  status: z.enum(["ACTIVE", "SOLD", "DONATED", "EXPIRED"]).optional(),
});

// Add a batch of a product to this store's stock
router.post("/", async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const { barcode, quantity, expiryDate, price } = parsed.data;

  const product = await prisma.product.findUnique({ where: { barcode } });
  if (!product) {
    return res.status(404).json({ error: "Product not found. Save it first with POST /api/products" });
  }

  const batch = await prisma.batch.create({
    data: {
      productId: product.id,
      storeId: req.user.storeId,
      quantity,
      expiryDate: new Date(expiryDate),
      price: price ?? null,
    },
    include: { product: true },
  });
  res.status(201).json(withDays(batch));
});

// List batches, soonest expiry first (FEFO). Optional ?status=ACTIVE
router.get("/", async (req, res) => {
  const status = req.query.status || "ACTIVE";
  const batches = await prisma.batch.findMany({
    where: { storeId: req.user.storeId, status },
    include: { product: true },
    orderBy: { expiryDate: "asc" },
  });
  res.json(batches.map(withDays));
});

// Batches expiring within N days (default 7), including already expired ones
router.get("/expiring", async (req, res) => {
  const days = Number(req.query.days) || 7;
  const limit = new Date(Date.now() + days * 86400000);
  const batches = await prisma.batch.findMany({
    where: { storeId: req.user.storeId, status: "ACTIVE", expiryDate: { lte: limit } },
    include: { product: true },
    orderBy: { expiryDate: "asc" },
  });
  res.json(batches.map(withDays));
});

// Update quantity, price or status
router.patch("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const existing = await prisma.batch.findFirst({
    where: { id, storeId: req.user.storeId },
  });
  if (!existing) return res.status(404).json({ error: "Batch not found" });

  const batch = await prisma.batch.update({
    where: { id },
    data: parsed.data,
    include: { product: true },
  });
  res.json(withDays(batch));
});

// Delete a batch (managers only)
router.delete("/:id", requireRole("MANAGER"), async (req, res) => {
  const id = Number(req.params.id);
  const existing = await prisma.batch.findFirst({
    where: { id, storeId: req.user.storeId },
  });
  if (!existing) return res.status(404).json({ error: "Batch not found" });

  await prisma.donation.deleteMany({ where: { batchId: id } });
  await prisma.batch.delete({ where: { id } });
  res.json({ ok: true });
});

export default router;
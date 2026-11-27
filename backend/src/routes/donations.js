import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

router.use((req, res, next) => {
  if (!req.user.storeId) {
    return res.status(400).json({ error: "Your account is not linked to a store" });
  }
  next();
});

const createSchema = z.object({
  batchId: z.number().int(),
  ngoId: z.number().int(),
  quantity: z.number().int().positive(),
});

const statusSchema = z.object({
  status: z.enum(["ACCEPTED", "PICKED_UP"]),
});

const include = { ngo: true, batch: { include: { product: true } } };

// Create a donation request for a batch
router.post("/", async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const { batchId, ngoId, quantity } = parsed.data;

  const batch = await prisma.batch.findFirst({
    where: { id: batchId, storeId: req.user.storeId, status: "ACTIVE" },
  });
  if (!batch) return res.status(404).json({ error: "Active batch not found" });
  if (quantity > batch.quantity) {
    return res.status(400).json({ error: `Only ${batch.quantity} units available in this batch` });
  }

  const ngo = await prisma.ngo.findUnique({ where: { id: ngoId } });
  if (!ngo) return res.status(404).json({ error: "NGO not found" });

  const donation = await prisma.donation.create({
    data: { batchId, ngoId, quantity },
    include,
  });
  res.status(201).json(donation);
});

// List this store's donations, newest first
router.get("/", async (req, res) => {
  const donations = await prisma.donation.findMany({
    where: { batch: { storeId: req.user.storeId } },
    include,
    orderBy: { createdAt: "desc" },
  });
  res.json(donations);
});

// Move a donation forward: REQUESTED -> ACCEPTED -> PICKED_UP
router.patch("/:id/status", requireRole("MANAGER", "STAFF"), async (req, res) => {
  const id = Number(req.params.id);
  const parsed = statusSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const { status } = parsed.data;

  const donation = await prisma.donation.findFirst({
    where: { id, batch: { storeId: req.user.storeId } },
    include: { batch: true },
  });
  if (!donation) return res.status(404).json({ error: "Donation not found" });

  const allowed = { REQUESTED: "ACCEPTED", ACCEPTED: "PICKED_UP" };
  if (allowed[donation.status] !== status) {
    return res.status(400).json({
      error: `Cannot change status from ${donation.status} to ${status}`,
    });
  }

  if (status === "ACCEPTED") {
    const updated = await prisma.donation.update({
      where: { id },
      data: { status },
      include,
    });
    return res.json(updated);
  }

  // PICKED_UP: reduce the batch stock, and mark it DONATED if nothing is left
  const remaining = Math.max(0, donation.batch.quantity - donation.quantity);
  const [updated] = await prisma.$transaction([
    prisma.donation.update({ where: { id }, data: { status }, include }),
    prisma.batch.update({
      where: { id: donation.batchId },
      data: { quantity: remaining, status: remaining === 0 ? "DONATED" : "ACTIVE" },
    }),
  ]);
  res.json(updated);
});

export default router;
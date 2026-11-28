import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

const ngoSchema = z.object({
  name: z.string().min(1),
  contact: z.string().min(3),
  address: z.string().min(3),
});

// List all NGOs / food banks
router.get("/", async (req, res) => {
  const ngos = await prisma.ngo.findMany({ orderBy: { name: "asc" } });
  res.json(ngos);
});

// Add an NGO (managers only)
router.post("/", requireRole("MANAGER"), async (req, res) => {
  const parsed = ngoSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const ngo = await prisma.ngo.create({ data: parsed.data });
  res.status(201).json(ngo);
});

export default router;
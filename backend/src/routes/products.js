import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

async function lookupOpenFoodFacts(barcode) {
  try {
    const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(
      barcode
    )}.json?fields=product_name,brands,categories,image_url`;
    const r = await fetch(url, {
      headers: { "User-Agent": "FreshSave/1.0 (student project)" },
    });
    if (!r.ok) return null;
    const data = await r.json();
    if (data.status !== 1 || !data.product) return null;
    const p = data.product;
    const brand = p.brands ? p.brands.split(",")[0].trim() : "";
    const name = [brand, p.product_name].filter(Boolean).join(" ").trim();
    if (!name) return null;
    return {
      barcode,
      name,
      category: p.categories ? p.categories.split(",")[0].trim() : null,
      imageUrl: p.image_url || null,
    };
  } catch {
    return null;
  }
}

const productSchema = z.object({
  barcode: z.string().min(4),
  name: z.string().min(1),
  category: z.string().optional().nullable(),
  imageUrl: z.string().url().optional().nullable(),
});

// Look up a product by barcode: local DB first, then Open Food Facts
router.get("/:barcode", async (req, res) => {
  const { barcode } = req.params;

  const local = await prisma.product.findUnique({ where: { barcode } });
  if (local) return res.json({ source: "local", product: local });

  const found = await lookupOpenFoodFacts(barcode);
  if (found) return res.json({ source: "openfoodfacts", product: found });

  res.status(404).json({ error: "Product not found. Add it manually." });
});

// Save a product (create or update by barcode)
router.post("/", async (req, res) => {
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const { barcode, ...data } = parsed.data;

  const product = await prisma.product.upsert({
    where: { barcode },
    update: data,
    create: { barcode, ...data },
  });
  res.status(201).json(product);
});

// List all saved products
router.get("/", async (req, res) => {
  const products = await prisma.product.findMany({ orderBy: { name: "asc" } });
  res.json(products);
});

export default router;
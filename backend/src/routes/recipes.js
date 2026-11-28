import { Router } from "express";
import { prisma } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

// Built-in recipes so the feature works without any API key
const LOCAL = [
  {
    title: "Bread Pudding",
    keywords: ["bread", "milk", "egg"],
    ingredients: ["bread slices", "milk", "eggs", "sugar", "vanilla"],
    steps: ["Cube the bread.", "Whisk milk, eggs and sugar.", "Soak the bread, then bake at 180C for 35 minutes."],
  },
  {
    title: "French Toast",
    keywords: ["bread", "egg", "milk"],
    ingredients: ["bread", "eggs", "milk", "butter"],
    steps: ["Whisk eggs and milk.", "Dip bread slices.", "Pan-fry in butter until golden."],
  },
  {
    title: "Banana Bread",
    keywords: ["banana", "egg", "flour"],
    ingredients: ["ripe bananas", "flour", "eggs", "sugar", "butter"],
    steps: ["Mash the bananas.", "Mix with the other ingredients.", "Bake at 175C for 50 minutes."],
  },
  {
    title: "Banana Milkshake",
    keywords: ["banana", "milk"],
    ingredients: ["bananas", "milk", "sugar", "ice"],
    steps: ["Blend everything until smooth.", "Serve cold."],
  },
  {
    title: "Kheer (Rice Pudding)",
    keywords: ["milk", "rice"],
    ingredients: ["milk", "rice", "sugar", "cardamom"],
    steps: ["Simmer rice in milk until soft.", "Add sugar and cardamom.", "Cook until thick."],
  },
  {
    title: "Paneer Bhurji",
    keywords: ["paneer", "tomato", "onion"],
    ingredients: ["paneer", "tomato", "onion", "spices"],
    steps: ["Saute onion and tomato with spices.", "Crumble in the paneer.", "Cook for 5 minutes."],
  },
  {
    title: "Palak Paneer",
    keywords: ["spinach", "paneer"],
    ingredients: ["spinach", "paneer", "onion", "cream", "spices"],
    steps: ["Blanch and blend the spinach.", "Cook with onion and spices.", "Add paneer cubes and simmer."],
  },
  {
    title: "Tomato Soup",
    keywords: ["tomato"],
    ingredients: ["tomatoes", "onion", "garlic", "butter"],
    steps: ["Saute onion and garlic.", "Add tomatoes and simmer.", "Blend and season."],
  },
  {
    title: "Curd Rice",
    keywords: ["curd", "rice"],
    ingredients: ["cooked rice", "curd", "mustard seeds", "curry leaves"],
    steps: ["Mix rice with curd and salt.", "Temper with mustard seeds and curry leaves."],
  },
  {
    title: "Banana Lassi",
    keywords: ["curd", "banana"],
    ingredients: ["curd", "banana", "sugar"],
    steps: ["Blend all ingredients with a little water.", "Serve chilled."],
  },
  {
    title: "Spinach Omelette",
    keywords: ["spinach", "egg"],
    ingredients: ["eggs", "spinach", "onion", "salt"],
    steps: ["Chop the spinach and onion.", "Mix with beaten eggs.", "Cook in a pan on both sides."],
  },
  {
    title: "Egg Curry",
    keywords: ["egg", "tomato"],
    ingredients: ["boiled eggs", "tomato", "onion", "spices"],
    steps: ["Make a tomato-onion masala.", "Add boiled eggs.", "Simmer for 5 minutes."],
  },
];

function localRecipes(names) {
  const lower = names.map((n) => n.toLowerCase());
  return LOCAL.map((r) => {
    const used = r.keywords.filter((k) => lower.some((n) => n.includes(k)));
    return { ...r, used };
  })
    .filter((r) => r.used.length > 0)
    .sort((a, b) => b.used.length - a.used.length)
    .slice(0, 5)
    .map((r) => ({
      title: r.title,
      usedIngredients: r.used,
      ingredients: r.ingredients,
      steps: r.steps,
    }));
}

async function spoonacularRecipes(names) {
  const key = process.env.SPOONACULAR_KEY;
  if (!key) return null;
  try {
    const url =
      "https://api.spoonacular.com/recipes/findByIngredients" +
      `?ingredients=${encodeURIComponent(names.join(","))}&number=5&ranking=2&apiKey=${key}`;
    const r = await fetch(url);
    if (!r.ok) return null;
    const data = await r.json();
    return data.map((x) => ({
      id: x.id,
      title: x.title,
      image: x.image,
      usedIngredients: x.usedIngredients.map((i) => i.name),
      missingIngredients: x.missedIngredients.map((i) => i.name),
    }));
  } catch {
    return null;
  }
}

async function getRecipes(names) {
  const online = await spoonacularRecipes(names);
  if (online && online.length) return { source: "spoonacular", recipes: online };
  return { source: "local", recipes: localRecipes(names) };
}

// GET /api/recipes?ingredients=milk,bread
router.get("/", async (req, res) => {
  const names = String(req.query.ingredients || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (names.length === 0) {
    return res.status(400).json({ error: "Pass ?ingredients=milk,bread" });
  }
  res.json(await getRecipes(names));
});

// GET /api/recipes/batch/:id  (recipes for one near-expiry batch)
router.get("/batch/:id", async (req, res) => {
  const batch = await prisma.batch.findFirst({
    where: { id: Number(req.params.id), storeId: req.user.storeId },
    include: { product: true },
  });
  if (!batch) return res.status(404).json({ error: "Batch not found" });
  const result = await getRecipes([batch.product.name]);
  res.json({ product: batch.product.name, ...result });
});

export default router;
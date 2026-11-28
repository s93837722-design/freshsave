import "dotenv/config";
import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.js";
import productRoutes from "./routes/products.js";
import batchRoutes from "./routes/batches.js";
import analyticsRoutes from "./routes/analytics.js";
import ngoRoutes from "./routes/ngos.js";
import ngoNearbyRoutes from "./routes/ngoNearby.js";
import donationRoutes from "./routes/donations.js";
import suggestionRoutes from "./routes/suggestions.js";
import recipeRoutes from "./routes/recipes.js";
import statsRoutes from "./routes/stats.js";
import dealsRoutes from "./routes/deals.js";
import { startJobs } from "./jobs.js";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => res.json({ ok: true }));
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/batches", batchRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/ngos/nearby", ngoNearbyRoutes);
app.use("/api/ngos", ngoRoutes);
app.use("/api/donations", donationRoutes);
app.use("/api/suggestions", suggestionRoutes);
app.use("/api/recipes", recipeRoutes);
app.use("/api/stats", statsRoutes);
app.use("/api/deals", dealsRoutes);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`API running on http://localhost:${PORT}`);
  startJobs();
});
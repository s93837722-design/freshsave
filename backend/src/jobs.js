import cron from "node-cron";
import { prisma } from "./db.js";

const DAY = 86400000;

// Mark active batches whose expiry date has passed as EXPIRED
export async function expireOldBatches() {
  const cutoff = new Date(Date.now() - DAY);
  const result = await prisma.batch.updateMany({
    where: { status: "ACTIVE", expiryDate: { lte: cutoff } },
    data: { status: "EXPIRED" },
  });
  return result.count;
}

// Count batches per store that expire within the next N days
export async function expiringSoonReport(days = 3) {
  const limit = new Date(Date.now() + days * DAY);
  const rows = await prisma.batch.groupBy({
    by: ["storeId"],
    where: { status: "ACTIVE", expiryDate: { lte: limit } },
    _count: true,
    _sum: { quantity: true },
  });
  return rows.map((r) => ({
    storeId: r.storeId,
    batches: r._count,
    units: r._sum.quantity || 0,
  }));
}

export async function runDailyJob() {
  try {
    const expired = await expireOldBatches();
    const report = await expiringSoonReport(3);
    console.log(`[daily job] marked ${expired} batch(es) as EXPIRED`);
    for (const r of report) {
      console.log(
        `[daily job] store ${r.storeId}: ${r.batches} batch(es), ${r.units} units expire within 3 days`
      );
    }
  } catch (err) {
    console.error("[daily job] failed:", err);
  }
}

export function startJobs() {
  // Run once at startup, then every day at 6:00 AM
  runDailyJob();
  cron.schedule("0 6 * * *", runDailyJob);
}
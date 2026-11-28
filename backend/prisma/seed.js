import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const day = (n) => new Date(Date.now() + n * 86400000);

const products = [
  { barcode: "8900000000001", name: "Fresh Milk 1L", category: "Dairy" },
  { barcode: "8900000000002", name: "Whole Wheat Bread", category: "Bakery" },
  { barcode: "8900000000003", name: "Curd 400g", category: "Dairy" },
  { barcode: "8900000000004", name: "Bananas", category: "Fruits" },
  { barcode: "8900000000005", name: "Tomato", category: "Vegetables" },
  { barcode: "8900000000006", name: "Paneer 200g", category: "Dairy" },
  { barcode: "8900000000007", name: "Spinach", category: "Vegetables" },
  { barcode: "8900000000008", name: "Eggs (6 pack)", category: "Eggs" },
  { barcode: "8900000000009", name: "Basmati Rice 5kg", category: "Grocery" },
];

// [barcode, quantity, days until expiry, price]
const batches = [
  ["8900000000001", 40, 1, 28],
  ["8900000000001", 8, -1, 28],
  ["8900000000002", 30, 2, 45],
  ["8900000000002", 20, 8, 45],
  ["8900000000003", 25, 3, 40],
  ["8900000000003", 30, 15, 40],
  ["8900000000004", 50, 2, 6],
  ["8900000000005", 60, 4, 30],
  ["8900000000006", 20, 5, 90],
  ["8900000000007", 35, 6, 20],
  ["8900000000008", 48, 9, 72],
  ["8900000000009", 15, 120, 480],
];

const ngos = [
  { name: "Annadaan Foundation", contact: "9123456780", address: "Temple Street, Shivamogga", latitude: 13.9299, longitude: 75.5681 },
  { name: "Seva Kitchen", contact: "9988776655", address: "Gandhi Nagar, Bengaluru", latitude: 12.9767, longitude: 77.5713 },
];

async function main() {
  const user = await prisma.user.findUnique({ where: { email: "manager@test.com" } });
  let storeId = user?.storeId;
  if (!storeId) {
    const store = await prisma.store.create({ data: { name: "Demo Store" } });
    storeId = store.id;
  }

  const productIds = {};
  for (const p of products) {
    const row = await prisma.product.upsert({
      where: { barcode: p.barcode },
      update: p,
      create: p,
    });
    productIds[p.barcode] = row.id;
  }

  // Replace this store's test batches with the demo batches
  await prisma.donation.deleteMany({ where: { batch: { storeId } } });
  await prisma.batch.deleteMany({ where: { storeId } });

  for (const [barcode, quantity, days, price] of batches) {
    await prisma.batch.create({
      data: {
        productId: productIds[barcode],
        storeId,
        quantity,
        price,
        expiryDate: day(days),
      },
    });
  }

  // Add demo NGOs, or update them with coordinates if they already exist
  for (const n of ngos) {
    const exists = await prisma.ngo.findFirst({ where: { name: n.name } });
    if (exists) await prisma.ngo.update({ where: { id: exists.id }, data: n });
    else await prisma.ngo.create({ data: n });
  }

  // ---- Older history so the waste trend chart has several weeks ----
  const ngo = await prisma.ngo.findFirst();

  // Monday of the current week
  const monday = new Date();
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));

  // Index 0 = 7 weeks ago ... index 6 = last week
  const expiredPerWeek = [30, 26, 22, 18, 15, 11, 9];
  const donatedPerWeek = [5, 12, 18, 25, 30, 34, 38];
  const productList = Object.values(productIds);

  for (let i = 0; i < 7; i++) {
    const weeksAgo = 7 - i;
    const when = new Date(monday);
    when.setDate(when.getDate() - weeksAgo * 7 + 2); // Wednesday of that week
    when.setHours(12, 0, 0, 0);

    // Stock that expired that week
    await prisma.batch.create({
      data: {
        productId: productList[i % productList.length],
        storeId,
        quantity: expiredPerWeek[i],
        price: 30,
        expiryDate: when,
        status: "EXPIRED",
      },
    });

    // A donation completed that week
    const donated = await prisma.batch.create({
      data: {
        productId: productList[(i + 3) % productList.length],
        storeId,
        quantity: 0,
        price: 30,
        expiryDate: when,
        status: "DONATED",
      },
    });
    await prisma.donation.create({
      data: {
        batchId: donated.id,
        ngoId: ngo.id,
        quantity: donatedPerWeek[i],
        status: "PICKED_UP",
        createdAt: when,
      },
    });
  }

  console.log(`Seeded demo data for store ${storeId}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
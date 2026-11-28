import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const user = await prisma.user.findUnique({ where: { email: "manager@test.com" } });
  if (!user?.storeId) throw new Error("Register manager@test.com with a store first");
  await prisma.store.update({
    where: { id: user.storeId },
    data: { address: "MG Road, Bengaluru", latitude: 12.9756, longitude: 77.6050 },
  });
  console.log(`Store ${user.storeId} location saved`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
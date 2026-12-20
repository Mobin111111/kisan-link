import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function cleanup() {
  console.log('Starting cleanup of demo data...');

  // Demo prefixes defined in seed.ts
  const demoFarmerPrefix = '900000';
  const demoBuyerPrefix = '910000';
  const demoAdminPhone = '9900000001';

  // Find all demo user IDs
  const demoUsers = await prisma.user.findMany({
    where: {
      OR: [
        { phone: { startsWith: demoFarmerPrefix } },
        { phone: { startsWith: demoBuyerPrefix } },
        { phone: demoAdminPhone }
      ]
    },
    select: { id: true }
  });

  const demoUserIds = demoUsers.map(u => u.id);

  if (demoUserIds.length === 0) {
    console.log('No demo users found.');
    return;
  }

  console.log(`Found ${demoUserIds.length} demo users. Deleting associated data...`);

  // 1. Delete Transactions
  const deletedTxs = await prisma.transaction.deleteMany({ 
    where: { OR: [ { buyerId: { in: demoUserIds } }, { farmerId: { in: demoUserIds } } ] } 
  });
  console.log(`Deleted ${deletedTxs.count} transactions.`);

  // 2. Delete Offers
  const deletedOffers = await prisma.offer.deleteMany({ 
    where: { OR: [ { buyerId: { in: demoUserIds } }, { farmerId: { in: demoUserIds } } ] } 
  });
  console.log(`Deleted ${deletedOffers.count} offers.`);

  // 3. Delete Listings and Requirements
  const deletedListings = await prisma.cropListing.deleteMany({ where: { farmerId: { in: demoUserIds } } });
  console.log(`Deleted ${deletedListings.count} listings.`);
  
  const deletedReqs = await prisma.requirement.deleteMany({ where: { buyerId: { in: demoUserIds } } });
  console.log(`Deleted ${deletedReqs.count} requirements.`);

  // 4. Delete Users
  const deletedUsers = await prisma.user.deleteMany({
    where: { id: { in: demoUserIds } }
  });

  console.log(`Cleaned up ${deletedUsers.count} demo users.`);
}

cleanup()
  .catch((e) => {
    console.error('Cleanup failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

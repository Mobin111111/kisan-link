import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function cleanupAll() {
  console.log('WARNING: DELETING ALL DATA FROM DATABASE...');
  
  // Order is critical due to Foreign Key Constraints (Relationships)
  // We must delete children before parents.
  
  await prisma.transaction.deleteMany({});
  console.log('Transactions deleted.');
  
  await prisma.offer.deleteMany({});
  console.log('Offers deleted.');
  
  await prisma.cropListing.deleteMany({});
  console.log('Listings deleted.');
  
  await prisma.requirement.deleteMany({});
  console.log('Requirements deleted.');
  
  await prisma.user.deleteMany({});
  console.log('Users deleted.');

  console.log('FULL WIPE COMPLETE. Database is empty.');
}

cleanupAll()
  .catch((e) => {
    console.error('Cleanup failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

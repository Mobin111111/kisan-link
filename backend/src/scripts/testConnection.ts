import { prisma } from '../db/client.js';

async function main() {
  console.log('Testing DB connection...');

  // Raw query check — fastest DB liveness test
  await prisma.$queryRaw`SELECT 1 as ok`;
  console.log('Raw query ok — DB is reachable');

  // Insert + select a test user — proves real read/write (phone max 15 chars)
  const testPhone = `t_${String(Date.now()).slice(-12)}`;

  const user = await prisma.user.create({
    data: {
      phone: testPhone,
      passwordHash: '$2a$10$testhash_placeholder_not_used_for_real_auth',
      name: 'Test Farmer',
      role: 'farmer',
      location: 'Sehore, MP',
      lat: 23.2,
      lng: 77.08,
      isVerified: false,
    },
  });
  console.log('Created user:', user.id, user.phone);

  const fetched = await prisma.user.findUnique({ where: { id: user.id } });
  console.log('Fetched user:', fetched?.name, fetched?.phone);

  // Cleanup — so test does not pollute real data
  await prisma.user.delete({ where: { id: user.id } });
  console.log('Deleted test user — cleanup done');

  console.log('DB read/write verified successfully');
}

main()
  .catch((err) => {
    console.error('DB test failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

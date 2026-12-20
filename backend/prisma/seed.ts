import 'dotenv/config';
import { PrismaClient, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const DEMO_PASSWORD = 'Demo@1234';

// Real MP district centers — enables meaningful Haversine distance
const LOCS = {
  Sehore: { name: 'Sehore, MP', lat: 23.2016, lng: 77.0851 },
  Bhopal: { name: 'Bhopal, MP', lat: 23.2599, lng: 77.4126 },
  Indore: { name: 'Indore, MP', lat: 22.7196, lng: 75.8577 },
  Ujjain: { name: 'Ujjain, MP', lat: 23.1793, lng: 75.7849 },
  Dewas: { name: 'Dewas, MP', lat: 22.9657, lng: 76.0611 },
  Vidisha: { name: 'Vidisha, MP', lat: 23.525, lng: 77.808 },
} as const;

// RULES.md: demo data must be clearly identifiable — 900000/910000 prefix + "[DEMO]" name, no schema change
const farmers = [
  { phone: '9000000001', name: '[DEMO] Ramesh Patel', role: UserRole.farmer, loc: 'Sehore' as const, rating: 4.8, totalTransactions: 22 },
  { phone: '9000000002', name: '[DEMO] Sunita Verma', role: UserRole.farmer, loc: 'Bhopal' as const, rating: 4.2, totalTransactions: 14 },
  { phone: '9000000003', name: '[DEMO] Arjun Meena', role: UserRole.farmer, loc: 'Indore' as const, rating: 3.6, totalTransactions: 6 },
  { phone: '9000000004', name: '[DEMO] Lakhan Singh', role: UserRole.farmer, loc: 'Ujjain' as const, rating: 4.9, totalTransactions: 31 },
  { phone: '9000000005', name: '[DEMO] Geeta Yadav', role: UserRole.farmer, loc: 'Dewas' as const, rating: 2.9, totalTransactions: 3 },
  { phone: '9000000006', name: '[DEMO] Prakash Rathod', role: UserRole.farmer, loc: 'Vidisha' as const, rating: 3.9, totalTransactions: 9 },
  { phone: '9000000007', name: '[DEMO] Mohan Kushwah', role: UserRole.farmer, loc: 'Sehore' as const, rating: 4.5, totalTransactions: 18 },
  { phone: '9000000008', name: '[DEMO] Kamla Bai', role: UserRole.farmer, loc: 'Indore' as const, rating: 3.2, totalTransactions: 4 },
];

const buyers = [
  { phone: '9100000001', name: '[DEMO] Bhopal Agro Traders', role: UserRole.buyer, loc: 'Bhopal' as const, rating: 4.6, totalTransactions: 40 },
  { phone: '9100000002', name: '[DEMO] Indore Mandi Co.', role: UserRole.buyer, loc: 'Indore' as const, rating: 4.1, totalTransactions: 27 },
  { phone: '9100000003', name: '[DEMO] Sehore Krishi Kendra', role: UserRole.buyer, loc: 'Sehore' as const, rating: 3.8, totalTransactions: 15 },
  { phone: '9100000004', name: '[DEMO] Ujjain Food Corp', role: UserRole.buyer, loc: 'Ujjain' as const, rating: 4.3, totalTransactions: 33 },
  { phone: '9100000005', name: '[DEMO] Vidisha Dall Mill', role: UserRole.buyer, loc: 'Vidisha' as const, rating: 3.3, totalTransactions: 7 },
  { phone: '9100000006', name: '[DEMO] Dewas Oil & Grains', role: UserRole.buyer, loc: 'Dewas' as const, rating: 4.7, totalTransactions: 29 },
];

const admins = [
  { phone: '9900000001', name: '[DEMO] Platform Admin', role: UserRole.admin, loc: 'Bhopal' as const, rating: 5.0, totalTransactions: 0 },
];

type ListingSeed = {
  farmerPhone: string;
  cropName: string;
  variety: string;
  grade: string;
  quantityQuintals: number;
  askingPricePerQ: number;
  pickupTerms: 'buyer_pickup' | 'farmer_delivery';
  harvestDate: string;
};

// Prices in INR/q — MSP-adjacent MP mandi demo values (not live Agmarknet)
const listings: ListingSeed[] = [
  // Wheat cluster — Sehore/Bhopal belt (3 listings for ranking)
  { farmerPhone: '9000000001', cropName: 'Wheat', variety: 'Sharbati', grade: 'A', quantityQuintals: 45, askingPricePerQ: 2550, pickupTerms: 'buyer_pickup', harvestDate: '2026-03-15' },
  { farmerPhone: '9000000002', cropName: 'Wheat', variety: 'Lokwan', grade: 'B', quantityQuintals: 60, askingPricePerQ: 2380, pickupTerms: 'farmer_delivery', harvestDate: '2026-03-20' },
  { farmerPhone: '9000000007', cropName: 'Wheat', variety: 'Sharbati', grade: 'A', quantityQuintals: 25, askingPricePerQ: 2680, pickupTerms: 'buyer_pickup', harvestDate: '2026-03-10' },
  // Soybean — Indore/Dewas (3 grades)
  { farmerPhone: '9000000003', cropName: 'Soybean', variety: 'JS-335', grade: 'A', quantityQuintals: 35, askingPricePerQ: 4650, pickupTerms: 'farmer_delivery', harvestDate: '2026-10-05' },
  { farmerPhone: '9000000005', cropName: 'Soybean', variety: 'JS-9560', grade: 'B', quantityQuintals: 50, askingPricePerQ: 4300, pickupTerms: 'buyer_pickup', harvestDate: '2026-10-12' },
  { farmerPhone: '9000000008', cropName: 'Soybean', variety: 'JS-335', grade: 'C', quantityQuintals: 15, askingPricePerQ: 4100, pickupTerms: 'farmer_delivery', harvestDate: '2026-10-01' },
  // Gram
  { farmerPhone: '9000000004', cropName: 'Gram', variety: 'Desi', grade: 'A', quantityQuintals: 30, askingPricePerQ: 5450, pickupTerms: 'buyer_pickup', harvestDate: '2026-02-28' },
  { farmerPhone: '9000000006', cropName: 'Gram', variety: 'Kabuli', grade: 'B', quantityQuintals: 20, askingPricePerQ: 5200, pickupTerms: 'farmer_delivery', harvestDate: '2026-03-05' },
  // Mustard
  { farmerPhone: '9000000001', cropName: 'Mustard', variety: 'Pusa Bold', grade: 'A', quantityQuintals: 18, askingPricePerQ: 5800, pickupTerms: 'buyer_pickup', harvestDate: '2026-02-20' },
  // Rice
  { farmerPhone: '9000000003', cropName: 'Rice', variety: 'Basmati', grade: 'A', quantityQuintals: 40, askingPricePerQ: 3500, pickupTerms: 'farmer_delivery', harvestDate: '2026-11-10' },
  { farmerPhone: '9000000006', cropName: 'Rice', variety: 'IR-64', grade: 'B', quantityQuintals: 55, askingPricePerQ: 3250, pickupTerms: 'buyer_pickup', harvestDate: '2026-11-15' },
  // Maize
  { farmerPhone: '9000000002', cropName: 'Maize', variety: 'Hybrid', grade: 'B', quantityQuintals: 70, askingPricePerQ: 2250, pickupTerms: 'farmer_delivery', harvestDate: '2026-09-20' },
  { farmerPhone: '9000000007', cropName: 'Maize', variety: 'Desi', grade: 'C', quantityQuintals: 22, askingPricePerQ: 2100, pickupTerms: 'buyer_pickup', harvestDate: '2026-09-18' },
  // Cotton — deliberate no-match (no buyer wants Cotton)
  { farmerPhone: '9000000004', cropName: 'Cotton', variety: 'Bt Cotton', grade: 'A', quantityQuintals: 28, askingPricePerQ: 7200, pickupTerms: 'buyer_pickup', harvestDate: '2026-10-20' },
];

type RequirementSeed = {
  buyerPhone: string;
  cropName: string;
  minQuantity: number;
  targetGrade: string;
  maxBudgetPerQ: number;
  maxDistanceKm: number;
  preferredLogistics: 'buyer_pickup' | 'farmer_delivery';
  validTill: string;
};

const requirements: RequirementSeed[] = [
  // Wheat — 3 with different budgets/distances/logistics for Net Revenue ranking
  { buyerPhone: '9100000001', cropName: 'Wheat', minQuantity: 40, targetGrade: 'A', maxBudgetPerQ: 2700, maxDistanceKm: 60, preferredLogistics: 'buyer_pickup', validTill: '2026-12-31' },
  { buyerPhone: '9100000002', cropName: 'Wheat', minQuantity: 30, targetGrade: 'B', maxBudgetPerQ: 2500, maxDistanceKm: 100, preferredLogistics: 'farmer_delivery', validTill: '2026-12-15' },
  { buyerPhone: '9100000003', cropName: 'Wheat', minQuantity: 20, targetGrade: 'A', maxBudgetPerQ: 2600, maxDistanceKm: 40, preferredLogistics: 'buyer_pickup', validTill: '2026-11-30' },
  // Soybean — 2
  { buyerPhone: '9100000004', cropName: 'Soybean', minQuantity: 30, targetGrade: 'A', maxBudgetPerQ: 4800, maxDistanceKm: 80, preferredLogistics: 'farmer_delivery', validTill: '2026-12-31' },
  { buyerPhone: '9100000006', cropName: 'Soybean', minQuantity: 25, targetGrade: 'B', maxBudgetPerQ: 4450, maxDistanceKm: 50, preferredLogistics: 'buyer_pickup', validTill: '2026-12-20' },
  // Gram
  { buyerPhone: '9100000005', cropName: 'Gram', minQuantity: 15, targetGrade: 'A', maxBudgetPerQ: 5600, maxDistanceKm: 70, preferredLogistics: 'buyer_pickup', validTill: '2026-12-31' },
  { buyerPhone: '9100000002', cropName: 'Gram', minQuantity: 25, targetGrade: 'B', maxBudgetPerQ: 5300, maxDistanceKm: 90, preferredLogistics: 'farmer_delivery', validTill: '2026-11-30' },
  // Mustard
  { buyerPhone: '9100000001', cropName: 'Mustard', minQuantity: 10, targetGrade: 'A', maxBudgetPerQ: 5950, maxDistanceKm: 60, preferredLogistics: 'buyer_pickup', validTill: '2026-12-10' },
  // Rice
  { buyerPhone: '9100000003', cropName: 'Rice', minQuantity: 35, targetGrade: 'A', maxBudgetPerQ: 3650, maxDistanceKm: 100, preferredLogistics: 'farmer_delivery', validTill: '2026-12-31' },
  // Maize
  { buyerPhone: '9100000006', cropName: 'Maize', minQuantity: 50, targetGrade: 'B', maxBudgetPerQ: 2400, maxDistanceKm: 80, preferredLogistics: 'buyer_pickup', validTill: '2026-12-31' },
  // Turmeric — deliberate no-match (no farmer grows Turmeric)
  { buyerPhone: '9100000004', cropName: 'Turmeric', minQuantity: 10, targetGrade: 'A', maxBudgetPerQ: 8000, maxDistanceKm: 100, preferredLogistics: 'buyer_pickup', validTill: '2026-12-31' },
];

async function main() {
  console.log('Seeding Kisan Link demo data...');
  console.log(`Demo password for all seed users: ${DEMO_PASSWORD}`);
  console.log(`Farmers: ${farmers.length}, Buyers: ${buyers.length}, Listings: ${listings.length}, Requirements: ${requirements.length}`);

  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);

  // 1. Upsert users by phone — idempotent, no duplicates on rerun
  const phoneToId = new Map<string, string>();
  for (const u of [...farmers, ...buyers, ...admins]) {
    const loc = LOCS[u.loc];
    const user = await prisma.user.upsert({
      where: { phone: u.phone },
      update: {
        name: u.name,
        role: u.role,
        location: loc.name,
        lat: loc.lat,
        lng: loc.lng,
        rating: u.rating,
        totalTransactions: u.totalTransactions,
        passwordHash: hash,
      },
      create: {
        phone: u.phone,
        passwordHash: hash,
        name: u.name,
        role: u.role,
        location: loc.name,
        lat: loc.lat,
        lng: loc.lng,
        rating: u.rating,
        totalTransactions: u.totalTransactions,
      },
    });
    phoneToId.set(u.phone, user.id);
  }
  console.log('Users upserted:', phoneToId.size);

  // 2. Idempotent listings/requirements — delete existing demo records then recreate
  const demoFarmerIds = farmers.map((f) => phoneToId.get(f.phone)!);
  const demoBuyerIds = buyers.map((b) => phoneToId.get(b.phone)!);

  const deletedListings = await prisma.cropListing.deleteMany({ where: { farmerId: { in: demoFarmerIds } } });
  const deletedReqs = await prisma.requirement.deleteMany({ where: { buyerId: { in: demoBuyerIds } } });
  console.log(`Cleared previous demo: ${deletedListings.count} listings, ${deletedReqs.count} requirements`);

  for (const l of listings) {
    const farmerId = phoneToId.get(l.farmerPhone);
    if (!farmerId) throw new Error(`Farmer phone not found: ${l.farmerPhone}`);
    await prisma.cropListing.create({
      data: {
        farmerId,
        cropName: l.cropName,
        variety: l.variety,
        grade: l.grade,
        quantityQuintals: l.quantityQuintals,
        askingPricePerQ: l.askingPricePerQ,
        pickupTerms: l.pickupTerms as any,
        harvestDate: new Date(l.harvestDate),
        status: 'active',
      },
    });
  }
  console.log(`Created ${listings.length} crop listings`);

  for (const r of requirements) {
    const buyerId = phoneToId.get(r.buyerPhone);
    if (!buyerId) throw new Error(`Buyer phone not found: ${r.buyerPhone}`);
    await prisma.requirement.create({
      data: {
        buyerId,
        cropName: r.cropName,
        minQuantity: r.minQuantity,
        targetGrade: r.targetGrade,
        maxBudgetPerQ: r.maxBudgetPerQ,
        maxDistanceKm: r.maxDistanceKm,
        preferredLogistics: r.preferredLogistics as any,
        validTill: new Date(r.validTill),
        status: 'active',
      },
    });
  }
  console.log(`Created ${requirements.length} requirements`);

  const counts = {
    demoUsers: await prisma.user.count({ where: { phone: { startsWith: '900000' } } }) + await prisma.user.count({ where: { phone: { startsWith: '910000' } } }),
    demoListings: await prisma.cropListing.count({ where: { farmerId: { in: demoFarmerIds } } }),
    demoRequirements: await prisma.requirement.count({ where: { buyerId: { in: demoBuyerIds } } }),
  };
  console.log('Validation counts (demo only):', counts);

  const sampleListing = await prisma.cropListing.findFirst({ where: { farmerId: demoFarmerIds[0] }, select: { id: true, cropName: true } });
  const sampleReq = await prisma.requirement.findFirst({ where: { buyerId: demoBuyerIds[0] }, select: { id: true, cropName: true } });
  console.log('Sample listing for best-place-to-sell:', sampleListing);
  console.log('Sample requirement for matching-farmers:', sampleReq);
  console.log('Seed complete. Demo login: any 9000000001-9000000008 / 9100000001-9100000006 / admin 9900000001 password:', DEMO_PASSWORD);
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

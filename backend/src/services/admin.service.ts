import { prisma } from '../db/client.js';
import { sanitizeUser } from './auth.service.js';

function makeHttpError(message: string, statusCode: number): Error & { statusCode: number } {
  const err = new Error(message) as Error & { statusCode: number };
  err.statusCode = statusCode;
  return err;
}

export async function getAdminOverview() {
  const [users, listings, requirements, offers, transactions] = await Promise.all([
    prisma.user.findMany({
      select: {
        id: true,
        phone: true,
        name: true,
        role: true,
        location: true,
        isVerified: true,
        rating: true,
        totalTransactions: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.cropListing.findMany({
      include: {
        farmer: { select: { id: true, name: true, location: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.requirement.findMany({
      include: {
        buyer: { select: { id: true, name: true, location: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.offer.findMany({
      orderBy: { createdAt: 'desc' },
    }),
    prisma.transaction.findMany({
      include: {
        offer: {
          include: {
            buyer: { select: { id: true, name: true } },
            listing: {
              include: {
                farmer: { select: { id: true, name: true } },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  const farmers = users.filter((u) => u.role === 'farmer');
  const buyers = users.filter((u) => u.role === 'buyer');
  const verifiedUsers = users.filter((u) => u.isVerified).length;
  const activeListings = listings.filter((l) => l.status === 'active').length;
  const activeRequirements = requirements.filter((r) => r.status === 'active').length;
  const completedTransactions = transactions.filter((t) => t.stage === 'completed').length;
  const totalTransactionVolume = transactions.reduce(
    (sum, t) => sum + Number(t.totalAmount || 0),
    0
  );

  return {
    summary: {
      totalFarmers: farmers.length,
      totalBuyers: buyers.length,
      verifiedUsers,
      activeListings,
      totalListings: listings.length,
      activeRequirements,
      totalOffers: offers.length,
      totalTransactions: transactions.length,
      completedTransactions,
      totalTransactionVolume: Number(totalTransactionVolume.toFixed(2)),
    },
    users,
    listings: listings.map((l) => ({
      id: l.id,
      cropName: l.cropName,
      variety: l.variety,
      grade: l.grade,
      quantityQuintals: l.quantityQuintals,
      askingPricePerQ: l.askingPricePerQ,
      status: l.status,
      farmerName: l.farmer?.name ?? 'Farmer',
      location: l.farmer?.location ?? '',
      createdAt: l.createdAt,
    })),
    transactions: transactions.map((t) => ({
      id: t.id,
      cropName: t.offer?.listing?.cropName ?? '',
      quantityQuintals: t.offer?.quantity ?? 0,
      totalAmount: t.totalAmount,
      stage: t.stage,
      deliveryMode: t.deliveryMode,
      farmerName: t.offer?.listing?.farmer?.name ?? 'Farmer',
      buyerName: t.offer?.buyer?.name ?? 'Buyer',
      createdAt: t.createdAt,
    })),
  };
}

export async function setUserVerification(userId: string, isVerified: boolean) {
  const existing = await prisma.user.findUnique({ where: { id: userId } });
  if (!existing) {
    throw makeHttpError('User not found', 404);
  }
  const updated = await prisma.user.update({
    where: { id: userId },
    data: { isVerified },
  });
  return sanitizeUser(updated);
}

export async function updateListingStatusAdmin(
  listingId: string,
  status: 'active' | 'sold' | 'expired'
) {
  const existing = await prisma.cropListing.findUnique({ where: { id: listingId } });
  if (!existing) {
    throw makeHttpError('CropListing not found', 404);
  }
  return prisma.cropListing.update({
    where: { id: listingId },
    data: { status },
  });
}

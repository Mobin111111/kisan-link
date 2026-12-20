import { prisma } from '../db/client.js';

export interface CropAnalyticsItem {
  cropName: string;
  count: number;
  totalQuantityQ: number;
  avgPricePerQ: number;
  realizedValue: number;
}

export interface FarmerAnalytics {
  role: 'farmer';
  totalListings: number;
  activeListings: number;
  soldListings: number;
  totalOffersReceived: number;
  acceptedOffers: number;
  rejectedOffers: number;
  offerAcceptanceRate: number;
  completedTransactions: number;
  activeTransactions: number;
  totalGrossRevenue: number;
  totalNetRevenue: number;
  avgPricePerQ: number;
  cropBreakdown: CropAnalyticsItem[];
}

export interface BuyerAnalytics {
  role: 'buyer';
  totalRequirements: number;
  activeRequirements: number;
  fulfilledRequirements: number;
  totalOffersSent: number;
  acceptedOffers: number;
  rejectedOffers: number;
  offerAcceptanceRate: number;
  completedTransactions: number;
  activeTransactions: number;
  totalSpend: number;
  totalQuantityPurchasedQ: number;
  avgPricePerQ: number;
  cropBreakdown: CropAnalyticsItem[];
}

export async function getFarmerAnalytics(farmerId: string): Promise<FarmerAnalytics> {
  const [listings, offers, transactions] = await Promise.all([
    prisma.cropListing.findMany({ where: { farmerId } }),
    prisma.offer.findMany({
      where: { listing: { farmerId } },
      include: { listing: true },
    }),
    prisma.transaction.findMany({
      where: { offer: { listing: { farmerId } } },
      include: { offer: { include: { listing: true } } },
    }),
  ]);

  const activeListings = listings.filter((l) => l.status === 'active').length;
  const soldListings = listings.filter((l) => l.status === 'sold').length;

  const acceptedOffers = offers.filter((o) => o.status === 'accepted').length;
  const rejectedOffers = offers.filter((o) => o.status === 'rejected').length;
  const finalizedOffers = acceptedOffers + rejectedOffers;
  const offerAcceptanceRate =
    finalizedOffers > 0 ? Math.round((acceptedOffers / finalizedOffers) * 100) : 0;

  const completedTransactions = transactions.filter((t) => t.stage === 'completed').length;
  const activeTransactions = transactions.length - completedTransactions;

  const totalGrossRevenue = transactions.reduce((sum, t) => sum + Number(t.totalAmount || 0), 0);
  const totalNetRevenue = transactions.reduce(
    (sum, t) => sum + Number(t.offer?.netTotal ?? t.totalAmount ?? 0),
    0
  );
  const totalSoldQty = transactions.reduce(
    (sum, t) => sum + Number(t.offer?.quantity ?? 0),
    0
  );
  const avgPricePerQ = totalSoldQty > 0 ? Math.round(totalGrossRevenue / totalSoldQty) : 0;

  const cropMap = new Map<
    string,
    { count: number; totalQty: number; priceSum: number; realized: number }
  >();
  for (const l of listings) {
    const entry = cropMap.get(l.cropName) ?? {
      count: 0,
      totalQty: 0,
      priceSum: 0,
      realized: 0,
    };
    entry.count += 1;
    entry.totalQty += Number(l.quantityQuintals);
    entry.priceSum += Number(l.askingPricePerQ);
    cropMap.set(l.cropName, entry);
  }
  for (const t of transactions) {
    const crop = t.offer?.listing?.cropName;
    if (!crop) continue;
    const entry = cropMap.get(crop) ?? {
      count: 0,
      totalQty: 0,
      priceSum: 0,
      realized: 0,
    };
    entry.realized += Number(t.offer?.netTotal ?? t.totalAmount ?? 0);
    cropMap.set(crop, entry);
  }

  const cropBreakdown: CropAnalyticsItem[] = Array.from(cropMap.entries()).map(
    ([cropName, v]) => ({
      cropName,
      count: v.count,
      totalQuantityQ: Number(v.totalQty.toFixed(1)),
      avgPricePerQ: v.count > 0 ? Math.round(v.priceSum / v.count) : 0,
      realizedValue: Number(v.realized.toFixed(2)),
    })
  );

  return {
    role: 'farmer',
    totalListings: listings.length,
    activeListings,
    soldListings,
    totalOffersReceived: offers.length,
    acceptedOffers,
    rejectedOffers,
    offerAcceptanceRate,
    completedTransactions,
    activeTransactions,
    totalGrossRevenue: Number(totalGrossRevenue.toFixed(2)),
    totalNetRevenue: Number(totalNetRevenue.toFixed(2)),
    avgPricePerQ,
    cropBreakdown,
  };
}

export async function getBuyerAnalytics(buyerId: string): Promise<BuyerAnalytics> {
  const [requirements, offers, transactions] = await Promise.all([
    prisma.requirement.findMany({ where: { buyerId } }),
    prisma.offer.findMany({
      where: { buyerId },
      include: { listing: true },
    }),
    prisma.transaction.findMany({
      where: { offer: { buyerId } },
      include: { offer: { include: { listing: true } } },
    }),
  ]);

  const activeRequirements = requirements.filter((r) => r.status === 'active').length;
  const fulfilledRequirements = requirements.filter((r) => r.status === 'fulfilled').length;

  const acceptedOffers = offers.filter((o) => o.status === 'accepted').length;
  const rejectedOffers = offers.filter((o) => o.status === 'rejected').length;
  const finalizedOffers = acceptedOffers + rejectedOffers;
  const offerAcceptanceRate =
    finalizedOffers > 0 ? Math.round((acceptedOffers / finalizedOffers) * 100) : 0;

  const completedTransactions = transactions.filter((t) => t.stage === 'completed').length;
  const activeTransactions = transactions.length - completedTransactions;

  const totalSpend = transactions.reduce((sum, t) => sum + Number(t.totalAmount || 0), 0);
  const totalQuantityPurchasedQ = transactions.reduce(
    (sum, t) => sum + Number(t.offer?.quantity ?? 0),
    0
  );
  const avgPricePerQ =
    totalQuantityPurchasedQ > 0 ? Math.round(totalSpend / totalQuantityPurchasedQ) : 0;

  const cropMap = new Map<
    string,
    { count: number; totalQty: number; budgetSum: number; realized: number }
  >();
  for (const r of requirements) {
    const entry = cropMap.get(r.cropName) ?? {
      count: 0,
      totalQty: 0,
      budgetSum: 0,
      realized: 0,
    };
    entry.count += 1;
    entry.totalQty += Number(r.minQuantity);
    entry.budgetSum += Number(r.maxBudgetPerQ);
    cropMap.set(r.cropName, entry);
  }
  for (const t of transactions) {
    const crop = t.offer?.listing?.cropName;
    if (!crop) continue;
    const entry = cropMap.get(crop) ?? {
      count: 0,
      totalQty: 0,
      budgetSum: 0,
      realized: 0,
    };
    entry.realized += Number(t.totalAmount ?? 0);
    cropMap.set(crop, entry);
  }

  const cropBreakdown: CropAnalyticsItem[] = Array.from(cropMap.entries()).map(
    ([cropName, v]) => ({
      cropName,
      count: v.count,
      totalQuantityQ: Number(v.totalQty.toFixed(1)),
      avgPricePerQ: v.count > 0 ? Math.round(v.budgetSum / v.count) : 0,
      realizedValue: Number(v.realized.toFixed(2)),
    })
  );

  return {
    role: 'buyer',
    totalRequirements: requirements.length,
    activeRequirements,
    fulfilledRequirements,
    totalOffersSent: offers.length,
    acceptedOffers,
    rejectedOffers,
    offerAcceptanceRate,
    completedTransactions,
    activeTransactions,
    totalSpend: Number(totalSpend.toFixed(2)),
    totalQuantityPurchasedQ: Number(totalQuantityPurchasedQ.toFixed(1)),
    avgPricePerQ,
    cropBreakdown,
  };
}

import { prisma } from '../db/client.js';
import { getDistanceKm, computeOfferFinancials } from './logistics.helper.js';

export interface CreateOfferInput {
  listingId: string;
  requirementId: string;
  offeredPricePerQ: number;
  quantity: number;
}

export interface RespondOfferInput {
  action: 'accept' | 'reject' | 'counter';
  counterPrice?: number;
}

const MAX_NEGOTIATION_ROUNDS = 3;

function makeHttpError(message: string, statusCode: number): Error & { statusCode: number } {
  const err = new Error(message) as Error & { statusCode: number };
  err.statusCode = statusCode;
  return err;
}

/**
 * Determines which party is expected to respond to an open offer.
 * Round 1 (pending) -> buyer sent initial offer -> waiting for farmer.
 * Round 2 (countered) -> farmer countered -> waiting for buyer.
 * Round 3 (countered) -> buyer countered -> waiting for farmer.
 */
export function getWaitingForRole(status: string, negotiationRound: number): 'farmer' | 'buyer' | null {
  if (status === 'accepted' || status === 'rejected') return null;
  if (status === 'pending') return 'farmer';
  return negotiationRound % 2 === 0 ? 'buyer' : 'farmer';
}

export function validateOfferCreate(body: Record<string, unknown>): string | null {
  if (!body.listingId || typeof body.listingId !== 'string' || !body.listingId.trim()) {
    return 'listingId is required';
  }
  if (!body.requirementId || typeof body.requirementId !== 'string' || !body.requirementId.trim()) {
    return 'requirementId is required';
  }
  if (
    body.offeredPricePerQ === undefined ||
    typeof body.offeredPricePerQ !== 'number' ||
    !Number.isFinite(body.offeredPricePerQ) ||
    body.offeredPricePerQ <= 0
  ) {
    return 'offeredPricePerQ must be a positive number';
  }
  if (
    body.quantity === undefined ||
    typeof body.quantity !== 'number' ||
    !Number.isFinite(body.quantity) ||
    body.quantity <= 0
  ) {
    return 'quantity must be a positive number';
  }
  return null;
}

export function validateOfferRespond(body: Record<string, unknown>): string | null {
  if (!body.action || typeof body.action !== 'string' || !['accept', 'reject', 'counter'].includes(body.action)) {
    return 'action must be accept, reject, or counter';
  }
  if (body.action === 'counter') {
    if (
      body.counterPrice === undefined ||
      typeof body.counterPrice !== 'number' ||
      !Number.isFinite(body.counterPrice) ||
      body.counterPrice <= 0
    ) {
      return 'counterPrice must be a positive number';
    }
  }
  return null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function formatOfferDto(offer: any) {
  const waitingFor = getWaitingForRole(offer.status, offer.negotiationRound);
  return {
    id: offer.id,
    listingId: offer.listingId,
    requirementId: offer.requirementId,
    buyerId: offer.buyerId,
    buyerName: offer.buyer?.name ?? 'Buyer',
    buyerVerified: Boolean(offer.buyer?.isVerified),
    farmerId: offer.listing?.farmerId ?? '',
    farmerName: offer.listing?.farmer?.name ?? 'Farmer',
    farmerVerified: Boolean(offer.listing?.farmer?.isVerified),
    cropName: offer.listing?.cropName ?? '',
    deliveryMode: offer.requirement?.preferredLogistics ?? 'buyer_pickup',
    offeredPricePerQ: offer.offeredPricePerQ,
    quantity: offer.quantity,
    transportCost: offer.transportCost,
    netTotal: offer.netTotal,
    status: offer.status,
    negotiationRound: offer.negotiationRound,
    counterPrice: offer.counterPrice ?? null,
    waitingFor,
    transactionId: offer.transaction?.id ?? null,
    createdAt: offer.createdAt,
    updatedAt: offer.updatedAt,
  };
}

export async function createOffer(buyerId: string, input: CreateOfferInput) {
  const requirement = await prisma.requirement.findUnique({
    where: { id: input.requirementId.trim() },
    include: { buyer: true },
  });
  if (!requirement) {
    throw makeHttpError('Requirement not found', 404);
  }
  if (requirement.buyerId !== buyerId) {
    throw makeHttpError('Access denied. This requirement belongs to another buyer', 403);
  }
  if (requirement.status !== 'active') {
    throw makeHttpError('Cannot send offer for an inactive requirement', 400);
  }

  const listing = await prisma.cropListing.findUnique({
    where: { id: input.listingId.trim() },
    include: { farmer: true },
  });
  if (!listing) {
    throw makeHttpError('CropListing not found', 404);
  }
  if (listing.status !== 'active') {
    throw makeHttpError('Cannot send offer for an inactive crop listing', 400);
  }
  if (listing.cropName.toLowerCase() !== requirement.cropName.toLowerCase()) {
    throw makeHttpError('Listing crop does not match requirement crop', 400);
  }
  if (input.quantity > listing.quantityQuintals) {
    throw makeHttpError('Requested quantity exceeds available listing quantity', 400);
  }

  const distanceKm = getDistanceKm(
    listing.farmer.lat,
    listing.farmer.lng,
    requirement.buyer.lat,
    requirement.buyer.lng
  );
  const financials = computeOfferFinancials({
    pricePerQ: input.offeredPricePerQ,
    quantityQuintals: input.quantity,
    distanceKm,
    deliveryMode: requirement.preferredLogistics,
  });

  const created = await prisma.offer.create({
    data: {
      listingId: listing.id,
      requirementId: requirement.id,
      buyerId,
      offeredPricePerQ: input.offeredPricePerQ,
      quantity: input.quantity,
      transportCost: financials.transportCost,
      netTotal: financials.netTotal,
      status: 'pending',
      negotiationRound: 1,
    },
    include: {
      buyer: true,
      requirement: true,
      listing: { include: { farmer: true } },
      transaction: true,
    },
  });

  return formatOfferDto(created);
}

export async function listOffersForUser(userId: string, role: string) {
  const where =
    role === 'buyer'
      ? { buyerId: userId }
      : { listing: { farmerId: userId } };

  const offers = await prisma.offer.findMany({
    where,
    include: {
      buyer: true,
      requirement: true,
      listing: { include: { farmer: true } },
      transaction: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  return offers.map(formatOfferDto);
}

export async function respondToOffer(
  userId: string,
  role: string,
  offerId: string,
  input: RespondOfferInput
) {
  const offer = await prisma.offer.findUnique({
    where: { id: offerId },
    include: {
      buyer: true,
      requirement: true,
      listing: { include: { farmer: true } },
      transaction: true,
    },
  });

  if (!offer) {
    throw makeHttpError('Offer not found', 404);
  }

  const isBuyerOwner = role === 'buyer' && offer.buyerId === userId;
  const isFarmerOwner = role === 'farmer' && offer.listing.farmerId === userId;
  if (!isBuyerOwner && !isFarmerOwner) {
    throw makeHttpError('Access denied. You are not a party to this offer', 403);
  }

  if (offer.status === 'accepted' || offer.status === 'rejected') {
    throw makeHttpError('Cannot modify a finalized offer', 400);
  }

  const waitingFor = getWaitingForRole(offer.status, offer.negotiationRound);

  // Reject/withdraw is allowed by either party on an open offer; accept & counter require your turn
  if (input.action !== 'reject' && waitingFor !== role) {
    throw makeHttpError(`Waiting for ${waitingFor} response`, 400);
  }

  if (input.action === 'reject') {
    const updated = await prisma.offer.update({
      where: { id: offer.id },
      data: { status: 'rejected' },
      include: {
        buyer: true,
        requirement: true,
        listing: { include: { farmer: true } },
        transaction: true,
      },
    });
    return { offer: formatOfferDto(updated), transaction: null };
  }

  if (input.action === 'counter') {
    if (offer.negotiationRound >= MAX_NEGOTIATION_ROUNDS) {
      throw makeHttpError(`Maximum negotiation rounds (${MAX_NEGOTIATION_ROUNDS}) reached`, 400);
    }
    const counterPrice = input.counterPrice!;
    const distanceKm = getDistanceKm(
      offer.listing.farmer.lat,
      offer.listing.farmer.lng,
      offer.buyer.lat,
      offer.buyer.lng
    );
    const financials = computeOfferFinancials({
      pricePerQ: counterPrice,
      quantityQuintals: offer.quantity,
      distanceKm,
      deliveryMode: offer.requirement.preferredLogistics,
    });

    const updated = await prisma.offer.update({
      where: { id: offer.id },
      data: {
        status: 'countered',
        counterPrice,
        negotiationRound: offer.negotiationRound + 1,
        transportCost: financials.transportCost,
        netTotal: financials.netTotal,
      },
      include: {
        buyer: true,
        requirement: true,
        listing: { include: { farmer: true } },
        transaction: true,
      },
    });
    return { offer: formatOfferDto(updated), transaction: null };
  }

  // Accept: atomically finalize offer, create Transaction, and mark listing sold if fully covered
  const finalPrice = offer.counterPrice ?? offer.offeredPricePerQ;
  const totalAmount = Number((finalPrice * offer.quantity).toFixed(2));

  const result = await prisma.$transaction(async (tx) => {
    const updatedOffer = await tx.offer.update({
      where: { id: offer.id },
      data: { status: 'accepted' },
      include: {
        buyer: true,
        requirement: true,
        listing: { include: { farmer: true } },
      },
    });

    const createdTx = await tx.transaction.create({
      data: {
        offerId: offer.id,
        totalAmount,
        deliveryMode: offer.requirement.preferredLogistics,
        stage: 'contracted',
        paymentStatus: 'pending',
        fulfillmentStatus: 'contracted',
      },
    });

    if (offer.quantity >= offer.listing.quantityQuintals) {
      await tx.cropListing.update({
        where: { id: offer.listingId },
        data: { status: 'sold' },
      });
    }

    return { updatedOffer, createdTx };
  });

  return {
    offer: formatOfferDto({ ...result.updatedOffer, transaction: result.createdTx }),
    transaction: result.createdTx,
  };
}

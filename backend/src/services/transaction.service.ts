import { prisma } from '../db/client.js';
import type { TransactionStage } from '@prisma/client';

export const TRANSACTION_STAGE_ORDER: TransactionStage[] = [
  'contracted',
  'in_transit',
  'inspected',
  'completed',
];

function makeHttpError(message: string, statusCode: number): Error & { statusCode: number } {
  const err = new Error(message) as Error & { statusCode: number };
  err.statusCode = statusCode;
  return err;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function formatTransactionDto(tx: any) {
  return {
    id: tx.id,
    offerId: tx.offerId,
    buyerId: tx.offer?.buyerId ?? '',
    buyerName: tx.offer?.buyer?.name ?? 'Buyer',
    farmerId: tx.offer?.listing?.farmerId ?? '',
    farmerName: tx.offer?.listing?.farmer?.name ?? 'Farmer',
    cropName: tx.offer?.listing?.cropName ?? '',
    quantityQuintals: tx.offer?.quantity ?? 0,
    totalAmount: tx.totalAmount,
    netTotal: tx.offer?.netTotal ?? tx.totalAmount,
    transportCost: tx.offer?.transportCost ?? 0,
    stage: tx.stage,
    deliveryMode: tx.deliveryMode,
    paymentStatus: tx.paymentStatus,
    fulfillmentStatus: tx.fulfillmentStatus,
    createdAt: tx.createdAt,
    updatedAt: tx.updatedAt,
  };
}

export async function listTransactionsForUser(userId: string, role: string) {
  const where =
    role === 'buyer'
      ? { offer: { buyerId: userId } }
      : { offer: { listing: { farmerId: userId } } };

  const transactions = await prisma.transaction.findMany({
    where,
    include: {
      offer: {
        include: {
          buyer: true,
          listing: { include: { farmer: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return transactions.map(formatTransactionDto);
}

export async function advanceTransactionStage(
  userId: string,
  role: string,
  transactionId: string,
  requestedStage?: string
) {
  const tx = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: {
      offer: {
        include: {
          buyer: true,
          listing: { include: { farmer: true } },
        },
      },
    },
  });

  if (!tx) {
    throw makeHttpError('Transaction not found', 404);
  }

  const isBuyerOwner = role === 'buyer' && tx.offer.buyerId === userId;
  const isFarmerOwner = role === 'farmer' && tx.offer.listing.farmerId === userId;
  if (!isBuyerOwner && !isFarmerOwner) {
    throw makeHttpError('Access denied. You are not a party to this transaction', 403);
  }

  const currentIdx = TRANSACTION_STAGE_ORDER.indexOf(tx.stage);
  if (currentIdx === -1 || currentIdx >= TRANSACTION_STAGE_ORDER.length - 1) {
    throw makeHttpError('Transaction is already completed', 400);
  }

  const nextStage = TRANSACTION_STAGE_ORDER[currentIdx + 1];
  if (requestedStage !== undefined && requestedStage !== nextStage) {
    throw makeHttpError(
      `Invalid stage transition. Expected next stage: ${nextStage}`,
      400
    );
  }

  const updated = await prisma.$transaction(async (db) => {
    const saved = await db.transaction.update({
      where: { id: tx.id },
      data: {
        stage: nextStage,
        fulfillmentStatus: nextStage,
      },
      include: {
        offer: {
          include: {
            buyer: true,
            listing: { include: { farmer: true } },
          },
        },
      },
    });

    if (nextStage === 'completed') {
      await db.user.update({
        where: { id: tx.offer.buyerId },
        data: { totalTransactions: { increment: 1 } },
      });
      await db.user.update({
        where: { id: tx.offer.listing.farmerId },
        data: { totalTransactions: { increment: 1 } },
      });
    }

    return saved;
  });

  return formatTransactionDto(updated);
}

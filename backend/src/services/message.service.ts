import { prisma } from '../db/client.js';

export interface MessageInput {
  transactionId: string;
  senderId: string;
  content: string;
}

export async function getMessages(transactionId: string) {
  return await prisma.message.findMany({
    where: { transactionId },
    orderBy: { createdAt: 'asc' },
    include: {
      sender: {
        select: { name: true }
      }
    }
  });
}

export async function sendMessage(input: MessageInput) {
  return await prisma.message.create({
    data: {
      transactionId: input.transactionId,
      senderId: input.senderId,
      content: input.content,
    },
    include: {
      sender: {
        select: { name: true }
      }
    }
  });
}

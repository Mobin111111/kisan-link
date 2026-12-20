const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
async function main() {
  const txs = await p.transaction.findMany({ select: { id: true, stage: true } });
  console.log('transactions:', JSON.stringify(txs, null, 2));
  const offers = await p.offer.findMany({ select: { id: true, status: true } });
  console.log('offers:', JSON.stringify(offers, null, 2));
  await p.$disconnect();
}
main().catch((e) => { console.error('ERR', e.message); process.exit(1); });

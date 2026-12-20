const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
async function main() {
  const farmer = await p.user.findFirst({ where: { role: 'farmer' } });
  const buyer = await p.user.findFirst({ where: { role: 'buyer' } });
  const listing = await p.cropListing.findFirst({ where: { farmerId: farmer.id } });
  const req = await p.requirement.findFirst({ where: { buyerId: buyer.id } });

  const offer = await p.offer.create({
    data: {
      listing: { connect: { id: listing.id } },
      requirement: req ? { connect: { id: req.id } } : { disconnect: true },
      buyer: { connect: { id: buyer.id } },
      offeredPricePerQ: Number(listing.askingPricePerQ),
      quantity: Number(listing.quantityQuintals),
      netTotal: Number(listing.quantityQuintals) * Number(listing.askingPricePerQ),
      status: 'accepted',
    }
  });

  const tx = await p.transaction.create({
    data: {
      offer: { connect: { id: offer.id } },
      totalAmount: Number(listing.quantityQuintals) * Number(listing.askingPricePerQ),
      deliveryMode: 'buyer_pickup',
      stage: 'in_transit',
    }
  });

  console.log('created offer:', offer.id);
  console.log('created transaction:', tx.id);
  await p.$disconnect();
}
main().catch((e) => { console.error('ERR', e.message); process.exit(1); });

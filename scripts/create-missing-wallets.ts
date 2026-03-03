import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Checking for users without wallets...');
  
  const users = await prisma.user.findMany({
    include: { wallet: true }
  });

  const usersWithoutWallets = users.filter(u => !u.wallet);
  
  console.log(`Found ${usersWithoutWallets.length} users without wallets`);

  if (usersWithoutWallets.length === 0) {
    console.log('All users have wallets!');
    return;
  }

  for (const user of usersWithoutWallets) {
    const wallet = await prisma.wallet.create({
      data: {
        userId: user.id,
        balance: 0
      }
    });
    console.log(`✅ Created wallet for user: ${user.email} (ID: ${user.id})`);
  }

  console.log(`\n✨ Successfully created ${usersWithoutWallets.length} wallet(s)!`);
}

main()
  .catch((e) => {
    console.error('Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });



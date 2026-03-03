import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  // Create a default admin user
  const hashedPassword = await bcrypt.hash('admin123', 12);
  
  const admin = await prisma.admin.upsert({
    where: { email: 'admin@sebgames.com' },
    update: {},
    create: {
      email: 'admin@sebgames.com',
      password: hashedPassword,
      name: 'Admin User',
      isActive: true
    }
  });

  console.log('Admin user created:', admin);

  // Create some sample games
  const games = await Promise.all([
    prisma.game.upsert({
      where: { id: 'game-1' },
      update: {},
      create: {
        id: 'game-1',
        name: 'Mobile Legends',
        description: 'Top up Mobile Legends diamonds',
        price: 10.00,
        category: 'MOBA',
        imageUrl: '/products/phone.png',
        isActive: true
      }
    }),
    prisma.game.upsert({
      where: { id: 'game-2' },
      update: {},
      create: {
        id: 'game-2',
        name: 'Genshin Impact',
        description: 'Top up Genshin Impact crystals',
        price: 15.00,
        category: 'RPG',
        imageUrl: '/products/phone1.png',
        isActive: true
      }
    }),
    prisma.game.upsert({
      where: { id: 'game-3' },
      update: {},
      create: {
        id: 'game-3',
        name: 'Free Fire',
        description: 'Top up Free Fire diamonds',
        price: 5.00,
        category: 'Battle Royale',
        imageUrl: '/products/phone.png',
        isActive: true
      }
    })
  ]);

  console.log('Sample games created:', games);

  // Create some sample users
  const users = await Promise.all([
    prisma.user.upsert({
      where: { email: 'user1@example.com' },
      update: {},
      create: {
        email: 'user1@example.com',
        password: await bcrypt.hash('password123', 12),
        name: 'John Doe',
        role: 'USER'
      }
    }),
    prisma.user.upsert({
      where: { email: 'user2@example.com' },
      update: {},
      create: {
        email: 'user2@example.com',
        password: await bcrypt.hash('password123', 12),
        name: 'Jane Smith',
        role: 'USER'
      }
    })
  ]);

  console.log('Sample users created:', users);

  // Create wallets for users if they don't exist
  const wallets = await Promise.all(
    users.map(user =>
      prisma.wallet.upsert({
        where: { userId: user.id },
        update: {},
        create: {
          userId: user.id,
          balance: 0
        }
      })
    )
  );

  console.log('Wallets created for users:', wallets);

  // Create some sample transactions
  const baseTime = Date.now();
  const transactions = await Promise.all([
    prisma.transaction.create({
      data: {
        userId: users[0].id,
        gameId: games[0].id,
        refId: `ref-${baseTime}-1`,
        amount: 10.00,
        status: 'SUKSES'
      }
    }),
    prisma.transaction.create({
      data: {
        userId: users[1].id,
        gameId: games[1].id,
        refId: `ref-${baseTime}-2`,
        amount: 15.00,
        status: 'SUKSES'
      }
    }),
    prisma.transaction.create({
      data: {
        userId: users[0].id,
        gameId: games[2].id,
        refId: `ref-${baseTime}-3`,
        amount: 5.00,
        status: 'PENDING'
      }
    })
  ]);

  console.log('Sample transactions created:', transactions);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

/**
 * Quick script to check database connection
 * Run with: npx tsx scripts/check-db-connection.ts
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkConnection() {
  try {
    console.log('🔍 Checking database connection...\n');
    
    // Test basic connection
    await prisma.$connect();
    console.log('✅ Successfully connected to database!\n');
    
    // Test query
    const result = await prisma.$queryRaw`SELECT version()`;
    console.log('📊 Database version:', result);
    
    // Check if tables exist
    const tables = await prisma.$queryRaw<Array<{ tablename: string }>>`
      SELECT tablename 
      FROM pg_tables 
      WHERE schemaname = 'public'
      ORDER BY tablename
    `;
    
    console.log(`\n📋 Found ${tables.length} tables in database:`);
    tables.forEach(table => {
      console.log(`   - ${table.tablename}`);
    });
    
    if (tables.length === 0) {
      console.log('\n⚠️  No tables found. Run migrations with: npx prisma migrate dev');
    }
    
    console.log('\n✨ Database connection check completed successfully!');
    
  } catch (error) {
    console.error('❌ Database connection failed!');
    console.error('\nError details:');
    console.error(error);
    
    if (error instanceof Error) {
      if (error.message.includes('DATABASE_URL')) {
        console.error('\n💡 Tip: Make sure DATABASE_URL is set in your .env file');
      } else if (error.message.includes('P1001')) {
        console.error('\n💡 Tip: Check if your database server is running and accessible');
      } else if (error.message.includes('P1000')) {
        console.error('\n💡 Tip: Check your connection string and credentials');
      }
    }
    
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

checkConnection();



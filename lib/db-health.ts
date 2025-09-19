import { prisma } from './prisma';

export async function checkDatabaseHealth(): Promise<{
  isConnected: boolean;
  latency?: number;
  error?: string;
}> {
  try {
    const start = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    const latency = Date.now() - start;
    
    return {
      isConnected: true,
      latency
    };
  } catch (error) {
    return {
      isConnected: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

export async function getConnectionPoolStatus(): Promise<{
  activeConnections?: number;
  idleConnections?: number;
  error?: string;
}> {
  try {
    // Note: This is a basic implementation
    // Prisma doesn't directly expose connection pool metrics
    // But we can check if the connection is working
    await prisma.$queryRaw`SELECT 1`;
    
    return {
      activeConnections: 1, // Simplified - just indicates working
      idleConnections: 0
    };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : 'Connection pool error'
    };
  }
}

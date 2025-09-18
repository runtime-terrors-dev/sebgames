import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const sections = await prisma.homepageSection.findMany({
      where: {
        isActive: true
      },
      include: {
        items: {
          where: {
            isActive: true
          },
          include: {
            operator: true
          },
          orderBy: {
            order: 'asc'
          }
        }
      },
      orderBy: {
        order: 'asc'
      }
    });

    // Filter out sections with no active items
    const activeSections = sections.filter(section => section.items.length > 0);

    return NextResponse.json(activeSections);
  } catch (error) {
    console.error('Error fetching homepage sections:', error);
    return NextResponse.json(
      { error: 'Failed to fetch homepage sections' },
      { status: 500 }
    );
  }
}

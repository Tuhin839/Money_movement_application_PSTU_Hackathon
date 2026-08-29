import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        wallet: {
          include: {
            ledgerEntries: {
              include: {
                transaction: true
              },
              orderBy: { createdAt: 'desc' },
              take: 50
            }
          }
        }
      }
    });

    if (!user || !user.wallet) {
      return NextResponse.json({ error: 'User wallet not found' }, { status: 404 });
    }

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone
      },
      wallet: {
        id: user.wallet.id,
        balance: user.wallet.balance.toFixed(2),
        currency: user.wallet.currency,
        version: user.wallet.version
      },
      ledgerHistory: user.wallet.ledgerEntries.map((entry) => ({
        id: entry.id,
        transactionId: entry.transactionId,
        type: entry.entryType, // DEBIT or CREDIT
        amount: entry.amount.toFixed(2),
        balanceAfter: entry.balanceAfter.toFixed(2),
        description: entry.transaction.description,
        transactionType: entry.transaction.type,
        status: entry.transaction.status,
        createdAt: entry.createdAt
      }))
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

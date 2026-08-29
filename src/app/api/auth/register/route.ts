import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient, TransactionType, TransactionStatus, LedgerEntryType } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import bcrypt from 'bcryptjs';

import { prisma } from '@/lib/prisma';
const INITIAL_GRANT_AMOUNT = new Decimal('100000.00');

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, phone, password } = body;

    // 1. Input validation
    if (!name || !email || !phone || !password) {
      return NextResponse.json(
        { error: 'All fields (name, email, phone, password) are required.' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters.' },
        { status: 400 }
      );
    }

    // 2. Check duplicate email/phone
    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ email }, { phone }]
      }
    });

    if (existing) {
      return NextResponse.json(
        { error: 'A user with this email or phone number already exists.' },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    // 3. Atomic Onboarding: Create User + Wallet + Initial 100,000 BDT Ledger Entry
    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name,
          email,
          phone,
          passwordHash
        }
      });

      const wallet = await tx.wallet.create({
        data: {
          userId: user.id,
          balance: INITIAL_GRANT_AMOUNT
        }
      });

      const transaction = await tx.transaction.create({
        data: {
          type: TransactionType.INITIAL_FUNDING,
          status: TransactionStatus.COMPLETED,
          amount: INITIAL_GRANT_AMOUNT,
          description: 'Onboarding Welcome Grant (Simulated Funds)',
          metadata: { userId: user.id, walletId: wallet.id }
        }
      });

      await tx.ledgerEntry.create({
        data: {
          transactionId: transaction.id,
          walletId: wallet.id,
          entryType: LedgerEntryType.CREDIT,
          amount: INITIAL_GRANT_AMOUNT,
          balanceAfter: INITIAL_GRANT_AMOUNT
        }
      });

      return { user, wallet };
    });

    return NextResponse.json(
      {
        message: 'User registered successfully with BDT 100,000 balance.',
        user: {
          id: result.user.id,
          name: result.user.name,
          email: result.user.email,
          phone: result.user.phone,
          balance: result.wallet.balance.toFixed(2)
        }
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Registration Error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error during registration.' },
      { status: 500 }
    );
  }
}

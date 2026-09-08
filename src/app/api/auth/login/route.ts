import { NextRequest, NextResponse } from 'next/server';
import { TransactionType, TransactionStatus, LedgerEntryType } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
const INITIAL_GRANT_AMOUNT = new Decimal('100000.00');

export async function POST(req: NextRequest) {
  try {
    const { phone, name } = await req.json();

    if (!phone) {
      return NextResponse.json({ error: 'Phone number is required.' }, { status: 400 });
    }

    const trimmedPhone = phone.trim();

    const bdPhoneRegex = /^(?:\+880|880|0)(1[3-9]\d{8})$/;
    const match = trimmedPhone.match(bdPhoneRegex);
    if (!match) {
      return NextResponse.json({ error: 'Only valid Bangladeshi phone numbers are allowed.' }, { status: 400 });
    }
    const normalizedPhone = '0' + match[1];

    const userName = name ? name.trim() : `User ${normalizedPhone.slice(-4)}`;

    // 1. Check if user already exists
    let user = await prisma.user.findUnique({
      where: { phone: normalizedPhone },
      include: { wallet: true }
    });

    let isNewUser = false;

    if (user && user.wallet) {
      // Existing User: Login
      return NextResponse.json({
        success: true,
        isNewUser: false,
        message: `Welcome back, ${user.name}!`,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          balance: user.wallet.balance.toFixed(2)
        }
      }, { status: 200 });
    }

    // 2. New User: Register with BDT 100,000 Welcome Grant
    isNewUser = true;
    const email = `${normalizedPhone}@walletdemo.local`;
    const passwordHash = await bcrypt.hash('password123', 10);

    const result = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          name: userName,
          email,
          phone: normalizedPhone,
          passwordHash
        }
      });

      const wallet = await tx.wallet.create({
        data: {
          userId: newUser.id,
          balance: INITIAL_GRANT_AMOUNT
        }
      });

      const transaction = await tx.transaction.create({
        data: {
          type: TransactionType.INITIAL_FUNDING,
          status: TransactionStatus.COMPLETED,
          amount: INITIAL_GRANT_AMOUNT,
          description: 'Onboarding Welcome Grant (Simulated Funds)',
          metadata: { userId: newUser.id, walletId: wallet.id }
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

      return { newUser, wallet };
    });

    return NextResponse.json({
      success: true,
      isNewUser: true,
      message: `Account created successfully with BDT 100,000 grant!`,
      user: {
        id: result.newUser.id,
        name: result.newUser.name,
        email: result.newUser.email,
        phone: result.newUser.phone,
        balance: result.wallet.balance.toFixed(2)
      }
    }, { status: 201 });

  } catch (error: any) {
    console.error('Auth API Error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
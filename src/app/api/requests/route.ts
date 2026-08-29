import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient, RequestStatus } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';

import { prisma } from '@/lib/prisma';

// POST: Create a new money request
export async function POST(req: NextRequest) {
  try {
    const { requesterId, payerPhoneOrId, amount, note } = await req.json();

    if (!requesterId || !payerPhoneOrId || !amount) {
      return NextResponse.json(
        { error: 'requesterId, payerPhoneOrId, and amount are required.' },
        { status: 400 }
      );
    }

    const parsedAmount = new Decimal(amount);
    if (parsedAmount.lessThanOrEqualTo(0)) {
      return NextResponse.json({ error: 'Request amount must be positive.' }, { status: 400 });
    }

    // Resolve payer
    const payer = await prisma.user.findFirst({
      where: {
        OR: [{ id: payerPhoneOrId }, { phone: payerPhoneOrId }]
      }
    });

    if (!payer) {
      return NextResponse.json({ error: 'Payer account not found.' }, { status: 404 });
    }

    if (payer.id === requesterId) {
      return NextResponse.json({ error: 'Cannot request money from yourself.' }, { status: 400 });
    }

    const moneyRequest = await prisma.moneyRequest.create({
      data: {
        requesterId,
        payerId: payer.id,
        amount: parsedAmount,
        note: note || 'Money request'
      },
      include: {
        payer: { select: { name: true, phone: true } },
        requester: { select: { name: true, phone: true } }
      }
    });

    return NextResponse.json({ message: 'Request created.', data: moneyRequest }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// GET: List requests for a specific user
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const userId = searchParams.get('userId');

  if (!userId) {
    return NextResponse.json({ error: 'userId query parameter is required.' }, { status: 400 });
  }

  const [incoming, outgoing] = await Promise.all([
    prisma.moneyRequest.findMany({
      where: { payerId: userId, status: RequestStatus.PENDING },
      include: { requester: { select: { id: true, name: true, phone: true } } },
      orderBy: { createdAt: 'desc' }
    }),
    prisma.moneyRequest.findMany({
      where: { requesterId: userId },
      include: { payer: { select: { id: true, name: true, phone: true } } },
      orderBy: { createdAt: 'desc' }
    })
  ]);

  return NextResponse.json({ incoming, outgoing });
}

import { NextRequest, NextResponse } from 'next/server';
import { RequestStatus } from '@prisma/client';
import { TransferService } from '@/services/transfer.service';
import { prisma } from '@/lib/prisma';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: requestId } = await params;
    const { action, payerUserId } = await req.json();

    const request = await prisma.moneyRequest.findUnique({
      where: { id: requestId },
      include: { requester: true }
    });

    if (!request) {
      return NextResponse.json({ error: 'Request not found.' }, { status: 404 });
    }

    if (request.payerId !== payerUserId) {
      return NextResponse.json({ error: 'Unauthorized to act on this request.' }, { status: 403 });
    }

    if (request.status !== RequestStatus.PENDING) {
      return NextResponse.json({ error: `Request already ${request.status.toLowerCase()}.` }, { status: 400 });
    }

    if (action === 'REJECT') {
      await prisma.moneyRequest.update({
        where: { id: requestId },
        data: { status: RequestStatus.REJECTED }
      });
      return NextResponse.json({ message: 'Request rejected successfully.' });
    }

    if (action === 'APPROVE') {
      // Execute fund transfer using idempotency key tied to request ID
      const idempotencyKey = `req-settle-${requestId}`;
      const transferResult = await TransferService.transferMoney({
        senderUserId: payerUserId,
        recipientPhoneOrId: request.requesterId,
        amount: request.amount.toString(),
        idempotencyKey,
        description: `Settlement for Request #${requestId.slice(0, 8)}: ${request.note || ''}`,
        moneyRequestId: requestId,
      });

      return NextResponse.json({
        message: 'Request approved and funds transferred.',
        transfer: transferResult
      });
    }

    return NextResponse.json({ error: 'Invalid action. Must be APPROVE or REJECT.' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

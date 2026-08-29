import { NextRequest, NextResponse } from 'next/server';
import { TransferService } from '@/services/transfer.service';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { senderUserId, recipientPhoneOrId, amount, description } = body;

    // Extract idempotency key from header or body
    const idempotencyKey =
      req.headers.get('x-idempotency-key') || body.idempotencyKey;

    if (!idempotencyKey) {
      return NextResponse.json(
        { error: 'Missing Idempotency Key. Provide via "x-idempotency-key" header or "idempotencyKey" body field.' },
        { status: 400 }
      );
    }

    if (!senderUserId || !recipientPhoneOrId || !amount) {
      return NextResponse.json(
        { error: 'Fields senderUserId, recipientPhoneOrId, and amount are required.' },
        { status: 400 }
      );
    }

    const transferResult = await TransferService.transferMoney({
      senderUserId,
      recipientPhoneOrId,
      amount,
      idempotencyKey,
      description
    });

    return NextResponse.json(
      {
        message: 'Transfer completed successfully.',
        data: transferResult
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Transfer API Error:', error);

    const errorMessage = error.message || '';
    if (errorMessage.includes('Insufficient balance')) {
      return NextResponse.json({ error: errorMessage }, { status: 400 });
    }
    if (errorMessage.includes('not found')) {
      return NextResponse.json({ error: errorMessage }, { status: 404 });
    }
    if (errorMessage.includes('Self-transfers are not allowed')) {
      return NextResponse.json({ error: errorMessage }, { status: 400 });
    }
    if (errorMessage.includes('in progress') || errorMessage.includes('reused with different')) {
      return NextResponse.json({ error: errorMessage }, { status: 409 });
    }

    return NextResponse.json(
      { error: errorMessage || 'An unexpected transaction error occurred.' },
      { status: 500 }
    );
  }
}

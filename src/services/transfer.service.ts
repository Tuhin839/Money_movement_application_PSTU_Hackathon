import { PrismaClient, Prisma, TransactionStatus, LedgerEntryType, TransactionType, IdempotencyStatus } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import crypto from 'crypto';

import { prisma } from '@/lib/prisma';

export interface SendMoneyInput {
  senderUserId: string;
  recipientPhoneOrId: string;
  amount: number | string;
  idempotencyKey: string;
  description?: string;
  moneyRequestId?: string;
}

export interface TransferResult {
  success: boolean;
  transactionId: string;
  senderBalanceAfter: string;
  amount: string;
  recipientName: string;
  createdAt: Date;
}

export class TransferService {
  /**
   * Executes an atomic, idempotent P2P money transfer.
   */
  public static async transferMoney(input: SendMoneyInput): Promise<TransferResult> {
    const { senderUserId, recipientPhoneOrId, idempotencyKey, description } = input;

    // 1. DATA VALIDATION: Validate transfer amount decimal validity and positivity
    const transferAmount = new Decimal(input.amount);
    if (transferAmount.isNaN() || transferAmount.lessThanOrEqualTo(0)) {
      throw new Error('Transfer amount must be a valid positive number greater than zero.');
    }

    if (transferAmount.decimalPlaces() > 2) {
      throw new Error('Transfer amount cannot exceed 2 decimal places.');
    }

    // 2. RECIPIENT RESOLUTION: Resolve recipient user and verify sender != recipient
    let finalRecipient = recipientPhoneOrId.trim();
    const isPhoneNumber = /^\+?\d+$/.test(finalRecipient);
    if (isPhoneNumber) {
      const match = finalRecipient.match(/^(?:\+880|880|0)(1[3-9]\d{8})$/);
      if (!match) {
        throw new Error('Only valid Bangladeshi phone numbers are allowed.');
      }
      finalRecipient = '0' + match[1];
    }

    const recipientUser = await prisma.user.findFirst({
      where: {
        OR: [
          { id: finalRecipient },
          { phone: finalRecipient }
        ]
      },
      include: { wallet: true }
    });

    if (!recipientUser || !recipientUser.wallet) {
      throw new Error('Recipient user or associated wallet not found.');
    }

    if (recipientUser.id === senderUserId) {
      throw new Error('Self-transfers are not allowed.');
    }

    // Compute request fingerprint for payload verification
    const requestHash = crypto
      .createHash('sha256')
      .update(JSON.stringify({ senderUserId, recipientPhoneOrId, amount: transferAmount.toString() }))
      .digest('hex');

    // 3. IDEMPOTENCY CHECK: Check if an operation with this key was already initiated
    const existingIdempotency = await prisma.idempotencyKey.findUnique({
      where: { key: idempotencyKey }
    });

    if (existingIdempotency) {
      if (existingIdempotency.requestHash !== requestHash) {
        throw new Error('Idempotency key reused with different transaction parameters.');
      }
      if (existingIdempotency.status === IdempotencyStatus.COMPLETED && existingIdempotency.responseBody) {
        // Return existing cached result safely without re-executing
        return existingIdempotency.responseBody as unknown as TransferResult;
      }
      if (existingIdempotency.status === IdempotencyStatus.PROCESSING) {
        throw new Error('A transfer with this idempotency key is already in progress.');
      }
    } else {
      // Record key as PROCESSING
      await prisma.idempotencyKey.create({
        data: {
          key: idempotencyKey,
          userId: senderUserId,
          endpoint: 'TRANSFER_P2P',
          requestHash,
          status: IdempotencyStatus.PROCESSING
        }
      });
    }

    try {
      // 4. ATOMIC TRANSACTION EXECUTION: ACID boundary with row-level locking
      const result = await prisma.$transaction(async (tx) => {
        // Retrieve sender wallet ID
        const senderWalletRecord = await tx.wallet.findUnique({
          where: { userId: senderUserId },
          select: { id: true }
        });

        if (!senderWalletRecord) {
          throw new Error('Sender wallet not found.');
        }

        const senderWalletId = senderWalletRecord.id;
        const recipientWalletId = recipientUser.wallet!.id;

        // 5. DEADLOCK PREVENTION (Deterministic Lock Ordering):
        // If User A transfers to User B at the same moment User B transfers to User A,
        // locking sender first in each transaction causes an inverted-order deadlock.
        // We guarantee lock order by sorting wallet IDs lexicographically.
        const [firstLockId, secondLockId] = [senderWalletId, recipientWalletId].sort();

        // Lock first wallet row
        await tx.$queryRaw<Array<{ id: string }>>`
          SELECT id FROM "Wallet" WHERE id = ${firstLockId} FOR UPDATE
        `;

        // Lock second wallet row
        await tx.$queryRaw<Array<{ id: string }>>`
          SELECT id FROM "Wallet" WHERE id = ${secondLockId} FOR UPDATE
        `;

        // 6. BALANCE & STATE VERIFICATION: Read current state under active lock
        const lockedSenderWallet = await tx.wallet.findUniqueOrThrow({
          where: { id: senderWalletId }
        });

        const lockedRecipientWallet = await tx.wallet.findUniqueOrThrow({
          where: { id: recipientWalletId }
        });

        // Verify balance sufficiency
        if (new Decimal(lockedSenderWallet.balance).lessThan(transferAmount)) {
          throw new Error(`Insufficient balance. Current balance: BDT ${lockedSenderWallet.balance.toString()}`);
        }

        // Calculate exact new balances
        const newSenderBalance = new Decimal(lockedSenderWallet.balance).minus(transferAmount);
        const newRecipientBalance = new Decimal(lockedRecipientWallet.balance).plus(transferAmount);

        // 7. MUTATE BALANCES: Update locked records
        await tx.wallet.update({
          where: { id: senderWalletId },
          data: {
            balance: newSenderBalance,
            version: { increment: 1 }
          }
        });

        await tx.wallet.update({
          where: { id: recipientWalletId },
          data: {
            balance: newRecipientBalance,
            version: { increment: 1 }
          }
        });

        // 8. DOUBLE-ENTRY LEDGER CREATION:
        // Create overarching Transaction record
        const transactionRecord = await tx.transaction.create({
          data: {
            idempotencyKey,
            type: TransactionType.P2P_TRANSFER,
            status: TransactionStatus.COMPLETED,
            amount: transferAmount,
            currency: lockedSenderWallet.currency,
            description: description || `Transfer to ${recipientUser.name} (${recipientUser.phone})`,
            metadata: {
              senderUserId,
              recipientUserId: recipientUser.id,
              senderWalletId,
              recipientWalletId
            }
          }
        });

        // Create DEBIT ledger entry (Sender)
        await tx.ledgerEntry.create({
          data: {
            transactionId: transactionRecord.id,
            walletId: senderWalletId,
            entryType: LedgerEntryType.DEBIT,
            amount: totalDeduction,
            balanceAfter: newSenderBalance
          }
        });

        // Create CREDIT ledger entry (Recipient)
        await tx.ledgerEntry.create({
          data: {
            transactionId: transactionRecord.id,
            walletId: recipientWalletId,
            entryType: LedgerEntryType.CREDIT,
            amount: transferAmount,
            balanceAfter: newRecipientBalance
          }
        });

        // If this is a settlement, update the money request atomically
        if (input.moneyRequestId) {
          await tx.moneyRequest.update({
            where: { id: input.moneyRequestId },
            data: { status: 'APPROVED' },
          });
        }

        const responsePayload: TransferResult = {
          success: true,
          transactionId: transactionRecord.id,
          senderBalanceAfter: newSenderBalance.toFixed(2),
          amount: transferAmount.toFixed(2),
          recipientName: recipientUser.name,
          createdAt: transactionRecord.createdAt
        };

        // 9. IDEMPOTENCY COMPLETION: Update idempotency record with cached response payload
        await tx.idempotencyKey.update({
          where: { key: idempotencyKey },
          data: {
            status: IdempotencyStatus.COMPLETED,
            responseBody: responsePayload as unknown as Prisma.InputJsonValue
          }
        });

        return responsePayload;
      }, {
        // Explicit isolation level and transaction timeout
        isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
        maxWait: 5000, // Max wait to acquire connection from pool
        timeout: 10000 // Transaction timeout in ms
      });

      return result;
    } catch (error: any) {
      // Mark idempotency key as FAILED if error occurred before completion
      await prisma.idempotencyKey.update({
        where: { key: idempotencyKey },
        data: { status: IdempotencyStatus.FAILED }
      }).catch(() => {
        // Ignore secondary errors on idempotency update failure
      });

      throw error;
    }
  }
}

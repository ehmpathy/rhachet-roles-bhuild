import { now } from 'iso-time';

import type { PhoneMailboxEntry } from '@src/access/daos/daoPhoneMailbox';
import { daoPhoneSpool } from '@src/access/daos/daoPhoneSpool';

import { asPhoneAddressFromRecord } from '../address/asPhoneAddressFromRecord';
import type { PhoneContext } from '../PhoneContext';
import { asPhoneReachAgeSeconds } from './asPhoneReachAgeSeconds';
import { asPhoneTextSpoolGrove } from './asPhoneTextSpoolGrove';

/**
 * .what = one receipt as the thread reads it: who took the text, how long ago, and the answer; or,
 *         for a receipt this grove can not parse, who took it and why it can not be read; or, for a
 *         text with no receipt yet whose entry a reader already offered, who it was offered to
 * .note = a receipt is written only on an ack, so even one this grove can not parse proves the take
 * .note = an offered text can no longer be withdrawn (i006); the thread says so before a withdraw
 *         meets the refusal
 */
export type PhoneTextReceiptSeen =
  | {
      answer: 'KEPT' | 'REFUSED';
      takenBy: string;
      seconds: number;
      reason: string | null;
    }
  | { answer: 'UNREADABLE'; takenBy: string; cause: string }
  | { answer: 'OFFERED'; offeredTo: string };

/**
 * .what = for each spooled text in the thread whose laptop already answered, its receipt, by uuid
 * .why = the entry leaves the spool on the take, and the out copy learns the fate only when its
 *        mirror lands; the receipt lets the thread say the text was taken while it still reads
 *        QUEUED (i014)
 * .note = a text not spooled is not read
 */
export const getAllPhoneTextReceipts = async (
  input: { entries: PhoneMailboxEntry[] },
  context: Pick<PhoneContext, 'spoolDir' | 'groveSelf'>,
): Promise<Record<string, PhoneTextReceiptSeen>> => {
  const at = now();

  // read each spooled text's receipt at once; a text with no receipt yields none
  const receiptsSeen = await Promise.all(
    input.entries.map(async (entry) => {
      const grove = asPhoneTextSpoolGrove({ record: entry.record });
      if (grove === null) return null;
      const to = asPhoneAddressFromRecord({
        raw: entry.record.to,
        groveSelf: context.groveSelf,
      });
      const spoolKey = {
        spoolDir: context.spoolDir,
        grove,
        tree: to.tree,
        uuid: entry.record.uuid,
      };
      const found = await daoPhoneSpool.getOneReceipt(spoolKey);
      if (!found) {
        const isOffered = await daoPhoneSpool.isEntryOffered(spoolKey);
        if (!isOffered) return null;
        const offered: PhoneTextReceiptSeen = {
          answer: 'OFFERED',
          offeredTo: grove,
        };
        return [entry.record.uuid, offered] as const;
      }
      const seen: PhoneTextReceiptSeen = found.receipt
        ? {
            takenBy: found.receipt.takenBy,
            seconds: asPhoneReachAgeSeconds({
              seenAt: found.receipt.takenAt,
              at,
            }),
            answer: found.receipt.answer,
            reason: found.receipt.reason,
          }
        : { answer: 'UNREADABLE', takenBy: grove, cause: found.unreadable };
      return [entry.record.uuid, seen] as const;
    }),
  );
  return Object.fromEntries(
    receiptsSeen.filter(
      (pair): pair is NonNullable<typeof pair> => pair !== null,
    ),
  );
};

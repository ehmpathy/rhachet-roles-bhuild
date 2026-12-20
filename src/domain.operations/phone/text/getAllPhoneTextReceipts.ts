import { now } from 'iso-time';

import type { PhoneMailboxEntry } from '@src/access/daos/daoPhoneMailbox';
import { daoPhoneSpool } from '@src/access/daos/daoPhoneSpool';

import { asPhoneAddressFromInput } from '../address/asPhoneAddressFromInput';
import type { PhoneContext } from '../PhoneContext';
import { asPhoneReachAgeSeconds } from './asPhoneReachAgeSeconds';
import { asPhoneTextSpoolGrove } from './asPhoneTextSpoolGrove';

/**
 * .what = one receipt as the thread reads it: who took the text, how long ago, and the answer
 */
export interface PhoneTextReceiptSeen {
  takenBy: string;
  seconds: number;
  answer: 'KEPT' | 'REFUSED';
  reason: string | null;
}

/**
 * .what = for each spooled text in the thread whose laptop already answered, its receipt, by uuid
 * .why = the entry leaves the spool on the take, and the out copy learns the fate only when its
 *        mirror lands; the receipt lets the thread say the text was taken while it still reads
 *        QUEUED (i014)
 * .note = a text not spooled is not read. a stored `to` is always a full address, so the parse
 *         never falls back to the own tree, and none is passed
 */
export const getAllPhoneTextReceipts = async (
  input: { entries: PhoneMailboxEntry[] },
  context: Pick<PhoneContext, 'spoolDir' | 'groveSelf'>,
): Promise<Record<string, PhoneTextReceiptSeen>> => {
  const at = now();
  const receiptsByUuid: Record<string, PhoneTextReceiptSeen> = {};
  for (const entry of input.entries) {
    const grove = asPhoneTextSpoolGrove({ record: entry.record });
    if (grove === null) continue;
    const to = asPhoneAddressFromInput({
      raw: entry.record.to,
      self: { grove: context.groveSelf, tree: '' },
    });
    const receipt = await daoPhoneSpool.getOneReceipt({
      spoolDir: context.spoolDir,
      grove,
      tree: to.tree,
      uuid: entry.record.uuid,
    });
    if (!receipt) continue;
    receiptsByUuid[entry.record.uuid] = {
      takenBy: receipt.takenBy,
      seconds: asPhoneReachAgeSeconds({ seenAt: receipt.takenAt, at }),
      answer: receipt.answer,
      reason: receipt.reason,
    };
  }
  return receiptsByUuid;
};

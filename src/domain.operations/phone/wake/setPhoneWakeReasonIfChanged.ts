import {
  daoPhoneMailbox,
  type PhoneMailboxEntry,
} from '@src/access/daos/daoPhoneMailbox';

/**
 * .what = updates a QUEUED wake's reason, only when it changed; says whether it did
 * .why = a wake that waits across many ticks names its why on its own record, so an inbox read
 *        tells a wake that waits from one never tried; it rewrites no file and logs no line per
 *        tick, and the caller logs only on a change
 * .note = a wake has no sender thread, so unlike a text the reason is not mirrored anywhere
 * .note = the caller owns the wake's claim
 */
export const setPhoneWakeReasonIfChanged = async (input: {
  entry: PhoneMailboxEntry;
  reason: string;
}): Promise<{ isChanged: boolean }> => {
  if (input.entry.record.reason === input.reason) return { isChanged: false };
  await daoPhoneMailbox.set({
    entry: input.entry,
    status: 'QUEUED',
    reason: input.reason,
  });
  return { isChanged: true };
};

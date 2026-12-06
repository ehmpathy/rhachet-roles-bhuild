import {
  daoPhoneMailbox,
  type PhoneMailboxEntry,
} from '@src/access/daos/daoPhoneMailbox';
import type { PhoneSelf } from '@src/domain.objects/phone/PhoneSelf';

import { isPhoneTextQueuedOutOfAdapter } from './isPhoneTextQueuedOutOfAdapter';

/**
 * .what = the reason a stray adapter text settles with
 * .why = the send that wrote it stopped mid-call, so no one can say whether the far end took it
 *
 * .note = one reason fits every stray: an adapter copy is born claimed with act `say` (the claim
 *         lands before the record, via `genClaimed`), so a dead sender's act is always `say`. the
 *         `prep` this sweep claims with is its own act, never the dead sender's
 */
export const PHONE_ADAPTER_STRAY_REASON =
  'the send stopped mid-call; the far end may have it. read the thread there before a resend';

/**
 * .what = settles FAULTED each adapter text of this seat left QUEUED by a send that stopped
 * .why = an adapter text settles inside its send; one still QUEUED with no live claim was left by
 *        a crash mid-call. it must not sit QUEUED forever, and it can not be WITHDRAWN, since the far
 *        end may already have it
 *
 * .note = a live send writes its copy already claimed (`daoPhoneMailbox.genClaimed`), so no copy
 *         of a live send is ever unclaimed here; a dead send's claim is stale, and is reclaimed
 * .note = a text whose claim is owned by a live send is mid-emit, and is left be
 * .note = idempotent: a settled text is skipped, so a re-run changes naught
 */
export const setPhoneTextsViaAdapterFaultedIfStale = async (input: {
  self: PhoneSelf;
}): Promise<{ settled: PhoneMailboxEntry[] }> => {
  const { entries } = await daoPhoneMailbox.getAllReadable({
    treeDir: input.self.treeDir,
    clone: input.self.address.clone,
  });
  const strays = entries.filter((entry) =>
    isPhoneTextQueuedOutOfAdapter({ entry }),
  );

  // .note = deliberate mutation: one claim at a time, so each stray settles under its own claim
  const settled: PhoneMailboxEntry[] = [];
  for (const stray of strays) {
    const claim = await daoPhoneMailbox.genClaim({
      path: stray.path,
      act: 'prep',
    });
    if (!claim.isClaimed) continue;
    try {
      const fresh = await daoPhoneMailbox.getOne({ path: stray.path });
      if (fresh.record.status !== 'QUEUED') continue;
      settled.push(
        await daoPhoneMailbox.setSettled({
          entry: fresh,
          status: 'FAULTED',
          reason: PHONE_ADAPTER_STRAY_REASON,
          exid: null,
        }),
      );
    } finally {
      await daoPhoneMailbox.delClaim({ path: stray.path });
    }
  }
  return { settled };
};

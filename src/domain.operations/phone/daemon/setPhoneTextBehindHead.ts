import {
  daoPhoneMailbox,
  type PhoneMailboxEntry,
} from '@src/access/daos/daoPhoneMailbox';

import { asPhoneTextWaitLogLine } from '../render/asPhoneTextWaitLogLine';
import { setPhoneTextFaultedIfSayStale } from '../text/setPhoneTextFaultedIfSayStale';
import { asPhoneTextMarkOfHead } from './asPhoneTextMarkOfHead';
import { isPhoneTextMarkedAs } from './isPhoneTextMarkedAs';
import type { PhoneDaemonContext } from './PhoneDaemonContext';
import { setPhoneTextFailNotice } from './setPhoneTextFailNotice';
import { setPhoneTextWaitIfChanged } from './setPhoneTextWaitIfChanged';

/**
 * .what = the text at the head of a sender's queue to one seat, as this tick left it
 */
export interface PhoneDeliveryHead {
  alias: string;
  stalled: boolean;
}

/**
 * .what = keeps a text that waits behind a head in its place: marks it stalled behind a stalled
 *         head, clears the mark once the head is not; and, like any claim the daemon takes,
 *         settles a stale say it finds there FAULTED, the sender told. returns the text's fate
 * .why = a seat reads one sender's texts in the order they were sent, so a text behind a stalled
 *        head can not land before it. its sender must see that, with a reason that names the head
 *        it waits on, never a bare QUEUED that reads as healthy
 *
 * .note = a text behind a head that is not stalled waits as it always has: no mark, its reason kept
 * .note = a head whose fate this tick did not read (its claim was taken) changes no text behind it
 * .note = the text is read fresh under its claim, so a withdraw that lands at the same instant is
 *         honored, never overwritten, and counts as settled
 */
export const setPhoneTextBehindHead = async (
  input: {
    entry: PhoneMailboxEntry;
    head: PhoneDeliveryHead | null;
    treeDir: string;
  },
  context: PhoneDaemonContext,
): Promise<{ fate: 'waited' | 'settled' }> => {
  // a head whose fate this tick did not read changes naught behind it
  if (!input.head) return { fate: 'waited' };

  // the mark this text owes by its head; it already carries a plain wait → no claim, no write.
  // a stalled mark is claimed each tick all the same, so its mirror to the sender is sent again
  // under the claim, in case the one at the edge was lost
  const mark = asPhoneTextMarkOfHead({ head: input.head });
  if (
    isPhoneTextMarkedAs({ record: input.entry.record, mark }) &&
    !mark.stalled
  )
    return { fate: 'waited' };

  // claim it for the write; a holder this instant (a withdraw) keeps it, and the next tick retries
  const { path } = input.entry;
  const { isClaimed, actStale } = await daoPhoneMailbox.genClaim({
    path,
    act: 'prep',
  });
  if (!isClaimed) return { fate: 'waited' };
  try {
    // a dead daemon's say may have landed; settle it loud, as the delivery path would, since a
    // release of this claim would lose the one fact that keeps the text from a second say
    const { entry: fresh, isFaulted } = await setPhoneTextFaultedIfSayStale(
      { path, actStale, treeDir: input.treeDir },
      context,
    );
    if (isFaulted) {
      await setPhoneTextFailNotice(
        { record: fresh.record, behind: 0, treeDir: input.treeDir },
        context,
      );
      return { fate: 'settled' };
    }

    // a withdraw, or any settle, that landed first is honored
    if (fresh.record.status !== 'QUEUED') return { fate: 'settled' };

    // write the mark; log only a change
    const { isChanged } = await setPhoneTextWaitIfChanged(
      { entry: fresh, ...mark, treeDir: input.treeDir },
      context,
    );
    if (isChanged)
      context.log(asPhoneTextWaitLogLine({ record: fresh.record, ...mark }));
    return { fate: 'waited' };
  } finally {
    await daoPhoneMailbox.delClaim({ path });
  }
};

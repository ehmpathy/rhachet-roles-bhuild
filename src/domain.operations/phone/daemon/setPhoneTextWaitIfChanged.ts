import type { PhoneMailboxEntry } from '@src/access/daos/daoPhoneMailbox';

import { setPhoneTextOutMirror } from '../text/setPhoneTextOutMirror';
import { setPhoneTextStatus } from '../text/setPhoneTextStatus';
import type { PhoneDaemonContext } from './PhoneDaemonContext';

/**
 * .what = updates why a QUEUED text waits, and whether it is stalled, only when either changed;
 *         says whether it did
 * .why = a text that waits across many ticks must not rewrite its file, nor log a line, nor
 *        mirror to its sender, every tick; the caller logs only on a change
 * .note = a stalled text unchanged mirrors again, each tick: the mirror at the stall edge may have
 *         failed (a grove call, an absent sender tree), and the sender must not read a silent
 *         QUEUED forever. the mirror is idempotent, so a landed one costs a read and no write on
 *         this grove; a sender on another grove costs one grove call per stalled text per tick
 * .note = both callers reach this branch for a stalled text: the head path each tick it waits, and
 *         the trail path, which claims a stalled trail each tick for this reason alone
 * .note = the caller owns the text's claim, and passes the entry it read under that claim
 */
export const setPhoneTextWaitIfChanged = async (
  input: {
    entry: PhoneMailboxEntry;
    reason: string | null;
    stalled: boolean;
    treeDir: string;
  },
  context: PhoneDaemonContext,
): Promise<{ isChanged: boolean; entry: PhoneMailboxEntry }> => {
  const isSame =
    input.entry.record.reason === input.reason &&
    input.entry.record.stalled === input.stalled;
  // unchanged and stalled: carry the mark to the sender again, in case the edge mirror was lost
  if (isSame && input.stalled)
    await setPhoneTextOutMirror(
      { record: input.entry.record, treeDir: input.treeDir },
      context,
    );
  if (isSame) return { isChanged: false, entry: input.entry };

  // changed: write it, and mirror it to the sender
  const entry = await setPhoneTextStatus(
    {
      entry: input.entry,
      status: 'QUEUED',
      reason: input.reason,
      stalled: input.stalled,
      treeDir: input.treeDir,
    },
    context,
  );
  return { isChanged: true, entry };
};

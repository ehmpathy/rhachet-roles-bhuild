import { type IsoTimeStamp, now } from 'iso-time';
import { basename } from 'path';

import { asPhoneTextStallReason } from '../render/asPhoneTextStallReason';
import { getOnePhoneStallCause } from './getOnePhoneStallCause';
import { isPhoneTextStalledNow } from './isPhoneTextStalledNow';
import type { PhoneDaemonContext } from './PhoneDaemonContext';

/**
 * .what = the reason a QUEUED text waits with, and whether it is stalled, from its last say and
 *         its withheld clock
 * .why = a withheld say waits on a screen the peer may clear; past the stall bound it likely never
 *        will on its own, so the text is marked stalled and its reason names the suspect, the
 *        check, and the cure. under the bound, or for any wait that is not withheld, the say's own
 *        reason stands, unmarked
 *
 * .note = the kind, never the reason text, decides which reason a stall gets
 * .note = reads only; the caller writes the text
 */
export const getOnePhoneTextWait = async (
  input: {
    outcome: { reason: string; withheld: string | null };
    since: IsoTimeStamp | null;
    stalledBefore: boolean;
    clone: string;
    treeDir: string;
  },
  context: PhoneDaemonContext,
): Promise<{ reason: string; stalled: boolean }> => {
  const { withheld, reason } = input.outcome;

  // not withheld: the say's own reason, unmarked
  if (withheld === null) return { reason, stalled: false };

  // under the bound, and not stalled before: the say's own reason, unmarked
  const isStalled = isPhoneTextStalledNow({
    stalledBefore: input.stalledBefore,
    since: input.since,
    now: now(),
  });
  if (!isStalled) return { reason, stalled: false };

  // past the bound: the suspect, the check, and the cure
  const cause = await getOnePhoneStallCause(
    { withheld, treeDir: input.treeDir, clone: input.clone },
    context,
  );
  return {
    reason: asPhoneTextStallReason({
      withheld,
      reasonOfWithheld: reason,
      cause,
      seat: { clone: input.clone, tree: basename(input.treeDir) },
    }),
    stalled: true,
  };
};

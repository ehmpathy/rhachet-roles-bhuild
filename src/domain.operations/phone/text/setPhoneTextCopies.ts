import { ConstraintError, MalfunctionError } from 'helpful-errors';
import { z } from 'zod';

import {
  daoPhoneMailbox,
  type PhoneMailboxEntry,
} from '@src/access/daos/daoPhoneMailbox';
import { daoPhoneSpool } from '@src/access/daos/daoPhoneSpool';
import { sdkGroveList } from '@src/access/sdks/sdkGroveList';
import type { PhonePeer } from '@src/domain.objects/phone/PhonePeer';
import type { PhoneSelf } from '@src/domain.objects/phone/PhoneSelf';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import type { PhoneContext } from '../PhoneContext';
import { asPhoneErrorHeadline } from '../render/asPhoneErrorHeadline';
import { asPhoneReasonSpooled } from './asPhoneReasonSpooled';

/**
 * .what = the answer a peer grove's inbox gives to a `put` of a text
 */
const schemaOfPutAnswer = z.object({
  outcome: z.enum(['QUEUED', 'REFUSED', 'NO_TREE', 'TWO_TREES']),
  reason: z.string().nullable().optional(),
});

/**
 * .what = what the send makes of a `put`: the grove's answer, or a fault of the connection
 */
type PhoneGrovePutAnswer =
  | z.infer<typeof schemaOfPutAnswer>
  | { outcome: 'FAULT'; reason: string };

/**
 * .what = writes one text's two copies: the sender's `out`, then the receiver seat's `in`
 * .why = the send writes into the receiver's inbox, and keeps no daemon of its own; the receiver
 *        tree's daemon says it from there. the `out` copy is the sender's thread, and mirrors
 *        each settle the receiver's daemon makes
 *
 * .note = the `out` copy is written first, so a crash between the two leaves a text the sender
 *         can see and withdraw, never an `in` copy with no sender's record of it
 * .note = a peer on this grove is written on disk; a peer on another grove is written through
 *         the grove connection, and a write the grove refuses or faults on settles the `out`
 *         copy at once, with the reason, so the sender's thread never shows a text no inbox holds
 */
export const setPhoneTextCopies = async (
  input: { record: PhoneTextRecord; peer: PhonePeer; self: PhoneSelf },
  context: Pick<PhoneContext, 'sdkGrove' | 'forestDir' | 'spoolDir'>,
): Promise<PhoneMailboxEntry> => {
  const { record, peer, self } = input;

  // the sender's own copy
  const out = await daoPhoneMailbox.gen({
    treeDir: self.treeDir,
    clone: self.address.clone,
    record,
  });
  const recordIn = new PhoneTextRecord({ ...record, way: 'in' });

  // a peer on this grove: into its seat's inbox, on disk
  if (peer.treeDir !== null) {
    await daoPhoneMailbox.gen({
      treeDir: peer.treeDir,
      clone: peer.address.clone,
      record: recordIn,
    });
    return out;
  }

  // a peer on another grove this grove can not reach (a laptop with no inbound port): into its
  // spool here, where its exchange reads it down a tether; the peer lookup admitted it only as a
  // grove whose exchange has reached here (F02, F04). the forest is read via its list (i013)
  const isReachable =
    (await sdkGroveList.getOne({
      forestDir: context.forestDir,
      grove: peer.address.grove,
    })) !== null;
  if (!isReachable) {
    // the out copy is finished first and the entry published last, so a pull that takes the entry
    // and mirrors a settle back can never be overwritten by a stale QUEUED status. a crash between
    // the two leaves an out copy that awaits a pull with no entry: a withdraw of it is refused
    const outAwaits = await daoPhoneMailbox.set({
      entry: out,
      status: 'QUEUED',
      reason: asPhoneReasonSpooled({ grove: peer.address.grove }),
    });
    await daoPhoneSpool.gen({
      spoolDir: context.spoolDir,
      grove: peer.address.grove,
      tree: peer.address.tree,
      record: recordIn,
    });
    return outAwaits;
  }

  // a peer on another grove: through the grove connection
  const answer: PhoneGrovePutAnswer = await context.sdkGrove
    .call({
      grove: peer.address.grove,
      tree: peer.address.tree,
      verb: 'put',
      payload: { kind: 'text', grove: peer.address.grove, record: recordIn },
    })
    .then((raw): PhoneGrovePutAnswer => {
      const parsed = schemaOfPutAnswer.safeParse(raw);
      if (parsed.success) return parsed.data;
      return {
        outcome: 'FAULT',
        reason: 'the grove answered an unknown shape',
      };
    })
    .catch((error: unknown): PhoneGrovePutAnswer => {
      // only the grove connection's own faults are held to this text; all else halts loud
      if (
        !(error instanceof MalfunctionError) &&
        !(error instanceof ConstraintError)
      )
        throw error;

      // a constraint means naught landed and the fix is named: a refusal, safe to send again once fixed
      if (error instanceof ConstraintError)
        return { outcome: 'REFUSED', reason: asPhoneErrorHeadline({ error }) };
      return {
        outcome: 'FAULT',
        reason: `the grove connection failed: ${asPhoneErrorHeadline({ error })}`,
      };
    });
  if (answer.outcome === 'QUEUED') return out;
  const reason = {
    REFUSED: answer.reason ?? `refused on ${peer.address.grove}`,
    NO_TREE: `no tree ${peer.address.tree} on ${peer.address.grove}`,
    TWO_TREES: `tree ${peer.address.tree} names two dirs on ${peer.address.grove}`,
    FAULT: answer.reason ?? 'the grove connection failed',
  }[answer.outcome];
  return daoPhoneMailbox.set({
    entry: out,
    status: answer.outcome === 'FAULT' ? 'FAULTED' : 'REFUSED',
    reason,
  });
};

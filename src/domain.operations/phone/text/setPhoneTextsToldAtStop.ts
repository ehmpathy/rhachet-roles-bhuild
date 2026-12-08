import {
  daoPhoneMailbox,
  type PhoneMailboxEntry,
} from '@src/access/daos/daoPhoneMailbox';
import type { PhoneSelf } from '@src/domain.objects/phone/PhoneSelf';

import { asPhoneErrorHeadline } from '../error/asPhoneErrorHeadline';
import { isErrorOfAnyRealm } from '../error/isErrorOfAnyRealm';
import type { PhoneContext } from '../PhoneContext';
import { isPhoneTextQueuedIn } from './isPhoneTextQueuedIn';
import { setPhoneTextFaultedIfSayStale } from './setPhoneTextFaultedIfSayStale';
import { setPhoneTextStatus } from './setPhoneTextStatus';

/**
 * .what = the reason a text told at a stop carries, in place of a say
 */
const REASON_TOLD_AT_STOP = 'told at stop, by the onStop hook';

/**
 * .what = settles every text queued for this seat as told, and returns them, for its stop hook;
 *         plus each one it could not tell, and why
 * .why = the daemon is the main path, and it can fail; a clone's own stop is a second path that
 *        needs no daemon at all, so a text queued for a clone reaches it the next time it stops.
 *        a text the stop can not tell is returned too, so the stop names it, never drops it
 *
 * .note = each text is claimed as the daemon claims it, and read fresh under the claim, so a text
 *         the daemon says at the same instant is told once, never twice. a text a live daemon
 *         has claimed is the daemon's, returned as `inflight`; a stale `say` claim settles
 *         FAULTED, as the daemon would settle it, and is returned as `faulted`, never told
 * .note = an `in` record this reader can not parse is returned as `unreadable`, with its path
 * .note = a fault on one text never drops another: a text whose settle faulted is read back, told
 *         if its write landed, else returned `unsettled` with the fault, still QUEUED
 * .note = the settle is mirrored onto the sender's `out` copy, so the sender reads DELIVERED
 */
export const setPhoneTextsToldAtStop = async (
  input: { self: PhoneSelf },
  context: Pick<PhoneContext, 'gitRoot' | 'groveSelf' | 'sdkGrove'> & {
    log: (line: string) => void;
  },
): Promise<{
  told: PhoneMailboxEntry[];
  inflight: PhoneMailboxEntry[];
  faulted: PhoneMailboxEntry[];
  unsettled: { entry: PhoneMailboxEntry; line: string }[];
  unreadable: { path: string; reason: string; way: 'in' | 'out' }[];
}> => {
  const { treeDir } = input.self;
  const { entries, unreadable } = await daoPhoneMailbox.getAllReadable({
    treeDir,
    clone: input.self.address.clone,
  });

  // .note = deliberate mutation: one at a time, so each list follows the mailbox order
  const told: PhoneMailboxEntry[] = [];
  const inflight: PhoneMailboxEntry[] = [];
  const faulted: PhoneMailboxEntry[] = [];
  const unsettled: { entry: PhoneMailboxEntry; line: string }[] = [];
  for (const entry of entries.filter((one) => isPhoneTextQueuedIn(one))) {
    const outcome = await setPhoneTextToldAtStopOrFault(
      { entry, treeDir },
      context,
    );
    if (outcome.kind === 'told') told.push(outcome.entry);
    if (outcome.kind === 'inflight') inflight.push(outcome.entry);
    if (outcome.kind === 'faulted') faulted.push(outcome.entry);
    if (outcome.kind === 'unsettled')
      unsettled.push({ entry: outcome.entry, line: outcome.line });
  }
  // an unreadable `out` record is the seat's own send, owed to no one here; only `in` is unsaid
  return {
    told,
    inflight,
    faulted,
    unsettled,
    unreadable: unreadable.filter((one) => one.way === 'in'),
  };
};

/**
 * .what = settles one queued text as told at a stop, and returns its fate; never throws on a fault
 * .why = a text settled DELIVERED must reach the notice, since no later stop reads it; so a fault
 *        on one text can never drop the texts told before it. a fault is read back from disk: a
 *        write that landed is told, one that did not stays QUEUED and is named `unsettled`
 */
const setPhoneTextToldAtStopOrFault = async (
  input: { entry: PhoneMailboxEntry; treeDir: string },
  context: Pick<PhoneContext, 'gitRoot' | 'groveSelf' | 'sdkGrove'> & {
    log: (line: string) => void;
  },
): Promise<
  | {
      kind: 'told' | 'inflight' | 'faulted' | 'skipped';
      entry: PhoneMailboxEntry;
    }
  | { kind: 'unsettled'; entry: PhoneMailboxEntry; line: string }
> => {
  const { entry, treeDir } = input;
  const claim = await daoPhoneMailbox
    .genClaim({ path: entry.path, act: 'prep' })
    .catch((error: unknown) => {
      if (!isErrorOfAnyRealm(error)) throw error;
      return { line: asPhoneErrorHeadline({ error }) };
    });
  if ('line' in claim) return { kind: 'unsettled', entry, line: claim.line };

  // the daemon has it this instant; it says it, and the stop only names it
  if (!claim.isClaimed) return { kind: 'inflight', entry };
  try {
    const fresh = await setPhoneTextFaultedIfSayStale(
      { path: entry.path, actStale: claim.actStale, treeDir },
      context,
    );
    if (fresh.isFaulted) return { kind: 'faulted', entry: fresh.entry };
    if (fresh.entry.record.status !== 'QUEUED')
      return { kind: 'skipped', entry: fresh.entry };
    const settled = await setPhoneTextStatus(
      {
        entry: fresh.entry,
        status: 'DELIVERED',
        reason: REASON_TOLD_AT_STOP,
        treeDir,
      },
      context,
    );
    return { kind: 'told', entry: settled };
  } catch (error) {
    if (!isErrorOfAnyRealm(error)) throw error;
    return await getPhoneTextFateAfterFault({ entry, error }, context);
  } finally {
    await daoPhoneMailbox
      .delClaim({ path: entry.path })
      .catch((error: unknown) => {
        if (!isErrorOfAnyRealm(error)) throw error;
        context.log(
          `💥 MalfunctionError: the stop could not release its claim on ${entry.path} (${asPhoneErrorHeadline({ error })}); the daemon takes it once stale`,
        );
      });
  }
};

/**
 * .what = the fate of a text whose settle faulted, read back from disk
 * .why = a fault after the `in` write (a mirror to the sender) leaves the text DELIVERED; it must
 *        be told, or no stop ever names it. a fault before the write leaves it QUEUED: unsettled
 */
const getPhoneTextFateAfterFault = async (
  input: { entry: PhoneMailboxEntry; error: Error },
  context: { log: (line: string) => void },
): Promise<
  | { kind: 'told' | 'faulted'; entry: PhoneMailboxEntry }
  | { kind: 'unsettled'; entry: PhoneMailboxEntry; line: string }
> => {
  const line = asPhoneErrorHeadline({ error: input.error });
  const landed = await daoPhoneMailbox
    .getOne({ path: input.entry.path })
    .catch((error: unknown) => {
      if (!isErrorOfAnyRealm(error)) throw error;
      return null;
    });
  if (landed?.record.status === 'DELIVERED') {
    context.log(
      `💥 MalfunctionError: text ${landed.record.uuid} was settled DELIVERED, then its settle faulted (${line})`,
    );
    return { kind: 'told', entry: landed };
  }
  if (landed?.record.status === 'FAULTED')
    return { kind: 'faulted', entry: landed };
  return { kind: 'unsettled', entry: input.entry, line };
};

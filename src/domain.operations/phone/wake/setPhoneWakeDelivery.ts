import { ConstraintError, MalfunctionError } from 'helpful-errors';

import {
  daoPhoneMailbox,
  type PhoneMailboxClaimAct,
  type PhoneMailboxEntry,
} from '@src/access/daos/daoPhoneMailbox';
import { isRhachetSpawnFault } from '@src/access/sdks/sdkRhachetClone';

import { asPhoneReasonOfError } from '../daemon/asPhoneReasonOfError';
import { asPhoneSayOutcome } from '../daemon/asPhoneSayOutcome';
import { getOnePhonePeerOfTree } from '../daemon/getOnePhonePeerOfTree';
import { isPhoneDeliveryFault } from '../daemon/isPhoneDeliveryFault';
import type { PhoneDaemonContext } from '../daemon/PhoneDaemonContext';
import { asPhoneWakeOfRecord } from './asPhoneWakeOfRecord';
import { asPhoneWakeSaid } from './asPhoneWakeSaid';
import { getOnePhoneWakeSeenMark } from './getOnePhoneWakeSeenMark';
import { isPhoneWakeMoot } from './isPhoneWakeMoot';
import { isPhoneWakeSeatGone } from './isPhoneWakeSeatGone';
import { setPhoneWakeReasonIfChanged } from './setPhoneWakeReasonIfChanged';

type PhoneWakeFate = 'said' | 'waited' | 'settled';

/**
 * .what = the phone daemon's delivery of one wake: say it into an idle seat, or settle it
 * .why = a wake is a doorbell from the bulletin board, not a text from a peer. it has no sender
 *        thread to mirror onto and no fail notice to send, so it settles on its own `in` copy
 *
 * .note = per wake, under the claim:
 *         - a prior daemon's claim read `say` → settled FAULTED, never said twice
 *         - the seat is gone from the roster, or DEAD → settled REFUSED: its next start reads
 *           the board through its onBoot hook
 *         - the seat is not LIVE (DEAF) → it waits QUEUED
 *         - the seat's mark already has the post → settled DELIVERED, unsaid (moot)
 *         - else the wake is said; a say that still waits (the seat is busy, or at a modal) stays
 *           QUEUED for the next tick, and the moot check runs again then
 * .note = a known fault stays with this one wake, as for a text: a say that may have landed
 *         settles FAULTED; a ConstraintError before it settles REFUSED; any other fault before it
 *         leaves the wake QUEUED. a defect of an unknown shape halts loud. the claim is released
 *         only after the wake is settled or left to wait, so a fault in the settle itself leaves
 *         the claim on disk for the next daemon to read
 */
export const setPhoneWakeDelivery = async (
  input: { entry: PhoneMailboxEntry; clone: string; treeDir: string },
  context: PhoneDaemonContext,
): Promise<PhoneWakeFate> => {
  // only a wake is delivered here; the caller routes each text by `asPhoneWakeOfRecord`
  const post = asPhoneWakeOfRecord({ record: input.entry.record });
  if (!post)
    throw new MalfunctionError('a text that is no wake reached the wake path', {
      path: input.entry.path,
    });
  const { path } = input.entry;

  // claim it for the read, the moot check, and the say
  const { isClaimed, actStale } = await daoPhoneMailbox.genClaim({
    path,
    act: 'prep',
  });
  if (!isClaimed) return 'waited';

  const fate = await setPhoneWakeDeliveryUnderClaim(
    { ...input, post, actStale },
    context,
  ).catch((error: unknown) =>
    setPhoneWakeDeliveryAfterFault({ path, error }, context),
  );
  await daoPhoneMailbox.delClaim({ path });
  return fate;
};

/**
 * .what = settles a stale say, or rings the seat; the caller owns the claim
 */
const setPhoneWakeDeliveryUnderClaim = async (
  input: {
    entry: PhoneMailboxEntry;
    clone: string;
    treeDir: string;
    post: { slug: string; saidAt: string; author: string };
    actStale: PhoneMailboxClaimAct | null;
  },
  context: PhoneDaemonContext,
): Promise<PhoneWakeFate> => {
  const { path } = input.entry;
  const entry = await daoPhoneMailbox.getOne({ path });
  if (entry.record.status !== 'QUEUED') return 'settled';

  // a dead daemon may have said it already; never say a wake twice
  if (input.actStale === 'say') {
    await daoPhoneMailbox.set({
      entry,
      status: 'FAULTED',
      reason: 'a prior daemon may have said it; not said again',
    });
    return 'settled';
  }

  // the seat must answer in this tree: absent from the roster, or its pane gone
  const seat = await getOnePhonePeerOfTree(
    { peerTreeDir: input.treeDir, clone: input.clone },
    context,
  );
  if (!seat || isPhoneWakeSeatGone({ seat })) {
    await daoPhoneMailbox.set({
      entry,
      status: 'REFUSED',
      reason: 'no live seat; its next start reads the board',
    });
    return 'settled';
  }
  if (seat.reachState !== 'LIVE') {
    await setPhoneWakeWait(
      {
        entry,
        reason: `the seat is ${seat.reachState}; it waits for a live pane`,
      },
      context,
    );
    return 'waited';
  }

  // the seat read the post through its own hook: the wake is moot
  const seenMark = await getOnePhoneWakeSeenMark({
    treeDir: input.treeDir,
    serial: seat.serial,
  });
  if (isPhoneWakeMoot({ seenMark, post: input.post })) {
    await daoPhoneMailbox.set({
      entry,
      status: 'DELIVERED',
      reason: 'moot: the seat saw the post first',
    });
    return 'settled';
  }

  // say it into the idle pane; from the mark on, a crash may follow a say that landed
  await daoPhoneMailbox.setClaimAct({ path, act: 'say' });
  const raw = await context.sdkClone
    .say({
      treeDir: input.treeDir,
      clone: seat.slug ?? seat.serial,
      what: asPhoneWakeSaid({ post: input.post }),
    })
    .catch(async (error: unknown) => {
      // a say that never spawned can not have landed: the claim reads `prep` again, so the fault
      // path leaves the wake QUEUED for the next tick rather than settle it FAULTED
      if (isRhachetSpawnFault(error))
        await daoPhoneMailbox.setClaimAct({ path, act: 'prep' });
      throw error;
    });
  const outcome = asPhoneSayOutcome({ raw });

  // still waits: the say did not land, so the claim reads `prep` again
  if (outcome.status === 'QUEUED') {
    await daoPhoneMailbox.setClaimAct({ path, act: 'prep' });
    await setPhoneWakeWait({ entry, reason: outcome.reason }, context);
    return 'waited';
  }

  // said, or unconfirmed: settle it with its outcome
  await daoPhoneMailbox.set({
    entry,
    status: outcome.status,
    reason: outcome.status === 'DELIVERED' ? null : outcome.reason,
  });
  if (outcome.status === 'DELIVERED')
    context.log(`wake ${input.post.slug} → ${input.clone}: DELIVERED`);
  return outcome.status === 'DELIVERED' ? 'said' : 'settled';
};

/**
 * .what = settles one wake whose delivery threw, by what the claim says of the say
 * .why = a say that may have fired is never said again: the wake settles FAULTED. a caller-fixable
 *        cause before the say will not pass on its own: the wake settles REFUSED. any other fault
 *        before the say leaves it QUEUED, and the next tick tries again
 * .note = only a known fault is settled (`isPhoneDeliveryFault`); a defect of any other shape is
 *         rethrown before the claim is released, so the daemon exits loud and the claim on disk
 *         tells the next daemon what it must know. a fault in this settle itself is not caught,
 *         for the same reason
 */
const setPhoneWakeDeliveryAfterFault = async (
  input: { path: string; error: unknown },
  context: PhoneDaemonContext,
): Promise<PhoneWakeFate> => {
  // only a known fault is settled; a defect halts loud
  if (!isPhoneDeliveryFault(input)) throw input.error;
  const reason = asPhoneReasonOfError({ error: input.error });
  const fresh = await daoPhoneMailbox.getOne({ path: input.path });
  if (fresh.record.status !== 'QUEUED') return 'settled';

  // the say may have fired: settle it loud, never say it again
  const act = await daoPhoneMailbox.getClaimAct({ path: input.path });
  if (act === 'say') {
    await daoPhoneMailbox.set({
      entry: fresh,
      status: 'FAULTED',
      reason: `said, then its settle failed (${reason}); not said again`,
    });
    return 'settled';
  }

  // the say never fired, and the cause is the caller's: it will not pass on its own
  if (input.error instanceof ConstraintError) {
    await daoPhoneMailbox.set({
      entry: fresh,
      status: 'REFUSED',
      reason: `refused before the say (${reason})`,
    });
    return 'settled';
  }

  // the say never fired: it waits for the next tick, its reason named
  await setPhoneWakeWait({ entry: fresh, reason: `retry: ${reason}` }, context);
  return 'waited';
};

/**
 * .what = names why a wake waits, on its own record, and logs the reason once per change
 * .why = a wake stuck QUEUED with no reason reads as one never tried; a log line per tick buries
 *        the daemon log. so the record carries its why, and the log repeats no line
 */
const setPhoneWakeWait = async (
  input: { entry: PhoneMailboxEntry; reason: string },
  context: PhoneDaemonContext,
): Promise<void> => {
  const { isChanged } = await setPhoneWakeReasonIfChanged(input);
  if (isChanged)
    context.log(`wake ${input.entry.record.uuid} waits: ${input.reason}`);
};

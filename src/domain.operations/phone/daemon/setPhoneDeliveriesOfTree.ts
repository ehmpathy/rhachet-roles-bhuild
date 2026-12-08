import { ConstraintError } from 'helpful-errors';
import { types } from 'util';

import {
  daoPhoneMailbox,
  type PhoneMailboxClaimAct,
  type PhoneMailboxEntry,
} from '@src/access/daos/daoPhoneMailbox';
import { isRhachetSpawnFault } from '@src/access/sdks/sdkRhachetClone';

import { asPhoneTextSaid } from '../render/asPhoneTextSaid';
import { asPhoneTextWaitLogLine } from '../render/asPhoneTextWaitLogLine';
import { asPhoneTextAlias } from '../text/asPhoneTextAlias';
import { isPhoneTextQueuedIn } from '../text/isPhoneTextQueuedIn';
import { setPhoneTextFaultedIfSayStale } from '../text/setPhoneTextFaultedIfSayStale';
import { setPhoneTextStatus } from '../text/setPhoneTextStatus';
import { withPhoneRosterMemo } from '../withPhoneRosterMemo';
import { asPhoneReasonOfError } from './asPhoneReasonOfError';
import { asPhoneSayOutcome } from './asPhoneSayOutcome';
import { genPhoneTextWithheldClock } from './genPhoneTextWithheldClock';
import {
  getOnePhoneDeliveryLookup,
  type PhoneDeliveryLookup,
} from './getOnePhoneDeliveryLookup';
import { getOnePhoneTextWait } from './getOnePhoneTextWait';
import { isPhoneTextStalledAsHead } from './isPhoneTextStalledAsHead';
import { isPhoneTextStallNewlyMarked } from './isPhoneTextStallNewlyMarked';
import type { PhoneDaemonContext } from './PhoneDaemonContext';
import {
  type PhoneDeliveryHead,
  setPhoneTextBehindHead,
} from './setPhoneTextBehindHead';
import { setPhoneTextFailNotice } from './setPhoneTextFailNotice';
import { setPhoneTextSettledLoud } from './setPhoneTextSettledLoud';
import { setPhoneTextWaitIfChanged } from './setPhoneTextWaitIfChanged';

type PhoneDeliveryFate = 'said' | 'waited' | 'settled';

/**
 * .what = the fate of one delivery, and, for a text that waits, the head it leaves for the texts
 *         behind it (null when this tick did not read its fate)
 */
type PhoneDeliveryResult = {
  fate: PhoneDeliveryFate;
  head: PhoneDeliveryHead | null;
};

/**
 * .what = one daemon tick: says every QUEUED text in every seat inbox of this tree
 * .why = delivery is the receiver's: a sender writes into the receiver seat's inbox, and the
 *        receiver tree's daemon says each text into its own pane. a tick is the unit a test can
 *        run in-process, and the loop is a thin repeat of it
 *
 * .note = per text: look up the seat and the sender's reach with no claim taken; then claim the
 *         `in` copy as `prep`, read it fresh, mark the claim `say`, say it, then settle it and
 *         mirror the settle onto the sender's `out` copy. so a withdraw never races a daemon
 *         write, and never waits on a slow roster read. a crash with a `say` claim on disk leaves
 *         the text to be settled FAULTED by the next claimant, never said twice
 * .note = each tick reads this tree's roster once, so a seat that comes and goes is seen the next
 *         tick
 * .note = a fault in one text's delivery is kept to that text: it is settled (or left QUEUED, for
 *         a fault that may pass) with its reason, and the tick moves on. a fault in that settle
 *         itself is not caught — the daemon exits loud, and the claim on disk tells the next
 *         daemon what it must know. a record the mailbox can not read is logged and skipped
 * .note = once a text from a sender to a seat waits, the later texts from that sender to that seat
 *         wait this tick too, so a seat reads one sender's texts in the order they were sent. a
 *         text behind a stalled head is marked stalled too, its reason the head it waits on
 * .note = a stop is read before each text, so a human's stop bites at the next text, not the
 *         next tick; a text not yet begun stays QUEUED on disk
 */
export const setPhoneDeliveriesOfTree = async (
  input: {
    treeDir: string;
    treeSelf: string;
    state: { isStopped: boolean };
  },
  contextOfDaemon: PhoneDaemonContext,
): Promise<Record<PhoneDeliveryFate, number>> => {
  // one roster read per tick, shared by every text here
  const context: PhoneDaemonContext = {
    ...contextOfDaemon,
    sdkClone: withPhoneRosterMemo({ sdkClone: contextOfDaemon.sdkClone }),
  };
  const clones = await daoPhoneMailbox.getAllMailboxClones({
    treeDir: input.treeDir,
  });
  // .note = deliberate mutation: a tick-local tally, and the head each waited sender→seat pair left
  const tally: Record<PhoneDeliveryFate, number> = {
    said: 0,
    waited: 0,
    settled: 0,
  };
  const headsOfPair = new Map<string, PhoneDeliveryHead | null>();
  for (const clone of clones) {
    // read the seat's inbox
    const { entries, unreadable } = await daoPhoneMailbox.getAllReadable({
      treeDir: input.treeDir,
      clone,
    });
    for (const bad of unreadable)
      context.log(`record skipped, unreadable: ${bad.path}: ${bad.reason}`);

    for (const [index, entry] of entries.entries()) {
      if (input.state.isStopped) return tally;
      if (!isPhoneTextQueuedIn(entry)) continue;

      // an earlier text from this sender to this seat waits, so this one keeps its place behind it
      const pair = `${entry.record.from} → ${clone}`;
      if (headsOfPair.has(pair)) {
        const { fate: fateBehind } = await setPhoneTextBehindHead(
          {
            entry,
            head: headsOfPair.get(pair) ?? null,
            treeDir: input.treeDir,
          },
          context,
        );
        tally[fateBehind] += 1;
        continue;
      }

      const { fate, head } = await setOnePhoneDelivery(
        {
          entry,
          clone,
          treeDir: input.treeDir,
          behind: getOneCountBehind({ entries, index }),
        },
        context,
      );
      if (fate === 'waited') headsOfPair.set(pair, head);
      tally[fate] += 1;
    }
  }
  return tally;
};

/**
 * .what = how many QUEUED texts from the same sender wait behind the one at this index
 * .why = a stall notice tells the sender how many of their texts wait behind the stalled one
 */
const getOneCountBehind = (input: {
  entries: PhoneMailboxEntry[];
  index: number;
}): number => {
  const head = input.entries[input.index]!;
  return input.entries
    .slice(input.index + 1)
    .filter(
      (one) => isPhoneTextQueuedIn(one) && one.record.from === head.record.from,
    ).length;
};

/**
 * .what = delivers one QUEUED text under its claim, and keeps any fault to this one text
 */
const setOnePhoneDelivery = async (
  input: {
    entry: PhoneMailboxEntry;
    clone: string;
    treeDir: string;
    behind: number;
  },
  context: PhoneDaemonContext,
): Promise<PhoneDeliveryResult> => {
  const { path } = input.entry;

  // look the seat up first, with no claim taken: these reads are slow, and a withdraw must not
  // wait on them. a lookup fault is kept, then settled under the claim like any other fault
  const lookup = await getOnePhoneDeliveryLookup(input, context).catch(
    (error: unknown): PhoneDeliveryLookup => ({ kind: 'fault', error }),
  );

  // claim it only for the writes and the say, so a withdraw can not land between a read and a write
  const { isClaimed, actStale } = await daoPhoneMailbox.genClaim({
    path,
    act: 'prep',
  });
  if (!isClaimed) return { fate: 'waited', head: null };

  const result = await setOnePhoneDeliveryUnderClaim(
    { ...input, actStale, lookup },
    context,
  ).catch((error: unknown) =>
    setOnePhoneDeliveryAfterFault({ ...input, error }, context),
  );
  await daoPhoneMailbox.delClaim({ path });
  return result;
};

/**
 * .what = settles one text whose delivery threw, by what the claim says of the say
 * .why = a say that may have fired is never said again: the text settles FAULTED. a fault before
 *        the say leaves the text unsaid: a caller-fixable cause settles it REFUSED with its
 *        reason; any other cause may pass, so it stays QUEUED, its reason set, and the next tick
 *        tries again
 * .note = a fault in this settle itself is not caught: the daemon exits loud, and the claim on
 *         disk tells the next daemon what it must know
 * .note = a fault before the say is no verdict on the seat's screen: the withheld clock runs on,
 *         and a stalled text stays stalled, so a roster blip at escalation never resets the bound
 */
const setOnePhoneDeliveryAfterFault = async (
  input: { entry: PhoneMailboxEntry; treeDir: string; error: unknown },
  context: PhoneDaemonContext,
): Promise<PhoneDeliveryResult> => {
  // only an error is settled; a thrown non-error is a defect, and halts loud
  if (!isError(input.error)) throw input.error;
  const { path } = input.entry;
  const reason = asPhoneReasonOfError({ error: input.error });
  const fresh = await daoPhoneMailbox.getOne({ path });
  if (fresh.record.status !== 'QUEUED') return { fate: 'settled', head: null };

  // the say may have fired: settle it loud, never say it again
  const act = await daoPhoneMailbox.getClaimAct({ path });
  if (act === 'say') {
    await setPhoneTextSettledLoud(
      {
        entry: fresh,
        status: 'FAULTED',
        reason: `said, then its settle failed (${reason}); not said again`,
        treeDir: input.treeDir,
      },
      context,
    );
    return { fate: 'settled', head: null };
  }

  // a caller-fixable cause will not pass on its own
  if (input.error instanceof ConstraintError) {
    await setPhoneTextSettledLoud(
      { entry: fresh, status: 'REFUSED', reason, treeDir: input.treeDir },
      context,
    );
    return { fate: 'settled', head: null };
  }

  // a fault before the say reads naught of the seat's screen, so it neither stops the withheld
  // clock nor clears a stall: a stalled head keeps its mark, and the trail keeps its wait behind
  // it. a trail's behind mark is no stall of its own, so a trail now at the head waits unmarked
  if (isPhoneTextStalledAsHead({ record: fresh.record })) {
    context.log(`text ${fresh.record.uuid} faulted while STALLED: ${reason}`);
    return { fate: 'waited', head: asHead({ entry: fresh, stalled: true }) };
  }

  // all else may pass: it waits, with the reason named; logged once per change
  const { isChanged } = await setPhoneTextWaitIfChanged(
    {
      entry: fresh,
      reason: `retry: ${reason}`,
      stalled: false,
      treeDir: input.treeDir,
    },
    context,
  );
  if (isChanged) context.log(`text ${fresh.record.uuid} faulted: ${reason}`);
  return { fate: 'waited', head: asHead({ entry: fresh, stalled: false }) };
};

/**
 * .what = settles a stale say, or acts on the lookup; the caller owns the claim
 * .note = the record is read fresh here, under the claim, so a withdraw that landed after the
 *         lookup is honored and never overwritten
 */
const setOnePhoneDeliveryUnderClaim = async (
  input: {
    entry: PhoneMailboxEntry;
    treeDir: string;
    behind: number;
    actStale: PhoneMailboxClaimAct | null;
    lookup: PhoneDeliveryLookup;
  },
  context: PhoneDaemonContext,
): Promise<PhoneDeliveryResult> => {
  const { treeDir } = input;

  // a dead daemon's say may have landed; settle it loud rather than say it twice
  const { entry, isFaulted } = await setPhoneTextFaultedIfSayStale(
    { path: input.entry.path, actStale: input.actStale, treeDir },
    context,
  );
  if (isFaulted) {
    await setPhoneTextFailNotice(
      { record: entry.record, behind: 0, treeDir },
      context,
    );
    return { fate: 'settled', head: null };
  }

  // honor a withdraw, or any settle, that landed after this tick began
  if (entry.record.status !== 'QUEUED') return { fate: 'settled', head: null };

  // a lookup that faulted is settled by the fault path, under this claim
  const { lookup } = input;
  if (lookup.kind === 'fault') throw lookup.error;

  // the seat can not take it yet: it waits, its reason named, unmarked. its withheld clock is
  // left as is, so a seat that flaps between dead and withheld never restarts the stall bound
  if (lookup.kind === 'wait') {
    await setPhoneTextWaitIfChanged(
      { entry, reason: lookup.reason, stalled: false, treeDir },
      context,
    );
    return { fate: 'waited', head: asHead({ entry, stalled: false }) };
  }

  // the seat can never take it: settle it, and tell the sender at once
  if (lookup.kind === 'refuse') {
    await setPhoneTextSettledLoud(
      { entry, status: 'REFUSED', reason: lookup.reason, treeDir },
      context,
    );
    return { fate: 'settled', head: null };
  }

  return setOnePhoneDeliverySaid(
    { entry, treeDir, clone: lookup.clone, behind: input.behind },
    context,
  );
};

/**
 * .what = says one readied text into its seat's pane, and settles it
 * .note = the claim reads `say` from the instant before the say until its outcome is known; all
 *         after the say is a local write, plus the mirror to the sender
 */
const setOnePhoneDeliverySaid = async (
  input: {
    entry: PhoneMailboxEntry;
    treeDir: string;
    clone: string;
    behind: number;
  },
  context: PhoneDaemonContext,
): Promise<PhoneDeliveryResult> => {
  const { entry, treeDir } = input;
  const { record } = entry;

  // say it into the seat; from the mark on, a crash may follow a say that landed
  await daoPhoneMailbox.setClaimAct({ path: entry.path, act: 'say' });
  const raw = await context.sdkClone
    .say({ treeDir, clone: input.clone, what: asPhoneTextSaid({ record }) })
    .catch(async (error: unknown) => {
      // a say that never spawned can not have landed: the claim reads `prep` again, so the fault
      // path leaves the text QUEUED for the next tick rather than settle it FAULTED
      if (isRhachetSpawnFault(error))
        await daoPhoneMailbox.setClaimAct({ path: entry.path, act: 'prep' });
      throw error;
    });
  const outcome = asPhoneSayOutcome({ raw });

  // still waits: the say did not land, so the claim reads `prep` again; keep it QUEUED, say why,
  // and past the stall bound mark it stalled, with its suspect, check, and cure. log only a
  // change, so a seat at a modal costs one line, not one per tick
  if (outcome.status === 'QUEUED') {
    await daoPhoneMailbox.setClaimAct({ path: entry.path, act: 'prep' });
    const { since } = await genPhoneTextWithheldClock({
      entry,
      withheld: outcome.withheld,
    });
    const wait = await getOnePhoneTextWait(
      {
        outcome,
        since,
        stalledBefore: isPhoneTextStalledAsHead({ record }),
        clone: input.clone,
        treeDir,
      },
      context,
    );
    const { isChanged, entry: written } = await setPhoneTextWaitIfChanged(
      { entry, ...wait, treeDir },
      context,
    );
    if (isChanged) context.log(asPhoneTextWaitLogLine({ record, ...wait }));

    // the sender is told once, as the mark first lands; a restart reads the mark, and tells naught
    if (isPhoneTextStallNewlyMarked({ before: record, after: wait }))
      await setPhoneTextFailNotice(
        { record: written.record, behind: input.behind, treeDir },
        context,
      );
    return { fate: 'waited', head: asHead({ entry, stalled: wait.stalled }) };
  }

  // delivered: settle the `in` copy, and mirror it onto the sender's `out` copy
  if (outcome.status === 'DELIVERED') {
    await setPhoneTextStatus(
      { entry, status: 'DELIVERED', reason: null, stalled: false, treeDir },
      context,
    );
    context.log(`text ${record.uuid} → ${record.to}: DELIVERED`);
    return { fate: 'said', head: null };
  }

  // unconfirmed: settle it FAULTED, and tell the sender at once
  await setPhoneTextSettledLoud(
    { entry, treeDir, status: outcome.status, reason: outcome.reason },
    context,
  );
  return { fate: 'settled', head: null };
};

/**
 * .what = the head a waited text leaves for the texts behind it
 * .why = the texts behind it read their stall mark off it, and name it by its alias
 */
const asHead = (input: {
  entry: PhoneMailboxEntry;
  stalled: boolean;
}): PhoneDeliveryHead => ({
  alias: asPhoneTextAlias({ uuid: input.entry.record.uuid }),
  stalled: input.stalled,
});

/**
 * .what = is this thrown value an error
 * .note = an fs fault is a native error from node's own realm, which `instanceof Error` can miss
 */
const isError = (value: unknown): value is Error =>
  value instanceof Error || types.isNativeError(value);

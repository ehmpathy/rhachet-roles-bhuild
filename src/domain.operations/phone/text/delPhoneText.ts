import { type IsoTimeStamp, now } from 'iso-time';
import { z } from 'zod';

import {
  daoPhoneMailbox,
  type PhoneMailboxEntry,
} from '@src/access/daos/daoPhoneMailbox';
import { daoPhoneSpool } from '@src/access/daos/daoPhoneSpool';
import type { PhoneSelf } from '@src/domain.objects/phone/PhoneSelf';
import {
  PHONE_TEXT_STATUSES,
  type PhoneTextStatus,
} from '@src/domain.objects/phone/PhoneTextStatus';

import { asPhoneAddressFromInput } from '../address/asPhoneAddressFromInput';
import type { PhoneContext } from '../PhoneContext';
import { asPhoneReachAgeWords } from '../render/asPhoneReachAgeWords';
import { asPhoneTextSettledNodes } from '../render/asPhoneTextSettledNodes';
import { genPhoneRefusal } from '../render/genPhoneRefusal';
import { getOnePhoneTreeDir } from '../tree/getOnePhoneTreeDir';
import { asPhoneReachAgeSeconds } from './asPhoneReachAgeSeconds';
import { asPhoneTextAlias } from './asPhoneTextAlias';
import { asPhoneTextSpoolGrove } from './asPhoneTextSpoolGrove';
import { delPhoneTextInCopy } from './delPhoneTextInCopy';
import { getOnePhoneTextByRef } from './getOnePhoneTextByRef';

const schemaOfDelAnswer = z.object({
  outcome: z.enum(['WITHDRAWN', 'SETTLED', 'HELD', 'ABSENT']),
  statusBefore: z.enum(PHONE_TEXT_STATUSES).nullable(),
  act: z.enum(['prep', 'say', 'withdraw']).nullable(),
});

/**
 * .what = withdraws a QUEUED text this clone sent, so the receiver tree's daemon never says it
 * .why = a sender may take back a text no peer has read; a text already said can not be unsaid,
 *        so a withdraw of a settled text fails loud rather than pretend
 *
 * .note = the withdraw lands on the receiver's `in` copy, under the same claim the daemon takes
 *         to say it, then mirrors onto the sender's `out` copy; so a withdraw and a say can not
 *         both win. a peer on another grove is reached through the grove connection
 * .note = a second withdraw of a WITHDRAWN text is a no-op (idempotent)
 */
export const delPhoneText = async (
  input: { text: string; self: PhoneSelf },
  context: PhoneContext & { log: (line: string) => void },
): Promise<{ entry: PhoneMailboxEntry; statusBefore: PhoneTextStatus }> => {
  const found = await getOnePhoneTextByRef({
    raw: input.text,
    self: input.self,
  });
  const alias = asPhoneTextAlias({ uuid: found.record.uuid });

  // only the sender may withdraw a text
  if (found.record.way === 'in')
    throw genPhoneRefusal({
      vibe: "that one's not yours to take back",
      headline: `text ${alias} came in from ${found.record.from}`,
      nodes: [{ text: 'only its sender may withdraw a text' }],
    });

  // a withdrawn text stays withdrawn; a settled one can not be unsaid
  if (found.record.status === 'WITHDRAWN')
    return { entry: found, statusBefore: 'WITHDRAWN' };
  if (found.record.status !== 'QUEUED')
    throw genPhoneRefusalOfSettled({
      alias,
      status: found.record.status,
      to: found.record.to,
    });

  // withdraw the `in` copy where it waits, then mirror the outcome onto the `out` copy
  const answer = await delPhoneTextAtPeer(
    { entry: found, self: input.self },
    context,
  );
  if (answer.outcome === 'HELD')
    throw genPhoneRefusalOfHeld({ alias, act: answer.act });
  const statusSettled =
    answer.outcome === 'SETTLED' ? asPhoneTextStatusSettled(answer) : null;
  if (statusSettled) {
    // the `out` copy reads what the `in` copy settled as, even if a mirror was lost; a mirror
    // that landed already carries the reason, so the copy is read fresh and its reason kept. a
    // grove's receipt names the refusal's own reason, which replaces the stale `spooled for`
    const fresh = await daoPhoneMailbox.getOne({ path: found.path });
    if (fresh.record.status !== statusSettled)
      await daoPhoneMailbox.set({
        entry: fresh,
        status: statusSettled,
        reason: answer.reasonSettled ?? fresh.record.reason,
      });
    throw genPhoneRefusalOfSettled({
      alias,
      status: statusSettled,
      to: found.record.to,
    });
  }
  const withdrawn = await daoPhoneMailbox.set({
    entry: found,
    status: 'WITHDRAWN',
    reason: 'withdrawn by its sender; never said',
  });
  return { entry: withdrawn, statusBefore: 'QUEUED' };
};

/**
 * .what = withdraws the `in` copy of one text at its receiver, on disk or across a grove
 * .note = an `in` copy that is absent (its write was lost) leaves naught to say, so the `out`
 *         copy is withdrawn alone
 * .note = the spool delete is the decision: it removes only an unclaimed entry, and the grove
 *         reader claims one by its rename, so a withdraw and an offer can not both win (i006). the
 *         receipt and claim reads after it only name why the delete lost
 * .note = one residual stands, named so a reader does not take the checks as total: a receipt lives
 *         a day (i014); after its sweep, a text whose `out` reason was mirrored over by a modal wait
 *         falls through to the push branch, which, for a laptop grove the registry does not name,
 *         refuses as `not registered` rather than with the designed `unknown here`
 */
const delPhoneTextAtPeer = async (
  input: { entry: PhoneMailboxEntry; self: PhoneSelf },
  context: PhoneContext & { log: (line: string) => void },
): Promise<
  z.infer<typeof schemaOfDelAnswer> & { reasonSettled: string | null }
> => {
  const to = asPhoneAddressFromInput({
    raw: input.entry.record.to,
    self: { grove: context.groveSelf, tree: input.self.address.tree },
  });

  // a spooled text no tether claimed yet is withdrawn from this grove's spool. the delete comes
  // first: it removes only an unclaimed entry, and the grove reader claims an entry by its rename
  // before it offers it, so the delete and the offer can not both win (i006). the route is read from
  // the text's own record, never from the live registry, so a grove woken since the send does not
  // turn a spooled text into a push (F10)
  const alias = asPhoneTextAlias({ uuid: input.entry.record.uuid });
  const spoolKey = {
    spoolDir: context.spoolDir,
    grove: to.grove,
    tree: to.tree,
    uuid: input.entry.record.uuid,
  };
  const isSpoolBound =
    asPhoneTextSpoolGrove({ record: input.entry.record }) !== null;
  if (isSpoolBound) {
    const { isRemoved } = await daoPhoneSpool.del(spoolKey);
    if (isRemoved)
      return {
        outcome: 'WITHDRAWN',
        statusBefore: 'QUEUED',
        act: null,
        reasonSettled: null,
      };
  }

  // a text for another grove that the delete did not find may have gone down a tether. its receipt
  // and its claim name why, whatever reason the `out` copy now shows: a seat that waits on a modal
  // mirrors its wait reason over `spooled for`, and the text is still the laptop's (E7, E8)
  if (to.grove !== context.groveSelf) {
    // a receipt answers first: the laptop took the text, and the grove keeps its proof a day (i014).
    // a receipt this grove can not parse still proves the take, so it is never read as none
    const found = await daoPhoneSpool.getOneReceipt(spoolKey);
    if (found?.unreadable)
      throw genPhoneRefusalOfReceiptUnreadable({
        alias,
        grove: to.grove,
        cause: found.unreadable,
      });
    const receipt = found?.receipt ?? null;
    if (receipt?.answer === 'REFUSED')
      return {
        outcome: 'SETTLED',
        statusBefore: 'REFUSED',
        act: null,
        reasonSettled: receipt.reason,
      };
    if (receipt)
      throw genPhoneRefusalOfTaken({
        alias,
        takenBy: receipt.takenBy,
        takenAt: receipt.takenAt,
      });

    // an entry the reader claimed and the laptop has not yet acked is offered, not taken: it can no
    // longer be withdrawn, and the refusal says no more than that
    const isOffered = await daoPhoneSpool.isEntryOffered(spoolKey);
    if (isOffered) throw genPhoneRefusalOfOffered({ alias, grove: to.grove });
  }

  // a spooled text that is neither in the spool, nor claimed, nor receipted is gone
  if (isSpoolBound) throw genPhoneRefusalOfGone({ alias, grove: to.grove });

  // a peer on another grove: through the grove connection
  if (to.grove !== context.groveSelf) {
    const raw = await context.sdkGrove.call({
      grove: to.grove,
      tree: to.tree,
      verb: 'del',
      payload: {
        grove: to.grove,
        clone: to.clone,
        uuid: input.entry.record.uuid,
      },
    });
    return { ...schemaOfDelAnswer.parse(raw), reasonSettled: null };
  }

  // a peer on this grove: on disk
  const peerTreeDir = await getOnePhoneTreeDir(
    {
      tree: to.tree,
      treeDirSelf: input.self.treeDir,
      treeSelf: input.self.address.tree,
    },
    context,
  );
  if (!peerTreeDir)
    return {
      outcome: 'ABSENT',
      statusBefore: null,
      act: null,
      reasonSettled: null,
    };
  const answerInCopy = await delPhoneTextInCopy(
    { treeDir: peerTreeDir, clone: to.clone, uuid: input.entry.record.uuid },
    context,
  );
  return { ...answerInCopy, reasonSettled: null };
};

/**
 * .what = the refusal of a withdraw while the daemon holds the text's claim
 */
const genPhoneRefusalOfHeld = (input: {
  alias: string;
  act: 'prep' | 'say' | 'withdraw' | null;
}) =>
  genPhoneRefusal({
    vibe: 'hold up, the daemon has that one in its paws',
    headline:
      input.act === 'say'
        ? `text ${input.alias} is mid-say right now`
        : `text ${input.alias} is mid-write right now`,
    nodes: [
      {
        text:
          input.act === 'say'
            ? 'a text the daemon is mid-say on can not be withdrawn'
            : 'the daemon writes its status for a moment; no say has fired',
      },
      {
        text:
          input.act === 'say'
            ? 'read its fate in a moment'
            : 'withdraw it again in a moment',
        children: [
          {
            text:
              input.act === 'say'
                ? `rhx phone.text get --text ${input.alias}`
                : `rhx phone.text del --text ${input.alias}`,
          },
        ],
      },
    ],
  });

/**
 * .what = the refusal of a withdraw of a text a laptop already took, with the age its receipt gives
 */
const genPhoneRefusalOfTaken = (input: {
  alias: string;
  takenBy: string;
  takenAt: IsoTimeStamp;
}) =>
  genPhoneRefusal({
    vibe: "that one's downstream",
    headline: `text ${input.alias} was already taken by ${input.takenBy}, ${asPhoneReachAgeWords(
      {
        seconds: asPhoneReachAgeSeconds({ seenAt: input.takenAt, at: now() }),
      },
    )} ago`,
    nodes: [
      {
        text: 'fix: send a follow-up text; a taken text cannot be withdrawn',
      },
      {
        text: 'read its fate',
        children: [{ text: `rhx phone.text get --text ${input.alias}` }],
      },
    ],
  });

/**
 * .what = the refusal of a withdraw of a text whose receipt is there, in a shape this grove can not read
 * .why = a receipt is written only on an ack, so the text was taken; the laptop's reader may be newer
 *        than this grove's package. to say "no receipt" would claim a fate the spool contradicts
 */
const genPhoneRefusalOfReceiptUnreadable = (input: {
  alias: string;
  grove: string;
  cause: string;
}) =>
  genPhoneRefusal({
    vibe: "that one's downstream",
    headline: `text ${input.alias} was taken by ${input.grove}, but this grove can not read its receipt`,
    nodes: [
      { text: `cause: ${input.cause}` },
      { text: 'a taken text cannot be withdrawn' },
      {
        text: 'fix: upgrade the phone on this grove, then read its fate',
        children: [
          { text: 'rhx set.package.upgrade rhachet-roles-bhuild' },
          { text: `rhx phone.text get --text ${input.alias}` },
        ],
      },
    ],
  });

/**
 * .what = the refusal of a withdraw of a text a grove reader offered to its laptop, with no answer yet
 * .why = the offer is a claim, not a take: the laptop may be asleep, or its take may have faulted.
 *        to say "taken" would claim a fate no one saw. the claim is never released, since a laptop
 *        that took the text and lost its ack would then say a text its sender saw withdrawn (i006)
 */
const genPhoneRefusalOfOffered = (input: { alias: string; grove: string }) =>
  genPhoneRefusal({
    vibe: "that one's downstream",
    headline: `text ${input.alias} was offered to ${input.grove}, which has not answered yet`,
    nodes: [
      {
        text: 'an offered text cannot be withdrawn; it lands once that laptop answers',
      },
      { text: 'fix: send a follow-up text, if the first no longer applies' },
      {
        text: 'read its fate',
        children: [{ text: `rhx phone.text get --text ${input.alias}` }],
      },
    ],
  });

/**
 * .what = the refusal of a withdraw of a spooled text whose entry is gone, with no receipt of a take
 * .why = the entry left the spool by some path this grove can not name: a send cut off before it
 *        spooled, a receipt past its day, a hand removal. to say "taken" would claim a fate no one
 *        saw; the sender is told what is known, and the cure
 */
const genPhoneRefusalOfGone = (input: { alias: string; grove: string }) =>
  genPhoneRefusal({
    vibe: "that one's out of reach",
    headline: `text ${input.alias} is gone from the spool for ${input.grove}, and no receipt shows a take`,
    nodes: [
      { text: 'fix: if it still matters, send it fresh' },
      {
        text: 'read its fate',
        children: [{ text: `rhx phone.text get --text ${input.alias}` }],
      },
    ],
  });

/**
 * .what = the settled status an `in` copy answered with, or null for one that is not settled
 */
const asPhoneTextStatusSettled = (input: {
  statusBefore: PhoneTextStatus | null;
}): PhoneTextStatusSettled | null =>
  input.statusBefore === 'DELIVERED' ||
  input.statusBefore === 'REFUSED' ||
  input.statusBefore === 'FAULTED'
    ? input.statusBefore
    : null;

type PhoneTextStatusSettled = Exclude<PhoneTextStatus, 'QUEUED' | 'WITHDRAWN'>;

/**
 * .what = the refusal of a withdraw of a text already settled
 */
const genPhoneRefusalOfSettled = (input: {
  alias: string;
  status: PhoneTextStatusSettled;
  to: string;
}) =>
  genPhoneRefusal({
    vibe: "that one's downstream",
    headline: `text ${input.alias} was already ${input.status}`,
    nodes: asPhoneTextSettledNodes({
      status: input.status,
      to: input.to,
      alias: input.alias,
    }),
  });

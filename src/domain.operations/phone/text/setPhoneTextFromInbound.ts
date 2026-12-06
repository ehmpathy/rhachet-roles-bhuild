import {
  daoPhoneMailbox,
  type PhoneMailboxEntry,
} from '@src/access/daos/daoPhoneMailbox';
import type { PhoneInboundText } from '@src/domain.objects/phone/PhoneInboundText';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import type { PhoneContext } from '../PhoneContext';
import { asPhoneInboundUuid } from './asPhoneInboundUuid';
import { getOnePhoneInboundAdmission } from './getOnePhoneInboundAdmission';
import { isPhoneTextOutOfThread } from './isPhoneTextOutOfThread';

/**
 * .what = routes one text an adapter's receiver got: to the seat that sent the text it answers
 * .why = a reply from an outside app names its thread by the far end's id; the seat that sent the
 *        first text has that id on its `out` copy, so the reply lands in that seat's inbox as an
 *        `in` text, and the grove daemon says it there on its next pass over that tree
 *
 * .note = the search covers the trees the caller names. the grove daemon names both rolls: the
 *         trees it says to, and the replies roll, where each tree that texted an app which answers
 *         stays however long it is quiet (getAllPhoneTreesOfReplySearch)
 * .note = admission is here, the one choke point every adapter's inbound passes [i007]: the
 *         thread names a seat, then `getOnePhoneInboundAdmission` proves the grant still stands
 *         and the writer is the contact the seat texted. a stranger, or a revoked contact, can not
 *         reach a seat. the slack adapter also hands up no channel line, since a channel's
 *         contact is a place, not a person
 * .note = idempotent for a rerun: the `in` record's uuid derives from the reach and the far
 *         end's own id, so a far end that sends one reply twice lands one record. the find and the
 *         write are two steps, so a receiver hands its texts up one at a time (it awaits each
 *         `onText`); two lands of one id at once could both pass the find (PhoneAdapter.receive)
 * .note = the `in` record is from the address of the `out` copy it answers: admission proved the
 *         writer is that contact
 * .note = a drop is logged by adapter, reach, ids, and the check it failed; the body, the writer's
 *         id, and any secret never reach a log
 */
export const setPhoneTextFromInbound = async (
  input: { treeDirs: string[]; text: PhoneInboundText },
  context: Pick<PhoneContext, 'adapters' | 'keyrackGet' | 'shx'> & {
    log: (line: string) => void;
  },
): Promise<
  | {
      outcome: 'ROUTED';
      treeDir: string;
      clone: string;
      entry: PhoneMailboxEntry;
    }
  | { outcome: 'UNROUTED' }
> => {
  // find each `out` copy whose far-end id the reply names; a far end may mint one id twice [a003]
  const candidates = await getAllOutOfThread({
    treeDirs: input.treeDirs,
    reach: input.text.reach,
    exid: input.text.thread.exid,
  });
  if (!candidates.length) {
    context.log(
      `inbound dropped: adapter=${input.text.adapter} reach=${input.text.reach} thread=${input.text.thread.exid} exid=${input.text.exid}; no seat here sent that thread`,
    );
    return { outcome: 'UNROUTED' };
  }

  // only a granted contact, still granted, may speak into a seat; the first seat that admits it wins
  const admitted = await getOneOutOfThreadAdmitted(
    { candidates, writer: input.text.writer },
    context,
  );
  if (!admitted.found) {
    context.log(
      `inbound dropped: adapter=${input.text.adapter} reach=${input.text.reach} thread=${input.text.thread.exid} exid=${input.text.exid}; ${admitted.why}`,
    );
    return { outcome: 'UNROUTED' };
  }
  const { found } = admitted;

  // land it in that seat's inbox, as a reply to its own text
  const entry = await daoPhoneMailbox.gen({
    treeDir: found.treeDir,
    clone: found.clone,
    record: new PhoneTextRecord({
      uuid: asPhoneInboundUuid({
        reach: input.text.reach,
        exid: input.text.exid,
      }),
      way: 'in',
      group: null,
      re: found.entry.record.uuid,
      // admission proved the writer is the contact the seat texted
      from: found.entry.record.to,
      to: found.entry.record.from,
      what: input.text.what,
      status: 'QUEUED',
      reason: null,
      exid: input.text.exid,
    }),
  });

  // an extant `in` copy of this id that answers another text is a far-end id minted twice [a003]
  if (entry.record.re !== found.entry.record.uuid) {
    context.log(
      `inbound dropped: adapter=${input.text.adapter} reach=${input.text.reach} thread=${input.text.thread.exid} exid=${input.text.exid}; an earlier reply of this id already answers another text (a003)`,
    );
    return { outcome: 'UNROUTED' };
  }
  context.log(
    `inbound routed: adapter=${input.text.adapter} exid=${input.text.exid} → tree=${found.treeDir} clone=${found.clone}`,
  );
  return {
    outcome: 'ROUTED',
    treeDir: found.treeDir,
    clone: found.clone,
    entry,
  };
};

/**
 * .what = each seat and `out` copy whose far-end id is the thread a reply names
 * .why = a reply names only the far end's thread id; the dao finds each `out` copy with that id
 * .note = the out copy must have gone into this same reach (adapter and workspace), so an id
 *         minted elsewhere can not route
 * .note = all of them, never the first: a far end may mint one id in two places of one reach
 *         [a003], and the copy the reply answers is the one whose contact admits its writer
 */
const getAllOutOfThread = async (input: {
  treeDirs: string[];
  reach: string;
  exid: string;
}): Promise<OutOfThread[]> => {
  const found = await daoPhoneMailbox.getAllOutByExid({
    treeDirs: input.treeDirs,
    exid: input.exid,
  });
  return found.filter((one) =>
    isPhoneTextOutOfThread({
      entry: one.entry,
      exid: input.exid,
      reach: input.reach,
    }),
  );
};

/**
 * .what = the first candidate whose contact admits the writer, or the check the first one failed
 * .why = each candidate is asked in turn; a misroute stays impossible, since each answer is the
 *        one admission every inbound passes [i007]
 */
const getOneOutOfThreadAdmitted = async (
  input: { candidates: OutOfThread[]; writer: { exid: string } },
  context: Pick<PhoneContext, 'adapters' | 'keyrackGet' | 'shx'>,
): Promise<
  { found: OutOfThread; why: null } | { found: null; why: string }
> => {
  const [first, ...rest] = input.candidates;
  if (!first) return { found: null, why: 'no seat here sent that thread' };
  const admission = await getOnePhoneInboundAdmission(
    {
      seat: { treeDir: first.treeDir, clone: first.clone },
      to: first.entry.record.to,
      writer: input.writer,
    },
    context,
  );
  if (admission.isAdmitted) return { found: first, why: null };
  if (!rest.length) return { found: null, why: admission.why };
  const next = await getOneOutOfThreadAdmitted(
    { candidates: rest, writer: input.writer },
    context,
  );
  return next.found ? next : { found: null, why: admission.why };
};

type OutOfThread = {
  treeDir: string;
  clone: string;
  entry: PhoneMailboxEntry;
};

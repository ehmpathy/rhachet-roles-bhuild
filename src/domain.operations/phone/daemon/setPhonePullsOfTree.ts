import { ConstraintError, MalfunctionError } from 'helpful-errors';

import { daoPhoneSpool } from '@src/access/daos/daoPhoneSpool';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';
import { getAllGitGroveNames } from '@src/infra/git/getAllGitGroveNames';

import { setPhoneInboxText } from '../inbox/setPhoneInboxText';
import { asPhoneErrorHeadline } from '../render/asPhoneErrorHeadline';
import { setPhoneTextOutMirror } from '../text/setPhoneTextOutMirror';
import { asPhonePullLogLine } from './asPhonePullLogLine';
import { asPhoneSpoolEntryHint } from './asPhoneSpoolEntryHint';
import type { PhoneDaemonContext } from './PhoneDaemonContext';

/**
 * .what = the uuids each grove's last pull took, to ack on the next pull of that grove
 */
export type PhonePullAcks = Record<string, string[]>;

/**
 * .what = pulls the texts each known grove spooled for this tree, and takes each into its seat
 * .why = a laptop takes no inbound port, so a grove can not write into its inbox; the laptop's
 *        tree daemon reaches out to each grove instead, and writes each text as a put would (F03)
 *
 * .note = a text is acked on the NEXT pull, after its `in` copy is on disk here; a lost ack only
 *         offers the text again, and the findsert by (uuid, way) writes it once (E5, E25)
 * .note = a seat absent here is refused, and the refusal mirrors back to the sender's copy over
 *         the grove connection, then the entry is acked (E6)
 * .note = one grove's fault is logged with its cure and never stalls the rest (C5); an entry this
 *         reader can not parse is named with its path and cure, never acked, never a halt (C6)
 */
export const setPhonePullsOfTree = async (
  input: { treeDir: string; treeSelf: string; acks: PhonePullAcks },
  context: PhoneDaemonContext,
): Promise<{ acks: PhonePullAcks }> => {
  const groves = await getAllGitGroveNames({ forestDir: context.forestDir });

  // .note = deliberate mutation: one grove at a time, so each grove's acks are its own
  const acksNext: PhonePullAcks = {};
  for (const grove of groves) {
    const acks = await setPhonePullsOfGrove(
      { ...input, grove, acks: input.acks[grove] ?? [] },
      context,
    );
    acksNext[grove] = acks;
  }
  return { acks: acksNext };
};

/**
 * .what = one pull of one grove: send last pull's acks, take what waits, return the next acks
 * .note = a pull that faults keeps the acks it was given, so they ride the next pull
 */
const setPhonePullsOfGrove = async (
  input: { treeDir: string; treeSelf: string; grove: string; acks: string[] },
  context: PhoneDaemonContext,
): Promise<string[]> => {
  const pulled = await context.sdkGrove
    .pull({
      grove: input.grove,
      puller: context.groveSelf,
      tree: input.treeSelf,
      acks: input.acks,
    })
    .catch((error: unknown) => {
      // only a fault of the grove link is absorbed; a local constraint (a name that fails its
      // pattern) or a bug is not a grove that is down, and surfaces at its cause
      if (!(error instanceof MalfunctionError)) throw error;
      context.log(
        `pull from ${input.grove} failed: ${asPhoneErrorHeadline({ error })}; is ${input.grove} awake? rhx git.grove.wake ${input.grove}`,
      );
      return null;
    });
  if (!pulled) return input.acks;

  // take each entry; an ack is owed only for an entry whose fate is now on disk here
  // .note = deliberate mutation: one entry at a time, in the order the grove listed them
  const acksNext: string[] = [];
  for (const line of pulled.lines) {
    const isTaken = await setPhonePullEntry(
      { ...input, uuid: line.uuid, json: line.json },
      context,
    ).catch((error: unknown) => {
      // a fault of one entry's seat or mirror leaves that entry un-acked, so the next pull offers
      // it again, and never stalls the entries or groves after it (C6)
      if (
        !(error instanceof MalfunctionError || error instanceof ConstraintError)
      )
        throw error;
      context.log(
        `pull from ${input.grove}: entry ${line.uuid} failed: ${asPhoneErrorHeadline({ error })}; left in place, offered again next pull`,
      );
      return false;
    });
    if (isTaken) acksNext.push(line.uuid);
  }

  // one line per grove that had entries, so the log reads what each pull did; an empty pull,
  // every 15s, says naught
  if (pulled.lines.length > 0)
    context.log(
      asPhonePullLogLine({
        grove: input.grove,
        offered: pulled.lines.length,
        taken: acksNext.length,
      }),
    );
  return acksNext;
};

/**
 * .what = takes one pulled entry into its seat, or refuses it back to its sender
 * .note = false for an entry this reader can not parse: it stays in the spool, named each pull
 */
const setPhonePullEntry = async (
  input: {
    treeDir: string;
    treeSelf: string;
    grove: string;
    uuid: string;
    json: string;
  },
  context: PhoneDaemonContext,
): Promise<boolean> => {
  const parsed = daoPhoneSpool.asRecordOfEntry({ json: input.json });
  if (!parsed.record) {
    const path = asPhoneSpoolEntryHint({
      puller: context.groveSelf,
      tree: input.treeSelf,
      uuid: input.uuid,
    });
    context.log(
      `pull from ${input.grove}: ${parsed.reason}, at ${path} there; remove it on ${input.grove}, and its sender can resend`,
    );
    return false;
  }

  // the seat takes it, or the refusal goes back to the sender's copy
  const answer = await setPhoneInboxText(
    { record: parsed.record, treeDir: input.treeDir },
    context,
  );
  if (answer.outcome === 'REFUSED')
    await setPhoneTextOutMirror(
      {
        record: new PhoneTextRecord({
          ...parsed.record,
          status: 'REFUSED',
          reason: answer.reason,
        }),
        treeDir: input.treeDir,
      },
      context,
    );
  return true;
};

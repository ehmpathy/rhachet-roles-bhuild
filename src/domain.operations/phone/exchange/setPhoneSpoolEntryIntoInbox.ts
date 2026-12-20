import { daoPhoneSpool } from '@src/access/daos/daoPhoneSpool';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { asPhoneSpoolEntryHint } from '../daemon/asPhoneSpoolEntryHint';
import type { PhoneDaemonContext } from '../daemon/PhoneDaemonContext';
import { setPhoneInboxText } from '../inbox/setPhoneInboxText';
import { setPhoneTextOutMirror } from '../text/setPhoneTextOutMirror';
import { getOnePhoneTreeDir } from '../tree/getOnePhoneTreeDir';
import type { PhoneExchangeContext } from './PhoneExchangeContext';

/**
 * .what = the answer the tether sends up for one entry: kept, or refused with its reason
 */
export type PhoneSpoolEntryAnswer =
  | { answer: 'kept'; reason: null }
  | { answer: 'refused'; reason: string };

/**
 * .what = takes one entry a grove offered down a tether into its seat on this laptop, or refuses it
 * .why = the seam every offered text passes (F19): its body is the inbox findsert today, and the
 *        sock hand-off once the socks ship; the tether reads only the answer
 *
 * .note = null for an entry this laptop can not parse: it is named with its path and cure, never
 *         acked, so it stays in the spool and never halts the rest (C6)
 * .note = a refusal mirrors back to the sender's `out` copy, then is acked; the grove keeps its
 *         receipt, so the sender's thread names it even if the mirror is lost (i014)
 * .note = idempotent: the findsert by (uuid, way) writes a repeat offer once (E5)
 * .note = a kept text wakes its tree's daemon, as a push into the inbox does; a wake that throws
 *         leaves the entry unacked, so the next dial offers it again and the findsert absorbs it
 */
export const setPhoneSpoolEntryIntoInbox = async (
  input: { grove: string; tree: string; uuid: string; json: string },
  context: PhoneDaemonContext & Pick<PhoneExchangeContext, 'sdkTreeDaemon'>,
): Promise<PhoneSpoolEntryAnswer | null> => {
  const parsed = daoPhoneSpool.asRecordOfEntry({ json: input.json });
  if (!parsed.record) {
    const path = asPhoneSpoolEntryHint({
      puller: context.groveSelf,
      tree: input.tree,
      uuid: input.uuid,
    });
    context.log(
      `${input.grove}: ${parsed.reason}, at ${path} there; remove it on ${input.grove}, and its sender can resend`,
    );
    return null;
  }

  // the tree the text is for must be on this laptop; a name no tree answers is refused
  const treeDir = await getOnePhoneTreeDir(
    { tree: input.tree, treeDirSelf: '', treeSelf: '' },
    context,
  );
  const answer = treeDir
    ? await setPhoneInboxText({ record: parsed.record, treeDir }, context)
    : {
        outcome: 'REFUSED' as const,
        reason: `no tree ${input.tree} on ${context.groveSelf}`,
      };
  // a kept text wakes its tree's daemon to say it; the daemon idles out, since no poll keeps it up
  if (treeDir && answer.outcome !== 'REFUSED') {
    await context.sdkTreeDaemon.gen({ treeDir });
    return { answer: 'kept', reason: null };
  }
  const reason = answer.reason ?? `refused by ${context.groveSelf}`;

  // the refusal goes back to the sender's copy, then the grove may let the entry go
  await setPhoneTextOutMirror(
    {
      record: new PhoneTextRecord({
        ...parsed.record,
        status: 'REFUSED',
        reason,
      }),
      treeDir: treeDir ?? context.gitRoot,
    },
    context,
  );
  return { answer: 'refused', reason };
};

import { daoPhoneSpool } from '@src/access/daos/daoPhoneSpool';
import { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import type { PhoneDaemonContext } from '../daemon/PhoneDaemonContext';
import { setPhoneInboxText } from '../inbox/setPhoneInboxText';
import { setPhoneTextOutMirror } from '../text/setPhoneTextOutMirror';
import { asPhoneReasonOfTreeDirs } from '../tree/asPhoneReasonOfTreeDirs';
import { getAllPhoneTreeDirs } from '../tree/getAllPhoneTreeDirs';
import { asPhoneAddressesOfEntry } from './asPhoneAddressesOfEntry';
import { asPhoneExchangeLogLine } from './asPhoneExchangeLogLine';
import { asPhoneSpoolEntryHint } from './asPhoneSpoolEntryHint';
import type { PhoneExchangeContext } from './PhoneExchangeContext';

/**
 * .what = takes one entry a grove offered down a tether into its seat on this laptop, or refuses it
 * .why = the seam every offered text passes (F19): its body is the inbox findsert today, and the
 *        sock hand-off once the socks ship; the tether reads only the answer
 *
 * .note = null for an entry this laptop can not parse, its json or its `to` / `from` address: it is
 *         named with its path and cause, never acked, so it stays in the spool and never halts the
 *         rest (C6); a take never throws on a bad address, so the entry is never offered forever
 *         with no cause logged
 * .note = a refusal mirrors back to the sender's `out` copy, then is acked; the grove keeps its
 *         receipt, so the sender's thread names it even if the mirror is lost (i014)
 * .note = idempotent: the findsert by (uuid, way) writes a repeat offer once (E5)
 * .note = a kept text wakes its tree's daemon, as a push into the inbox does; a wake that throws
 *         leaves the entry unacked, so the reader offers it again two beats on, on the same tether,
 *         and the findsert absorbs the repeat
 * .note = an entry whose spool path names one seat and whose address names another is refused
 */
export const setPhoneSpoolEntryIntoInbox = async (
  input: { grove: string; tree: string; uuid: string; json: string },
  context: PhoneDaemonContext & Pick<PhoneExchangeContext, 'sdkTreeDaemon'>,
): Promise<
  | { answer: 'kept'; reason: null }
  | { answer: 'refused'; reason: string }
  | null
> => {
  // an entry whose json or addresses do not parse is named with its path and cure, never acked
  const parsed = daoPhoneSpool.asRecordOfEntry({ json: input.json });
  const addresses = parsed.record
    ? asPhoneAddressesOfEntry({
        record: parsed.record,
        groveSelf: context.groveSelf,
      })
    : null;
  const cause = parsed.reason ?? addresses?.fault ?? null;
  if (!parsed.record || !addresses?.to || cause) {
    context.log(
      asPhoneExchangeLogLine({
        kind: 'entry.unreadable',
        grove: input.grove,
        cause: cause ?? 'phone spool entry has no record',
        path: asPhoneSpoolEntryHint({
          puller: context.groveSelf,
          tree: input.tree,
          uuid: input.uuid,
        }),
      }),
    );
    return null;
  }

  // the text must be addressed to the seat its spool path names: an entry filed under one tree
  // but addressed to another is refused, never landed in the wrong mailbox. this check runs before
  // any probe on disk, so the tree name a probe joins is the one a parsed address vouched for
  const reasonOfFile = asReasonOfMisfiled({
    to: addresses.to,
    tree: input.tree,
    uuid: { ofPath: input.uuid, ofRecord: parsed.record.uuid },
    groveSelf: context.groveSelf,
  });

  // the tree the text is for must be on this laptop, once; none or two is refused with its cure,
  // never thrown, so the entry settles rather than waits on a fault that recurs on every offer
  const treeDirs = reasonOfFile
    ? []
    : await getAllPhoneTreeDirs({ tree: input.tree }, context);
  const reasonOfTree =
    reasonOfFile ??
    asPhoneReasonOfTreeDirs({
      tree: input.tree,
      grove: context.groveSelf,
      treeDirs,
    });
  const treeDir = getOneTreeDirOfReason({ treeDirs, reasonOfTree });
  const settled = treeDir
    ? asSettledOfInbox({
        answer: await setPhoneInboxText(
          { record: parsed.record, treeDir },
          context,
        ),
        treeDir,
        groveSelf: context.groveSelf,
      })
    : {
        isKept: false as const,
        reason: reasonOfTree ?? `refused by ${context.groveSelf}`,
      };

  // a kept text wakes its tree's daemon to say it; the daemon idles out, since no poll keeps it up
  if (settled.isKept) {
    await context.sdkTreeDaemon.gen({ treeDir: settled.treeDir });
    return { answer: 'kept', reason: null };
  }

  // the refusal goes back to the sender's copy, then the grove may let the entry go
  await setPhoneTextOutMirror(
    {
      record: new PhoneTextRecord({
        ...parsed.record,
        status: 'REFUSED',
        reason: settled.reason,
      }),
      treeDir,
    },
    context,
  );
  return { answer: 'refused', reason: settled.reason };
};

/**
 * .what = why an entry's spool path and its address disagree, or null when they agree
 * .why = the path decides which mailbox a take writes, and the address decides which seat it is
 *        for; the two must name one seat, or a text lands where no one it was meant for reads it
 * .note = the path's uuid keys the ack and the receipt, and the record's uuid keys the inbox
 *         findsert; the two must name one text, or an ack settles a text the take never wrote
 */
const asReasonOfMisfiled = (input: {
  to: { grove: string; tree: string };
  tree: string;
  uuid: { ofPath: string; ofRecord: string };
  groveSelf: string;
}): string | null => {
  if (input.uuid.ofPath !== input.uuid.ofRecord)
    return `misfiled: spooled as text ${input.uuid.ofPath}, but the entry is text ${input.uuid.ofRecord}`;
  if (input.to.grove !== input.groveSelf)
    return `misfiled: spooled for ${input.groveSelf}, but addressed to grove ${input.to.grove}`;
  if (input.to.tree !== input.tree)
    return `misfiled: spooled under tree ${input.tree}, but addressed to tree ${input.to.tree}`;
  return null;
};

/**
 * .what = the one tree dir a text may land in, or null when the tree's dirs name a refusal
 */
const getOneTreeDirOfReason = (input: {
  treeDirs: string[];
  reasonOfTree: string | null;
}): string | null =>
  input.reasonOfTree === null ? (input.treeDirs[0] ?? null) : null;

/**
 * .what = the inbox findsert's answer as a take settles it: kept, or refused with its reason
 */
const asSettledOfInbox = (input: {
  answer: { outcome: string; reason: string | null };
  treeDir: string;
  groveSelf: string;
}): { isKept: true; treeDir: string } | { isKept: false; reason: string } =>
  input.answer.outcome === 'REFUSED'
    ? {
        isKept: false,
        reason: input.answer.reason ?? `refused by ${input.groveSelf}`,
      }
    : { isKept: true, treeDir: input.treeDir };

import type { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { asPhoneTextAlias } from '../text/asPhoneTextAlias';
import { asPhoneTextReasonLines } from './asPhoneTextReasonLines';
import { asPhoneTextStatusLabel } from './asPhoneTextStatusLabel';
import { asPhoneTreeLines } from './asPhoneTreeLines';

/**
 * .what = the notice the daemon says into a sender's own session when its text settles REFUSED
 *         or FAULTED, or is marked STALLED
 * .why = an async failure must be loud, not merely on record; the sender learns at once, with
 *        the reason and the next move
 * .note = a STALLED text still waits, so its notice says it is still retried, how many texts
 *         wait behind it, and how to withdraw it; its suspect, check, and cure each get a line
 */
export const asPhoneTextFailNotice = (input: {
  record: PhoneTextRecord;
  behind: number;
}): string => {
  const { record } = input;
  const alias = asPhoneTextAlias({ uuid: record.uuid });
  const status = asPhoneTextStatusLabel({ record });
  const { head, parts: reasonParts } = asPhoneTextReasonLines({ record });
  const reasonHead = head ?? 'none given';
  return [
    // a settle is past; a stall is still live
    `🦫🔔 text ${alias} ${record.stalled ? 'is' : 'was'} ${status}`,
    ...asPhoneTreeLines({
      nodes: [
        { text: `into: ${record.to}` },
        {
          text: `reason: ${reasonHead}`,
          children: reasonParts.map((part) => ({ text: part })),
        },
        { text: `next: ${asNext({ status, alias, behind: input.behind })}` },
      ],
    }),
  ].join('\n');
};

/**
 * .what = the next move a notice names, by the status it reports
 * .why = each fate leaves the sender a different move: a refusal asks for another peer, a stall
 *        may still land or be withdrawn, a fault leaves the sender to decide on a resend
 */
const asNext = (input: {
  status: string;
  alias: string;
  behind: number;
}): string => {
  if (input.status === 'REFUSED')
    return 'rhx phone.contacts get, then text a peer that answers';
  if (input.status === 'STALLED')
    return [
      'still retried, never forced; it lands once the peer clears.',
      input.behind > 0
        ? `${input.behind} ${input.behind === 1 ? 'text waits' : 'texts wait'} behind it.`
        : null,
      `rhx phone.text get to see it, or rhx phone.text del --text ${input.alias} to withdraw`,
    ]
      .filter(Boolean)
      .join(' ');
  return 'rhx phone.text get, then decide: resend, or let it rest (a resend may say it twice)';
};

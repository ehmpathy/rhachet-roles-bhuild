import type { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { asPhoneTextAlias } from '../text/asPhoneTextAlias';
import { asPhoneTreeLines } from './asPhoneTreeLines';

/**
 * .what = the notice the daemon says into a sender's own session when its text settles REFUSED
 *         or FAULTED
 * .why = an async failure must be loud, not merely on record; the sender learns at once, with
 *        the reason and the next move
 */
export const asPhoneTextFailNotice = (input: {
  record: PhoneTextRecord;
}): string => {
  const { record } = input;
  const next = asPhoneTextFailNoticeNext({ record });
  return [
    `🦫🔔 text ${asPhoneTextAlias({ uuid: record.uuid })} was ${record.status}`,
    ...asPhoneTreeLines({
      nodes: [
        { text: `into: ${record.to}` },
        { text: `reason: ${record.reason ?? 'none given'}` },
        { text: `next: ${next}` },
      ],
    }),
  ].join('\n');
};

/**
 * .what = the next move a fail notice names, by the text's status
 * .why = a sender acts on this line alone. a REFUSED text never left; a FAULTED one may have
 *        landed, or may yet land
 * .note = a transcript that lacks the text proves only that it was absent when read: a receiver
 *         mid-turn can still write the turn later. so every FAULTED keeps the hedge, and the
 *         notice never claims a resend is safe
 */
const asPhoneTextFailNoticeNext = (input: {
  record: Pick<PhoneTextRecord, 'status'>;
}): string => {
  if (input.record.status === 'REFUSED')
    return 'rhx phone.contacts get, then text a peer that answers';
  return 'rhx phone.text get, then decide: resend, or let it rest (a resend may say it twice)';
};

import type { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

import { asPhoneTextKey } from './asPhoneTextKey';
import { isPhoneTextWaited } from './isPhoneTextWaited';

/**
 * .what = each QUEUED text of a thread that waits behind the head of its line, by text key, with
 *         that head. the head is the first QUEUED text of the line: same way, same other party
 * .why = the daemon says one sender's texts to one seat in send order, so once the head waits,
 *        the rest are not tried that tick and keep no reason. the thread names which text each
 *        one waits behind, read from the records, never written
 * .note = a text is tagged only once its head is waited (`isPhoneTextWaited`), so the head a tag
 *         names always carries the why. a text with its own reason waits behind none
 * .note = assumption: the thread is in write order, the order the daemon walks; the mailbox sorts
 *         by ordinal across both ways. a text absent from the thread is absent from the lookup
 * .note = one pass over the thread, so a `get` stays linear as the mailbox grows
 */
export const getAllPhoneTextsBehind = (input: {
  thread: PhoneTextRecord[];
}): Map<string, PhoneTextRecord> => {
  // .note = deliberate mutation: the head seen per line, and the lookup built in one pass
  const headByLine = new Map<string, PhoneTextRecord>();
  const behindByKey = new Map<string, PhoneTextRecord>();
  for (const record of input.thread) {
    if (record.status !== 'QUEUED') continue;
    const line = asPhoneTextLine({ record });
    const head = headByLine.get(line);
    if (!head) {
      headByLine.set(line, record);
      continue;
    }
    if (!record.reason && isPhoneTextWaited({ record: head }))
      behindByKey.set(asPhoneTextKey({ record }), head);
  }
  return behindByKey;
};

/**
 * .what = the line a text sits in: its way, plus its other party (`to` for out, `from` for in)
 * .why = the daemon's line is one sender to one seat, so the other party keys it from either thread
 */
const asPhoneTextLine = (input: { record: PhoneTextRecord }): string =>
  `${input.record.way} ${input.record.way === 'out' ? input.record.to : input.record.from}`;

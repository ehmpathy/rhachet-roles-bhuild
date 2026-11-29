import type { PhoneTextRecord } from '@src/domain.objects/phone/PhoneTextRecord';

/**
 * .what = the text a QUEUED text waits behind: the head of its line, the first QUEUED text
 *         earlier in the thread with the same direction and the same other party, once that head
 *         carries a reason; null if none, if the head has no reason yet, or if the text carries
 *         its own reason
 * .why = the daemon says one sender's texts to one seat in send order, so once the head waits,
 *        the rest are not tried that tick and keep no reason. the thread names which text each
 *        one waits behind, read from the records, never written
 * .note = a head with no reason has not been waited yet (before the first tick, or with no daemon
 *         up), so the daemon still tries the texts behind it; no tag is shown, and the head a tag
 *         names, by its alias, always carries the why
 * .note = the thread is in write order (the mailbox sorts by ordinal), which is the order the
 *         daemon walks. a text absent from the thread waits behind none
 */
export const getOnePhoneTextAhead = (input: {
  record: PhoneTextRecord;
  thread: PhoneTextRecord[];
}): PhoneTextRecord | null => {
  // a text with its own reason, or one not QUEUED, waits behind none
  if (input.record.status !== 'QUEUED' || input.record.reason) return null;

  // the head of its line: the first earlier QUEUED text to or from the same party, same way
  const peerOfRecord = asPhoneTextPeer({ record: input.record });
  const head = getAllPhoneTextsEarlier(input).find(
    (earlier) =>
      earlier.status === 'QUEUED' &&
      earlier.way === input.record.way &&
      asPhoneTextPeer({ record: earlier }) === peerOfRecord,
  );

  // a head the daemon has not waited yet stops none of the texts behind it
  return head?.reason ? head : null;
};

/**
 * .what = the texts written before this one in the thread; none if the thread lacks it
 * .why = a text's `out` and `in` copies share a uuid, so the way picks the copy
 */
const getAllPhoneTextsEarlier = (input: {
  record: PhoneTextRecord;
  thread: PhoneTextRecord[];
}): PhoneTextRecord[] => {
  const at = input.thread.findIndex(
    (one) => one.uuid === input.record.uuid && one.way === input.record.way,
  );
  return at < 0 ? [] : input.thread.slice(0, at);
};

/**
 * .what = the other party of a text: `to` for one this clone sent, `from` for one it received
 * .why = the daemon's line is one sender to one seat, so the other party keys it from either thread
 */
const asPhoneTextPeer = (input: { record: PhoneTextRecord }): string =>
  input.record.way === 'out' ? input.record.to : input.record.from;

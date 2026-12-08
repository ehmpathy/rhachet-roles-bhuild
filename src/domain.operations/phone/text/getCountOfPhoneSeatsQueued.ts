import type { PhoneSeatQueued } from './getOnePhoneSeatQueued';

/**
 * .what = how many records may wait across these seats: each QUEUED `in` text, plus each `in`
 *         record that does not parse
 * .why = an unreadable `in` record may be a text that waits, so the count a seat reads includes it
 */
export const getCountOfPhoneSeatsQueued = (input: {
  seats: Pick<PhoneSeatQueued, 'entries' | 'unreadable'>[];
}): number =>
  input.seats.reduce(
    (sum, seat) => sum + seat.entries.length + seat.unreadable.length,
    0,
  );

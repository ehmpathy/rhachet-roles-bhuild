import type { PhoneMailboxEntry } from '@src/access/daos/daoPhoneMailbox';

import { asPhoneAddressCloneLabel } from '../address/asPhoneAddressCloneLabel';
import type { PhoneSeatQueued } from '../text/getOnePhoneSeatQueued';

/**
 * .what = one seat's line in a why-not block: `mechanic: 2, from director (1), foreman (1)`, with
 *         `; 1 unreadable` where an `in` record there does not parse
 * .why = a seat the stop guessed is shown counts and senders, never words, so a guess can not
 *        read another seat's mail; an unreadable record is counted, since it may be a text
 */
export const asPhoneSeatUnsaidLine = (input: {
  seat: Pick<PhoneSeatQueued, 'clone' | 'entries' | 'unreadable'>;
}): string => {
  const { seat } = input;
  const unreadable = `${seat.unreadable.length} unreadable`;
  if (seat.entries.length === 0) return `${seat.clone}: ${unreadable}`;
  const told = `${seat.entries.length}, from ${asSendersLabel({ entries: seat.entries })}`;
  if (seat.unreadable.length === 0) return `${seat.clone}: ${told}`;
  return `${seat.clone}: ${told}; ${unreadable}`;
};

/**
 * .what = each sender of a seat's texts with its count, most first: `director (4), foreman (1)`
 * .why = who wrote, and how much, is what a seat needs to judge the wait, without the words
 */
const asSendersLabel = (input: { entries: PhoneMailboxEntry[] }): string => {
  const counts = input.entries.reduce<Record<string, number>>((sum, entry) => {
    const label = asPhoneAddressCloneLabel({ address: entry.record.from });
    return { ...sum, [label]: (sum[label] ?? 0) + 1 };
  }, {});
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([label, many]) => `${label} (${many})`)
    .join(', ');
};

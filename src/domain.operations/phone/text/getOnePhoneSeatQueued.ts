import {
  daoPhoneMailbox,
  type PhoneMailboxEntry,
} from '@src/access/daos/daoPhoneMailbox';

import { isPhoneTextQueuedIn } from './isPhoneTextQueuedIn';

/**
 * .what = one seat's QUEUED `in` texts, and each `in` record there that could not be read
 * .note = `dir` is where the seat's mailbox lives on disk, so a reader can be pointed at it
 */
export interface PhoneSeatQueued {
  clone: string;
  dir: string;
  entries: PhoneMailboxEntry[];
  unreadable: { path: string; reason: string; way: 'in' | 'out' }[];
}

/**
 * .what = reads one seat's mailbox for what may wait on it: QUEUED `in` texts, and `in` records
 *         that do not parse
 * .why = an `in` record that does not parse may be a text that waits; it is counted, never
 *        dropped, so a seat whose only text is unreadable still shows. an `out` record is the
 *        seat's own send, owed to no one here
 */
export const getOnePhoneSeatQueued = async (input: {
  treeDir: string;
  clone: string;
}): Promise<PhoneSeatQueued> => {
  const { entries, unreadable } = await daoPhoneMailbox.getAllReadable(input);
  return {
    clone: input.clone,
    dir: daoPhoneMailbox.getMailboxDir(input),
    entries: entries.filter(isPhoneTextQueuedIn),
    unreadable: unreadable.filter((one) => one.way === 'in'),
  };
};

import { daoPhoneMailbox } from '@src/access/daos/daoPhoneMailbox';

import {
  getOnePhoneSeatQueued,
  type PhoneSeatQueued,
} from './getOnePhoneSeatQueued';
import { isPhoneSeatQueuedAny } from './isPhoneSeatQueuedAny';

/**
 * .what = each seat in a tree with aught that may wait on it: a QUEUED `in` text, or an `in`
 *         record that does not parse
 * .why = a stop that can not read its own mailbox (its seat unnamed) still knows what waits in
 *        its tree, from a read that needs no roster: the mailbox dirs on disk
 */
export const getAllPhoneSeatsQueued = async (input: {
  treeDir: string;
}): Promise<PhoneSeatQueued[]> => {
  const clones = await daoPhoneMailbox.getAllMailboxClones(input);
  const seats = await Promise.all(
    clones.map((clone) =>
      getOnePhoneSeatQueued({ treeDir: input.treeDir, clone }),
    ),
  );
  return seats.filter((seat) => isPhoneSeatQueuedAny({ seat }));
};

import type { PhoneMailboxEntry } from '@src/access/daos/daoPhoneMailbox';

import { asPhoneRootOfReach } from '../auth/asPhoneRootOfReach';

/**
 * .what = is this entry a seat's own copy of a text sent into this reach, in the thread this id names
 * .why = an inbound reply names its thread by the far end's id, and a far end mints ids per place,
 *        not per world; only the out copy that went to the same adapter AND the same workspace may
 *        claim it, so an id minted in another workspace can not route
 * .note = an id may still repeat within one workspace [a003]: this is a filter, never a pick; the
 *         router asks admission of each copy that passes it
 */
export const isPhoneTextOutOfThread = (input: {
  entry: PhoneMailboxEntry;
  exid: string;
  reach: string;
}): boolean => {
  if (input.entry.record.way !== 'out') return false;
  if (input.entry.record.exid !== input.exid) return false;
  const rootOfEntry = asPhoneRootOfReach({ reach: input.entry.record.to });
  const rootOfReach = asPhoneRootOfReach({ reach: input.reach });
  if (!rootOfEntry || !rootOfReach) return false;
  return (
    rootOfEntry.adapter === rootOfReach.adapter &&
    rootOfEntry.root === rootOfReach.root
  );
};

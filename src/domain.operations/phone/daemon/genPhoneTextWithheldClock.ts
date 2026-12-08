import type { IsoTimeStamp } from 'iso-time';

import {
  daoPhoneMailbox,
  type PhoneMailboxEntry,
} from '@src/access/daos/daoPhoneMailbox';

/**
 * .what = finds or starts a text's withheld clock on a withheld say; returns when the clock
 *         started, or null when the say was not withheld
 * .why = the stall bound counts from the first withheld say of a text not yet delivered. a say the
 *        peer could not take for another cause (a dead or deaf seat) leaves the clock as is, so a
 *        seat that flaps between dead and withheld never restarts the bound
 *
 * .note = the one writer of the clock; the settle in `daoPhoneMailbox.set` is its one deleter
 * .note = an extant clock is kept, never reset, so a verdict that flaps between withheld kinds
 *         never restarts it
 * .note = the caller owns the text's claim
 */
export const genPhoneTextWithheldClock = async (input: {
  entry: PhoneMailboxEntry;
  withheld: string | null;
}): Promise<{ since: IsoTimeStamp | null }> => {
  // not withheld: the clock is left as is, and no stall is read from it
  if (input.withheld === null) return { since: null };

  // withheld: the clock starts at the first withheld say, and is never reset by a later one
  return daoPhoneMailbox.genWithheld({ path: input.entry.path });
};

import type { PhoneMailboxEntry } from '@src/access/daos/daoPhoneMailbox';

import { isPhoneAddressOfAdapter } from '../address/isPhoneAddressOfAdapter';

/**
 * .what = is this entry a seat's own copy of a text to an adapter address, not yet settled
 * .why = an adapter text settles inside its send; one still QUEUED is either mid-send or a stray a
 *        crash left. this names the set the stray sweep reads from
 */
export const isPhoneTextQueuedOutOfAdapter = (input: {
  entry: PhoneMailboxEntry;
}): boolean =>
  input.entry.record.way === 'out' &&
  input.entry.record.status === 'QUEUED' &&
  isPhoneAddressOfAdapter({ raw: input.entry.record.to });

import type { PhoneMailboxEntry } from '@src/access/daos/daoPhoneMailbox';

import { isPhoneAddressOfAdapter } from '../address/isPhoneAddressOfAdapter';

/**
 * .what = the exit code of `phone.text set`: 0 sent, 2 an adapter text was refused, 1 one faulted
 * .why = an adapter text settles in the call, so a caller reads its fate from the exit code
 *        (rule.require.exit-code-semantics): refused = the caller fixes aught; faulted = the far end
 *        failed, and a resend may help
 *
 * .note = a clone text exits 0 as it always has, even where it settles in the call: a far grove
 *         that turns it away is a fate the thread shows, never a fault of the send
 */
export const asPhoneTextSetExitCode = (input: {
  entries: PhoneMailboxEntry[];
}): 0 | 1 | 2 => {
  const adapterEntries = input.entries.filter((entry) =>
    isPhoneAddressOfAdapter({ raw: entry.record.to }),
  );
  const isRefused = adapterEntries.some(
    (entry) => entry.record.status === 'REFUSED',
  );
  if (isRefused) return 2;
  const isFaulted = adapterEntries.some(
    (entry) => entry.record.status === 'FAULTED',
  );
  if (isFaulted) return 1;
  return 0;
};

import type { PhoneMailboxEntry } from '@src/access/daos/daoPhoneMailbox';

import { asPhoneTextSpoolGrove } from './asPhoneTextSpoolGrove';

/**
 * .what = each distinct grove a text in the thread is spooled for, once, in the order met
 * .why = the thread reads how long ago each such laptop last reached here, so it needs the groves,
 *        not the texts
 */
export const getAllPhoneSpoolGroves = (input: {
  entries: PhoneMailboxEntry[];
}): string[] => {
  const groves = input.entries.flatMap((entry) => {
    const grove = asPhoneTextSpoolGrove({ record: entry.record });
    return grove === null ? [] : [grove];
  });
  return [...new Set(groves)];
};

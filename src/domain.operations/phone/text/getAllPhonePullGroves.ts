import type { PhoneMailboxEntry } from '@src/access/daos/daoPhoneMailbox';

import { asPhoneTextPullGrove } from './asPhoneTextPullGrove';

/**
 * .what = each distinct grove whose pull a text in the thread awaits, once, in the order met
 * .why = the thread reads the age of each such grove's last pull, so it needs the groves, not the texts
 */
export const getAllPhonePullGroves = (input: {
  entries: PhoneMailboxEntry[];
}): string[] => {
  const groves = input.entries.flatMap((entry) => {
    const grove = asPhoneTextPullGrove({ record: entry.record });
    return grove === null ? [] : [grove];
  });
  return [...new Set(groves)];
};

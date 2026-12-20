import { now } from 'iso-time';

import type { PhoneMailboxEntry } from '@src/access/daos/daoPhoneMailbox';
import { daoPhoneSpool } from '@src/access/daos/daoPhoneSpool';

import type { PhoneContext } from '../PhoneContext';
import { asPhoneReachAgeSeconds } from './asPhoneReachAgeSeconds';
import { getAllPhoneSpoolGroves } from './getAllPhoneSpoolGroves';

/**
 * .what = for each grove a text in the thread awaits a pull from, the seconds since that grove last
 *         pulled here; null when it never has
 * .why = a sender reads its thread to learn whether a spooled text is merely early or its puller
 *        has gone quiet (case=4); a grove no text awaits is not read
 */
export const getAllPhoneReachAges = async (
  input: { entries: PhoneMailboxEntry[] },
  context: Pick<PhoneContext, 'spoolDir'>,
): Promise<Record<string, number | null>> => {
  const groves = getAllPhoneSpoolGroves({ entries: input.entries });
  const at = now();
  const ages = await Promise.all(
    groves.map(async (grove) => {
      const seenAt = await daoPhoneSpool.getOnePullerSeenAt({
        spoolDir: context.spoolDir,
        grove,
      });
      if (seenAt === null) return [grove, null] as const;
      return [grove, asPhoneReachAgeSeconds({ seenAt, at })] as const;
    }),
  );
  return Object.fromEntries(ages);
};

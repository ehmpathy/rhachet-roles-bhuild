import { type IsoTimeStamp, now } from 'iso-time';

import type { PhoneMailboxEntry } from '@src/access/daos/daoPhoneMailbox';
import { daoPhoneSpool } from '@src/access/daos/daoPhoneSpool';

import type { PhoneContext } from '../PhoneContext';
import { asPhoneReachAgeSeconds } from './asPhoneReachAgeSeconds';
import { getAllPhoneSpoolGroves } from './getAllPhoneSpoolGroves';

/**
 * .what = the seconds since one laptop's tether last reached here; null when it never has
 */
const getOnePhoneReachAge = async (
  input: { grove: string; at: IsoTimeStamp },
  context: Pick<PhoneContext, 'spoolDir'>,
): Promise<number | null> => {
  const seenAt = await daoPhoneSpool.getOnePullerSeenAt({
    spoolDir: context.spoolDir,
    grove: input.grove,
  });
  if (seenAt === null) return null;
  return asPhoneReachAgeSeconds({ seenAt, at: input.at });
};

/**
 * .what = for each grove a text in the thread is spooled for, the seconds since that laptop's tether
 *         last reached here; null when it never has
 * .why = a sender reads its thread to learn whether a spooled text is merely early or its laptop
 *        has gone quiet (i009); a grove no text is spooled for is not read
 */
export const getAllPhoneReachAges = async (
  input: { entries: PhoneMailboxEntry[] },
  context: Pick<PhoneContext, 'spoolDir'>,
): Promise<Record<string, number | null>> => {
  const groves = getAllPhoneSpoolGroves({ entries: input.entries });
  const at = now();

  // read each grove's age at once, then index them by grove
  const ages = await Promise.all(
    groves.map((grove) => getOnePhoneReachAge({ grove, at }, context)),
  );
  return Object.fromEntries(
    groves.map((grove, index) => [grove, ages[index] ?? null]),
  );
};

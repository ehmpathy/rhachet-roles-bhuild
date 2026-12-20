import { daoPhoneSpool } from '@src/access/daos/daoPhoneSpool';
import { sdkGroveList } from '@src/access/sdks/sdkGroveList';

import type { PhoneContext } from '../PhoneContext';

/**
 * .what = whether this grove can send to a grove: it reaches it (the forest), or that grove's
 *         exchange has reached here (a `.puller` marker in the spool)
 * .why = a grove this one reaches is pushed to; one that takes no ssh is spooled for, once its
 *        exchange has reached here; any other grove would leave a text unread forever, so a send
 *        to it is refused
 * .note = the forest is read only through the supervisor's list (i013)
 */
export const isPhoneGroveKnown = async (
  input: { grove: string },
  context: Pick<PhoneContext, 'forestDir' | 'spoolDir'>,
): Promise<boolean> => {
  const isReached =
    (await sdkGroveList.getOne({
      forestDir: context.forestDir,
      grove: input.grove,
    })) !== null;
  if (isReached) return true;
  return daoPhoneSpool.isPullerKnown({
    spoolDir: context.spoolDir,
    grove: input.grove,
  });
};

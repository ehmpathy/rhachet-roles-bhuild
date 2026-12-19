import { daoPhoneSpool } from '@src/access/daos/daoPhoneSpool';
import { isGitGroveKnown } from '@src/infra/git/isGitGroveKnown';

import type { PhoneContext } from '../PhoneContext';

/**
 * .what = whether this grove can send to a grove: it reaches it (the registry), or it pulls from
 *         here (a `.puller` marker in the spool)
 * .why = a grove this one reaches is pushed to; one that takes no ssh is spooled for, once it has
 *        pulled; any other grove would leave a text unread forever, so a send to it is refused
 */
export const isPhoneGroveKnown = async (
  input: { grove: string },
  context: Pick<PhoneContext, 'forestDir' | 'spoolDir'>,
): Promise<boolean> => {
  const isReached = await isGitGroveKnown({
    forestDir: context.forestDir,
    grove: input.grove,
  });
  if (isReached) return true;
  return daoPhoneSpool.isPullerKnown({
    spoolDir: context.spoolDir,
    grove: input.grove,
  });
};

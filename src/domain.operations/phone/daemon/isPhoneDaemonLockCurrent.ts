import type { PhoneDaemonLock } from '@src/access/daos/daoPhoneDaemon';

import { isPhoneDaemonLockOlder } from './isPhoneDaemonLockOlder';

/**
 * .what = does a live daemon of this release or newer own the lock
 * .why = such a daemon already serves the grove, so a start finds it and spawns none; an absent,
 *        stale, or older lock must be started or taken over
 */
export const isPhoneDaemonLockCurrent = (input: {
  lock: Pick<PhoneDaemonLock, 'state' | 'protocol' | 'version'> | null;
  version: string;
}): boolean => {
  if (input.lock?.state !== 'LIVE') return false;
  return !isPhoneDaemonLockOlder({ lock: input.lock, version: input.version });
};

import type { PhoneDaemonLock } from '@src/access/daos/daoPhoneDaemon';

/**
 * .what = the pid of a live daemon lock, or null when the lock is absent, not live, or names no pid
 * .why = a signal or a start confirm each needs a pid that a live daemon owns; a stale lock or a
 *        lock with no pid has none to signal
 */
export const getOnePhoneDaemonPidLive = (input: {
  lock: Pick<PhoneDaemonLock, 'state' | 'pid'> | null;
}): number | null => {
  if (input.lock?.state !== 'LIVE') return null;
  return input.lock.pid;
};

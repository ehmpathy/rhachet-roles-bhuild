import type { IsoDuration } from 'iso-time';

import type { PhoneDaemonLock } from '@src/access/daos/daoPhoneDaemon';
import { setProcessSignal } from '@src/infra/process/setProcessSignal';

import { isPidExitedWithin } from './isPidExitedWithin';

/**
 * .what = stops a live daemon of an older release so a newer one can take the grove
 * .why = each tree runs its own installed package; a daemon started before an upgrade would serve
 *        the grove on old code until it idles out. a stop at the next send hands the grove to the
 *        newest release at once
 *
 * .note = the old daemon reads the stop at its next loop turn, finishes any say it began, releases
 *         its lock, and exits; its claims keep a text from a double say. the wait is bounded: a
 *         daemon still alive past it keeps its lock, and the outcome reads STUCK, so the caller
 *         leaves the grove to it rather than start a second daemon beside it
 */
export const setPhoneDaemonTakeover = async (input: {
  lock: PhoneDaemonLock;
  wait: IsoDuration | null;
}): Promise<{ outcome: 'TAKEN' | 'STUCK' }> => {
  // a lock with no pid yet is a daemon mid-start; it can not be signalled, so leave it be
  if (input.lock.pid === null) return { outcome: 'STUCK' };

  // signal the stop, then await the exit
  setProcessSignal({ pid: input.lock.pid, signal: 'SIGTERM' });
  const isExited = await isPidExitedWithin({
    pid: input.lock.pid,
    wait: input.wait ?? TAKEOVER_WAIT,
  });
  return { outcome: isExited ? 'TAKEN' : 'STUCK' };
};

/**
 * .what = how long a takeover waits for the old daemon to exit
 * .why = a daemon mid-say finishes that say first; a say on a loaded grove takes seconds
 */
const TAKEOVER_WAIT: IsoDuration = { seconds: 30 };

import type { IsoDuration } from 'iso-time';

import {
  daoPhoneDaemon,
  type PhoneDaemonLock,
} from '@src/access/daos/daoPhoneDaemon';
import { setProcessSignal } from '@src/infra/process/setProcessSignal';

import { getOnePhoneDaemonPidLive } from './getOnePhoneDaemonPidLive';
import { isPidExitedWithin } from './isPidExitedWithin';

const EXIT_WAIT: IsoDuration = { seconds: 10 };

/**
 * .what = stops this grove's daemon; a no-op when none runs
 * .why = a human may stop delivery; no text is lost, since the file is the queue and the next
 *        `phone.text set` (or `phone.daemon set`) starts a daemon that picks up where this left
 *
 * .note = the lock is released only once the daemon's pid is gone. a daemon mid-say finishes that
 *         say before it reads the stop, and to free its lock sooner would let a second daemon
 *         start beside it and say the same texts. so a daemon still alive after the wait keeps
 *         its lock, releases it itself on exit, and the outcome reads STOPPING
 */
export const delPhoneDaemon = async (input: {
  daemonDir: string;
}): Promise<{
  lockBefore: PhoneDaemonLock | null;
  outcome: 'ABSENT' | 'STOPPED' | 'STOPPING';
}> => {
  const lockBefore = await daoPhoneDaemon.getOne(input);
  if (!lockBefore) return { lockBefore, outcome: 'ABSENT' };

  // signal a live daemon to stop at its next loop turn; a pid already gone leaves a stale lock,
  // released below
  const pidLive = getOnePhoneDaemonPidLive({ lock: lockBefore });
  if (pidLive !== null) setProcessSignal({ pid: pidLive, signal: 'SIGTERM' });

  // wait for the pid to exit; a daemon still mid-say keeps its lock
  const isExited = await isPidExitedWithin({
    pid: lockBefore.pid,
    wait: EXIT_WAIT,
  });
  if (!isExited) return { lockBefore, outcome: 'STOPPING' };

  // the daemon released its own lock on exit; this release covers a crash
  await daoPhoneDaemon.del({ daemonDir: input.daemonDir, pid: lockBefore.pid });
  return { lockBefore, outcome: 'STOPPED' };
};

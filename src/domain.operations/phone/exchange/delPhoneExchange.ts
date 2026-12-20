import type { IsoDuration } from 'iso-time';

import {
  daoPhoneExchange,
  type PhoneExchangeLock,
} from '@src/access/daos/daoPhoneExchange';
import { isPidExitedWithin } from '@src/infra/process/isPidExitedWithin';
import { setProcessSignal } from '@src/infra/process/setProcessSignal';

/**
 * .what = how long a stop waits for the exchange to close its tethers and exit
 * .why = each tether closes its ssh child, which takes a beat; past this the exchange still frees
 *        its own lock on exit
 */
const EXIT_WAIT: IsoDuration = { seconds: 15 };

/**
 * .what = stops this laptop's exchange; a no-op when none runs
 * .why = `phone.daemon set` starts a laptop-wide exchange; a human who wants the laptop off every
 *        grove stops it here. no text is lost: each grove keeps its spool until a tether takes it
 *
 * .note = the lock is released only once the exchange's pid is gone, so a second exchange never
 *         starts beside one still at its close; one still alive past the wait reads STOPPING
 * .note = a STALE lock's pid is never signalled: a stranger may reuse it
 */
export const delPhoneExchange = async (input: {
  exchangeDir: string;
}): Promise<{
  lockBefore: PhoneExchangeLock | null;
  outcome: 'ABSENT' | 'STOPPED' | 'STOPPING';
}> => {
  const lockBefore = await daoPhoneExchange.getOne(input);
  if (!lockBefore) return { lockBefore, outcome: 'ABSENT' };
  const pidLive = lockBefore.status === 'LIVE' ? lockBefore.pid : null;

  // signal a live exchange to close its tethers; a stale lock is released below
  if (pidLive !== null) setProcessSignal({ pid: pidLive, signal: 'SIGTERM' });

  // wait for the pid to exit; an exchange still at its close keeps its lock
  const isExited = await isPidExitedWithin({ pid: pidLive, wait: EXIT_WAIT });
  if (!isExited) return { lockBefore, outcome: 'STOPPING' };

  // the exchange released its own lock on exit; this release covers a crash
  await daoPhoneExchange.del({
    exchangeDir: input.exchangeDir,
    pid: lockBefore.pid,
  });
  return { lockBefore, outcome: 'STOPPED' };
};

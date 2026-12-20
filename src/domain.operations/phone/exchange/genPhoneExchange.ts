import { type IsoDuration, sleep } from 'iso-time';

import {
  daoPhoneExchange,
  type PhoneExchangeLock,
} from '@src/access/daos/daoPhoneExchange';
import { genProcessDetached } from '@src/infra/process/genProcessDetached';
import { setProcessSignal } from '@src/infra/process/setProcessSignal';

import { getOnePollCount } from '../daemon/getOnePollCount';
import type { PhoneExchangeContext } from './PhoneExchangeContext';

/**
 * .what = how long a start waits to see the new exchange's lock, and how often it looks
 * .why = the same bound as a tree daemon's start: a fresh node process loads the whole package
 *        before it claims the lock, which takes seconds on a loaded box
 */
const START_WAIT: IsoDuration = { seconds: 30 };
const START_POLL: IsoDuration = { milliseconds: 150 };

/**
 * .what = finds this laptop's live exchange and sends it a reconcile, or starts one detached
 * .why = `phone.daemon set` is the one verb a human or a supervisor skill runs to align the
 *        tethers with the forest (i012): a live exchange reconciles on SIGHUP (F23), and a laptop
 *        with no exchange gets one
 *
 * .note = the outcome names what was observed, never what was hoped:
 *         - RECONCILED  = a live exchange owned the lock, and took the reconcile signal
 *         - NONE        = no exchange runs, and the forest names no grove to tether (F24)
 *         - STARTED     = an exchange was spawned, and its lock was seen LIVE
 *         - UNCONFIRMED = an exchange was spawned, and no LIVE lock showed within the wait
 * .note = a live exchange is signalled even when the forest is empty, so its last tethers close
 * .note = a pid that exits between the lock read and the signal reads as no exchange; the start
 *         that follows reclaims the stale lock
 */
export const genPhoneExchange = async (
  input: {
    exchangeDir: string;
    spawn: { program: string; args: string[] };
  },
  context: Pick<
    PhoneExchangeContext,
    'sdkGroveList' | 'forestDir' | 'groveSelf'
  >,
): Promise<{
  lock: PhoneExchangeLock | null;
  outcome: 'RECONCILED' | 'NONE' | 'STARTED' | 'UNCONFIRMED';
}> => {
  // a live exchange takes the reconcile signal
  const lockBefore = await daoPhoneExchange.getOne(input);
  if (lockBefore?.status === 'LIVE' && lockBefore.pid !== null) {
    const { isReceived } = setProcessSignal({
      pid: lockBefore.pid,
      signal: 'SIGHUP',
    });
    if (isReceived) return { lock: lockBefore, outcome: 'RECONCILED' };
  }

  // no grove to tether, or no forest at all: no exchange is owed (F24)
  const listed = await context.sdkGroveList.getAll({
    forestDir: context.forestDir,
  });
  const grovesToTether = (listed?.groves ?? []).filter(
    (grove) => grove !== context.groveSelf,
  );
  if (grovesToTether.length === 0) return { lock: null, outcome: 'NONE' };

  // start one, detached, with its output in its own log
  await daoPhoneExchange.setLogLine({
    exchangeDir: input.exchangeDir,
    line: '-- start requested',
  });
  genProcessDetached({
    program: input.spawn.program,
    args: input.spawn.args,
    logPath: daoPhoneExchange.getOneLogPath(input),
    // the exchange serves every tree on this laptop, so it carries no one clone's serial
    env: { ...process.env, RHACHET_CLONE_SERIAL: '' },
    cwd: input.exchangeDir,
  });

  // wait for the exchange to claim its lock, so the caller can name its pid
  const polls = getOnePollCount({ wait: START_WAIT, poll: START_POLL });
  for (let attempt = 0; attempt < polls; attempt++) {
    const lock = await daoPhoneExchange.getOne(input);
    if (lock?.status === 'LIVE' && lock.pid !== null)
      return { lock, outcome: 'STARTED' };
    await sleep(START_POLL);
  }
  return {
    lock: await daoPhoneExchange.getOne(input),
    outcome: 'UNCONFIRMED',
  };
};

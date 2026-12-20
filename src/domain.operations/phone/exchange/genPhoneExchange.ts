import { type IsoDuration, sleep } from 'iso-time';

import {
  daoPhoneExchange,
  type PhoneExchangeLock,
} from '@src/access/daos/daoPhoneExchange';
import { genProcessDetached } from '@src/infra/process/genProcessDetached';
import { getOnePollCount } from '@src/infra/process/getOnePollCount';
import { setProcessSignal } from '@src/infra/process/setProcessSignal';

import { getAllPhoneGrovesToTether } from './getAllPhoneGrovesToTether';
import { isPhoneExchangeLockLive } from './isPhoneExchangeLockLive';
import type { PhoneExchangeContext } from './PhoneExchangeContext';

/**
 * .what = how long a start waits to see the new exchange's lock, and how often it looks
 * .why = the same bound as a tree daemon's start: a fresh node process loads the whole package
 *        before it claims the lock, which takes seconds on a loaded grove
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
 * .note = `unreadable` names each forest record this call could not read, so a NONE caused by an
 *         unreadable record is never read as an empty forest; it is [] when the forest was not
 *         read here, since a live exchange reads it on its reconcile and logs each such record
 */
export const genPhoneExchange = async (
  input: {
    exchangeDir: string;
    spawn: { program: string; args: string[]; env: NodeJS.ProcessEnv };
  },
  context: Pick<
    PhoneExchangeContext,
    'sdkGroveList' | 'forestDir' | 'groveSelf'
  >,
): Promise<{
  lock: PhoneExchangeLock | null;
  outcome: 'RECONCILED' | 'NONE' | 'STARTED' | 'UNCONFIRMED';
  unreadable: string[];
}> => {
  // a live exchange takes the reconcile signal
  const lockBefore = await daoPhoneExchange.getOne(input);
  const before = { lock: lockBefore };
  if (isPhoneExchangeLockLive(before)) {
    const { isReceived } = setProcessSignal({
      pid: before.lock.pid,
      signal: 'SIGHUP',
    });
    if (isReceived)
      return { lock: lockBefore, outcome: 'RECONCILED', unreadable: [] };
  }

  // no grove to tether, or no forest at all: no exchange is owed (F24)
  const listed = await context.sdkGroveList.getAll({
    forestDir: context.forestDir,
  });
  const unreadable = listed?.unreadable ?? [];
  const grovesToTether = getAllPhoneGrovesToTether({
    groves: listed?.groves ?? [],
    groveSelf: context.groveSelf,
  });
  if (grovesToTether.length === 0)
    return { lock: null, outcome: 'NONE', unreadable };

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
    env: { ...input.spawn.env, RHACHET_CLONE_SERIAL: '' },
    // the caller's cwd, never overridden (rule.forbid.cwd-override): the program is resolved to an
    // absolute path before the spawn, and every path the exchange touches is absolute
    cwd: process.cwd(),
  });

  // wait for the exchange to claim its lock, so the caller can name its pid
  // .note = deliberate mutation: the attempt counter is local to this bounded wait
  const polls = getOnePollCount({ wait: START_WAIT, poll: START_POLL });
  for (let attempt = 0; attempt < polls; attempt++) {
    const lock = await daoPhoneExchange.getOne(input);
    if (isPhoneExchangeLockLive({ lock }))
      return { lock, outcome: 'STARTED', unreadable };
    await sleep(START_POLL);
  }
  return {
    lock: await daoPhoneExchange.getOne(input),
    outcome: 'UNCONFIRMED',
    unreadable,
  };
};

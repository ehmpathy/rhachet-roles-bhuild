import { type IsoDuration, sleep } from 'iso-time';

import {
  daoPhoneDaemon,
  type PhoneDaemonLock,
} from '@src/access/daos/daoPhoneDaemon';
import { daoPhoneDaemonRegistry } from '@src/access/daos/daoPhoneDaemonRegistry';
import { genProcessDetached } from '@src/infra/process/genProcessDetached';
import { setProcessSignal } from '@src/infra/process/setProcessSignal';

import { getOnePhoneDaemonPidLive } from './getOnePhoneDaemonPidLive';
import { getOnePollCount } from './getOnePollCount';
import { isPhoneDaemonLockCurrent } from './isPhoneDaemonLockCurrent';
import { setPhoneDaemonTakeover } from './setPhoneDaemonTakeover';

/**
 * .what = how long a start waits to see the new daemon's lock, and how often it looks
 * .why = the daemon is a fresh node process that loads the whole package before it claims the
 *        lock; on a loaded grove that takes seconds, and a wait shorter than it reports a daemon
 *        that did start as one that did not (measured 2026-10-23: >3s at moderate load, >10s at
 *        a load average of ~90). the wait ends the moment the lock shows, so a long bound costs
 *        naught where the start is fast, and is paid in full only where no daemon came up
 */
const START_WAIT: IsoDuration = { seconds: 30 };
const START_POLL: IsoDuration = { milliseconds: 150 };

/**
 * .what = registers a tree with the grove daemon, then finds it, takes it over, or starts it
 * .why = `phone.text set` returns at once; the receiver grove's daemon says the text. one daemon
 *        serves every tree on the grove, so a second start beside a live daemon is a no-op, and
 *        two starts at once leave one daemon, since the daemon itself claims the lock
 *
 * .note = the tree is registered BEFORE the lock is read. a daemon that goes idle releases its
 *         lock, then reads the registry once more; so a tree registered just before that read is
 *         seen, and one registered just after finds no live lock and starts a daemon
 * .note = a protocol 1 daemon still live in this tree is stopped: the grove daemon serves the tree
 *         now, and the claims on each text keep any one from a double say in the handoff
 * .note = the outcome names what was observed, never what was hoped:
 *         - FOUND       = a live daemon of this release or newer already owned the lock
 *         - STARTED     = a daemon was spawned, and its lock was seen LIVE
 *         - UNCONFIRMED = a daemon was spawned, and no LIVE lock showed within the wait
 */
export const genPhoneDaemon = async (input: {
  daemonDir: string;
  treeDir: string;
  version: string;
  spawn: { program: string; args: string[] };
}): Promise<{
  lock: PhoneDaemonLock | null;
  outcome: 'FOUND' | 'STARTED' | 'UNCONFIRMED';
  tookOver: { pid: number | null; version: string | null } | null;
}> => {
  const { daemonDir, treeDir } = input;

  // register the tree first, so no idle exit can miss it
  await daoPhoneDaemonRegistry.findsert({ daemonDir, treeDir });

  // a tree whose per-tree daemon still runs is handed to the grove daemon
  const lockOfTree = await daoPhoneDaemon.getOneOfTree({ treeDir });
  const pidOfTree = getOnePhoneDaemonPidLive({ lock: lockOfTree });
  if (pidOfTree !== null)
    setProcessSignal({ pid: pidOfTree, signal: 'SIGTERM' });

  // a live daemon of this release or newer already serves the grove
  const lockBefore = await daoPhoneDaemon.getOne({ daemonDir });
  if (isPhoneDaemonLockCurrent({ lock: lockBefore, version: input.version }))
    return { lock: lockBefore, outcome: 'FOUND', tookOver: null };

  // an older release's live daemon gives way; one that will not exit keeps the grove
  const { tookOver, lockStuck } = await setOlderDaemonAside({
    daemonDir,
    lock: lockBefore,
    version: input.version,
  });
  if (lockStuck) return { lock: lockStuck, outcome: 'FOUND', tookOver: null };

  // start one, detached, with its output in the grove log; the caller names the program
  await daoPhoneDaemon.setLogLine({
    daemonDir,
    line: '-- start requested',
    ifDirAbsent: 'make',
  });
  genProcessDetached({
    program: input.spawn.program,
    args: input.spawn.args,
    logPath: daoPhoneDaemon.getOneLogPath({ daemonDir }),
    // the daemon serves every clone on the grove, so it carries no one clone's serial
    env: { ...process.env, RHACHET_CLONE_SERIAL: '' },
    // it serves no one tree, so it runs in the grove dir; each say runs in its own tree
    cwd: daemonDir,
  });

  // wait for the daemon to claim its lock, so the caller can name its pid
  const polls = getOnePollCount({ wait: START_WAIT, poll: START_POLL });
  for (const _attempt of Array.from({ length: polls })) {
    const lock = await daoPhoneDaemon.getOne({ daemonDir });
    if (getOnePhoneDaemonPidLive({ lock }) !== null)
      return { lock, outcome: 'STARTED', tookOver };
    await sleep(START_POLL);
  }
  return {
    lock: await daoPhoneDaemon.getOne({ daemonDir }),
    outcome: 'UNCONFIRMED',
    tookOver,
  };
};

/**
 * .what = asks a live daemon of an older release to stop, and names it; a no-op with no live lock
 * .why = one grove has one daemon; an upgrade must replace the old one, never run beside it
 * .note = lockStuck is the old daemon's lock when it would not exit within the wait: the caller
 *         then leaves the grove to it
 */
const setOlderDaemonAside = async (input: {
  daemonDir: string;
  lock: PhoneDaemonLock | null;
  version: string;
}): Promise<{
  tookOver: { pid: number | null; version: string | null } | null;
  lockStuck: PhoneDaemonLock | null;
}> => {
  const { lock } = input;
  if (lock?.state !== 'LIVE') return { tookOver: null, lockStuck: null };
  await daoPhoneDaemon.setLogLine({
    daemonDir: input.daemonDir,
    line: `-- takeover requested by version ${input.version} of pid ${lock.pid}, version ${lock.version ?? 'unknown'}`,
    ifDirAbsent: 'make',
  });
  const { outcome } = await setPhoneDaemonTakeover({ lock, wait: null });
  return {
    tookOver: { pid: lock.pid, version: lock.version },
    lockStuck: outcome === 'STUCK' ? lock : null,
  };
};

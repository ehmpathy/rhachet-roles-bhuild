import { promises as fs } from 'fs';
import { join } from 'path';

import { genPidLock } from '@src/infra/process/genPidLock';
import { getOnePidLock } from '@src/infra/process/getOnePidLock';

import { genPhoneCacheDir } from '../genPhoneCacheDir';
import { getOnePhoneCacheDir } from '../getOnePhoneCacheDir';

/**
 * .what = the daemon's lock, as read off disk
 * .why = one daemon per tree; the lock file holds its pid. a lock whose pid is dead is stale,
 *        and the next daemon may reclaim it
 */
export interface PhoneDaemonLock {
  path: string;
  pid: number | null;
  state: 'LIVE' | 'STALE';
}

/**
 * .what = the record and delivery protocol this daemon speaks
 * .why = each tree runs its own installed rhachet-roles-bhuild, so a daemon started before an
 *        upgrade outlives it. the lock names the protocol, so the release that next changes it can
 *        find an older daemon and replace it
 */
const PHONE_DAEMON_PROTOCOL = 1;

/**
 * .what = the daemon's dir in a tree: its lock and its log, never a text
 */
const getDaemonDir = (input: { treeDir: string }): string =>
  join(getOnePhoneCacheDir(input), 'skill=phone.daemon');

/**
 * .what = the path of the daemon's log
 */
const getOneLogPath = (input: { treeDir: string }): string =>
  join(getDaemonDir(input), 'daemon.log');

const asLockPath = (input: { treeDir: string }): string =>
  join(getDaemonDir(input), 'daemon.lock');

/**
 * .what = reads the daemon's lock; null when no lock exists
 */
const getOne = async (input: {
  treeDir: string;
}): Promise<PhoneDaemonLock | null> => {
  const lock = await getOnePidLock({ path: asLockPath(input) });
  if (!lock) return null;
  return {
    path: lock.path,
    pid: lock.pid,
    state: lock.isLive ? 'LIVE' : 'STALE',
  };
};

/**
 * .what = claims the lock for this process; returns false when a live daemon has it
 * .note = the second line names the protocol the daemon speaks, so a later release can tell an
 *         older daemon apart
 */
const gen = async (input: {
  treeDir: string;
  pid: number;
}): Promise<boolean> => {
  await genPhoneCacheDir(input);
  await fs.mkdir(getDaemonDir(input), { recursive: true });
  return genPidLock({
    path: asLockPath(input),
    bytes: `${input.pid}\nprotocol: ${PHONE_DAEMON_PROTOCOL}\n`,
  });
};

/**
 * .what = releases the lock, only if this pid holds it
 */
const del = async (input: {
  treeDir: string;
  pid: number | null;
}): Promise<void> => {
  const lock = await getOne(input);
  if (!lock) return;
  if (input.pid !== null && lock.pid !== input.pid) return;
  await fs.rm(lock.path, { force: true });
};

/**
 * .what = appends one line to the daemon's log
 */
const setLogLine = async (input: {
  treeDir: string;
  line: string;
}): Promise<void> => {
  await fs.mkdir(getDaemonDir(input), { recursive: true });
  await fs.appendFile(getOneLogPath(input), `${input.line}\n`);
};

export const daoPhoneDaemon = { getOne, gen, del, setLogLine, getOneLogPath };

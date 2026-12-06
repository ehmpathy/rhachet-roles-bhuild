import { promises as fs } from 'fs';
import {
  type IsoDuration,
  now,
  toMilliseconds,
  toMillisecondsSinceEpoch,
} from 'iso-time';
import { join } from 'path';

import { asErrorCode } from '@src/infra/errors/asErrorCode';
import { delFileIfUnchanged } from '@src/infra/fs/delFileIfUnchanged';
import { genFileExclusive } from '@src/infra/fs/genFileExclusive';
import { isPidAlive } from '@src/infra/process/isPidAlive';

import { getOnePhoneCacheDir } from '../getOnePhoneCacheDir';

/**
 * .what = the daemon's lock, as read off disk
 * .why = one daemon per grove; the lock file names its pid, its protocol, and its package version.
 *        a lock whose pid is dead is stale, and the next daemon may reclaim it
 */
export interface PhoneDaemonLock {
  path: string;
  pid: number | null;
  state: 'LIVE' | 'STALE';

  /**
   * the record and delivery protocol the lock's owner speaks; null for a lock that names none
   */
  protocol: number | null;

  /**
   * the package version the lock's owner runs; null for a lock that names none (protocol 1)
   */
  version: string | null;
}

/**
 * .what = how long a lock with no pid yet still reads LIVE
 * .why = a daemon creates its lock, then writes its pid; this window covers that gap
 */
const LOCK_YOUNG: IsoDuration = { seconds: 10 };

/**
 * .what = the record and delivery protocol this daemon speaks
 * .why = protocol 1 was one daemon per tree, its lock in the tree; protocol 2 is one daemon per
 *        grove, its lock in the grove dir. the lock names both the protocol and the version, so a
 *        newer release can find an older daemon and take its place
 */
export const PHONE_DAEMON_PROTOCOL = 2;

/**
 * .what = the path of the grove daemon's lock
 */
const getOneLockPath = (input: { daemonDir: string }): string =>
  join(input.daemonDir, 'daemon.lock');

/**
 * .what = the path of the grove daemon's log
 */
const getOneLogPath = (input: { daemonDir: string }): string =>
  join(input.daemonDir, 'grove.log');

/**
 * .what = the path a protocol 1 daemon kept its lock at, inside the tree it served
 */
const getOneLockPathOfTree = (input: { treeDir: string }): string =>
  join(getOnePhoneCacheDir(input), 'skill=phone.daemon', 'daemon.lock');

/**
 * .what = reads a lock file at a path; null when none exists
 * .note = a lock file just created may have no pid yet; a young empty lock reads LIVE
 * .note = the pid is the first token alone; a line a newer writer adds after it never reads as stale
 */
const getOneAtPath = async (input: {
  path: string;
}): Promise<PhoneDaemonLock | null> => {
  const found = await Promise.all([
    fs.readFile(input.path, 'utf8'),
    fs.stat(input.path),
  ]).catch((error: unknown) => {
    if (asErrorCode({ error }) === 'ENOENT') return null;
    throw error;
  });
  if (!found) return null;
  const [text, stat] = found;
  const pidToken = /^(\d+)(\s|$)/.exec(text)?.[1];
  const pid = pidToken ? Number(pidToken) : null;
  const protocolToken = /^protocol: (\d+)$/m.exec(text)?.[1];
  const protocol = protocolToken ? Number(protocolToken) : null;
  const version = /^version: (\S+)$/m.exec(text)?.[1] ?? null;
  if (pid === null)
    return {
      path: input.path,
      pid,
      protocol,
      version,
      state:
        toMillisecondsSinceEpoch(now()) - stat.mtimeMs <
        toMilliseconds(LOCK_YOUNG)
          ? 'LIVE'
          : 'STALE',
    };
  return {
    path: input.path,
    pid,
    protocol,
    version,
    state: isPidAlive({ pid }) ? 'LIVE' : 'STALE',
  };
};

/**
 * .what = reads the grove daemon's lock; null when no lock exists
 */
const getOne = async (input: {
  daemonDir: string;
}): Promise<PhoneDaemonLock | null> =>
  getOneAtPath({ path: getOneLockPath(input) });

/**
 * .what = reads the lock a protocol 1 daemon left in a tree; null when none exists
 * .why = a tree whose own older install still runs a per-tree daemon must hand that tree to the
 *        grove daemon, so the start reads this lock and stops a live one
 */
const getOneOfTree = async (input: {
  treeDir: string;
}): Promise<PhoneDaemonLock | null> =>
  getOneAtPath({ path: getOneLockPathOfTree(input) });

/**
 * .what = claims the lock for this process; returns false when a live daemon owns it
 * .why = an exclusive create means two daemons that start at once can not both win. a stale lock
 *        is removed only if it still has the bytes read (`delFileIfUnchanged`), so a reclaimer
 *        that lost the race never removes the winner's fresh lock
 */
const gen = async (input: {
  daemonDir: string;
  pid: number;
  version: string;
}): Promise<boolean> => {
  await fs.mkdir(input.daemonDir, { recursive: true });
  const path = getOneLockPath(input);

  // a live lock keeps its owner
  const lock = await getOne(input);
  if (lock?.state === 'LIVE') return false;

  // reclaim a stale lock: remove it only if it is still the one read
  if (lock?.state === 'STALE') {
    const bytesStale = await fs
      .readFile(path, 'utf8')
      .catch((error: unknown) => {
        if (asErrorCode({ error }) === 'ENOENT') return null;
        throw error;
      });
    const isStaleLost =
      bytesStale !== null &&
      !(await delFileIfUnchanged({ path, bytesExpected: bytesStale }));
    if (isStaleLost) return false;
  }

  // claim it by an exclusive create; a lock already gone is simply free
  return genFileExclusive({
    path,
    bytes: `${input.pid}\nprotocol: ${PHONE_DAEMON_PROTOCOL}\nversion: ${input.version}\n`,
  });
};

/**
 * .what = releases the lock, only if this pid owns it
 */
const del = async (input: {
  daemonDir: string;
  pid: number | null;
}): Promise<void> => {
  const lock = await getOne(input);
  if (!lock) return;
  if (input.pid !== null && lock.pid !== input.pid) return;
  await fs.rm(lock.path, { force: true });
};

/**
 * .what = appends one line to the grove daemon's log
 * .why = a waker makes the dir, since the first start has none; the daemon itself never does, so
 *        a grove dir that was removed stays removed and the daemon reads it as gone
 */
const setLogLine = async (input: {
  daemonDir: string;
  line: string;
  ifDirAbsent: 'make' | 'skip';
}): Promise<void> => {
  if (input.ifDirAbsent === 'make')
    await fs.mkdir(input.daemonDir, { recursive: true });
  await fs
    .appendFile(getOneLogPath(input), `${input.line}\n`)
    .catch((error: unknown) => {
      if (input.ifDirAbsent === 'skip' && asErrorCode({ error }) === 'ENOENT')
        return;
      throw error;
    });
};

export const daoPhoneDaemon = {
  getOne,
  getOneOfTree,
  gen,
  del,
  setLogLine,
  getOneLogPath,
};

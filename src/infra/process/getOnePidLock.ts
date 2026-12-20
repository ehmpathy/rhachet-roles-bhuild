import { promises as fs } from 'fs';
import {
  type IsoDuration,
  now,
  toMilliseconds,
  toMillisecondsSinceEpoch,
} from 'iso-time';

import { asErrorCode } from '@src/infra/errors/asErrorCode';

import { getOneProcessStart } from './getOneProcessStart';
import { isPidAlive } from './isPidAlive';

/**
 * .what = how long a lock with no pid yet still reads live: the gap between create and pid write
 */
const LOCK_YOUNG: IsoDuration = { seconds: 10 };

/**
 * .what = the owner's process start a lock records, or null for a lock that records none
 */
const asPidLockStarted = (input: { text: string }): string | null =>
  /^started: (.+)$/m.exec(input.text)?.[1]?.trim() ?? null;

/**
 * .what = whether the pid still names the process that wrote the lock
 * .why = a pid reused by a stranger after a crash or a reboot is alive, yet is not the owner; its
 *        process start differs from the one the lock recorded. a lock with no start line falls back
 *        to liveness alone
 */
const isPidOfOwner = (input: {
  pid: number;
  started: string | null;
}): boolean => {
  if (!isPidAlive({ pid: input.pid })) return false;
  if (input.started === null) return true;
  return getOneProcessStart({ pid: input.pid }) === input.started;
};

/**
 * .what = reads a pid lock file: the pid it names and whether that owner lives; null when absent
 * .why = one process per lock (a tree's daemon, a laptop's exchange); a lock whose pid is dead is
 *        stale, and the next claim reclaims it
 * .note = the pid is the first token alone, so a line a newer writer adds after it never reads as
 *         stale. a lock just created may name no pid yet; a young one reads live
 * .note = `bytes` are the exact bytes the verdict came from, so a reclaim removes only those
 */
export const getOnePidLock = async (input: {
  path: string;
}): Promise<{
  path: string;
  pid: number | null;
  isLive: boolean;
  bytes: string;
} | null> => {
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
  if (pid === null)
    return {
      path: input.path,
      pid,
      isLive:
        toMillisecondsSinceEpoch(now()) - stat.mtimeMs <
        toMilliseconds(LOCK_YOUNG),
      bytes: text,
    };
  return {
    path: input.path,
    pid,
    isLive: isPidOfOwner({ pid, started: asPidLockStarted({ text }) }),
    bytes: text,
  };
};
